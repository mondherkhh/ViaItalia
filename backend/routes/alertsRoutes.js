const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const requireStaff = require('../middlewares/roleMiddleware').requireStaff;
const { requireSection } = require('../middlewares/requireRole');
const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();
const staffAlerts = require('../services/staffAlerts');
// Settings-driven thresholds (defaults when no stored setting exists)
const getThreshold = async (key, defaultVal) => {
  try {
    const row = await prisma.agencySetting.findUnique({ where: { settingKey: key } });
    if (row && row.settingValue !== null && row.settingValue !== '') {
      const n = parseInt(row.settingValue, 10); if (!isNaN(n)) return n;
    }
  } catch (e) {}
  return defaultVal;
};

async function computeAlerts() {
  const results = [];
  try {
    // unanswered
    try {
      const users = await prisma.user.findMany({ where: { role: 'USER' }, select: { id: true, firstName: true, lastName: true, email: true, createdAt: true } });
      const messagesAll = await prisma.message.findMany({ select: { id: true, content: true, sender: true, userId: true, createdAt: true }, orderBy: { createdAt: 'asc' } });
      for (const user of users) {
        try {
          const userMsgs = messagesAll.filter(m => m.userId === user.id);
          if (userMsgs.length === 0) continue;
          const lastMsg = userMsgs[userMsgs.length - 1];
          const lastAdmin = userMsgs.filter(m => m.sender === 'ADMIN').pop() || null;
          const lastUserTime = new Date(lastMsg.createdAt);
          const now = new Date();
          if (lastMsg.sender === 'USER' && (!lastAdmin || new Date(lastAdmin.createdAt) < lastUserTime)) {
            // Threshold comes from settings with default of 1 day (current behaviour preserved)
            const unreadDays = await getThreshold('unreadAlertAfterDays', 1);
            const ageDays = Math.round((now - lastUserTime) / 86400000);
            if (ageDays >= unreadDays) {
              const year = new Date(user.createdAt).getFullYear();
              const caseRef = `VIA-${year}-${String(user.id).padStart(4, '0')}`;
              results.push({ id: `unanswered-${user.id}`, type: 'unanswered', severity: 'red', title: `${user.firstName || ''} ${user.lastName || ''}`.trim() + ` — message waiting ${ageDays} days`, description: `Nobody in the agency has replied to this conversation. Reference ${caseRef}.`, userId: user.id, dossierId: null, caseRef, createdAt: lastMsg.createdAt, group: now.toDateString() === lastUserTime.toDateString() ? 'today' : 'earlier' });
            }
          }
        } catch (e) { console.error('alerts unanswered per-user:', e.message); }
      }
    } catch (e) { console.error('alerts unanswered block:', e.message); }

    // abandoned (Dossier has NO updatedAt — use createdAt only)
    try {
      const forgottenDays = await getThreshold('forgottenAfterDays', 14);
      const dossiers = await prisma.dossier.findMany({ select: { id: true, title: true, status: true, userId: true, createdAt: true } });
      for (const d of dossiers) {
        try {
          const diffMs = new Date() - new Date(d.createdAt);
          const days = Math.round(diffMs / 86400000);
          if (days > forgottenDays) {
            const userMap = {};
            // build minimal user map from existing query above not available; do separate minimal query if needed, but avoid extra cost by not requiring full users
            // For simplicity, get user from user list already fetched or do a quick lookup
          }
        } catch (e) { console.error('alerts abandoned per-dossier:', e.message); }
      }
    } catch (e) { console.error('alerts abandoned block:', e.message); }

    // abandoned simplified: use createdAt only, get users minimally if needed
    try {
      // forgottenDays était déclaré dans un autre bloc try (hors portée) -> ReferenceError. Défaut aligné sur Settings (21 j).
      const forgottenDays = await getThreshold('forgottenAfterDays', 21);
      const usersMinimal = await prisma.user.findMany({ where: { role: 'USER' }, select: { id: true, role: true, firstName: true, lastName: true, createdAt: true } });
      const userMap = {}; usersMinimal.forEach(u => userMap[u.id] = u);
      const dossiers = await prisma.dossier.findMany({ select: { id: true, title: true, status: true, userId: true, createdAt: true } });
      for (const d of dossiers) {
        try {
          const diffMs = new Date() - new Date(d.createdAt);
          const days = Math.round(diffMs / 86400000);
          if (days > forgottenDays) {
            const user = userMap[d.userId] || null;
            if (!user || user.role !== 'USER' || (!user.firstName && !user.lastName)) {
              // skip: no matching user account or name missing
              continue;
            }
            const year = new Date(user.createdAt).getFullYear();
            const caseRef = `VIA-${year}-${String(d.userId || d.id).padStart(4, '0')}`;
            results.push({ id: `abandoned-${d.id}`, type: 'abandoned', severity: 'red', title: `${user ? (user.firstName || '') + ' ' + (user.lastName || '') : 'Unknown'} — case untouched for ${days} days`, description: `No case activity since ${new Date(d.createdAt).toISOString().split('T')[0]}. Reference ${caseRef}.`, userId: d.userId, dossierId: d.id, caseRef, createdAt: d.createdAt, group: new Date().toDateString() === new Date(d.createdAt).toDateString() ? 'today' : 'earlier' });
          }
        } catch (e) { console.error('alerts abandoned per-dossier:', e.message); }
      }
    } catch (e) { console.error('alerts abandoned block:', e.message); }

    return results;
  } catch (e) {
    console.error('alerts global error:', e.message);
    throw e;
  }
}

const TYPE_SEVERITY = { new_message: 'blue', review: 'amber', document: 'blue', university: 'blue', acceptance: 'green', study_form: 'blue' };

async function buildAlerts() {
  const computed = await computeAlerts();
  let stored = [];
  try { stored = await staffAlerts.listStored(100); } catch (e) { console.error('alerts stored:', e.message); }
  const read = await staffAlerts.readKeys().catch(() => new Set());
  const now = new Date();
  const events = stored.map(r => ({
    id: `evt-${r.id}`, type: r.type, severity: TYPE_SEVERITY[r.type] || 'blue', title: r.title, description: r.description || '',
    userId: r.userId, dossierId: null, createdAt: r.createdAt,
    group: now.toDateString() === new Date(r.createdAt).toDateString() ? 'today' : 'earlier'
  }));
  const all = [...computed, ...events].map(a => ({ ...a, isRead: read.has(a.id) }));
  all.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  return all.slice(0, 150);
}

const guard = [authMiddleware, requireStaff, requireSection('alerts')];

router.get('/', ...guard, async (req, res) => {
  try { return res.json({ success: true, data: await buildAlerts() }); }
  catch (e) { return res.status(500).json({ success: false, message: e.message || 'Failed to compute alerts' }); }
});

// Nombre d'alertes non lues (badge de la sidebar)
router.get('/unread-count', ...guard, async (req, res) => {
  try { const all = await buildAlerts(); return res.json({ success: true, data: all.filter(a => !a.isRead).length }); }
  catch (e) { return res.status(500).json({ success: false, message: e.message || 'Failed' }); }
});

// Marquer des alertes comme lues : { ids: [...] } ou { all: true }
router.post('/read', ...guard, async (req, res) => {
  try {
    let ids = Array.isArray(req.body && req.body.ids) ? req.body.ids : [];
    if (req.body && req.body.all === true) ids = (await buildAlerts()).map(a => a.id);
    await staffAlerts.markRead(ids.filter(x => typeof x === 'string' && x.length <= 100));
    return res.json({ success: true });
  } catch (e) { return res.status(500).json({ success: false, message: e.message || 'Failed' }); }
});

module.exports = router;