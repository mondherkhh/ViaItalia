const prisma = require("../config/prisma");

const STATUSES = ["AWAITING_PAYMENT", "APPLIED", "ACCEPTED", "REJECTED"];
// Personnel = propriétaire (ADMIN) ou agent (AGENT)
const isStaff = (req) => !!req.user && (req.user.role === "ADMIN" || req.user.role === "AGENT");
const userSelect = { id: true, firstName: true, lastName: true, email: true };

// Create university info
const createUniversityInfo = async (req, res) => {
  try {
    console.log('=== CREATE UNIVERSITY INFO DEBUG ===');
    console.log('Request body:', req.body);
    
    const { university, specialty, level, city, language, status } = req.body;

    // Ownership: le personnel (ADMIN/AGENT) crée pour un étudiant ; un étudiant ne peut créer que pour lui-même.
    const userId = isStaff(req) ? req.body.userId : req.user.userId;

    // Validate required fields
    if (!university || !specialty || !level || !userId) {
      console.log('Missing required fields:', { university, specialty, level, userId });
      return res.status(400).json({
        success: false,
        message: 'Champs requis manquants: university, specialty, level, userId',
        error: 'Validation failed'
      });
    }

    // Validate userId is a number
    const parsedUserId = parseInt(userId);
    if (isNaN(parsedUserId)) {
      console.log('Invalid userId format:', userId);
      return res.status(400).json({
        success: false,
        message: 'ID utilisateur invalide',
        error: 'Invalid userId format'
      });
    }

    // Check if user exists
    const existingUser = await prisma.user.findUnique({
      where: { id: parsedUserId },
      select: { id: true, firstName: true, lastName: true, email: true }
    });

    if (!existingUser) {
      console.log('User not found with ID:', parsedUserId);
      return res.status(404).json({
        success: false,
        message: 'Utilisateur non trouvé',
        error: 'User does not exist'
      });
    }

    console.log('Found user:', existingUser);

    const universityInfoData = {
      university,
      specialty,
      level,
      userId: parsedUserId
    };
    // Champs réservés au personnel : ville, langue, statut (avant, ils étaient ignorés)
    if (isStaff(req)) {
      if (city) universityInfoData.city = String(city).trim();
      if (language) universityInfoData.language = String(language).trim();
      const st = status ? String(status) : "APPLIED";
      if (!STATUSES.includes(st)) {
        return res.status(400).json({ success: false, message: 'Statut invalide', error: 'Invalid status' });
      }
      universityInfoData.status = st;
      if (st === "APPLIED") universityInfoData.appliedAt = new Date();
      if (st === "ACCEPTED" || st === "REJECTED") universityInfoData.decidedAt = new Date();
    }
    
    console.log('University info data to create:', universityInfoData);

    const universityInfo = await prisma.universityInfo.create({
      data: universityInfoData,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });
    if (!isStaff(req)) {
      require('../services/staffAlerts').notifyStaff('university', parsedUserId, (name) => ({ title: `${name} a ajouté une candidature`, description: `${university} — ${specialty} (${level})` }));
    }

    console.log('University info created successfully:', universityInfo);

    // « Envoyé » à l'étudiant : notification dans son espace quand l'équipe lui ajoute une candidature
    if (isStaff(req) && parsedUserId !== req.user.userId) {
      const where = universityInfo.city ? ` (${universityInfo.city})` : '';
      const content = `Nouvelle université proposée : ${universityInfo.university}${where} - ${universityInfo.specialty}. Ouvrez la section Universités pour faire votre choix.`.slice(0, 190);
      prisma.notification.create({ data: { userId: parsedUserId, content } }).catch((e) => console.error('notification université:', e.message));
    }

    res.status(201).json({
      success: true,
      data: universityInfo
    });
  } catch (error) {
    console.error('=== CREATE UNIVERSITY INFO ERROR ===');
    console.error('Error details:', error);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la création des informations universitaires',
      error: error.message
    });
  }
};

// Get all university info
const getAllUniversityInfo = async (req, res) => {
  try {
    const universityInfoList = await prisma.universityInfo.findMany({
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.status(200).json({
      success: true,
      data: universityInfoList
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des informations universitaires',
      error: error.message
    });
  }
};

// Get university info by ID
const getUniversityInfoById = async (req, res) => {
  try {
    const { id } = req.params;

    const universityInfo = await prisma.universityInfo.findUnique({
      where: {
        id: parseInt(id)
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      }
    });

    if (!universityInfo) {
      return res.status(404).json({
        success: false,
        message: 'Informations universitaires non trouvées'
      });
    }

    // Ownership: a non-admin user can only read their own info.
    if (req.user.role !== 'ADMIN' && universityInfo.userId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé - Ces informations ne vous appartiennent pas'
      });
    }

    res.status(200).json({
      success: true,
      data: universityInfo
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des informations universitaires',
      error: error.message
    });
  }
};

// Get university info by user ID
const getUniversityInfoByUserId = async (req, res) => {
  try {
    const { userId } = req.params;

    const universityInfoList = await prisma.universityInfo.findMany({
      where: {
        userId: parseInt(userId)
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true
          }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    });

    res.status(200).json({
      success: true,
      data: universityInfoList
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la récupération des informations universitaires',
      error: error.message
    });
  }
};

