const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const requireAdmin = require('../middlewares/roleMiddleware').requireAdmin;
const { requireSection } = require('../middlewares/requireRole');
const prisma = require('../config/prisma');

// DEFAULTS — source de vérité pour chaque réglage stocké dans agencysetting
const DEFAULTS = {
  restrictPaymentAccess: true,            // boolean
  deductExpenses: false,                  // boolean
  studentsEditProfile: true,              // boolean
  studentsClaimCash: true,                // boolean
  studentsEmailNotifications: true,       // boolean
  studentUploadScope: 'any',              // 'any' | 'tasked'
  visaStartsAtChoiceLock: true,           // boolean
  forgottenAfterDays: 21,                 // 7 | 14 | 21 | 30
  unreadAlertAfterDays: 7,                // 7 | 14 | 21 | 30
  folderCompleteClosesTasks: true,        // boolean
  extraDefaultFolders: '',                // noms séparés par des virgules (max 10, 40 caractères)
};

const FOLDER_KEYS = new Set(['standard', 'service', 'students', 'additional']); // en minuscules
const NUMERIC_KEYS = new Set(['forgottenAfterDays', 'unreadAlertAfterDays']);
const BOOLEAN_KEYS = new Set([
  'restrictPaymentAccess',
  'deductExpenses',
  'studentsEditProfile',
  'studentsClaimCash',
  'studentsEmailNotifications',
  'visaStartsAtChoiceLock',
  'folderCompleteClosesTasks',
]);

class ValidationError extends Error {}

// Valide et convertit une valeur entrante (tolère les chaînes "true"/"false"/"21")
function castValue(key, value) {
  if (NUMERIC_KEYS.has(key)) {
    let n;
    if (typeof value === 'number') n = value;
    else if (typeof value === 'string') n = Number(value.trim());
    else throw new ValidationError(`Setting "${key}" must be a number`);
    if (![7, 14, 21, 30].includes(n)) throw new ValidationError(`Setting "${key}" must be one of: 7, 14, 21, 30`);
    return n;
  }
  if (BOOLEAN_KEYS.has(key)) {
    if (typeof value === 'boolean') return value;
    if (typeof value === 'string') {
      const t = value.trim().toLowerCase();
      if (t === 'true') return true;
      if (t === 'false') return false;
    }
    throw new ValidationError(`Setting "${key}" must be a boolean (true or false)`);
  }
  if (key === 'studentUploadScope') {
    if (value !== 'any' && value !== 'tasked') throw new ValidationError(`Setting "${key}" must be "any" or "tasked"`);
    return value;
  }
  if (key === 'extraDefaultFolders') {
    const parts = String(value || '').split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length > 10) throw new ValidationError(`Setting "${key}" has more than 10 folders`);
    if (parts.some(p => p.length > 40)) throw new ValidationError(`Setting "${key}" exceeds 40 characters per folder`);
    const lower = parts.map(p => p.toLowerCase());
    if (lower.some(x => FOLDER_KEYS.has(x))) throw new ValidationError(`Setting "${key}" contains one of the default folder names`);
    if (new Set(lower).size !== lower.length) throw new ValidationError(`Setting "${key}" contains duplicate folder names`);
    return parts.join(', ');
  }
  throw new ValidationError(`Unknown setting key: ${key}`);
}

// Convertit la valeur stockée (texte) en valeur typée, avec le défaut si absente/invalide
function parseStored(key, raw) {
  if (raw === null || raw === undefined || raw === '') {
    return key === 'extraDefaultFolders' && raw === '' ? '' : DEFAULTS[key];
  }
  if (BOOLEAN_KEYS.has(key)) {
    const t = String(raw).trim().toLowerCase();
    if (t === 'true' || t === '1') return true;
    if (t === 'false' || t === '0') return false;
    return DEFAULTS[key];
  }
  if (NUMERIC_KEYS.has(key)) {
    const n = Number(raw);
    return Number.isFinite(n) ? n : DEFAULTS[key];
  }
  return String(raw);
}

