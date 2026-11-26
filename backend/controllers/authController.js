const prisma = require('../config/prisma');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { isValidEmail, normalizeTunisianMobile, passwordProblems, cleanProfileFields } = require('../utils/validators');

// Champs de profil étudiant exposés au dashboard (admin + étudiant)
const PROFILE_KEYS = ['dob', 'birthPlace', 'nationality', 'gender', 'passportAuthority', 'passportIssued', 'passportExpires', 'completedEducation', 'level', 'specialty', 'languages', 'cities', 'university'];
const profileSelect = Object.fromEntries(PROFILE_KEYS.map(k => [k, true]));
const pickProfile = (user) => Object.fromEntries(PROFILE_KEYS.map(k => [k, user[k] === undefined ? null : user[k]]));

function publicUser(user) {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    role: user.role,
    isAgent: user.role === "AGENT" || (user.isAgent || false),
    officeId: user.officeId || null,
    allowedSections: user.allowedSections ? String(user.allowedSections).split(",").filter(Boolean) : [],
    isApproved: user.role === 'ADMIN' || user.role === 'AGENT' || user.isApproved === true,
    passport: user.passport,
    address: user.address,
    phoneNumber: user.phoneNumber,
    image: user.image,
    createdAt: user.createdAt,
    ...pickProfile(user)
  };
}

function normaliseEmail(value) {
  return String(value || '').trim().toLowerCase();
}

function validEmail(value) {
  return isValidEmail(value);
}

// Retourne un message d'erreur (string) si le mot de passe est faible, sinon null
function passwordError(pwd) {
  const problems = passwordProblems(pwd);
  return problems.length ? 'Mot de passe trop faible : il faut ' + problems.join(', ') + '.' : null;
}

const PHONE_ERROR = 'Numéro invalide : saisissez uniquement un mobile tunisien de 8 chiffres commençant par 2, 4, 5 ou 9 (+216 facultatif).';

async function createUserDossier(user) {
  try {
    const dossier = await prisma.dossier.create({
      data: {
        title: `Dossier de ${user.firstName} ${user.lastName}`,
        status: 'PENDING',
        userId: user.id
      }
    });
    console.log('Dossier créé automatiquement:', dossier.id, 'pour user:', user.id);
  } catch (error) {
    console.error('Erreur création dossier automatique:', error.message);
  }
}

// POST /api/auth/register
const register = async (req, res) => {
  try {
    const firstName = String(req.body?.firstName || '').trim();
    const lastName = String(req.body?.lastName || '').trim();
    const email = normaliseEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const passport = String(req.body?.passport || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneNumber = String(req.body?.phoneNumber || '').trim();
    const image = req.body?.image || null;

    const inviteToken = req.body?.inviteToken ? String(req.body.inviteToken).trim() : null;

    if (!firstName || !lastName || !email || !password || !passport || !address || !phoneNumber) {
      return res.status(400).json({ success: false, message: 'Tous les champs obligatoires doivent être remplis.' });
    }
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
    const pwdErr = passwordError(password);
    if (pwdErr) return res.status(400).json({ success: false, message: pwdErr });
    const phoneClean = normalizeTunisianMobile(phoneNumber);
    if (!phoneClean) return res.status(400).json({ success: false, message: PHONE_ERROR });
    const profile = cleanProfileFields(req.body);
    if (profile.error) return res.status(400).json({ success: false, message: profile.error });

    const existingUser = await prisma.user.findUnique({ where: { email } });
    if (existingUser) return res.status(409).json({ success: false, message: 'Un utilisateur avec cette adresse email existe déjà.' });

    // Optional invite: validate before creating the account
    let invite = null;
    if (inviteToken) {
      invite = await prisma.studentInvite.findUnique({ where: { token: inviteToken } });
      if (!invite) return res.status(400).json({ success: false, message: 'Invitation invalide.' });
      if (invite.usedAt) return res.status(400).json({ success: false, message: 'Invitation déjà utilisée.' });
      if (new Date(invite.expiresAt) < new Date()) return res.status(400).json({ success: false, message: 'Invitation expirée.' });
      if (invite.email && invite.email.toLowerCase() !== email) {
        return res.status(400).json({ success: false, message: `Cette invitation est réservée à l’adresse ${invite.email}.` });
      }
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: { firstName, lastName, email, password: hashedPassword, passport, address, phoneNumber: phoneClean, image, role: 'USER', isApproved: false, ...profile.data }
    });

    await createUserDossier(user);

    if (invite) {
      await prisma.studentInvite.update({
        where: { id: invite.id },
        data: { usedAt: new Date(), userId: user.id }
      });
    }
    return res.status(201).json({
      success: true,
      message: 'Compte créé. Remplissez le formulaire puis attendez la validation de l’administrateur.',
      user: publicUser(user),
      userId: user.id,
      // Jeton à usage unique-métier : sert UNIQUEMENT à rattacher le formulaire « Study in Italy » à ce compte.
      // Clé distincte du JWT de connexion : il ne donne accès à aucune route de l'API.
      studyFormToken: process.env.JWT_SECRET ? jwt.sign({ userId: user.id, purpose: 'studyform' }, process.env.JWT_SECRET + ':studyform', { expiresIn: '3h' }) : undefined
    });
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la création du compte.' });
  }
};

