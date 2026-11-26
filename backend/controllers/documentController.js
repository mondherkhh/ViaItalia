const { PrismaClient } = require("@prisma/client");
const prisma = new PrismaClient();
const fs = require("fs");
const path = require("path");

const UPLOAD_DIR = path.join(__dirname, "../uploads/documents");
function resolveStoredFile(storedPath) {
  if (!storedPath) return null;
  const basenameVal = path.basename(storedPath);
  if (basenameVal.includes("..")) return null;
  const docsPath = path.resolve(UPLOAD_DIR, basenameVal);
  const legacyPath = path.resolve(path.join(__dirname, "../uploads"), basenameVal);
  const uploadsDir = path.resolve(__dirname, "../uploads");
  const docDir = path.resolve(__dirname, "../uploads/documents");
  const inside = (p) => (p === uploadsDir || p === docDir || p.startsWith(uploadsDir + path.sep) || p.startsWith(docDir + path.sep));
  for (const p of [docsPath, legacyPath]) {
    if (inside(p) && fs.existsSync(p)) return p;
  }
  return null;
}

if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

// ── Visibilité des documents côté étudiant ──
// Un étudiant voit : (1) les documents qu'il a envoyés (submittedAt), (2) les documents déposés par l'agence
// dans un dossier auquel l'agence lui a donné accès (« Envoi autorisé »), qu'il peut télécharger.
const folderAccessService = require("../services/folderAccess");
const { folderOf: folderNameOf } = require("../services/folderProgress");
async function getAllowedFolders(userId) {
  try {
    const rows = await folderAccessService.getAllForStudent(userId);
    return (rows || []).filter((a) => !!Number(a.allowed)).map((a) => a.folder);
  } catch (e) { console.error("allowed folders:", e.message); return []; }
}
function isVisibleToStudent(doc, userId, allowedFolders) {
  if (doc.submittedAt != null) return true;
  if (doc.uploaderId === userId) return true;            // son propre dépôt
  if (doc.uploaderRole === "USER") return false;         // brouillon d'un autre étudiant : jamais
  const f = folderNameOf(doc.category);                  // déposé par l'agence : visible si le dossier est ouvert
  return !!f && allowedFolders.includes(f);
}

