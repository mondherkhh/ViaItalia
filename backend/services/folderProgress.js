const prisma = require('../config/prisma');

// Règle UNIQUE de progression des dossiers de documents (identique à l'onglet Documents admin
// et à la page « Mon dossier » étudiant) : Vide / Incomplet / Complet selon le nombre de fichiers requis.
const FOLDERS = ['Personal', 'Academic journey', 'Visa documents', 'Translations', 'Admissions'];
const REQUIRED_FILES = { Personal: 2, 'Academic journey': 3, 'Visa documents': 2, Translations: 2, Admissions: 2 };
// Dossiers que l'étudiant doit alimenter lui-même (Translations et Admissions sont produits par l'agence)
const STUDENT_FOLDERS = ['Personal', 'Academic journey', 'Visa documents'];
const LEGACY_MAP = { Traduction: 'Translations', Inscription: 'Admissions', Visa: 'Visa documents' };

const folderOf = (category) => {
  const c = String(category || '');
  const mapped = LEGACY_MAP[c] || c;
  return FOLDERS.find(f => f.toLowerCase() === mapped.toLowerCase()) || null;
};

// documents : [{ category }]  ->  { folders:[{name,count,required,state}], done, total, missingFiles }
function computeFolderProgress(documents, allowedFolders) {
  const counts = Object.fromEntries(FOLDERS.map(f => [f, 0]));
  for (const d of documents || []) { const f = folderOf(d.category); if (f) counts[f]++; }
  const folders = FOLDERS.map(name => {
    const count = counts[name], required = REQUIRED_FILES[name];
    return { name, count, required, state: count === 0 ? 'Empty' : count >= required ? 'Complete' : 'Incomplete' };
  });
  const scope = Array.isArray(allowedFolders) ? folders.filter(f => allowedFolders.includes(f.name)) : folders;
  return {
    folders,
    allowedFolders: Array.isArray(allowedFolders) ? allowedFolders : FOLDERS,
    done: folders.filter(f => f.state === 'Complete').length,
    total: FOLDERS.length,
    // fichiers encore attendus dans les dossiers ouverts à l'étudiant
    missingFiles: scope.reduce((s, f) => s + Math.max(0, f.required - f.count), 0)
  };
}

// Plusieurs dossiers en une requête : { [dossierId]: progress }
async function getFolderProgressByDossiers(dossierIds) {
  const ids = (dossierIds || []).filter(Boolean);
  const out = {};
  if (!ids.length) return out;
  const docs = await prisma.document.findMany({ where: { dossierId: { in: ids } }, select: { dossierId: true, category: true } });
  const by = {};
  for (const d of docs) (by[d.dossierId] = by[d.dossierId] || []).push(d);
  for (const id of ids) out[id] = computeFolderProgress(by[id] || []);
  return out;
}

module.exports = { FOLDERS, STUDENT_FOLDERS, REQUIRED_FILES, folderOf, computeFolderProgress, getFolderProgressByDossiers };