// POST /api/auth/login
const login = async (req, res) => {
  try {
    const email = normaliseEmail(req.body?.email);
    const password = String(req.body?.password || '');
    if (!email || !password) return res.status(400).json({ success: false, message: 'Email et mot de passe sont obligatoires.' });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Adresse email invalide.' });

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.status(401).json({ success: false, message: 'Email ou mot de passe incorrect.' });

    if (user.role === 'USER' && user.isApproved !== true) {
      return res.status(403).json({
        success: false,
        code: 'ACCOUNT_PENDING_APPROVAL',
        message: 'Votre compte est en attente de validation par l’administrateur. Remplissez le formulaire de demande puis attendez l’activation de votre accès.'
      });
    }

    if (!process.env.JWT_SECRET) return res.status(500).json({ success: false, message: 'Configuration serveur incomplète.' });

    const token = jwt.sign({ userId: user.id, role: user.role, isAgent: user.role === "AGENT" || (user.isAgent || false), officeId: user.officeId || null, allowedSections: user.allowedSections ? String(user.allowedSections).split(",").filter(Boolean) : [] }, process.env.JWT_SECRET, { expiresIn: '1d' });
    return res.status(200).json({ success: true, token, user: publicUser(user), userId: user.id, role: user.role });
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ success: false, message: 'Erreur interne lors de la connexion.' });
  }
};

// GET /api/auth/users
// Étape du parcours : logique partagée avec le dashboard étudiant (services/journeyStage.js)
const { computeJourneyStage } = require('../services/journeyStage');

// Étapes atteintes (cumulatif) : un étudiant en Visa a aussi atteint Onboarded, Documents, Applications...
function computeReachedStages({ isApproved, docCount, universityInfos, stage }) {
  const infos = universityInfos || [];
  const reached = [];
  if (!isApproved) reached.push('Invited');
  if (isApproved) reached.push('Onboarded');
  if (isApproved && docCount > 0) reached.push('Documents');
  if (infos.length > 0) reached.push('Applications');
  if (infos.some(i => i.status === 'ACCEPTED')) reached.push('Acceptance');
  if (infos.some(i => i.isFinalChoice) || stage === 'Choice locked' || stage === 'Visa') reached.push('Choice locked');
  if (stage === 'Visa') reached.push('Visa');
  return reached;
}

