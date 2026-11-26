
// Alertes destinées au personnel (admin/agents), déclenchées par les actions des étudiants.
// Utilise du SQL brut + création automatique des tables : aucune migration Prisma à lancer.
const prisma = require('../config/prisma');

let ready = null;
function ensureTables() {
  if (!ready) {
    ready = (async () => {
      await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS staff_alert (
        id INT NOT NULL AUTO_INCREMENT PRIMARY KEY,
        type VARCHAR(40) NOT NULL,
        userId INT NULL,
        title VARCHAR(255) NOT NULL,
        description TEXT NULL,
        createdAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
        INDEX staff_alert_createdAt_idx (createdAt)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
      await prisma.$executeRawUnsafe(`CREATE TABLE IF NOT EXISTS staff_alert_read (
        alertKey VARCHAR(100) NOT NULL PRIMARY KEY,
        readAt DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4`);
    })().catch((e) => { ready = null; throw e; });
  }
  return ready;
}

// Ne lance jamais d'exception : une alerte ratée ne doit pas casser l'action de l'étudiant.
async function createStaffAlert({ type, userId = null, title, description = '' }) {
  try {
    await ensureTables();
    await prisma.$executeRaw`INSERT INTO staff_alert (type, userId, title, description) VALUES (${type}, ${userId}, ${String(title).slice(0, 255)}, ${String(description || '').slice(0, 500)})`;
  } catch (e) { console.error('createStaffAlert error:', e.message); }
}

// Raccourci : récupère le nom de l'étudiant puis crée l'alerte
async function notifyStaff(type, userId, buildText) {
  try {
    const u = userId ? await prisma.user.findUnique({ where: { id: Number(userId) }, select: { firstName: true, lastName: true } }) : null;
    const name = u ? `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Un étudiant' : 'Un étudiant';
    const { title, description } = buildText(name);
    await createStaffAlert({ type, userId, title, description });
  } catch (e) { console.error('notifyStaff error:', e.message); }
}

async function listStored(limit = 100) {
  await ensureTables();
  const rows = await prisma.$queryRaw`SELECT id, type, userId, title, description, createdAt FROM staff_alert ORDER BY createdAt DESC LIMIT ${limit}`;
  return rows.map(r => ({ ...r, id: Number(r.id), userId: r.userId == null ? null : Number(r.userId) }));
}

async function readKeys() {
  await ensureTables();
  const rows = await prisma.$queryRaw`SELECT alertKey FROM staff_alert_read`;
  return new Set(rows.map(r => r.alertKey));
}

async function markRead(keys) {
  await ensureTables();
  for (const k of keys) {
    await prisma.$executeRaw`INSERT IGNORE INTO staff_alert_read (alertKey) VALUES (${String(k).slice(0, 100)})`;
  }
}

module.exports = { createStaffAlert, notifyStaff, listStored, readKeys, markRead, ensureTables };