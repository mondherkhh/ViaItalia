const express = require('express');
const router = express.Router();
const { PrismaClient } = require('@prisma/client');
const authMiddleware = require('../middlewares/authMiddleware');
const { requireStaff } = require('../middlewares/roleMiddleware');
const folderAccessService = require('../services/folderAccess');
const notificationsService = require('../services/notifications');

const prisma = new PrismaClient();

// Convertit :id en vrai user.id (accepte un userId OU un id de dossier)
async function resolveUserId(rawId) {
  const id = parseInt(rawId, 10);
  if (!id) return null;

  // 1) c'est déjà un user.id ?
  const user = await prisma.user.findUnique({ where: { id } });
  if (user) return user.id;

  // 2) sinon c'est peut-être l'id du dossier (adapte le nom du model / champ)
  try {
    if (prisma.dossier) {
      const dossier = await prisma.dossier.findUnique({ where: { id } });
      if (dossier?.userId) return dossier.userId;
    }
  } catch (e) {
    console.error('resolveUserId dossier lookup error:', e.message);
  }

  return null;
}

// --- Admin endpoints (requireStaff) ---
router.get('/students/:id/folder-access', authMiddleware, requireStaff, async (req, res) => {
  try {
    const userId = await resolveUserId(req.params.id);
    if (!userId) {
      return res.status(404).json({ success: false, message: 'Étudiant introuvable' });
    }

    const folders = await folderAccessService.getAllForStudent(userId);
    res.json({ success: true, data: folders });
  } catch (err) {
    console.error('Error fetching folder access for student:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la récupération', error: err.message });
  }
});

router.put('/students/:id/folder-access/:folder', authMiddleware, requireStaff, async (req, res) => {
  try {
    const { folder } = req.params;
    const allowed = !!req.body.allowed;

    if (!folderAccessService.VALID_FOLDERS.includes(folder)) {
      return res.status(400).json({ success: false, message: 'Dossier invalide' });
    }

    const userId = await resolveUserId(req.params.id);
    if (!userId) {
      return res.status(404).json({ success: false, message: 'Étudiant introuvable' });
    }

    const prev = await folderAccessService.getAccess(userId, folder);
    const prevAllowed = prev ? !!prev.allowed : false;

    await folderAccessService.setAccess(userId, folder, allowed, req.user?.userId || null);

    // Notification uniquement sur un vrai changement : locked -> allowed
    if (!prevAllowed && allowed) {
      try {
        await notificationsService.createNotification({
          userId,
          type: 'folder_access',
          title: 'Accès aux documents',
          message: `Votre conseiller vous a autorisé à ajouter vos documents dans le dossier « ${folder} »`,
          link: '/user-dashboard',
        });
      } catch (notifErr) {
        console.error('Notification folder_access error (non-blocking):', notifErr.message);
      }
    }

    res.json({ success: true, message: `Folder access ${allowed ? 'allowed' : 'blocked'}` });
  } catch (err) {
    console.error('Error updating folder access:', err);
    res.status(500).json({ success: false, message: 'Erreur lors de la mise à jour', error: err.message });
  }
});

module.exports = router;