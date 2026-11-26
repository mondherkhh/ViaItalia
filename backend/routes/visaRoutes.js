const express = require('express');
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const { requireStaff } = require('../middlewares/roleMiddleware');
const { requireSection } = require('../middlewares/requireRole');
const prisma = require('../config/prisma');
const visa = require('../services/visaTracking');
const notificationsService = require('../services/notifications');

const guard = [authMiddleware, requireStaff, requireSection('students')];

const MESSAGES = {
  PREPARING: { title: 'Visa : dossier en préparation', message: 'Votre conseiller prépare votre dossier de visa.' },
  APPOINTMENT: { title: 'Visa : rendez-vous consulaire', message: 'Un rendez-vous consulaire est prévu pour votre visa.' },
  FILED: { title: 'Visa : dossier déposé', message: 'Votre dossier de visa a été déposé au consulat.' },
  ACCEPTED: { title: '🎉 Visa accepté', message: 'Félicitations ! Votre visa a été accepté.' },
  REFUSED: { title: 'Visa : décision du consulat', message: 'Votre demande de visa n\'a pas été acceptée. Votre conseiller vous contactera pour la suite.' }
};

router.get('/dossier/:dossierId', ...guard, async (req, res) => {
  try {
    const dossierId = parseInt(req.params.dossierId, 10);
    if (!Number.isInteger(dossierId)) return res.status(400).json({ success: false, message: 'Dossier invalide' });
    return res.json({ success: true, data: await visa.get(dossierId) });
  } catch (e) { console.error('visa get:', e.message); return res.status(500).json({ success: false, message: 'Erreur de chargement du suivi visa' }); }
});

router.put('/dossier/:dossierId', ...guard, async (req, res) => {
  try {
    const dossierId = parseInt(req.params.dossierId, 10);
    const { step, note, appointmentDate } = req.body || {};
    if (!Number.isInteger(dossierId)) return res.status(400).json({ success: false, message: 'Dossier invalide' });
    if (!visa.STEPS.includes(step)) return res.status(400).json({ success: false, message: 'Étape visa invalide' });
    let appt = null;
    if (appointmentDate) {
      appt = new Date(appointmentDate);
      if (isNaN(appt.getTime())) return res.status(400).json({ success: false, message: 'Date de rendez-vous invalide' });
    }
    if (step === 'APPOINTMENT' && !appt) return res.status(400).json({ success: false, message: 'Indiquez la date du rendez-vous consulaire' });

    const dossier = await prisma.dossier.findUnique({ where: { id: dossierId }, include: { user: { select: { id: true, email: true, firstName: true, lastName: true } } } });
    if (!dossier) return res.status(404).json({ success: false, message: 'Dossier introuvable' });

    const before = (await visa.get(dossierId)).tracking;
    await visa.save({ dossierId, userId: dossier.userId, step, note, appointmentDate: appt });

    // Cohérence avec le statut visa du dossier
    if (step === 'ACCEPTED') await prisma.dossier.update({ where: { id: dossierId }, data: { visaStatus: 'VALIDE' } });
    else if (before && before.step === 'ACCEPTED') await prisma.dossier.update({ where: { id: dossierId }, data: { visaStatus: 'EN_COURS' } });

    // Notifier l'étudiant dans son dashboard (pas d'e-mail). Une erreur ici ne bloque jamais la mise à jour.
    if (!before || before.step !== step) {
      const m = MESSAGES[step];
      let msg = m.message;
      if (step === 'APPOINTMENT' && appt) msg += ' Date : ' + appt.toLocaleDateString('fr-FR') + '.';
      try { await notificationsService.createNotification({ userId: dossier.userId, type: 'VISA', title: m.title, message: msg, link: '/user-dashboard' }); } catch (_) {}
    }
    return res.json({ success: true, data: await visa.get(dossierId) });
  } catch (e) { console.error('visa put:', e.message); return res.status(500).json({ success: false, message: 'Impossible de mettre à jour le suivi visa' }); }
});

module.exports = router;