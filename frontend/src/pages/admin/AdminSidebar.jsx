import React, { useState, useLayoutEffect, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { FiLayout, FiUsers, FiMessageSquare, FiBell, FiCreditCard, FiArchive, FiBookOpen, FiStar, FiCalendar, FiSettings, FiLogOut } from "react-icons/fi";
import {
  SidePanel, PanelBrand, PanelBrandTitle, PanelBrandSub, PanelGroupTitle,
  PanelProfile, PanelAvatar, PanelProfileInfo, PanelProfileName, PanelProfileEmail, PanelLogoutButton,
  navItemBase, navItemActive, navBadge, navBadgeRed,
} from "../../components/layout/shell.styles";

/* الـ panel والعناصر مشتركة مع العميل: components/layout/shell.styles.js.
   هنا نزيد غير سلوك التليفون (menu عايم يتحط في <body>). */
const Panel = styled(SidePanel)`
  /* ===== TELEPHONE : carte FIXE à l'écran, sous l'en-tête ===== */
  @media (max-width: 768px) {
    position: fixed;
    top: var(--adm-top, 72px); left: 8px; right: auto; bottom: auto; margin: 0;
    align-self: auto;
    width: min(78vw, 290px);
    height: auto;
    max-height: calc(100dvh - var(--adm-top, 72px) - 16px);
    overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch;
    scrollbar-width: none;
    &::-webkit-scrollbar { display: none; }
    border-radius: 22px; padding: .5rem; gap: .15rem;
    box-shadow: 0 18px 50px rgba(10,20,15,.22);
    z-index: 1000;
    opacity: 0; visibility: hidden; pointer-events: none;
    transform: translateY(-8px) scale(.98); transform-origin: top left;
    transition: opacity .18s ease, transform .18s ease, visibility .18s;
    &.open { opacity: 1; visibility: visible; pointer-events: auto; transform: none; }
  }
`;

const Backdrop = styled.div`
  display: none;
  @media (max-width: 768px) {
    display: block; position: fixed;
    top: var(--adm-top, 72px); left: 0; right: 0; bottom: 0; z-index: 999;
    background: rgba(10, 20, 15, .3);
    opacity: 0; visibility: hidden; transition: opacity .18s ease, visibility .18s;
    &.open { opacity: 1; visibility: visible; }
  }
`;

const Brand = styled(PanelBrand)`
  @media (max-width: 768px) { display: none; }
`;
const BrandTitle = PanelBrandTitle;
const BrandSub = PanelBrandSub;

const GroupTitle = styled(PanelGroupTitle)`
  @media (max-width: 768px) { display: none; }
`;

const Item = styled.button`
  ${navItemBase}
  &.active { ${navItemActive} }
  .icon { font-size: 1.05rem; width: 1.05rem; height: 1.05rem; flex-shrink: 0; }
  .label { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .badge { ${navBadge} }
  .badge-red { ${navBadgeRed} }

  @media (max-width: 768px) {
    min-height: 44px; padding: .6rem .75rem; gap: .9rem; font-size: .88rem; border-radius: 12px;
    color: var(--adm-text);
    .icon { font-size: 1.2rem; width: 1.2rem; height: 1.2rem; }
    .badge { font-size: .65rem; padding: .1rem .4rem; }
    &.active { color: var(--adm-accent); }
  }
`;

const ProfileCard = styled(PanelProfile)`
  @media (max-width: 768px) { margin-top: .1rem; padding: .2rem 0 0; border-top: none; }
`;
const Avatar = styled(PanelAvatar)`
  @media (max-width: 768px) { display: none; }
`;
const ProfileInfo = styled(PanelProfileInfo)`
  @media (max-width: 768px) { display: none; }
`;
const ProfileName = PanelProfileName;
const ProfileEmail = PanelProfileEmail;
const LogoutBtn = styled(PanelLogoutButton)`
  .lo-icon { display: none; }
  @media (max-width: 768px) {
    width: 100%; min-height: 44px; text-decoration: none; font-size: .88rem; font-weight: 500; color: var(--adm-danger);
    padding: .6rem .75rem; gap: .9rem; border-radius: 12px; text-align: left;
    .lo-icon { display: block; width: 1.2rem; height: 1.2rem; flex-shrink: 0; }
    &:hover { background: var(--adm-danger-soft); }
  }
`;
const Version = styled.div`
  font-size: .6rem; color: var(--adm-muted); padding: 0 .75rem .5rem; text-align: center;
  @media (max-width: 768px) { display: none; }
`;

const MOBILE_QUERY = "(max-width: 768px)";

export default function AdminSidebar({ activeMenu, onSelect, user, onLogout, open, onClose = () => {}, counts }) {
  const panelRef = useRef(null);
  const [menuTop, setMenuTop] = useState(72);
  const [isMobile, setIsMobile] = useState(
    typeof window !== "undefined" && window.matchMedia ? window.matchMedia(MOBILE_QUERY).matches : false
  );

  /* Prévient l'en-tête que le menu est ouvert (pour afficher la croix ✕) */
  useEffect(() => {
    document.body.setAttribute("data-adm-sidebar-open", open ? "1" : "0");
    return () => document.body.removeAttribute("data-adm-sidebar-open");
  }, [open]);

  /* Détecte téléphone / ordinateur */
  useEffect(() => {
    if (!window.matchMedia) return;
    const mq = window.matchMedia(MOBILE_QUERY);
    const onChange = () => setIsMobile(mq.matches);
    onChange();
    if (mq.addEventListener) mq.addEventListener("change", onChange);
    else mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener("change", onChange);
      else mq.removeListener(onChange);
    };
  }, []);

  /* Mesure le bas de l'en-tête pour placer le menu juste en dessous */
  useLayoutEffect(() => {
    if (!isMobile || !open) return;
    const h = document.querySelector("[data-adm-header]");
    if (h) setMenuTop(Math.max(0, Math.round(h.getBoundingClientRect().bottom)) + 8);
  }, [isMobile, open]);

  /* Ferme le menu quand on touche en dehors (page, fond sombre…) */
  useEffect(() => {
    if (!isMobile || !open) return;
    const onOutside = (e) => {
      if (panelRef.current && panelRef.current.contains(e.target)) return; // dans le menu : on ignore
      if (e.target.closest && e.target.closest("[data-adm-header]")) return; // l'en-tête (bouton ☰/✕) gère lui-même
      onClose();
    };
    document.addEventListener("pointerdown", onOutside, true);
    return () => document.removeEventListener("pointerdown", onOutside, true);
  }, [isMobile, open, onClose]);

  const allowed = (user?.allowedSections || []);
  const isAgent = user?.isAgent === true || user?.role === "AGENT";
  const sidebarToSection = {
    dashboard: "dashboard", dossiers: "students", messagerie: "messages",
    annonces: "alerts", anonces: "alerts",
    users: "users", payments: "payments", receipts: "invoices", "university-programs": "programs",
    universityPrograms: "programs", reviews: "reviews", calendar: "calendar", settings: "settings"
  };
  const visible = (id) => {
    if (!isAgent) return true;
    const sec = sidebarToSection[id] || id;
    if (sec === "settings") return false;
    return allowed.includes(sec);
  };
  const groups = [
    { title: "WORKSPACE", items: [
      { id: "dashboard", icon: FiLayout, label: "Dashboard", badge: null },
      { id: "dossiers", icon: FiUsers, label: "Students", badge: null },
      { id: "messagerie", icon: FiMessageSquare, label: "Messages", badge: counts?.messagerie ?? 3, badgeRed: true },
      { id: "annonces", icon: FiBell, label: "Alerts", badge: counts?.annonces ?? 1, badgeRed: true },
      { id: "users", icon: FiUsers, label: "Utilisateurs", badge: null },
    ]},
    { title: "FINANCE", items: [
      { id: "payments", icon: FiCreditCard, label: "Payments", badge: null },
      { id: "receipts", icon: FiArchive, label: "Invoices", badge: null },
    ]},
    { title: "CONTENT", items: [
      { id: "university-programs", icon: FiBookOpen, label: "University Programs", badge: null },
      { id: "reviews", icon: FiStar, label: "Avis clients", badge: null },
    ]},
    { title: "INTERNAL", items: [
      { id: "calendar", icon: FiCalendar, label: "Calendar", badge: (counts?.calendarOverdue ? counts.calendarOverdue : 0) > 0 ? counts.calendarOverdue : null, disabled: false },
      { id: "settings", icon: FiSettings, label: "Settings", badge: null, disabled: false },
    ]},
  ];

  const content = (
    <>
      <Backdrop
        className={open ? "open" : ""}
        style={{ "--adm-top": `${menuTop - 8}px` }}
        onClick={onClose}
        aria-hidden="true"
      />
      <Panel
        ref={panelRef}
        className={open ? "open" : ""}
        style={{ "--adm-top": `${menuTop}px` }}
        role="navigation"
        aria-label="Menu principal"
      >
        <Brand>
          <BrandTitle>Via Italia</BrandTitle>
          <BrandSub>AGENCY CONSOLE</BrandSub>
        </Brand>
        {groups.map((g) => {
          const visibleItems = g.items.filter((it) => visible(it.id));
          if (visibleItems.length === 0) return null;
          return (
            <React.Fragment key={g.title}>
              <GroupTitle>{g.title}</GroupTitle>
              {visibleItems.map((it) => (
                <Item
                  key={it.id}
                  className={activeMenu === it.id ? "active" : ""}
                  onClick={() => { if (!it.disabled) { onSelect(it.id); onClose(); } }}
                  style={it.disabled ? { opacity: 0.55, pointerEvents: "none" } : {}}
                >
                  <it.icon className="icon" />
                  <span className="label">{it.label}</span>
                  {it.badge ? (
                    <span className={`badge ${it.badgeRed ? "badge-red" : ""}`}>{it.badge}</span>
                  ) : null}
                </Item>
              ))}
            </React.Fragment>
          );
        })}
        <Version>v2.4.0</Version>
        <ProfileCard>
          <Avatar>{user?.firstName?.[0] || "A"}{user?.lastName?.[0] || "D"}</Avatar>
          <ProfileInfo>
            <ProfileName>{user?.firstName} {user?.lastName}{isAgent ? <span style={{ fontSize: "0.65rem", color: "var(--adm-accent)", marginLeft: 4, fontWeight: 600 }}>Agent</span> : null}</ProfileName>
            <ProfileEmail>{user?.email}</ProfileEmail>
          </ProfileInfo>
          <LogoutBtn onClick={onLogout} aria-label="Déconnexion">
            <FiLogOut className="lo-icon" />
            Déconnexion
          </LogoutBtn>
        </ProfileCard>
      </Panel>
    </>
  );

  /* Téléphone : le menu est rendu dans <body> en position fixe.
     Ordinateur : reste dans la mise en page normale. */
  if (isMobile) {
    return createPortal(content, document.body);
  }
  return content;
}