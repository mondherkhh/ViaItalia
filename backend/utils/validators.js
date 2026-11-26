const crypto = require("crypto");

// Email : format strict, une seule @, domaine avec point, pas d'espaces, 254 caractères max
const EMAIL_RE = /^[a-z0-9](?:[a-z0-9._%+-]{0,62}[a-z0-9])?@(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,24}$/i;
function isValidEmail(value) {
  const v = String(value || "").trim();
  return v.length <= 254 && !v.includes("..") && EMAIL_RE.test(v);
}

// Mobile tunisien : 8 chiffres commençant par 2, 4, 5 ou 9, avec +216 / 00216 / 216 facultatif
const TN_MOBILE_RE = /^[2459]\d{7}$/;
function normalizeTunisianMobile(value) {
  let v = String(value || "").replace(/[\s.\-()]/g, "");
  if (v.startsWith("+216")) v = v.slice(4);
  else if (v.startsWith("00216")) v = v.slice(5);
  else if (v.startsWith("216") && v.length === 11) v = v.slice(3);
  return TN_MOBILE_RE.test(v) ? "+216" + v : null; // ex. "+21698123456"
}

// Mot de passe fort : 10 à 72 caractères (limite bcrypt), minuscule, majuscule, chiffre, symbole, sans espace
function passwordProblems(pwd) {
  const p = String(pwd || "");
  const out = [];
  if (p.length < 10) out.push("au moins 10 caractères");
  if (p.length > 72) out.push("72 caractères maximum");
  if (!/[a-z]/.test(p)) out.push("une minuscule");
  if (!/[A-Z]/.test(p)) out.push("une majuscule");
  if (!/\d/.test(p)) out.push("un chiffre");
  if (!/[^A-Za-z0-9]/.test(p)) out.push("un symbole (ex. ! @ # $)");
  if (/\s/.test(p)) out.push("aucun espace");
  return out;
}

// Mot de passe aléatoire sécurisé (crypto) respectant les règles ci-dessus
function generateStrongPassword(length = 14) {
  const lower = "abcdefghijkmnpqrstuvwxyz", upper = "ABCDEFGHJKLMNPQRSTUVWXYZ", digits = "23456789", symbols = "!@#$%*?-_";
  const all = lower + upper + digits + symbols;
  const pick = (set) => set[crypto.randomInt(set.length)];
  const chars = [pick(lower), pick(upper), pick(digits), pick(symbols)];
  while (chars.length < length) chars.push(pick(all));
  for (let i = chars.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [chars[i], chars[j]] = [chars[j], chars[i]]; }
  return chars.join("");
}


// ───────── Profil étudiant (identité / passeport / projet d'études) ─────────
// Date « AAAA-MM-JJ » stricte. Retourne une Date UTC, null si vide, undefined si invalide.
function parseDateOnly(value) {
  if (value === undefined || value === null || String(value).trim() === "") return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(value).trim());
  if (!m) return undefined;
  const y = +m[1], mo = +m[2], d = +m[3];
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return undefined;
  return dt;
}

const NAME_RE = /^[\p{L}][\p{L}\s'’.\-]{0,118}$/u; // lettres, espaces, apostrophe, point, tiret
const GENDERS = { male: "Male", m: "Male", homme: "Male", female: "Female", f: "Female", femme: "Female" };

// Nettoie et valide les champs de profil (tous optionnels côté serveur).
// Retourne { data } (uniquement les champs fournis) ou { error } (message en français).
function cleanProfileFields(body = {}) {
  const data = {};
  const today = new Date(); today.setUTCHours(0, 0, 0, 0);
  const text = (key, label, { re, max = 120 } = {}) => {
    if (body[key] === undefined) return null;
    const v = String(body[key] ?? "").trim();
    if (!v) { data[key] = null; return null; }
    if (v.length > max || (re && !re.test(v))) return `${label} invalide.`;
    data[key] = v; return null;
  };
  const date = (key) => {
    if (body[key] === undefined) return { skip: true };
    const d = parseDateOnly(body[key]);
    return d === undefined ? { bad: true } : { d };
  };

  let err = text("birthPlace", "Lieu de naissance", { re: NAME_RE })
    || text("nationality", "Nationalité", { re: NAME_RE, max: 80 })
    || text("passportAuthority", "Autorité de délivrance du passeport");
  if (err) return { error: err };

  if (body.gender !== undefined) {
    const g = String(body.gender ?? "").trim().toLowerCase();
    if (!g) data.gender = null;
    else if (GENDERS[g]) data.gender = GENDERS[g];
    else return { error: "Genre invalide." };
  }

  const dob = date("dob");
  if (dob.bad) return { error: "Date de naissance invalide (AAAA-MM-JJ)." };
  if (!dob.skip) {
    if (dob.d) {
      const minAge = new Date(today); minAge.setUTCFullYear(minAge.getUTCFullYear() - 14);
      const maxAge = new Date(today); maxAge.setUTCFullYear(maxAge.getUTCFullYear() - 100);
      if (dob.d > minAge) return { error: "Vous devez avoir au moins 14 ans." };
      if (dob.d < maxAge) return { error: "Date de naissance invalide." };
    }
    data.dob = dob.d;
  }

  const issued = date("passportIssued"), expires = date("passportExpires");
  if (issued.bad) return { error: "Date de délivrance du passeport invalide (AAAA-MM-JJ)." };
  if (expires.bad) return { error: "Date d'expiration du passeport invalide (AAAA-MM-JJ)." };
  if (!issued.skip) {
    if (issued.d && issued.d > today) return { error: "La date de délivrance du passeport ne peut pas être dans le futur." };
    data.passportIssued = issued.d;
  }
  if (!expires.skip) {
    if (expires.d && expires.d <= today) return { error: "Le passeport est expiré : la date d'expiration doit être dans le futur." };
    data.passportExpires = expires.d;
  }
  if (data.passportIssued && data.passportExpires && data.passportExpires <= data.passportIssued) {
    return { error: "La date d'expiration doit être postérieure à la date de délivrance." };
  }
  return { data };
}

// Langue d'étude du formulaire (« Italien » / « Anglais ») -> code utilisé dans le dossier (ITA / ENG)
function studyLanguageCode(value) {
  return { Italien: "ITA", Anglais: "ENG" }[String(value || "").trim()] || null;
}

module.exports = { isValidEmail, normalizeTunisianMobile, passwordProblems, generateStrongPassword, parseDateOnly, cleanProfileFields, studyLanguageCode };