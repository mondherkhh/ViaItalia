
// Suivi du visa d'un étudiant (un enregistrement par dossier) + historique des changements.
// SQL brut + création automatique des tables : aucune migration Prisma à lancer.
const prisma = require('../config/prisma');

const STEPS = ['PREPARING', 'APPOINTMENT', 'FILED', 'ACCEPTED', 'REFUSED'];

let ready = null;
function ensureTables() {
  if (!ready) {
    ready = (async () => {
      await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS visa_tracking (
        dossierId INT NOT NULL PRIMARY KEY,
        userId INT NOT NULL,
        step VARCHAR(20) NOT NULL,
        note TEXT NULL,
        appointmentDate DATETIME(3) NULL,
        updatedAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX visa_tracking_user_idx (userId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS visa_tracking_log (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        dossierId INT NOT NULL,
        step VARCHAR(20) NOT NULL,
        note TEXT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX visa_log_dossier_idx (dossierId)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

async function get(dossierId) {
  await ensureTables();
  const [row] = await prisma.$queryRaw`SELECT dossierId, userId, step, note, appointmentDate, updatedAt FROM visa_tracking WHERE dossierId = ${dossierId}`;
  const history = await prisma.$queryRaw`SELECT id, step, note, createdAt FROM visa_tracking_log WHERE dossierId = ${dossierId} ORDER BY createdAt DESC, id DESC LIMIT 50`;
  return { tracking: row ? { ...row, dossierId: Number(row.dossierId), userId: Number(row.userId) } : null, history: history.map(h => ({ ...h, id: Number(h.id) })) };
}

async function save({ dossierId, userId, step, note, appointmentDate }) {
  await ensureTables();
  const note2 = note ? String(note).slice(0, 1000) : null;
  await prisma.$executeRaw`INSERT INTO visa_tracking (dossierId, userId, step, note, appointmentDate)
    VALUES (${dossierId}, ${userId}, ${step}, ${note2}, ${appointmentDate})
    ON DUPLICATE KEY UPDATE step = VALUES(step), note = VALUES(note), appointmentDate = VALUES(appointmentDate), updatedAt = CURRENT_TIMESTAMP(3)`;
  await prisma.$executeRaw`INSERT INTO visa_tracking_log (dossierId, step, note) VALUES (${dossierId}, ${step}, ${note2})`;
}

// Ensemble des dossiers ayant un suivi visa démarré (pour calculer l'étape « Visa » dans la liste)
async function dossierIdsWithTracking(ids) {
  if (!ids || !ids.length) return new Set();
  await ensureTables();
  const rows = await prisma.$queryRaw`SELECT dossierId FROM visa_tracking WHERE step <> 'REFUSED'`;
  const wanted = new Set(ids);
  return new Set(rows.map(r => Number(r.dossierId)).filter(id => wanted.has(id)));
}

module.exports = { STEPS, get, save, dossierIdsWithTracking, ensureTables };