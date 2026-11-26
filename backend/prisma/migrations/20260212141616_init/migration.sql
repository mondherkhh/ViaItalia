-- ADDITIVE ONLY : nouvelles colonnes du profil étudiant (identité, passeport, projet d'études).
-- Aucune colonne existante n'est modifiée ni supprimée.

ALTER TABLE `user`
  ADD COLUMN `dob` DATE NULL,
  ADD COLUMN `birthPlace` VARCHAR(120) NULL,
  ADD COLUMN `nationality` VARCHAR(80) NULL,
  ADD COLUMN `gender` VARCHAR(20) NULL,
  ADD COLUMN `passportAuthority` VARCHAR(120) NULL,
  ADD COLUMN `passportIssued` DATE NULL,
  ADD COLUMN `passportExpires` DATE NULL,
  ADD COLUMN `completedEducation` VARCHAR(120) NULL,
  ADD COLUMN `level` VARCHAR(60) NULL,
  ADD COLUMN `specialty` VARCHAR(255) NULL,
  ADD COLUMN `languages` VARCHAR(40) NULL,
  ADD COLUMN `cities` VARCHAR(255) NULL,
  ADD COLUMN `university` VARCHAR(255) NULL;

ALTER TABLE `study_in_italy_forms`
  ADD COLUMN `preferredCities` VARCHAR(255) NULL,
  ADD COLUMN `targetUniversity` VARCHAR(255) NULL;

-- Rattrapage des étudiants existants : on reprend leur dernier formulaire « Study in Italy » (même email),
-- sans jamais écraser une valeur déjà renseignée.
UPDATE `user` u
JOIN (
  SELECT f.*
  FROM `study_in_italy_forms` f
  JOIN (
    SELECT LOWER(`email`) AS em, MAX(`id`) AS mid
    FROM `study_in_italy_forms`
    GROUP BY LOWER(`email`)
  ) m ON f.`id` = m.`mid`
) f ON LOWER(f.`email`) = LOWER(u.`email`)
SET
  u.`completedEducation` = COALESCE(u.`completedEducation`, f.`currentLevel`),
  u.`level`              = COALESCE(u.`level`, f.`desiredLevel`),
  u.`specialty`          = COALESCE(u.`specialty`, f.`desiredSpecialty`),
  u.`languages`          = COALESCE(u.`languages`,
                             CASE f.`studyLanguage` WHEN 'Italien' THEN 'ITA' WHEN 'Anglais' THEN 'ENG' ELSE NULL END);