const getAllUsers = async (req, res) => {
  try {
    const users = await prisma.user.findMany({
      where: { role: "USER" },
      select: {
        id: true, firstName: true, lastName: true, email: true, role: true, isApproved: true, officeId: true, createdAt: true, phoneNumber: true, passport: true, address: true, ...profileSelect,
        dossiers: { orderBy: { createdAt: 'desc' }, take: 1, select: { id: true, createdAt: true, status: true, inscriptionStatus: true, visaStatus: true } },
        universityInfos: { select: { status: true, isFinalChoice: true, specialty: true, level: true, language: true, createdAt: true } }
      },
      orderBy: { createdAt: 'desc' }
    });

    // Nombre de documents soumis par dossier
    const dossierIds = users.map(u => u.dossiers[0] && u.dossiers[0].id).filter(Boolean);
    const counts = dossierIds.length
      ? await prisma.document.groupBy({ by: ['dossierId'], where: { dossierId: { in: dossierIds }, uploaderRole: 'USER' }, _count: { _all: true } })
      : [];
    const countByDossier = Object.fromEntries(counts.map(c => [c.dossierId, c._count._all]));
    let folderProgressBy = {};
    try { folderProgressBy = await require('../services/folderProgress').getFolderProgressByDossiers(dossierIds); } catch (e) { console.error('folder progress:', e.message); }
    // Dernière activité réelle de chaque étudiant (message, document, paiement, candidature, tâche, dossier)
    const userIds = users.map(u => u.id);
    const lastBy = { msg: {}, pay: {}, task: {}, doc: {} };
    try {
      if (userIds.length) {
        const [m, pa, t, dc] = await Promise.all([
          prisma.message.groupBy({ by: ['userId'], where: { userId: { in: userIds }, sender: 'USER' }, _max: { createdAt: true } }),
          prisma.payment.groupBy({ by: ['userId'], where: { userId: { in: userIds } }, _max: { createdAt: true } }),
          prisma.studentTask.groupBy({ by: ['userId'], where: { userId: { in: userIds } }, _max: { createdAt: true } }),
          dossierIds.length ? prisma.document.groupBy({ by: ['dossierId'], where: { dossierId: { in: dossierIds }, uploaderRole: 'USER' }, _max: { createdAt: true } }) : Promise.resolve([])
        ]);
        m.forEach(r => { lastBy.msg[r.userId] = r._max.createdAt; });
        pa.forEach(r => { lastBy.pay[r.userId] = r._max.createdAt; });
        t.forEach(r => { lastBy.task[r.userId] = r._max.createdAt; });
        dc.forEach(r => { lastBy.doc[r.dossierId] = r._max.createdAt; });
      }
    } catch (e) { console.error('last activity:', e.message); }
    // Réglages de l'agence (Settings > Workflow defaults)
    let forgottenAfterDays = 21, visaAtChoiceLock = true;
    try {
      const rows = await prisma.agencySetting.findMany({ where: { settingKey: { in: ['forgottenAfterDays', 'visaStartsAtChoiceLock'] } } });
      for (const r of rows) {
        if (r.settingKey === 'forgottenAfterDays' && [7, 14, 21, 30].includes(parseInt(r.settingValue, 10))) forgottenAfterDays = parseInt(r.settingValue, 10);
        if (r.settingKey === 'visaStartsAtChoiceLock') visaAtChoiceLock = String(r.settingValue).toLowerCase() !== 'false';
      }
    } catch (e) { console.error('settings read:', e.message); }
    let visaSet = new Set();
    try { visaSet = await require('../services/visaTracking').dossierIdsWithTracking(dossierIds); } catch (e) { console.error('visa stage:', e.message); }

    const data = users.map(({ dossiers, universityInfos, ...u }) => {
      const dossier = dossiers[0] || null;
      const docCount = dossier ? (countByDossier[dossier.id] || 0) : 0;
      const stage = computeJourneyStage({ isApproved: u.isApproved === true, dossier, docCount, universityInfos, visaStarted: !!(dossier && visaSet.has(dossier.id)), visaAtChoiceLock });
      const reached = computeReachedStages({ isApproved: u.isApproved === true, docCount, universityInfos, stage });
      const final = universityInfos.find(i => i.isFinalChoice) || universityInfos[0] || null;
      // « Oublié » = l'ÉTUDIANT ne donne plus de nouvelles : on ne compte que ses propres actions
      // (compte, dossier, messages envoyés, documents déposés). Les actions de l'agence (paiements saisis,
      // tâches, candidatures ajoutées) apparaissent dans le détail mais ne comptent pas.
      const studentSources = [
        ['compte', u.createdAt], ['dossier', dossier && dossier.createdAt],
        ['message', lastBy.msg[u.id]], ['document', dossier && lastBy.doc[dossier.id]]
      ];
      const agencySources = [
        ['paiement', lastBy.pay[u.id]], ['tâche', lastBy.task[u.id]], ...universityInfos.map(i => ['candidature', i.createdAt])
      ];
      const toMs = (arr) => arr.filter(x => x[1]).map(x => [x[0], new Date(x[1]).getTime()]);
      const sources = toMs(studentSources);
      const allSources = [...sources, ...toMs(agencySources)];
      const best = sources.length ? sources.reduce((a, b) => (b[1] > a[1] ? b : a)) : null;
      // Détail par source (en jours) pour comprendre le calcul — visible dans le tableau de bord
      const activity = {};
      for (const [name, t] of allSources) {
        const d = Math.max(0, Math.floor((Date.now() - t) / 864e5));
        if (activity[name] === undefined || d < activity[name]) activity[name] = d;
      }
      const lastActivityAt = best ? new Date(best[1]).toISOString() : null;
      const lastActivitySource = best ? best[0] : null;
      const idleDays = lastActivityAt ? Math.max(0, Math.floor((Date.now() - new Date(lastActivityAt).getTime()) / 864e5)) : 0;
      // « Oublié » = inactif depuis plus de N jours (réglage Settings) et compte approuvé
      const isForgotten = u.isApproved === true && idleDays > forgottenAfterDays;
      const folderProgress = (dossier && folderProgressBy[dossier.id]) ? { done: folderProgressBy[dossier.id].done, total: folderProgressBy[dossier.id].total } : { done: 0, total: 5 };
      return { ...u, dossier, stage, reached, docCount, folderProgress, universityInfo: final, lastActivityAt, lastActivitySource, activity, idleDays, isForgotten };
    });
    return res.status(200).json({ success: true, data, count: data.length });
  } catch (error) {
    console.error('Get users error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la récupération des utilisateurs.' });
  }
};

