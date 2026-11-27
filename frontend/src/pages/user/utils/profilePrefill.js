
// Correspondance entre les souhaits saisis en texte libre dans le formulaire
// d'inscription (profil : university / specialty / level) et les valeurs des
// listes déroulantes de la page « Informations Universitaires ».
//
// Règle : on ne renvoie une valeur QUE si la correspondance est certaine ;
// sinon null (l'étudiant choisira lui-même dans la liste).

const norm = (s) =>
  String(s || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’`]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Mot/expression entière (évite que « bari » corresponde à « Barilla »)
const containsPhrase = (text, phrase) =>
  new RegExp('(^|[^a-z0-9])' + escapeRe(phrase) + '([^a-z0-9]|$)').test(text);

// Cherche, parmi toutes les expressions, la plus longue contenue dans le texte.
function bestMatch(rawText, table) {
  const text = norm(rawText);
  if (!text) return null;
  let best = null;
  for (const [key, aliases] of Object.entries(table)) {
    for (const alias of aliases) {
      const a = norm(alias);
      if (a && containsPhrase(text, a) && (!best || a.length > best.len)) {
        best = { key, len: a.length };
      }
    }
  }
  return best ? best.key : null;
}

const UNIVERSITY_ALIASES = {
  bologna: ['bologna', 'bologne'],
  padova: ['padova', 'padoue', 'padua'],
  pavia: ['pavia', 'pavie'],
  napoli: ['napoli', 'naples', 'federico ii'],
  roma1: ['sapienza', 'la sapienza', 'roma 1', 'rome 1'],
  roma2: ['tor vergata', 'roma 2', 'rome 2'],
  roma3: ['roma tre', 'roma 3', 'rome 3'],
  milano: ['milano', 'milan'],
  milanobocconi: ['bocconi'],
  milanopolitecnico: ['politecnico di milano', 'politecnico milano', 'polimi', 'polytechnique de milan'],
  torino: ['torino', 'turin'],
  torinopolitecnico: ['politecnico di torino', 'politecnico torino', 'polito', 'polytechnique de turin'],
  genova: ['genova', 'genes'],
  firenze: ['firenze', 'florence'],
  bari: ['bari'],
  catania: ['catania', 'catane'],
  palermo: ['palermo', 'palerme'],
  salerno: ['salerno', 'salerne'],
  perugia: ['perugia', 'perouse'],
  pisa: ['pisa', 'pise'],
  siena: ['siena', 'sienne'],
  trieste: ['trieste'],
  udine: ['udine'],
  verona: ['verona', 'verone'],
  trento: ['trento', 'trente'],
  sassari: ['sassari'],
  cagliari: ['cagliari'],
  ferrara: ['ferrara', 'ferrare'],
  modena: ['modena', 'modene', 'reggio emilia'],
  parma: ['parma', 'parme'],
  bergamo: ['bergamo', 'bergame'],
  brescia: ['brescia'],
  como: ['como', 'come'],
  varese: ['varese'],
  lecce: ['lecce'],
  messina: ['messina', 'messine'],
  potenza: ['basilicata', 'basilicate'],
  campobasso: ['molise'],
  aosta: ['aosta', 'aoste', 'vallee d aoste']
};

export const SPECIALTY_LABELS = {
  droit: 'Droit',
  economie: 'Économie',
  gestion: 'Gestion',
  marketing: 'Marketing',
  finance: 'Finance',
  comptabilite: 'Comptabilité',
  commerce: 'Commerce International',
  communication: 'Communication',
  informatique: 'Informatique',
  mathematiques: 'Mathématiques',
  physique: 'Physique',
  chimie: 'Chimie',
  biologie: 'Biologie',
  medecine: 'Médecine',
  pharmacie: 'Pharmacie',
  psychologie: 'Psychologie',
  sociologie: 'Sociologie',
  histoire: 'Histoire',
  geographie: 'Géographie',
  lettres: 'Lettres Modernes',
  langues: 'Langues Étrangères',
  philosophie: 'Philosophie',
  arts: 'Arts Plastiques',
  musique: 'Musique',
  theatre: 'Théâtre',
  cinema: 'Cinéma',
  journalisme: 'Journalisme',
  tourisme: 'Tourisme',
  sport: 'Sciences du Sport',
  education: "Sciences de l'Éducation",
  urbanisme: 'Urbanisme',
  architecture: 'Architecture',
  ingenierie: 'Ingénierie'
};

const SPECIALTY_ALIASES = {
  droit: ['droit', 'law', 'giurisprudenza'],
  economie: ['economie', 'economics', 'economia'],
  gestion: ['gestion', 'management'],
  marketing: ['marketing'],
  finance: ['finance'],
  comptabilite: ['comptabilite', 'accounting'],
  commerce: ['commerce international', 'commerce'],
  communication: ['communication'],
  informatique: ['informatique', 'informatica', 'computer science'],
  mathematiques: ['mathematiques', 'maths', 'mathematics', 'matematica'],
  physique: ['physique', 'physics', 'fisica'],
  chimie: ['chimie', 'chemistry', 'chimica'],
  biologie: ['biologie', 'biology', 'biologia'],
  medecine: ['medecine', 'medicine', 'medicina'],
  pharmacie: ['pharmacie', 'pharmacy', 'farmacia'],
  psychologie: ['psychologie', 'psychology', 'psicologia'],
  sociologie: ['sociologie', 'sociology', 'sociologia'],
  histoire: ['histoire', 'history', 'storia'],
  geographie: ['geographie', 'geography', 'geografia'],
  lettres: ['lettres modernes', 'lettres'],
  langues: ['langues etrangeres', 'langues', 'languages'],
  philosophie: ['philosophie', 'philosophy', 'filosofia'],
  arts: ['arts plastiques', 'beaux arts', 'fine arts'],
  musique: ['musique', 'music', 'musica'],
  theatre: ['theatre', 'theater'],
  cinema: ['cinema'],
  journalisme: ['journalisme', 'journalism'],
  tourisme: ['tourisme', 'tourism', 'turismo'],
  sport: ['sciences du sport', 'sport'],
  education: ['sciences de l education', 'education'],
  urbanisme: ['urbanisme', 'urban planning', 'urbanistica'],
  architecture: ['architecture', 'architettura'],
  ingenierie: ['ingenierie', 'engineering', 'ingegneria', 'genie']
};

export const matchUniversityKey = (text) => bestMatch(text, UNIVERSITY_ALIASES);
export const matchSpecialtyKey = (text) => bestMatch(text, SPECIALTY_ALIASES);

// Niveau : le formulaire propose « Licence », « Master », « 2ème Master ».
// La page distingue les années : on choisit la 1ère année par défaut
// (l'étudiant peut la modifier avant de confirmer).
export function matchLevelKey(text) {
  const t = norm(text);
  if (!t) return null;
  if (/\b(doctorat|phd|doctorate)\b/.test(t)) return 'doctorat';
  if (/\b(2eme|2e|second|master ?2)\b.*\bmaster\b|\bmaster ?2\b|\bmaster\b.*\b(2eme|2e|2)\b/.test(t)) return 'master2';
  if (/\bmaster\b/.test(t)) return 'master1';
  if (/\b(licence|bachelor|laurea)\b/.test(t)) return 'licence1';
  return null;
}