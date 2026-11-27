const express = require("express");
const router = express.Router();
const authMiddleware = require("../middlewares/authMiddleware");
const { requireStaff } = require("../middlewares/roleMiddleware");
const {
  chooseUniversity,
  createUniversityInfo,
  getAllUniversityInfo,
  getUniversityInfoById,
  getUniversityInfoByUserId,
  updateUniversityInfo,
  deleteUniversityInfo
} = require("../controllers/universityInfoController");

// Apply auth middleware to all routes
router.use(authMiddleware);

// L'étudiant (lui-même) OU le personnel (ADMIN/AGENT) : avant, un AGENT ne pouvait pas ouvrir l'onglet Universities d'un étudiant
const selfOrStaff = (req, res, next) => {
  const target = parseInt(req.params.userId, 10);
  if (req.user && (req.user.role === "ADMIN" || req.user.role === "AGENT" || req.user.userId === target)) return next();
  return res.status(403).json({ success: false, message: "Accès refusé - Vous ne pouvez accéder qu'à vos propres données" });
};

// Ajouter une université pour un étudiant : réservé au personnel (l'étudiant choisit seulement via /:id/choose)
router.post("/", requireStaff, createUniversityInfo);

// L'étudiant choisit son université parmi les candidatures proposées
router.post("/:id/choose", chooseUniversity);

// Get all university info (admin only)
router.get("/", requireStaff, getAllUniversityInfo);

// Get university info by ID
router.get("/:id", getUniversityInfoById);

// Get university info by user ID (owner or admin)
router.get("/user/:userId", selfOrStaff, getUniversityInfoByUserId);

// Modifier une proposition : réservé au personnel
router.put("/:id", requireStaff, updateUniversityInfo);

// Supprimer une proposition : réservé au personnel
router.delete("/:id", requireStaff, deleteUniversityInfo);

module.exports = router;