exports.getStudentDocuments = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: { orderBy: { createdAt: "desc" }, take: 1 } } });
    const dossierId = user?.dossiers?.[0]?.id || null;
    if (!dossierId) return res.json({ success: true, data: [] });
    const allowedFolders = await getAllowedFolders(req.user.userId);
    const allDocs = await prisma.document.findMany({ where: { dossierId }, orderBy: { createdAt: "desc" } });
    const docs = (allDocs || []).filter((d) => isVisibleToStudent(d, req.user.userId, allowedFolders));
    const data = (docs || []).map((d) => ({
      fromAgency: d.uploaderRole !== "USER" && d.uploaderId !== req.user.userId,
      submitted: d.submittedAt != null,
      id: d.id, title: d.name || d.fileName || "—", fileName: d.fileName,
      category: d.category, type: d.mimeType ? d.mimeType.split("/").pop().toUpperCase() : (path.extname(d.fileName || "").replace(".", "").toUpperCase() || "PDF"),
      extension: path.extname(d.fileName || "").replace(".", "").toLowerCase(),
      status: d.status, createdAt: d.createdAt, uploadedAt: d.createdAt,
      size: d.size || 0, translated: d.isTranslation || false,
      url: "/api/student/documents/" + d.id + "/download"
    }));
    res.json({ success: true, data });
  } catch (e) { console.error("student doc error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

exports.uploadStudentDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: "Aucun fichier" });
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: { orderBy: { createdAt: "desc" }, take: 1 } } });
    let dossierId = user?.dossiers?.[0]?.id;
    if (!dossierId) {
      const fullName = ((user.firstName || "") + " " + (user.lastName || "")).trim() || "étudiant";
      const created = await prisma.dossier.create({
        data: {
          userId: req.user.userId,
          title: "Dossier " + fullName,
          status: "PENDING",
          traductionStatus: "EN_COURS",
          inscriptionStatus: "EN_COURS",
          visaStatus: "EN_COURS",
        }
      });
      dossierId = created.id;
    }
    const file = req.file;
    const allowedExt = [".pdf", ".jpg", ".jpeg", ".png"];
    const allowedMime = ["application/pdf", "image/jpeg", "image/png"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (!allowedExt.includes(ext)) return res.status(400).json({ success: false, message: "Type non autorisé" });
    if (!allowedMime.includes(file.mimetype)) return res.status(400).json({ success: false, message: "Type de fichier non autorisé" });
    if (file.size > 10 * 1024 * 1024) return res.status(400).json({ success: false, message: "Fichier trop volumineux (10 Mo max)" });
    const title = file.originalname.replace(ext, "").replace(new RegExp("\\" + ext + "$"), "");
    const defaultFolders = ["Personal", "Academic journey", "Visa documents", "Translations", "Admissions"];
    const folderAccessService = require('../services/folderAccess');
    const category = (req.body.category && folderAccessService.VALID_FOLDERS.includes(req.body.category)) ? req.body.category : "Personal";
    // Enforce access on FINAL category (after fallback to Personal for empty/invalid)
    if (req.user && req.user.role !== 'ADMIN' && req.user.role !== 'AGENT') {
      const allowed = await folderAccessService.isAllowed(req.user.userId, category);
      if (!allowed) {
        return res.status(403).json({
          success: false,
          message: "Ajout non autorisé dans ce dossier : demandez l'accès à votre conseiller"
        });
      }
      // Réglage Settings « Where students can upload » : 'any' (défaut) ou 'tasked'.
      // 'tasked' = l'étudiant ne peut ajouter que dans un dossier pour lequel une tâche « Documents » OUVERTE lui a été assignée.
      const scopeRow = await prisma.agencySetting.findUnique({ where: { settingKey: 'studentUploadScope' } });
      if (scopeRow && scopeRow.settingValue === 'tasked') {
        const openTask = await prisma.studentTask.findFirst({
          where: { userId: req.user.userId, type: 'DOCUMENTS', folder: category, status: 'OPEN' },
          select: { id: true }
        });
        if (!openTask) {
          return res.status(403).json({
            success: false,
            message: "Ajout non autorisé : vous ne pouvez ajouter des documents que dans les dossiers pour lesquels votre conseiller vous a assigné une tâche."
          });
        }
      }
    }
    const doc = await prisma.document.create({
      data: {
        dossierId, filePath: file.filename, fileName: file.originalname,
        category, name: title, size: file.size, mimeType: file.mimetype,
        uploaderId: req.user.userId, uploaderRole: req.user.role || "USER",
        // Upload = brouillon dans le dossier de l'étudiant ; il part vers l'admin au clic sur « Envoyer » (submit-all)
        status: "PENDING", submittedAt: null, isTranslation: false
      }
    });
    res.json({ success: true, data: { ...doc, url: "/api/student/documents/" + doc.id + "/download" } });
  } catch (e) { console.error("upload student error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

exports.downloadStudentDocument = async (req, res) => {
  try {
    const doc = await prisma.document.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: true } });
    const dossierIds = (user?.dossiers || []).map(d => d.id);
    if (!dossierIds.includes(doc.dossierId)) return res.status(404).json({ success: false, message: "Not found" });
    // Même règle de visibilité que la liste : un document non visible pour l'étudiant n'est pas téléchargeable
    if (!isVisibleToStudent(doc, req.user.userId, await getAllowedFolders(req.user.userId))) return res.status(404).json({ success: false, message: "Not found" });
    const p = resolveStoredFile(doc.filePath);
    if (!p || !fs.existsSync(p)) return res.status(404).json({ success: false, message: "File missing" });
    res.setHeader("Content-Disposition", `attachment; filename="${doc.fileName}"`);
    res.sendFile(p);
  } catch (e) { console.error("download student error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

exports.deleteStudentDocument = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) return res.status(404).json({ success: false, message: "Not found" });
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: true } });
    const dossierIds = (user?.dossiers || []).map(d => d.id);
    if (!dossierIds.includes(doc.dossierId)) return res.status(404).json({ success: false, message: "Not found" });
    if (doc.uploaderId !== req.user.userId) return res.status(403).json({ success: false, message: "Non autorisé" });
    if (doc.status === "VALIDATED") return res.status(403).json({ success: false, message: "Document validé, suppression interdite" });
    if (doc.submittedAt != null && doc.status === "VALIDATED") return res.status(403).json({ success: false, message: "Document envoyé et validé, suppression interdite" });
    if (doc.filePath) {
      const p = resolveStoredFile(doc.filePath);
      if (p && fs.existsSync(p)) try { await fs.promises.unlink(p); } catch (_) {}
    }
    await prisma.document.delete({ where: { id } });
    res.json({ success: true, message: "Document supprimé" });
  } catch (e) { console.error("delete student error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

exports.getDocuments = async (req, res) => {
  try {
    const docs = await prisma.document.findMany({
      where: { dossierId: parseInt(req.params.id), submittedAt: { not: null } },
      orderBy: { createdAt: "desc" }
    });
    const uploaderIds = [...new Set((docs || []).map(d => d.uploaderId).filter(id => id != null && id > 0))];
    const userMap = {};
    if (uploaderIds.length > 0) {
      const users = await prisma.user.findMany({ where: { id: { in: uploaderIds } }, select: { id: true, firstName: true, lastName: true, role: true } });
      users.forEach(u => { userMap[u.id] = u; });
    }
    const data = (docs || []).map((d) => ({
      id: d.id,
      title: d.name || d.fileName || "—",
      fileName: d.fileName,
      category: d.category,
      type: d.mimeType ? d.mimeType.split("/").pop().toUpperCase() : (path.extname(d.fileName || "").replace(".", "").toUpperCase() || "PDF"),
      extension: path.extname(d.fileName || "").replace(".", "").toLowerCase(),
      status: d.status,
      createdAt: d.createdAt,
      uploadedAt: d.createdAt,
      size: d.size || 0,
      translated: d.isTranslation || false,
      owner: (userMap[d.uploaderId] ? ((userMap[d.uploaderId].firstName || "") + " " + (userMap[d.uploaderId].lastName || "")).trim() || "Admin" : "Admin"),
      ownerRole: (userMap[d.uploaderId] ? userMap[d.uploaderId].role : (d.uploaderRole ? d.uploaderRole : null)),
      url: "/api/documents/" + d.id + "/download",
    }));
    res.json({ success: true, data });
  } catch (e) {
    console.error("documentController error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};

exports.uploadDocument = async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: "No file" });
    const dossierId = parseInt(req.params.id);
    const file = req.file;
    const ext = path.extname(file.originalname).toLowerCase();
    const title = file.originalname.replace(ext, "").replace(new RegExp("\\" + ext + "$") , "");
    const doc = await prisma.document.create({
      data: {
        dossierId,
        filePath: file.filename,
        fileName: file.originalname,
        category: req.body.category || req.body.folder || "Other",
        name: title,
        size: file.size,
        mimeType: file.mimetype,
        uploaderId: req.user?.userId || null,
        uploaderRole: req.user?.role || "ADMIN",
        status: "PENDING",
        isTranslation: false,
        // Document déposé par le personnel pour l'étudiant (ex. lettre de pré-inscription) :
        // il doit être visible/téléchargeable dans son portail.
        submittedAt: (req.body.visibleToStudent === "true" || req.body.visibleToStudent === "1") ? new Date() : null,
      }
    });
    res.json({ success: true, data: { ...doc, url: "/api/documents/" + doc.id + "/download" } });
  } catch (e) {
    console.error("documentController error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};

exports.updateDocument = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const updates = {};
    if (req.body.title !== undefined) updates.name = req.body.title;
    if (req.body.category !== undefined) updates.category = req.body.category;
    if (req.body.status !== undefined) updates.status = req.body.status;
    if (req.body.translated !== undefined) updates.isTranslation = !!req.body.translated;
    const doc = await prisma.document.update({ where: { id }, data: updates });
    res.json({ success: true, data: doc });
  } catch (e) {
    console.error("documentController error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};

exports.submitStudentDocument = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) return res.status(404).json({ success: false, message: "Non trouvé" });
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: true } });
    const dossierIds = (user?.dossiers || []).map(d => d.id);
    if (!dossierIds.includes(doc.dossierId)) return res.status(404).json({ success: false, message: "Non autorisé" });
    if (doc.uploaderId !== req.user.userId) return res.status(403).json({ success: false, message: "Non autorisé" });
    if (doc.submittedAt != null) return res.status(400).json({ success: false, message: "Déjà envoyé" });
    const updated = await prisma.document.update({ where: { id }, data: { status: "PENDING", submittedAt: new Date() } });
    if (updated && user) {
      try { const emailService = require("../services/emailService"); await emailService.sendDossierStatusUpdateEmail(user.email, (user.firstName||"")+" "+(user.lastName||""), doc.fileName||"", "PENDING", "PENDING", "Admin"); } catch (_) {}
    }
    require('../services/staffAlerts').notifyStaff('document', req.user.userId, (name) => ({ title: `${name} a soumis un document`, description: `${doc.fileName || ''}` }));
    res.json({ success: true, data: updated });
  } catch (e) { console.error("submit error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

// « Envoyer » : transmet à l'agence tous les brouillons de l'étudiant en un clic (visibles ensuite dans le dashboard admin)
exports.submitAllStudentDocuments = async (req, res) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.userId }, include: { dossiers: true } });
    const dossierIds = (user?.dossiers || []).map((d) => d.id);
    if (!dossierIds.length) return res.status(404).json({ success: false, message: "Aucun dossier" });
    const drafts = await prisma.document.findMany({
      where: { dossierId: { in: dossierIds }, uploaderId: req.user.userId, uploaderRole: "USER", submittedAt: null }
    });
    if (!drafts.length) return res.status(400).json({ success: false, message: "Aucun document à envoyer. Ajoutez d'abord des fichiers avec « Upload » dans un dossier ouvert." });
    const now = new Date();
    await prisma.document.updateMany({ where: { id: { in: drafts.map((d) => d.id) } }, data: { status: "PENDING", submittedAt: now } });
    const folders = [...new Set(drafts.map((d) => d.category).filter(Boolean))];
    require('../services/staffAlerts').notifyStaff('document', req.user.userId, (name) => ({
      title: `${name} a envoyé ${drafts.length} document${drafts.length > 1 ? 's' : ''}`,
      description: `${drafts.slice(0, 3).map((d) => d.fileName).join(', ')}${drafts.length > 3 ? '…' : ''} — ${folders.join(', ')}`
    }));
    res.json({ success: true, sent: drafts.length, message: `${drafts.length} document(s) envoyé(s) à votre conseiller` });
  } catch (e) { console.error("submit-all error:", e); res.status(500).json({ success: false, message: e.message || String(e) }); }
};