// PATCH /api/auth/users/:id/access — ADMIN uniquement
const updateUserAccess = async (req, res) => {
  try {
    if (req.user?.role !== "ADMIN") return res.status(403).json({ success: false, message: "Accès réservé au propriétaire." });
    const id = Number.parseInt(req.params.id, 10);
    const isApproved = req.body?.isApproved === true;
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'ID utilisateur invalide.' });

    const targetUser = await prisma.user.findUnique({ where: { id } });
    if (!targetUser) return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    if (targetUser.role === 'ADMIN') return res.status(400).json({ success: false, message: 'Le compte administrateur ne nécessite pas cette validation.' });

    const updatedUser = await prisma.user.update({ where: { id }, data: { isApproved } });
    return res.status(200).json({
      success: true,
      message: isApproved ? 'Accès dashboard accordé.' : 'Accès dashboard retiré.',
      user: publicUser(updatedUser)
    });
  } catch (error) {
    console.error('Update user access error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la mise à jour de l’accès.' });
  }
};

// DELETE /api/auth/users/:id
const deleteUser = async (req, res) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'ID utilisateur invalide.' });
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    await prisma.user.delete({ where: { id } });
    return res.status(200).json({ success: true, message: 'Utilisateur et données associées supprimés avec succès.' });
  } catch (error) {
    console.error('Delete user error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la suppression de l’utilisateur.' });
  }
};

// POST /api/auth/users — ADMIN uniquement
const createUser = async (req, res) => {
  try {
    if (req.user?.role !== 'ADMIN') return res.status(403).json({ success: false, message: 'Accès refusé. Seul un administrateur peut créer des utilisateurs.' });
    const firstName = String(req.body?.firstName || '').trim();
    const lastName = String(req.body?.lastName || '').trim();
    const email = normaliseEmail(req.body?.email);
    const password = String(req.body?.password || '');
    const passport = String(req.body?.passport || '').trim();
    const address = String(req.body?.address || '').trim();
    const phoneNumber = String(req.body?.phoneNumber || '').trim();
    const image = req.body?.image || null;
    const role = req.body?.role === 'ADMIN' ? 'ADMIN' : (req.body?.role === 'AGENT' ? 'AGENT' : 'USER');

    if (!firstName || !lastName || !email || !password || !passport || !address || !phoneNumber) return res.status(400).json({ success: false, message: 'Tous les champs obligatoires doivent être remplis.' });
    if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
    const pwdErr = passwordError(password);
    if (pwdErr) return res.status(400).json({ success: false, message: pwdErr });
    const phoneClean = normalizeTunisianMobile(phoneNumber);
    if (!phoneClean) return res.status(400).json({ success: false, message: PHONE_ERROR });
    if (await prisma.user.findUnique({ where: { email } })) return res.status(409).json({ success: false, message: 'Un utilisateur avec cette adresse email existe déjà.' });

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({ data: { firstName, lastName, email, password: hashedPassword, passport, address, phoneNumber: phoneClean, image, role, isApproved: role === 'ADMIN' } });
    await createUserDossier(user);
    return res.status(201).json({ success: true, message: 'Utilisateur créé avec succès.', user: publicUser(user), userId: user.id });
  } catch (error) {
    console.error('Create user error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la création de l’utilisateur.' });
  }
};

