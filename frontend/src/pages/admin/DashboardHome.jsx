import React, { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { getOffices } from "../../api/officeService";
import messageService from "../../api/messageService";
import axiosInstance from "../../api/axiosInstance";
import styled from "styled-components";
import { FiUsers, FiFolder, FiCreditCard, FiCalendar, FiMessageSquare, FiAlertCircle, FiChevronDown, FiHome } from "react-icons/fi";

/* Spec redesign — content only (AdminDashboard.jsx keeps shell/sidebar/header) */
const G = {
  bg: "var(--adm-bg)",
  card: "var(--adm-panel)",
  border: "var(--adm-border)",
  text: "var(--adm-text)",
  muted: "var(--adm-muted)",
  green: "var(--adm-accent)",
  greenDark: "#052E1A",
  blue: "var(--adm-chip-blue-text)",
  purple: "var(--adm-purple)",
  orange: "#EA580C",
  red: "var(--adm-danger)",
};

/* ─── Banner hero ─── */
const Hero = styled.div`
  border-radius: clamp(16px, 4vw, 24px);
  padding: clamp(1rem, 4vw, 2.2rem);
  color: #fff; position: relative; overflow: hidden;
  display: flex; flex-wrap: wrap; align-items: center; gap: 1rem;
  background: linear-gradient(135deg, #052E1A 0%, #0B7A43 60%, var(--adm-accent) 100%);
  box-shadow: 0 12px 40px rgba(5,46,26,.35); margin-bottom: 1.25rem;
  &:before { content: ""; position: absolute; top: -15%; right: -10%; width: 320px; height: 320px; border-radius: 50%; background: rgba(255,255,255,.08); filter: blur(40px); pointer-events: none; }
  &:after { content: ""; position: absolute; bottom: -30%; left: -5%; width: 260px; height: 260px; border-radius: 50%; background: rgba(255,255,255,.06); filter: blur(30px); pointer-events: none; }
`;
const HeroLeft = styled.div`
  position: relative; z-index: 1; display: flex; align-items: center; gap: .9rem; min-width: 0; flex: 1 1 240px;
`;
const IconSquare = styled.div`
  width: clamp(42px, 11vw, 56px); height: clamp(42px, 11vw, 56px); border-radius: 14px; flex-shrink: 0;
  background: rgba(255,255,255,.12); backdrop-filter: blur(8px);
  display: flex; align-items: center; justify-content: center; border: 1px solid rgba(255,255,255,.15);
`;
const HeroTitle = styled.h2`
  font-size: clamp(1.1rem, 4.5vw, 1.6rem); font-weight: 900; margin: 0; letter-spacing: -.03em; word-break: break-word;
`;
const HeroSub = styled.p`
  font-size: clamp(.78rem, 2.8vw, .92rem); opacity: .8; margin: .35rem 0 0 0;
`;
const HeroActions = styled.div`
  position: relative; z-index: 1; margin-left: auto; display: flex; align-items: center; gap: .75rem;
  @media (max-width: 640px) {
    width: 100%; margin-left: 0; justify-content: space-between;
  }
`;
const IntakeBtn = styled.button`
  background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.2); border-radius: 999px;
  padding: .45rem .9rem; color: #fff; font-size: .82rem; font-weight: 700; cursor: pointer;
  display: flex; align-items: center; gap: .35rem; max-width: 100%; min-width: 0;
  & > span { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
`;

/* ─── 4 KPI cards ─── */
const StatsRow = styled.div`
  display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; margin-bottom: 1.25rem;
  @media (max-width: 640px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: .65rem;
  }
  @media (max-width: 340px) {
    grid-template-columns: 1fr;
  }
`;
const StatCard = styled.div`
  background: ${G.card}; border: 1px solid ${G.border}; border-radius: 20px; padding: 1.1rem 1.2rem;
  box-shadow: 0 4px 18px rgba(20,30,20,.06); display: flex; flex-direction: column; gap: .35rem; min-width: 0;
  @media (max-width: 640px) { padding: .85rem; border-radius: 16px; }
`;
const StatTop = styled.div` display: flex; justify-content: space-between; align-items: flex-start; `;
const IconSq = styled.div`
  width: 42px; height: 42px; border-radius: 10px; display: flex; align-items: center; justify-content: center; flex-shrink: 0;
  background: ${p => p.$bg || "var(--adm-chip-green-bg)"}; color: ${p => p.$fg || G.green};
  @media (max-width: 640px) { width: 36px; height: 36px; }
`;
const StatLabel = styled.div` font-size: .7rem; color: ${G.muted}; text-transform: uppercase; letter-spacing: .1em; font-weight: 700; `;
const StatBig = styled.div`
  font-size: clamp(1.15rem, 5vw, 1.55rem); font-weight: 900; color: ${G.text}; letter-spacing: -.03em; line-height: 1.1; word-break: break-word;
`;
const StatCaption = styled.div` font-size: .75rem; color: ${G.muted}; `;

/* ─── Forgotten card ─── */
const Forgot = styled.div`
  background: var(--adm-chip-red-bg); border: 1px solid var(--adm-chip-red-text); border-radius: 20px; padding: 1.1rem 1.25rem; margin-bottom: 1.25rem;
  display: flex; gap: .9rem; align-items: flex-start; min-width: 0;
  @media (max-width: 640px) {
    padding: .9rem; gap: .65rem;
  }
`;
const ForgotIcon = styled.div` width: 40px; height: 40px; border-radius: 10px; background: var(--adm-chip-red-bg); color: ${G.red}; display: flex; align-items: center; justify-content: center; flex-shrink: 0; `;

/* ─── Section title ─── */
const SectionTitle = styled.h3` font-size: .7rem; text-transform: uppercase; letter-spacing: .15em; color: ${G.muted}; font-weight: 800; margin: 0 0 .6rem 0; `;

/* ─── Layout 2 colonnes ─── */
const TwoCol = styled.div`
  display: grid; grid-template-columns: 58% 1fr; gap: 1rem; min-width: 0;
  @media (max-width: 900px) {
    grid-template-columns: minmax(0, 1fr);
    gap: .75rem;
  }
`;
const Card = styled.div`
  background: ${G.card}; border: 1px solid ${G.border}; border-radius: 20px; padding: 1.1rem; box-shadow: 0 4px 18px rgba(20,30,20,.06); min-width: 0;
  @media (max-width: 640px) {
    padding: .9rem; border-radius: 16px;
  }
`;

/* Onglets : une seule ligne, défilement horizontal sur mobile */
const TabRow = styled.div`
  display: flex; gap: .35rem; margin-bottom: .75rem;
  flex-wrap: wrap;
  @media (max-width: 640px) {
    flex-wrap: nowrap; overflow-x: auto; -webkit-overflow-scrolling: touch;
    scrollbar-width: none; margin-left: -.2rem; padding: 0 .2rem;
    &::-webkit-scrollbar { display: none; }
  }
`;
const TabBtn = styled.button`
  flex: 0 0 auto; white-space: nowrap;
  padding: .35rem .7rem; border-radius: 999px; border: 1px solid ${p => p.$a ? "var(--adm-accent)" : G.border};
  background: ${p => p.$a ? "var(--adm-surface-solid)" : G.card}; color: ${p => p.$a ? G.green : G.muted}; font-size: .72rem; font-weight: 600; cursor: pointer;
`;

const WTable = styled.div` width: 100%; `;
const WHead = styled.div`
  display: flex; gap: 1rem; padding: .3rem 0; font-size: .6rem; text-transform: uppercase; letter-spacing: .12em; color: ${G.muted}; font-weight: 700; border-bottom: 1px solid ${G.border};
  @media (max-width: 640px) {
    display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 40px 56px; gap: .4rem;
    & > span { width: auto !important; }
  }
`;
const WRow = styled.div`
  display: flex; gap: 1rem; align-items: center; padding: .65rem 0; border-bottom: 1px solid ${G.border};
  @media (max-width: 640px) {
    display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr) 40px 56px; gap: .4rem; align-items: center;
    & > span, & > a { width: auto !important; min-width: 0; }
    & > span:nth-child(1) { gap: .35rem !important; }
    & > span:nth-child(2) { font-size: .68rem !important; line-height: 1.15; }
    & > span:nth-child(3) { font-size: .75rem !important; }
    & > a { text-align: center; padding: .2rem .25rem !important; }
  }
`;
const Avatar = styled.div` width: 28px; height: 28px; border-radius: 50%; background: linear-gradient(135deg, var(--adm-accent), #0B7A43); color: #fff; display: flex; align-items: center; justify-content: center; font-size: .65rem; font-weight: 800; flex-shrink: 0; `;

/* ─── Pipeline card (droite) ─── */
const BarRow = styled.div` display: flex; align-items: center; gap: .6rem; margin-bottom: .45rem; `;
const BarName = styled.span`
  width: 110px; flex-shrink: 0; font-size: .78rem; color: ${G.text}; font-weight: 600;
  @media (max-width: 640px) { width: 82px; font-size: .72rem; }
`;
const BarTrack = styled.div` flex: 1; min-width: 0; height: 18px; background: var(--adm-hover); border-radius: 999px; overflow: hidden; `;
const BarFill = styled.div` height: 100%; width: ${p => p.$w}%; border-radius: 999px; background: linear-gradient(90deg, var(--adm-accent), #0B7A43); display: flex; align-items: center; justify-content: flex-end; padding-right: .35rem; color: #fff; font-size: .65rem; font-weight: 800; `;

/* ─── Float chat ─── */
const FloatBtn = styled.button`
  /* && = priorité CSS renforcée : le bouton reste vert avec une icône blanche en thème clair comme en thème sombre */
  && {
    position: fixed; bottom: calc(1.25rem + env(safe-area-inset-bottom)); right: 1.25rem; width: 56px; height: 56px; border-radius: 50%;
    background: var(--adm-accent, #0F7A43); background-color: var(--adm-accent, #0F7A43); color: #fff; opacity: 1;
    border: 2px solid rgba(255,255,255,.85); box-shadow: 0 8px 28px rgba(4,120,87,.45); cursor: pointer; z-index: 50;
    display: flex; align-items: center; justify-content: center; padding: 0;
  }
  &&:hover { filter: brightness(1.08); }
  && svg { width: 22px; height: 22px; color: #fff; stroke: #fff; flex-shrink: 0; }
`;
const BadgeRed = styled.span` position: absolute; top: 6px; right: 6px; width: 14px; height: 14px; border-radius: 50%; background: ${G.red}; color: #fff; font-size: .55rem; font-weight: 800; border: 2px solid #fff; display: flex; align-items: center; justify-content: center; `;

/* ─── Helpers ─── */
const daysSince = (d) =>
  Math.floor((Date.now() - new Date(d.updatedAt || d.createdAt || Date.now()).getTime()) / 864e5);

const normalizeOffices = (res) => {
  const list = Array.isArray(res?.data) ? res.data : [];
  return list.filter(o => o && o.active !== false && o.isActive !== false && o.status !== "DEACTIVATED" && o.deactivated !== true);
};

export default function DashboardHome({ users = [], dossiers: allDossiers = [], payments = [], appointments = [], openDossier, openMessages }) {
  // Nombre réel de messages d'étudiants non lus (rafraîchi toutes les 30 s)
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    let alive = true;
    const load = () => messageService.getUnreadCount()
      .then(r => { if (alive) setUnread(Number(r?.data?.total ?? r?.total ?? 0) || 0); })
      .catch(() => {});
    load();
    const id = setInterval(load, 30000);
    return () => { alive = false; clearInterval(id); };
  }, []);
  // File de travail : onglet actif + données complémentaires (documents à valider, candidatures)
  const [queueTab, setQueueTab] = useState("all");
  const [pendingDocs, setPendingDocs] = useState([]);
  const [uniInfos, setUniInfos] = useState([]);
  useEffect(() => {
    let alive = true;
    axiosInstance.get("/documents/pending")
      .then(r => { if (alive) setPendingDocs(Array.isArray(r?.data?.data) ? r.data.data : []); })
      .catch(() => {});
    axiosInstance.get("/university-info")
      .then(r => { const d = r?.data?.data ?? r?.data; if (alive) setUniInfos(Array.isArray(d) ? d : []); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);
  // Seuls les dossiers appartenant à un compte étudiant (role USER, = liste `users`) comptent ici.
  // Les dossiers d'un compte ADMIN/AGENT (ex. « Dossier #3 ») ou sans compte sont ignorés.
  const studentIds = new Set(users.map(u => u.id));
  const approvedIds = new Set(users.filter(u => u.isApproved === true).map(u => u.id));
  const dossiers = allDossiers.filter(d => studentIds.has(d.userId));
  const students = users.length;
  const paid = payments.filter(p => p.status === "PAID").reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const expected = payments.filter(p => p.status === "PENDING").reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const validated = dossiers.filter(d => d.status === "VALIDATED").length;
  // Étape de parcours de chaque étudiant : calculée par le backend (/auth/users), même source que la liste des dossiers
  const stageOfUser = (u) => u.stage || (u.isApproved === true ? "Onboarded" : "Invited");
  const countStage = (name) => users.filter(u => stageOfUser(u) === name).length;
  const reachedVisa = countStage("Visa");
  // Jours sans activité réelle (messages, documents, paiements, candidatures, tâches) — fourni par le backend
  // Seuil « forgotten » = réglage Settings (Workflow defaults), appliqué par le backend (champ isForgotten)
  const isForgottenUser = (userId) => { const u = users.find(x => x.id === userId); return !!(u && u.isForgotten); };
  const idleDays = (userId, dossier) => {
    const uu = users.find(x => x.id === userId);
    if (uu && typeof uu.idleDays === 'number') return uu.idleDays;
    const u = users.find(x => x.id === userId);
    const ref = (u && u.lastActivityAt) || (dossier && (dossier.updatedAt || dossier.createdAt)) || Date.now();
    return Math.max(0, Math.floor((Date.now() - new Date(ref).getTime()) / 864e5));
  };

  // Work queue : chaque ligne = un dossier bloqué sur quelque chose. Catégories :
  //  claims = paiement en attente de confirmation | documents = fichiers d'étudiants à valider
  //  fees = frais de candidature impayés | decisions = candidature en attente de décision
  //  stalled = dossier sans activité depuis plus de N jours (réglage Settings « forgotten after »)
  const waitDays = (date) => Math.max(0, Math.floor((Date.now() - new Date(date || Date.now()).getTime()) / 864e5));
  const dossierByUser = new Map(dossiers.map(d => [d.userId, d]));
  const dossierById = new Map(dossiers.map(d => [d.id, d]));
  const queue = [];
  payments.filter(p => p.status === "PENDING" && studentIds.has(p.userId)).forEach(p => queue.push({
    key: `claim-${p.id}`, cat: "claims", userId: p.userId, tab: "profile",
    reason: `Payment to confirm — ${Number(p.amount || 0)} TND`, days: waitDays(p.createdAt),
  }));
  const docGroups = new Map();
  pendingDocs.forEach(doc => {
    const g = docGroups.get(doc.dossierId) || { n: 0, oldest: doc.createdAt };
    g.n += 1;
    if (new Date(doc.createdAt) < new Date(g.oldest)) g.oldest = doc.createdAt;
    docGroups.set(doc.dossierId, g);
  });
  docGroups.forEach((g, dossierId) => {
    const d = dossierById.get(dossierId);
    if (d) queue.push({ key: `docs-${dossierId}`, cat: "documents", userId: d.userId, tab: "documents",
      reason: `${g.n} document${g.n > 1 ? "s" : ""} to review`, days: waitDays(g.oldest) });
  });
  uniInfos.filter(x => studentIds.has(x.userId)).forEach(x => {
    if (x.status === "AWAITING_PAYMENT") queue.push({ key: `fee-${x.id}`, cat: "fees", userId: x.userId, tab: "universities",
      reason: `Application fee unpaid — ${x.university}`, days: waitDays(x.createdAt) });
    const owner = users.find(u => u.id === x.userId);
    const choiceDone = owner && (owner.stage === "Choice locked" || owner.stage === "Visa");
    if (x.status === "APPLIED" && !choiceDone) queue.push({ key: `dec-${x.id}`, cat: "decisions", userId: x.userId, tab: "universities",
      reason: `Awaiting decision — ${x.university}`, days: waitDays(x.appliedAt || x.createdAt) });
  });
  dossiers.filter(d => isForgottenUser(d.userId)).forEach(d => queue.push({
    key: `stall-${d.id}`, cat: "stalled", userId: d.userId, tab: "profile",
    reason: `No activity for ${idleDays(d.userId, d)} days`, days: idleDays(d.userId, d),
  }));
  queue.sort((a, b) => b.days - a.days);
  const QUEUE_TABS = [["all", "All"], ["claims", "Claims"], ["documents", "Documents"], ["fees", "Fees"], ["decisions", "Decisions"], ["stalled", "Stalled"]];
  // Une seule ligne par étudiant (les motifs d'un même étudiant sont regroupés)
  const CAT_TEXT = {
    claims: n => `${n} payment${n > 1 ? "s" : ""} pending`,
    documents: n => `${n} document${n > 1 ? "s" : ""} to review`,
    fees: n => `${n} unpaid fee${n > 1 ? "s" : ""}`,
    decisions: n => `${n} awaiting decision`,
  };
  const buildRows = (cat) => {
    const src = cat === "all" ? queue : queue.filter(i => i.cat === cat);
    const byStudent = new Map();
    src.forEach(i => {
      const g = byStudent.get(i.userId) || { key: `st-${i.userId}`, userId: i.userId, days: 0, cats: {} };
      g.days = Math.max(g.days, i.days);
      (g.cats[i.cat] = g.cats[i.cat] || []).push(i);
      byStudent.set(i.userId, g);
    });
    const blocked = [...byStudent.values()].map(g => {
      const cats = Object.keys(g.cats);
      const reason = cats.map(c => (c === "stalled" ? `No activity for ${g.cats[c][0].days} days` : CAT_TEXT[c](g.cats[c].length))).join(" · ");
      return { ...g, reason, hot: cats.includes("stalled"), tab: cats.length === 1 ? g.cats[cats[0]][0].tab : "profile" };
    }).sort((a, b) => b.days - a.days);
    if (cat !== "all") return blocked;
    // Onglet « All » : on ajoute aussi les étudiants sans action en attente (après ceux qui attendent)
    const listed = new Set(blocked.map(r => r.userId));
    const others = users.filter(u => !listed.has(u.id)).map(u => ({
      key: `st-${u.id}`, userId: u.id, days: idleDays(u.id, dossierByUser.get(u.id)), cats: {},
      reason: "Nothing pending", hot: false, idle: true, tab: "profile"
    })).sort((a, b) => b.days - a.days);
    return [...blocked, ...others];
  };
  const countOf = (cat) => buildRows(cat).length;
  const queueRows = buildRows(queueTab);
  const visibleTotal = queueRows.length;
  const visibleQueue = queueRows.slice(0, 8);
  const forgotten = dossiers.filter(d => isForgottenUser(d.userId)).slice(0, 3);

  const pipeline = ["Invited", "Onboarded", "Documents", "Applications", "Acceptance", "Choice locked", "Visa"]
    .map(name => ({ name, count: countStage(name) }));


  const [menuOpen, setMenuOpen] = useState(false);
  const [offices, setOffices] = useState([]);
  const [selectedOfficeId, setSelectedOfficeId] = useState(null);
  const btnRef = useRef(null);
  const menuRef = useRef(null);
  const [menuPos, setMenuPos] = useState({ top: 0, left: 0 });

  // Chargement + rechargement des bureaux
  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await getOffices();
        if (active) setOffices(normalizeOffices(res));
      } catch (e) { console.error("offices load", e); }
    };
    load();
    window.addEventListener("office-changed", load);
    return () => { active = false; window.removeEventListener("office-changed", load); };
  }, []);

  // Fermer le menu au clic / toucher extérieur (mobile inclus)
  useEffect(() => {
    const onDown = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target) && btnRef.current && !btnRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
    };
  }, []);

  // Position du menu : reste toujours dans l'écran
  useEffect(() => {
    if (!menuOpen) return;
    const compute = () => {
      const btn = btnRef.current;
      const menu = menuRef.current;
      if (!btn) return;
      const r = btn.getBoundingClientRect();
      const menuH = menu ? menu.getBoundingClientRect().height : 300;
      const menuW = menu ? menu.getBoundingClientRect().width : 240;
      let top = r.bottom + 6;
      if (top + menuH > window.innerHeight - 12 && r.top - menuH - 6 > 12) top = r.top - menuH - 6;
      const left = Math.max(12, Math.min(r.left, window.innerWidth - menuW - 12));
      setMenuPos({ top, left });
    };
    compute();
    const t = setTimeout(compute, 0);
    window.addEventListener("scroll", compute, true);
    window.addEventListener("resize", compute);
    return () => {
      clearTimeout(t);
      window.removeEventListener("scroll", compute, true);
      window.removeEventListener("resize", compute);
    };
  }, [menuOpen]);

  const selectedName = offices.find(o => o.id === selectedOfficeId)?.name || "";

  const stats = [
    { label: "Students", value: students, sub: `${students} students`, bg: "var(--adm-chip-blue-bg)", fg: G.blue, icon: <FiUsers size={18} /> },
    { label: "Reached visa", value: reachedVisa, sub: `${reachedVisa} in visa stage of ${users.length || 0} students`, bg: "var(--adm-info-soft)", fg: G.purple, icon: <FiFolder size={18} /> },
    { label: "Collected", value: `${paid} TND`, sub: "Confirmed payments logged in the ledger", bg: "var(--adm-chip-green-bg)", fg: G.green, icon: <FiCreditCard size={18} /> },
    { label: "Expected", value: `${expected} TND`, sub: `Still owed across ${users.length || 0} students`, bg: "var(--adm-chip-amber-bg)", fg: G.orange, icon: <FiCalendar size={18} /> },
  ];

  const optionStyle = (selected, bold) => ({
    display: "block", width: "100%", textAlign: "left", padding: "10px 12px", borderRadius: 8,
    fontSize: ".85rem", fontWeight: bold ? 600 : 400, color: "var(--adm-text)", cursor: "pointer",
    background: selected ? "var(--adm-surface-solid)" : "transparent", border: "none", marginBottom: 2,
  });

  return (
    <>
      {/* Hero banner */}
      <Hero>
        <HeroLeft>
          <IconSquare><FiHome size={22} color="#fff" /></IconSquare>
          <div style={{ minWidth: 0 }}>
            <HeroTitle>ViaItalia Agency</HeroTitle>
            <HeroSub>Votre console d'administration centrale — suivi des admissions.</HeroSub>
          </div>
        </HeroLeft>
        <HeroActions>
          <span style={{ fontSize: ".75rem", opacity: .7, fontWeight: 600 }}>Intake</span>
          <IntakeBtn
            ref={btnRef}
            aria-expanded={menuOpen}
            aria-controls="intake-menu"
            role="combobox"
            onClick={() => setMenuOpen(v => !v)}
            onKeyDown={(e) => { if (e.key === "Escape") setMenuOpen(false); if (e.key === "Enter") setMenuOpen(true); }}
          >
            <span>{selectedOfficeId ? `2026 intake · ${selectedName}` : "2026 intake"}</span>
            <FiChevronDown size={14} style={{ flexShrink: 0 }} />
          </IntakeBtn>
        </HeroActions>
      </Hero>

      {/* Menu porté au body pour franchir overflow:hidden de la bannière */}
      {menuOpen && createPortal(
        <div
          ref={menuRef}
          id="intake-menu"
          role="listbox"
          aria-label="Bureaux"
          style={{
            position: "fixed", top: menuPos.top || "auto", left: menuPos.left || "auto",
            minWidth: 240, maxWidth: "calc(100vw - 24px)",
            maxHeight: "60vh", overflowY: "auto", overflowX: "hidden",
            background: "var(--adm-panel)", border: "1px solid var(--adm-border)",
            borderRadius: 14, boxShadow: "0 12px 40px rgba(0,0,0,.25)", padding: 10,
            zIndex: 9999,
          }}
        >
          <button onClick={() => { setSelectedOfficeId(null); setMenuOpen(false); }} role="option" aria-selected={selectedOfficeId === null} style={optionStyle(selectedOfficeId === null, true)}>
            Tous les bureaux {selectedOfficeId === null ? "✓" : ""}
          </button>
          {offices.length === 0 ? (
            <div style={{ padding: "7px 10px", fontSize: ".78rem", color: "var(--adm-muted)" }}>
              Aucun bureau — en créer un dans <a href="#/settings" style={{ color: "var(--adm-accent)", textDecoration: "underline" }}>Paramètres</a>
            </div>
          ) : offices.map(o => (
            <button key={o.id} onClick={() => { setSelectedOfficeId(o.id === selectedOfficeId ? null : o.id); setMenuOpen(false); }} role="option" aria-selected={selectedOfficeId === o.id} style={optionStyle(selectedOfficeId === o.id, false)}>
              <span style={{ fontWeight: 700 }}>{o.name}</span>{" "}
              <span style={{ color: "var(--adm-muted)", fontWeight: 400 }}>{o.city ? `· ${o.city}` : ""}</span>{" "}
              {selectedOfficeId === o.id ? "✓" : ""}
            </button>
          ))}
        </div>,
        document.body
      )}

      {/* 4 stat cards */}
      <StatsRow>
        {stats.map(s => (
          <StatCard key={s.label}>
            <StatTop><IconSq $bg={s.bg} $fg={s.fg}>{s.icon}</IconSq></StatTop>
            <StatLabel>{s.label}</StatLabel>
            <StatBig>{s.value}</StatBig>
            <StatCaption>{s.sub}</StatCaption>
          </StatCard>
        ))}
      </StatsRow>

      {/* Forgotten dossiers */}
      {forgotten.length > 0 && (
        <Forgot>
          <ForgotIcon><FiAlertCircle size={18} /></ForgotIcon>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontWeight: 800, fontSize: ".92rem", color: G.text, marginBottom: ".15rem" }}>Forgotten dossiers</div>
            <div style={{ fontSize: ".78rem", color: G.muted }}>
              {forgotten.length} case{forgotten.length > 1 ? "s" : ""} have had no activity for weeks — reach out or close them.
            </div>
            <div style={{ display: "flex", gap: ".5rem", marginTop: ".6rem", flexWrap: "wrap" }}>
              {forgotten.map(d => (
                <span key={d.id} role="button" tabIndex={0} title="Open dossier" onClick={() => { if (typeof openDossier === "function") openDossier(d.userId, "profile"); }} onKeyDown={e => { if ((e.key === "Enter" || e.key === " ") && typeof openDossier === "function") { e.preventDefault(); openDossier(d.userId, "profile"); } }} style={{ cursor: "pointer", display: "flex", alignItems: "center", gap: ".35rem", background: "var(--adm-panel)", border: "1px solid var(--adm-chip-red-text)", borderRadius: 999, padding: ".25rem .6rem", fontSize: ".7rem", fontWeight: 600, color: G.text, maxWidth: "100%" }}>
                  <span style={{ width: 18, height: 18, borderRadius: "50%", background: "linear-gradient(135deg, var(--adm-accent), #0B7A43)", color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: ".6rem", fontWeight: 800, flexShrink: 0 }}>
                    {(d.title || `#${d.id}`).slice(0, 2).toUpperCase()}
                  </span>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{d.title || `Dossier #${d.id}`}</span>
                  <span style={{ color: G.red, fontWeight: 700, flexShrink: 0 }}>{idleDays(d.userId, d)}d silent</span>
                </span>
              ))}
            </div>
          </div>
        </Forgot>
      )}

      {/* Two columns */}
      <TwoCol>
        {/* Gauche — Work queue */}
        <Card>
          <div style={{ marginBottom: ".5rem" }}>
            <SectionTitle style={{ margin: 0 }}>Work queue</SectionTitle>
            <div style={{ fontSize: ".78rem", color: G.muted }}>{countOf("all")} student{countOf("all") === 1 ? "" : "s"} — {buildRows("all").filter(r => !r.idle).length} need you, longest wait first</div>
          </div>
          <TabRow>
            {QUEUE_TABS.map(([key, label]) => (
              <TabBtn key={key} type="button" $a={queueTab === key} onClick={() => setQueueTab(key)}>
                {label} <span style={{ fontSize: ".7rem", color: G.muted }}>{countOf(key)}</span>
              </TabBtn>
            ))}
          </TabRow>
          <WTable>
            <WHead>
              <span style={{ width: 180 }}>STUDENT</span>
              <span style={{ width: 190 }}>BLOCKED ON</span>
              <span style={{ width: 80 }}>WAITING</span>
              <span style={{ width: 70 }} />
            </WHead>
            {visibleQueue.length === 0 ? (
              <WRow><span style={{ color: G.muted, fontSize: ".82rem" }}>{queueTab === "all" ? "Aucun dossier en attente" : "Rien dans cette catégorie"}</span></WRow>
            ) : visibleQueue.map(w => {
              const u = users.find(x => x.id === w.userId);
              const dos = dossierByUser.get(w.userId);
              const stageLabel = u ? stageOfUser(u) : "";
              const name = u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : `Student #${w.userId}`;
              const hot = w.hot;
              return (
                <WRow key={w.key}>
                  <span style={{ display: "flex", alignItems: "center", gap: ".6rem", width: 180 }}>
                    <Avatar>{(u?.firstName || "ST").slice(0, 2).toUpperCase()}</Avatar>
                    <span style={{ fontWeight: 600, fontSize: ".82rem", color: G.text, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis" }}>
                      {name}
                      {stageLabel && <span style={{ display: "block", fontSize: ".65rem", color: G.muted, fontWeight: 400 }}>Stage {stageLabel}</span>}
                    </span>
                  </span>
                  <span style={{ width: 190, fontSize: ".78rem", color: w.idle ? G.muted : (hot ? G.red : G.orange), fontWeight: w.idle ? 500 : 700, display: "flex", alignItems: "center", gap: ".25rem" }}>
                    <span style={{ width: 6, height: 6, borderRadius: "50%", background: w.idle ? G.muted : (hot ? G.red : G.orange), flexShrink: 0 }} /> {w.reason}
                  </span>
                  <span style={{ width: 80, fontWeight: 800, color: w.idle ? G.muted : (hot ? G.red : G.text), fontSize: ".85rem" }}>{w.idle ? "—" : `${w.days}d`}</span>
                  <button
                    type="button"
                    onClick={() => { if (typeof openDossier === "function") openDossier(w.userId, w.tab); }}
                    aria-label={`Open dossier of ${name}`}
                    style={{ width: 70, fontSize: ".75rem", fontWeight: 700, color: G.green, border: "1px solid var(--adm-border)", padding: ".2rem .5rem", borderRadius: 999, background: "var(--adm-panel)", cursor: "pointer", fontFamily: "inherit" }}
                  >Open</button>
                </WRow>
              );
            })}
          </WTable>
        </Card>

        {/* Droite — Pipeline */}
        <Card>
          <div style={{ marginBottom: ".5rem" }}>
            <SectionTitle style={{ margin: 0 }}>Pipeline</SectionTitle>
            <div style={{ fontSize: ".75rem", color: G.muted }}>every student sits in exactly one stage — click a bar to filter</div>
          </div>
          {pipeline.map(p => (
            <BarRow key={p.name}>
              <BarName>{p.name}</BarName>
              <BarTrack>
                <BarFill $w={Math.max(8, Math.min(100, (p.count / Math.max(1, users.length)) * 100))}>{p.count > 0 ? p.count : ""}</BarFill>
              </BarTrack>
            </BarRow>
          ))}
        </Card>
      </TwoCol>

      {/* Float chat */}
      <FloatBtn
        type="button"
        aria-label="Open messages"
        title="Messages"
        onClick={() => { if (typeof openMessages === "function") openMessages(); }}
      >
        <FiMessageSquare size={20} />
        {unread > 0 && <BadgeRed>{unread > 9 ? "9+" : unread}</BadgeRed>}
      </FloatBtn>
    </>
  );
}