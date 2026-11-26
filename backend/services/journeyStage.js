const prisma = require('../config/prisma');

// Étape du parcours d'un étudiant (la plus avancée l'emporte) :
// Invited -> Onboarded -> Documents -> Applications -> Acceptance -> Choice locked -> Visa
// Source UNIQUE utilisée par l'admin (/auth/users) ET par le dashboard étudiant (/student/dashboard).
function computeJourneyStage({ isApproved, dossier, docCount, universityInfos, visaStarted, visaAtChoiceLock }) {
  if (!isApproved) return 'Invited';
  const infos = universityInfos || [];
  const hasFinal = infos.some(i => i.isFinalChoice) || (dossier && dossier.status === 'VALIDATED');
  // Suivi de visa lancé par l'agence (dépôt, rendez-vous, visa accepté...) ou visa validé : l'étudiant est en étape Visa,
  // même si le choix final n'a pas été verrouillé.
  if (visaStarted || (dossier && dossier.visaStatus === 'VALIDE')) return 'Visa';
  // Réglage « Visa stage starts at choice lock » : verrouiller le choix final envoie directement le dossier à Visa
  if (hasFinal && visaAtChoiceLock) return 'Visa';
  if (hasFinal) return 'Choice locked';
  if (infos.some(i => i.status === 'ACCEPTED')) return 'Acceptance';
  if (infos.length > 0) return 'Applications';
  if (docCount > 0) return 'Documents';
  return 'Onboarded';
}

// Calcule l'étape d'un étudiant donné avec exactement les mêmes données que la liste admin.
async function getUserJourneyStage(userId, opts = {}) {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { isApproved: true } });
  if (!user) return 'Invited';
  const dossier = await prisma.dossier.findFirst({
    where: { userId }, orderBy: { createdAt: 'desc' },
    select: { id: true, status: true, visaStatus: true }
  });
  const universityInfos = await prisma.universityInfo.findMany({
    where: { userId }, select: { status: true, isFinalChoice: true }
  });
  const docCount = dossier
    ? await prisma.document.count({ where: { dossierId: dossier.id, uploaderRole: 'USER' } })
    : 0;

  let visaAtChoiceLock = true;
  try {
    const row = await prisma.agencySetting.findUnique({ where: { settingKey: 'visaStartsAtChoiceLock' } });
    if (row) visaAtChoiceLock = String(row.settingValue).toLowerCase() !== 'false';
  } catch (e) { console.error('journeyStage settings:', e.message); }

  let visaStarted = false;
  try {
    if (dossier) {
      const set = await require('./visaTracking').dossierIdsWithTracking([dossier.id]);
      visaStarted = set.has(dossier.id);
    }
  } catch (e) { console.error('journeyStage visa:', e.message); }

  const input = { isApproved: user.isApproved === true, dossier, docCount, universityInfos, visaStarted, visaAtChoiceLock };
  const stage = computeJourneyStage(input);
  if (opts.debug) {
    return { stage, debug: {
      isApproved: input.isApproved, dossierId: dossier && dossier.id, dossierStatus: dossier && dossier.status, visaStatus: dossier && dossier.visaStatus,
      docCount, applications: universityInfos.length, finalChoice: universityInfos.some(i => i.isFinalChoice),
      accepted: universityInfos.some(i => i.status === 'ACCEPTED'), visaStarted, visaAtChoiceLock
    } };
  }
  return stage;
}

module.exports = { computeJourneyStage, getUserJourneyStage };