// Update university info
const updateUniversityInfo = async (req, res) => {
  try {
    const { id } = req.params;
    const { university, specialty, level, city, language, status, isFinalChoice, offerDocumentId } = req.body;

    // Ownership: a non-admin user can only update their own info.
    const existing = await prisma.universityInfo.findUnique({
      where: { id: parseInt(id) }
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Informations universitaires non trouvées'
      });
    }
    if (!isStaff(req) && existing.userId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé - Ces informations ne vous appartiennent pas'
      });
    }

    const universityInfoData = {};
    if (university !== undefined) universityInfoData.university = university;
    if (specialty !== undefined) universityInfoData.specialty = specialty;
    if (level !== undefined) universityInfoData.level = level;

    // Réservé au personnel : ville, langue, statut, choix final (avant, ils étaient ignorés, donc Accepted/Rejected ne s'enregistraient pas)
    let makeFinal = false;
    if (isStaff(req)) {
      if (city !== undefined) universityInfoData.city = String(city || '').trim() || null;
      if (language !== undefined) universityInfoData.language = String(language || '').trim() || null;
      if (status !== undefined) {
        if (!STATUSES.includes(status)) {
          return res.status(400).json({ success: false, message: 'Statut invalide' });
        }
        universityInfoData.status = status;
        if (status === 'APPLIED' && !existing.appliedAt) universityInfoData.appliedAt = new Date();
        if (status === 'ACCEPTED' || status === 'REJECTED') universityInfoData.decidedAt = new Date();
      }
      if (isFinalChoice === true) { makeFinal = true; universityInfoData.isFinalChoice = true; }
      else if (isFinalChoice === false) universityInfoData.isFinalChoice = false;

      // Lettre de pré-inscription : le document doit appartenir au dossier de cet étudiant
      if (offerDocumentId !== undefined) {
        if (offerDocumentId === null) {
          universityInfoData.offerDocumentId = null;
        } else {
          const docId = parseInt(offerDocumentId, 10);
          const doc = Number.isInteger(docId) ? await prisma.document.findUnique({ where: { id: docId } }) : null;
          const dossier = doc ? await prisma.dossier.findUnique({ where: { id: doc.dossierId } }) : null;
          if (!doc || !dossier || dossier.userId !== existing.userId) {
            return res.status(400).json({ success: false, message: 'Document invalide pour cet étudiant' });
          }
          universityInfoData.offerDocumentId = docId;
        }
      }
    }

    const include = { user: { select: userSelect } };
    let universityInfo;
    if (makeFinal) {
      // un seul choix final par étudiant
      const result = await prisma.$transaction([
        prisma.universityInfo.updateMany({ where: { userId: existing.userId, id: { not: existing.id } }, data: { isFinalChoice: false } }),
        prisma.universityInfo.update({ where: { id: existing.id }, data: universityInfoData, include })
      ]);
      universityInfo = result[1];
    } else {
      universityInfo = await prisma.universityInfo.update({ where: { id: existing.id }, data: universityInfoData, include });
    }

    res.status(200).json({
      success: true,
      data: universityInfo
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la mise à jour des informations universitaires',
      error: error.message
    });
  }
};

// Delete university info
const deleteUniversityInfo = async (req, res) => {
  try {
    const { id } = req.params;

    // Ownership: a non-admin user can only delete their own info.
    const existing = await prisma.universityInfo.findUnique({
      where: { id: parseInt(id) }
    });
    if (!existing) {
      return res.status(404).json({
        success: false,
        message: 'Informations universitaires non trouvées'
      });
    }
    if (!isStaff(req) && existing.userId !== req.user.userId) {
      return res.status(403).json({
        success: false,
        message: 'Accès refusé - Ces informations ne vous appartiennent pas'
      });
    }

    await prisma.universityInfo.delete({
      where: {
        id: parseInt(id)
      }
    });

    res.status(200).json({
      success: true,
      message: 'Informations universitaires supprimées avec succès'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Erreur lors de la suppression des informations universitaires',
      error: error.message
    });
  }
};

// POST /api/university-info/:id/choose — l'étudiant choisit, parmi les candidatures proposées, SON université
const chooseUniversity = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    if (!Number.isInteger(id)) return res.status(400).json({ success: false, message: 'ID invalide' });
    const existing = await prisma.universityInfo.findUnique({ where: { id } });
    if (!existing) return res.status(404).json({ success: false, message: 'Informations universitaires non trouvées' });
    if (existing.userId !== req.user.userId) {
      return res.status(403).json({ success: false, message: 'Accès refusé - Cette université ne vous appartient pas' });
    }
    if (existing.status === 'REJECTED') {
      return res.status(400).json({ success: false, message: 'Cette candidature a été refusée : vous ne pouvez pas la choisir.' });
    }
    await prisma.$transaction([
      prisma.universityInfo.updateMany({ where: { userId: existing.userId, id: { not: id } }, data: { isFinalChoice: false } }),
      prisma.universityInfo.update({ where: { id }, data: { isFinalChoice: true } })
    ]);
    const list = await prisma.universityInfo.findMany({ where: { userId: existing.userId }, orderBy: { createdAt: 'desc' } });
    require('../services/staffAlerts').notifyStaff('acceptance', existing.userId, (name) => ({ title: `${name} a confirmé son choix d'université`, description: `${existing.university} — ${existing.specialty} (${existing.level})` }));
    res.status(200).json({ success: true, data: list });
  } catch (error) {
    res.status(500).json({ success: false, message: "Erreur lors de l'enregistrement de votre choix", error: error.message });
  }
};

module.exports = {
  chooseUniversity,
  createUniversityInfo,
  getAllUniversityInfo,
  getUniversityInfoById,
  getUniversityInfoByUserId,
  updateUniversityInfo,
  deleteUniversityInfo
};