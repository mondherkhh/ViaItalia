const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const prisma = require('../config/prisma');

// GET /api/student/calendar — réunions et échéances que l'agence a liées à CET étudiant (userId depuis le token)
// Les événements sans étudiant restent internes à l'agence. Les champs internes (ownerId, rappel) ne sont pas renvoyés.
router.get('/calendar', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') {
      return res.status(403).json({ success: false, message: 'Accès refusé - Réservé aux étudiants' });
    }
    const now = Date.now();
    const from = new Date(now - 30 * 24 * 3600 * 1000);
    const to = new Date(now + 180 * 24 * 3600 * 1000);
    const masters = await prisma.calendarEvent.findMany({ where: { studentId: req.user.userId }, orderBy: { startsAt: 'asc' } });
    const step = (d, rule) => {
      const n = new Date(d);
      if (rule === 'DAILY') n.setUTCDate(n.getUTCDate() + 1);
      else if (rule === 'WEEKLY') n.setUTCDate(n.getUTCDate() + 7);
      else n.setUTCMonth(n.getUTCMonth() + 1);
      return n;
    };
    const out = [];
    for (const ev of masters) {
      const rule = (ev.repeatRule || '').toUpperCase();
      const base = { kind: ev.kind, title: ev.title, notes: ev.notes, allDay: ev.allDay, location: ev.location, done: ev.done };
      const len = ev.endsAt ? new Date(ev.endsAt).getTime() - new Date(ev.startsAt).getTime() : null;
      if (!rule) {
        if (ev.startsAt >= from && ev.startsAt <= to) out.push({ ...base, id: String(ev.id), startsAt: ev.startsAt, endsAt: ev.endsAt });
        continue;
      }
      let cur = new Date(ev.startsAt); let guard = 0;
      while (cur <= to && guard < 500) {
        guard += 1;
        if (cur >= from) out.push({ ...base, id: `${ev.id}#${cur.getTime()}`, startsAt: cur, endsAt: len != null ? new Date(cur.getTime() + len) : null });
        cur = step(cur, rule);
      }
    }
    out.sort((a, b) => new Date(a.startsAt) - new Date(b.startsAt));
    res.json({ success: true, data: out });
  } catch (e) {
    console.error('student calendar error:', e);
    res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// GET /api/student/dashboard — aggregated student home; userId ONLY from token
const { computePipelineStage, computeDocuments, computeRemainingDue, computeUnreadMessages } = require("../utils/studentPipeline");
router.get('/dashboard', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') {
      return res.status(403).json({ success: false, message: 'Accès refusé - Réservé aux étudiants' });
    }
    const userId = req.user.userId;

    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true, firstName: true, lastName: true, email: true } });
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur introuvable' });
    if (!user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });

    const dossier = await prisma.dossier.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    const progressPercent = dossier ? Math.round([dossier.traductionStatus, dossier.inscriptionStatus, dossier.visaStatus].filter(s => s === 'VALIDE').length * 33.33) : 0;

    const payments = await prisma.payment.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
      select: { id: true, amount: true, status: true, userId: true, createdAt: true, prixPaye: true, prixReste: true, prixTotal: true, method: true, paidAt: true }
    });
    const totalPaid = payments.reduce((s, p) => s + Number(p.prixPaye || 0), 0);

    const announcements = await prisma.announcement.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 3 });
    const messages = await prisma.message.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 5 });
    const contracts = await prisma.contract.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 1 });

    const openTasks = await prisma.studentTask.count({ where: { userId, status: 'OPEN' } });
    const applications = await prisma.universityInfo.count({ where: { userId } });
    const docCount = await prisma.document.count({ where: { dossierId: dossier ? dossier.id : -1 } });

    const totalDue = payments.reduce((s, p) => s + Number(p.prixTotal || p.amount || 0), 0);
    const stageResult = await require('../services/journeyStage').getUserJourneyStage(userId, { debug: req.query.debug === '1' });
    const pipelineStage = typeof stageResult === 'string' ? stageResult : stageResult.stage;
    const stageDebug = typeof stageResult === 'string' ? undefined : stageResult.debug;
    const documentsValidated = docCount;
    // Documents manquants = fichiers encore attendus dans les dossiers que l'ÉTUDIANT doit alimenter
    // (Personal, Academic journey, Visa documents) + tout autre dossier que l'agence lui a ouvert.
    // Un dossier verrouillé compte quand même : il manque bien un document, l'agence doit l'ouvrir pour le recevoir.
    let folderProgress = { done: 0, total: 5, missingFiles: 0, folders: [] };
    let allowedList = [];
    let scopeList = [];
    try {
      const fp = require('../services/folderProgress');
      const access = await require('../services/folderAccess').getAllForStudent(userId);
      allowedList = (access || []).filter(x => !!x.allowed).map(x => x.folder);
      scopeList = [...new Set([...fp.STUDENT_FOLDERS, ...allowedList])];
      const docsAll = dossier ? await prisma.document.findMany({ where: { dossierId: dossier.id }, select: { category: true } }) : [];
      folderProgress = fp.computeFolderProgress(docsAll, scopeList);
    } catch (e) { console.error('dashboard folder progress:', e.message); }
    const documentsMissing = folderProgress.missingFiles;
    // Détail par dossier (ex. Academic journey : 1 sur 3) ; open = false si l'agence ne l'a pas encore ouvert
    const documentsMissingDetail = (folderProgress.folders || [])
      .filter((f) => scopeList.includes(f.name) && f.count < f.required)
      .map((f) => ({ folder: f.name, count: f.count, required: f.required, open: allowedList.includes(f.name) }));

    // Suivi du visa (étape saisie par l'agence dans l'onglet Visa) : visible par l'étudiant, sans la note interne
    let visa = null;
    try {
      if (dossier) {
        const t = (await require('../services/visaTracking').get(dossier.id)).tracking;
        if (t) visa = { step: t.step, appointmentDate: t.appointmentDate || null, updatedAt: t.updatedAt || null };
        else if (dossier.visaStatus === 'VALIDE') visa = { step: 'ACCEPTED', appointmentDate: null, updatedAt: dossier.updatedAt || null };
      }
    } catch (e) { console.error('dashboard visa:', e.message); }
    const remainingDue = Math.max(0, totalDue - totalPaid);
    const unreadMessages = messages.filter(m => m.sender === 'ADMIN' && !m.readAt).length;

    return res.json({
      success: true,
      data: {
        profile: { id: userId, firstName: user.firstName, lastName: user.lastName, email: user.email, isApproved: user.isApproved },
        dossier: dossier || null,
        progressPercent,
        pipelineStage,
        ...(stageDebug ? { stageDebug } : {}),
        documentsValidated,
        // Parcours terminé (visa accepté) : plus rien à fournir, on n'affiche plus de documents manquants
        documentsMissing: (visa && visa.step === 'ACCEPTED') ? 0 : documentsMissing,
        documentsMissingDetail: (visa && visa.step === 'ACCEPTED') ? [] : documentsMissingDetail,
        folderProgress: { done: folderProgress.done, total: folderProgress.total },
        visa,
        remainingDue,
        unreadMessages,
        payments: { items: Array.isArray(payments) ? payments : [], totalPaid },
        announcements: Array.isArray(announcements) ? announcements : [],
        messages: Array.isArray(messages) ? messages : [],
        contract: contracts[0] || null,
        counts: { openTasks, applications, documents: docCount }
      }
    });
  } catch (err) {
    console.error('Student /dashboard error:', err);
    return res.status(500).json({ success: false, message: 'Erreur serveur' });
  }
});