// GET /api/auth/users/search?query=...
const searchUsers = async (req, res) => {
  try {
    const query = String(req.query?.query || '').trim();
    if (!query) return res.status(400).json({ success: false, message: 'Veuillez fournir un terme de recherche.' });
    const users = await prisma.user.findMany({
      where: {
        role: "USER",
        OR: [{ firstName: { contains: query } }, { lastName: { contains: query } }, { email: { contains: query } }]
      },
      select: { id: true, firstName: true, lastName: true, email: true, role: true, isApproved: true, officeId: true, createdAt: true },
      orderBy: { createdAt: 'desc' }
    });
    return res.status(200).json({ success: true, data: users, count: users.length });
  } catch (error) {
    console.error('Search users error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la recherche des utilisateurs.' });
  }
};

// PUT /api/auth/profile
const updateUser = async (req, res) => {
  try {
    const userId = req.user?.userId;
    if (!userId) return res.status(401).json({ success: false, message: 'Non authentifié.' });
    const currentUser = await prisma.user.findUnique({ where: { id: userId } });
    if (!currentUser) return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    const email = req.body?.email !== undefined ? normaliseEmail(req.body.email) : undefined;
    if (email && email !== currentUser.email) {
      if (!validEmail(email)) return res.status(400).json({ success: false, message: 'Adresse email invalide.' });
      if (await prisma.user.findUnique({ where: { email } })) return res.status(409).json({ success: false, message: 'Email déjà utilisé.' });
    }
    let phoneClean;
    if (req.body?.phoneNumber !== undefined) {
      phoneClean = normalizeTunisianMobile(req.body.phoneNumber);
      if (!phoneClean) return res.status(400).json({ success: false, message: PHONE_ERROR });
    }
    const updatedUser = await prisma.user.update({
      where: { id: userId },
      data: {
        ...(req.body?.firstName !== undefined && { firstName: String(req.body.firstName).trim() }),
        ...(req.body?.lastName !== undefined && { lastName: String(req.body.lastName).trim() }),
        ...(email !== undefined && { email }),
        ...(req.body?.passport !== undefined && { passport: String(req.body.passport).trim() }),
        ...(req.body?.address !== undefined && { address: String(req.body.address).trim() }),
        ...(phoneClean !== undefined && { phoneNumber: phoneClean }),
        ...(req.body?.image !== undefined && { image: req.body.image || null })
      }
    });
    return res.status(200).json({ success: true, message: 'Profil mis à jour avec succès.', user: publicUser(updatedUser) });
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la mise à jour du profil.' });
  }
};

// PUT /api/auth/change-password
const changePassword = async (req, res) => {
  try {
    const userId = req.user?.userId;
    const currentPassword = String(req.body?.currentPassword || '');
    const newPassword = String(req.body?.newPassword || '');
    if (!userId) return res.status(401).json({ success: false, message: 'Non authentifié.' });
    if (!currentPassword || !newPassword) return res.status(400).json({ success: false, message: 'Les deux mots de passe sont obligatoires.' });
    const pwdErr = passwordError(newPassword);
    if (pwdErr) return res.status(400).json({ success: false, message: pwdErr });
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ success: false, message: 'Utilisateur non trouvé.' });
    if (!await bcrypt.compare(currentPassword, user.password)) return res.status(400).json({ success: false, message: 'Le mot de passe actuel est incorrect.' });
    const password = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id: userId }, data: { password } });
    return res.status(200).json({ success: true, message: 'Mot de passe modifié avec succès.' });
  } catch (error) {
    console.error('Change password error:', error);
    return res.status(500).json({ success: false, message: 'Erreur lors de la modification du mot de passe.' });
  }
};

const getMe = async (req, res) => {
  try {
    const userId = req.user?.userId || req.user?.id;
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return res.status(404).json({ success: false, message: "Non trouvé" });
    res.json({ success: true, data: publicUser(user) });
  } catch (e) {
    res.status(500).json({ success: false, message: "Erreur" });
  }
};

module.exports = { register, login, getAllUsers, updateUserAccess, deleteUser, createUser, searchUsers, updateUser, changePassword, getMe };