exports.deleteDocument = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const doc = await prisma.document.findUnique({ where: { id } });
    if (!doc) return res.status(404).json({ success: false, message: "Document not found" });

    if (doc.filePath) {
      const basenameVal = path.basename(doc.filePath || "");
      if (basenameVal.includes("..")) {
        return res.status(400).json({ success: false, message: "Invalid file path" });
      }
      const p = resolveStoredFile(doc.filePath);
      if (p) {
        try { await fs.promises.unlink(p); } catch (unlinkErr) {
          if (unlinkErr.code !== "ENOENT") return res.status(500).json({ success: false, message: unlinkErr.message || String(unlinkErr) });
        }
      }
    }
    await prisma.document.delete({ where: { id } });
    res.json({ success: true, message: "Document deleted" });
  } catch (e) {
    console.error("documentController delete error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};

exports.downloadDocument = async (req, res) => {
  try {
    const doc = await prisma.document.findUnique({ where: { id: parseInt(req.params.id) } });
    if (!doc) return res.status(404).json({ success: false, error: "Not found" });
    const isStaff = req.user && (req.user.role === "ADMIN" || req.user.role === "AGENT");
    if (!isStaff) {
      // Un étudiant ne peut télécharger que les documents soumis de son propre dossier.
      const dossier = await prisma.dossier.findUnique({ where: { id: doc.dossierId } });
      if (!dossier || dossier.userId !== req.user?.userId || doc.submittedAt == null) {
        return res.status(404).json({ success: false, error: "Not found" });
      }
    }
    const p = resolveStoredFile(doc.filePath);
    if (!p) return res.status(404).json({ success: false, error: "File missing" });
    const safeName = String(doc.fileName || "document").replace(/["\r\n]/g, "");
    if (req.query.inline === "1") res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
    else res.setHeader("Content-Disposition", `attachment; filename="${safeName}"`);
    res.sendFile(p);
  } catch (e) {
    console.error("documentController error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};

// GET /api/documents/pending (staff) — documents déposés par des étudiants et pas encore traités (file de travail du dashboard)
exports.getPendingDocuments = async (req, res) => {
  try {
    const docs = await prisma.document.findMany({
      where: { status: "PENDING", uploaderRole: "USER" },
      select: { id: true, dossierId: true, name: true, category: true, createdAt: true },
      orderBy: { createdAt: "asc" }
    });
    res.json({ success: true, data: docs });
  } catch (e) {
    console.error("getPendingDocuments error:", e);
    res.status(500).json({ success: false, message: process.env.NODE_ENV === 'production' ? 'Internal error' : (e.message || String(e)) });
  }
};