// Tous les réglages, typés (booleans/nombres) et complétés par les défauts — 1 seule requête
async function getSettings() {
  const rows = await prisma.agencySetting.findMany();
  const stored = {};
  for (const r of rows) stored[r.settingKey] = r.settingValue;
  const out = {};
  for (const key of Object.keys(DEFAULTS)) out[key] = parseStored(key, stored[key]);
  return out;
}

// Accepte {restrictPaymentAccess:false} (format du frontend), {a:1,b:2} ou l'ancien {key, value}
async function patchSettings(body) {
  const b = body || {};
  let updates;
  if (typeof b.key === 'string' && 'value' in b) updates = { [b.key]: b.value };
  else updates = b;

  const entries = Object.entries(updates);
  if (entries.length === 0) throw new ValidationError('No setting provided');

  const casted = {};
  for (const [key, value] of entries) {
    if (!(key in DEFAULTS)) throw new ValidationError(`Unknown setting key: ${key}`);
    casted[key] = castValue(key, value);
  }

  // Tout ou rien : si une écriture échoue, aucune n'est appliquée
  await prisma.$transaction(
    Object.entries(casted).map(([key, v]) =>
      prisma.agencySetting.upsert({
        where: { settingKey: key },
        create: { settingKey: key, settingValue: String(v) },
        update: { settingValue: String(v) },
      })
    )
  );
  return getSettings();
}

router.get('/', authMiddleware, requireAdmin, requireSection('settings'), async (req, res) => {
  try {
    const data = await getSettings();
    return res.json({ success: true, data });
  } catch (e) {
    console.error('GET /api/settings:', e.message);
    return res.status(500).json({ success: false, message: e.message });
  }
});

router.patch('/', authMiddleware, requireAdmin, requireSection('settings'), async (req, res) => {
  try {
    const data = await patchSettings(req.body);
    return res.json({ success: true, data });
  } catch (e) {
    console.error('PATCH /api/settings:', e.message);
    const status = e instanceof ValidationError ? 400 : 500;
    return res.status(status).json({ success: false, message: e.message });
  }
});

function csvEscape(v) {
  if (v === null || v === undefined) return '';
  let s = String(v);
  // Évite l'injection de formules quand le CSV est ouvert dans Excel
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
  if (/[",\r\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
  return s;
}

router.get('/export-students.csv', authMiddleware, requireAdmin, requireSection('settings'), async (req, res) => {
  try {
    const rows = await prisma.user.findMany({
      where: { role: 'USER' },
      select: { id: true, firstName: true, lastName: true, email: true, phoneNumber: true, isApproved: true, createdAt: true },
    });
    const stageByUser = new Map();
    try {
      const ds = await prisma.dossier.findMany({
        where: { userId: { in: rows.map(r => r.id) } },
        select: { userId: true, status: true },
      });
      for (const d of ds) {
        if (d.status === 'VALIDATED' || !stageByUser.has(d.userId)) stageByUser.set(d.userId, d.status === 'VALIDATED' ? d.status : '');
      }
    } catch (e) { console.error('export-students.csv dossier lookup:', e.message); }

    const header = ['id', 'firstName', 'lastName', 'email', 'phoneNumber', 'isApproved', 'createdAt', 'stage'];
    const lines = [header.join(',')];
    for (const u of rows) {
      lines.push([
        csvEscape(u.id),
        csvEscape(u.firstName),
        csvEscape(u.lastName),
        csvEscape(u.email),
        csvEscape(u.phoneNumber),
        csvEscape(String(u.isApproved)),
        csvEscape(u.createdAt ? u.createdAt.toISOString() : ''),
        csvEscape(stageByUser.get(u.id) || ''),
      ].join(','));
    }
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="students.csv"');
    return res.send('\uFEFF' + lines.join('\r\n'));
  } catch (e) {
    console.error('GET /api/settings/export-students.csv:', e.message);
    return res.status(500).json({ success: false, message: e.message });
  }
});

module.exports = router;