// Sub-routes: userId ONLY from req.user.userId (no URL/body params); each in own try/catch
router.get('/dashboard/payments', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') return res.status(403).json({ success: false, message: 'Accès refusé' });
    const userId = req.user.userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
    if (!user || !user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });
    const data = await prisma.payment.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, select: { id: true, amount: true, status: true, userId: true, createdAt: true, prixPaye: true, prixReste: true, prixTotal: true, method: true, paidAt: true } });
    return res.json({ success: true, data: Array.isArray(data) ? data : [] });
  } catch (err) { console.error('/dashboard/payments error:', err); return res.status(500).json({ success: false, message: 'Erreur serveur' }); }
});

router.get('/dashboard/messages', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') return res.status(403).json({ success: false, message: 'Accès refusé' });
    const userId = req.user.userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
    if (!user || !user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });
    const data = await prisma.message.findMany({ where: { userId }, orderBy: { createdAt: 'desc' }, take: 10 });
    return res.json({ success: true, data: Array.isArray(data) ? data : [] });
  } catch (err) { console.error('/dashboard/messages error:', err); return res.status(500).json({ success: false, message: 'Erreur serveur' }); }
});

router.get('/dashboard/announcements', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') return res.status(403).json({ success: false, message: 'Accès refusé' });
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, select: { isApproved: true } });
    if (!user || !user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });
    const data = await prisma.announcement.findMany({ where: { isActive: true }, orderBy: { createdAt: 'desc' }, take: 5 });
    return res.json({ success: true, data: Array.isArray(data) ? data : [] });
  } catch (err) { console.error('/dashboard/announcements error:', err); return res.status(500).json({ success: false, message: 'Erreur serveur' }); }
});

router.get('/dashboard/appointments', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') return res.status(403).json({ success: false, message: 'Accès refusé' });
    const userId = req.user.userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
    if (!user || !user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });
    const data = await prisma.appointment.findMany({
      where: { userId },
      orderBy: { date: 'asc' },
      take: 5,
      select: { id: true, type: true, date: true, status: true, userId: true, etat: true, slotId: true }
    });
    return res.json({ success: true, data: Array.isArray(data) ? data : [] });
  } catch (err) { console.error('/dashboard/appointments error:', err); return res.status(500).json({ success: false, message: 'Erreur serveur' }); }
});

router.get('/dashboard/dossier', authMiddleware, async (req, res) => {
  try {
    if (!req.user || req.user.role !== 'USER') return res.status(403).json({ success: false, message: 'Accès refusé' });
    const userId = req.user.userId;
    const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
    if (!user || !user.isApproved) return res.status(403).json({ success: false, message: 'Compte en attente d\'approbation' });
    const data = await prisma.dossier.findFirst({ where: { userId }, orderBy: { createdAt: 'desc' } });
    return res.json({ success: true, data: data || null });
  } catch (err) { console.error('/dashboard/dossier error:', err); return res.status(500).json({ success: false, message: 'Erreur serveur' }); }
});

module.exports = router;