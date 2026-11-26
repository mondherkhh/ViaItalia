// Mêmes règles que le backend (backend/utils/validators.js)
const EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;

export function isValidEmail(value) {
  const v = String(value || "").trim();
  return v.length <= 254 && !v.includes("..") && EMAIL_RE.test(v);
}

// Mobile tunisien : 8 chiffres commençant par 2, 4, 5 ou 9 (+216 / 00216 facultatif)
export function isValidTunisianMobile(value) {
  let v = String(value || "").replace(/[\s.\-()]/g, "");
  if (v.startsWith("+216")) v = v.slice(4);
  else if (v.startsWith("00216")) v = v.slice(5);
  else if (v.startsWith("216") && v.length === 11) v = v.slice(3);
  return /^[2459]\d{7}$/.test(v);
}

// N'autorise que chiffres, espaces, + et - pendant la saisie du téléphone
export function sanitizePhoneInput(value) {
  return String(value || "").replace(/[^\d+\s-]/g, "").slice(0, 18);
}

export function passwordProblems(pwd) {
  const p = String(pwd || "");
  const out = [];
  if (p.length < 10) out.push("10 caractères min.");
  if (p.length > 72) out.push("72 caractères max.");
  if (!/[a-z]/.test(p)) out.push("une minuscule");
  if (!/[A-Z]/.test(p)) out.push("une majuscule");
  if (!/\d/.test(p)) out.push("un chiffre");
  if (!/[^A-Za-z0-9]/.test(p)) out.push("un symbole");
  if (/\s/.test(p)) out.push("sans espace");
  return out;
}

// ───────── Profil étudiant (mêmes règles que backend/utils/validators.js) ─────────
const NAME_RE = /^[\p{L}][\p{L}\s'’.\-]{0,118}$/u;
export const isValidPlaceName = (v) => NAME_RE.test(String(v || "").trim());

const toDate = (v) => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || "").trim());
  if (!m) return null;
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
  return d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3] ? d : null;
};
const todayUTC = () => { const t = new Date(); t.setUTCHours(0, 0, 0, 0); return t; };

// Format AAAA-MM-JJ du jour (+/- années) pour les attributs min/max des <input type="date">
export function dateInputLimit(yearsOffset = 0) {
  const t = todayUTC(); t.setUTCFullYear(t.getUTCFullYear() + yearsOffset);
  return t.toISOString().slice(0, 10);
}

// Retourne un objet { champ: "message" } (vide si tout est valide)
export function profileErrors(f) {
  const e = {};
  const today = todayUTC();
  const dob = toDate(f.dob);
  if (!f.dob) e.dob = "Date de naissance requise.";
  else if (!dob) e.dob = "Date de naissance invalide.";
  else {
    const minAge = new Date(today); minAge.setUTCFullYear(minAge.getUTCFullYear() - 14);
    const maxAge = new Date(today); maxAge.setUTCFullYear(maxAge.getUTCFullYear() - 100);
    if (dob > minAge) e.dob = "Vous devez avoir au moins 14 ans.";
    else if (dob < maxAge) e.dob = "Date de naissance invalide.";
  }
  if (!f.birthPlace?.trim()) e.birthPlace = "Lieu de naissance requis.";
  else if (!isValidPlaceName(f.birthPlace)) e.birthPlace = "Lettres uniquement (pas de chiffres).";
  if (!f.nationality?.trim()) e.nationality = "Nationalité requise.";
  else if (!isValidPlaceName(f.nationality)) e.nationality = "Lettres uniquement (pas de chiffres).";
  if (!["Male", "Female"].includes(f.gender)) e.gender = "Genre requis.";
  if (!f.passportAuthority?.trim()) e.passportAuthority = "Autorité de délivrance requise.";
  const issued = toDate(f.passportIssued), expires = toDate(f.passportExpires);
  if (!f.passportIssued) e.passportIssued = "Date de délivrance requise.";
  else if (!issued) e.passportIssued = "Date invalide.";
  else if (issued > today) e.passportIssued = "Ne peut pas être dans le futur.";
  if (!f.passportExpires) e.passportExpires = "Date d'expiration requise.";
  else if (!expires) e.passportExpires = "Date invalide.";
  else if (expires <= today) e.passportExpires = "Passeport expiré : la date doit être dans le futur.";
  else if (issued && expires <= issued) e.passportExpires = "Doit être postérieure à la date de délivrance.";
  return e;
}