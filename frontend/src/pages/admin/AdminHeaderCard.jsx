import React from "react";
import styled from "styled-components";
import { FiSearch, FiSun, FiMoon, FiBell, FiMenu, FiX, FiUserPlus } from "react-icons/fi";
import { HeaderBar, HeaderIconButton, HeaderPrimaryButton, HeaderSearchInput } from "../../components/layout/shell.styles";

/* الـ header والأزرار مشتركة مع العميل: components/layout/shell.styles.js */
const HeaderPanel = styled(HeaderBar)`
  flex-wrap: nowrap;
`;

const Left = styled.div`
  display: flex; align-items: center; gap: 1rem; min-width: 0; flex: 1 1 auto;
  @media (max-width: 700px) { gap: .65rem; }
`;
const TitleArea = styled.div` min-width: 0; flex: 1; `;
const Title = styled.h1`
  font-size: clamp(1rem, 4.6vw, 1.25rem); font-weight: 800; color: var(--adm-text);
  margin: 0; line-height: 1.2; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
`;
const Subtitle = styled.div`
  font-size: .78rem; color: var(--adm-muted); margin-top: .15rem;
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
  @media (max-width: 700px) { font-size: .72rem; }
`;

/* Bloc de droite : toujours sur UNE ligne, collé à droite */
const Right = styled.div`
  display: flex; align-items: center; justify-content: flex-end; gap: .75rem;
  flex-wrap: nowrap; flex: 0 1 auto; min-width: 0; margin-left: auto;
  @media (max-width: 700px) { flex-shrink: 0; gap: .4rem; width: auto; }
`;

/* Recherche : masquée sur téléphone, peut se réduire si la place manque */
const SearchBox = styled.div`
  position: relative; flex: 0 1 260px; width: 260px; min-width: 120px;
  @media (max-width: 700px) { display: none; }
`;
const SearchInput = HeaderSearchInput;
const SearchIcon = styled.span` position: absolute; left: .75rem; top: 50%; transform: translateY(-50%); color: var(--adm-muted); pointer-events: none; `;

const IconBtn = HeaderIconButton;

/* Bouton menu : ☰ quand fermé, ✕ quand ouvert (état lu sur <body>, posé par la barre latérale) */
const MenuBtn = styled(IconBtn)`
  .ic-close { display: none; }
  &[aria-expanded="true"] .ic-menu,
  body[data-adm-sidebar-open="1"] & .ic-menu { display: none; }
  &[aria-expanded="true"] .ic-close,
  body[data-adm-sidebar-open="1"] & .ic-close { display: block; }

  @media (max-width: 700px) {
    width: 46px; height: 46px; border-radius: 14px;
    background: var(--adm-panel); box-shadow: var(--adm-shadow);
  }
`;

const InviteBtn = styled(HeaderPrimaryButton)`
  @media (max-width: 700px) { padding: 0; width: 38px; border-radius: 10px; }
  @media (max-width: 380px) { width: 34px; height: 34px; }
`;

const InviteLabel = styled.span`
  @media (max-width: 700px) { display: none; }
`;

const subtitles = {
  dashboard: "Tableau de Bord Administrateur",
  messagerie: "Every conversation with your students, in one place.",
  annonces: "What changed while you were away, and what needs you now.",
  users: "Gérer les utilisateurs du système",
  appointments: "Planifier et suivre les rendez-vous",
  contracts: "Contrats et accords",
  dossiers: "Suivi des dossiers étudiants",
  studyForms: "Formulaires d'étude",
  payments: "Fees, payments and outstanding balances.",
  calendar: "Your agency's events and deadlines. Items assigned to a student are also shown to that student.",
  receipts: "Reçus et factures",
  "university-programs": "Programmes universitaires",
  reviews: "Avis et retours clients",
  settings: "Agency profile, team and services.",
};

const titles = {
  dashboard: "Tableau de Bord",
  messagerie: "Messages",
  annonces: "Alerts",
  users: "Utilisateurs",
  appointments: "Rendez-vous",
  contracts: "Contrats",
  dossiers: "Dossiers",
  studyForms: "Formulaires d'étude",
  payments: "Payments",
  calendar: "Calendar",
  receipts: "Invoices",
  "university-programs": "University Programs",
  reviews: "Avis clients",
  settings: "Settings",
};

export default function AdminHeaderCard({ activeMenu, theme, toggleTheme, sidebarOpen, onToggleSidebar, notifications = 0, onInvite = () => {} }) {
  return (
    <HeaderPanel data-adm-header>
      <Left>
        <MenuBtn
          onClick={onToggleSidebar}
          aria-label="Menu"
          aria-expanded={sidebarOpen ? "true" : "false"}
        >
          <FiMenu className="ic-menu" size={22} />
          <FiX className="ic-close" size={24} />
        </MenuBtn>
        <TitleArea>
          <Title>{titles[activeMenu] || "Tableau de Bord Administrateur"}</Title>
          <Subtitle>{subtitles[activeMenu] || "Tableau de Bord Administrateur"}</Subtitle>
        </TitleArea>
      </Left>
      <Right>
        <SearchBox>
          <SearchIcon><FiSearch size={16} /></SearchIcon>
          <SearchInput placeholder="Rechercher..." disabled />
        </SearchBox>
        <IconBtn onClick={toggleTheme} aria-label="Thème">
          {theme === "dark" ? <FiSun size={18} /> : <FiMoon size={18} />}
        </IconBtn>
        <IconBtn aria-label="Notifications" style={{ position: "relative" }}>
          <FiBell size={18} />
          {notifications > 0 && (
            <span style={{ position: "absolute", top: 4, right: 4, width: 10, height: 10, borderRadius: "50%", background: "var(--adm-danger)", border: "2px solid var(--adm-panel)", display: "block" }} />
          )}
        </IconBtn>
        <InviteBtn onClick={onInvite} aria-label="Invite student" title="Invite student">
          <FiUserPlus size={16} />
          <InviteLabel>Invite student</InviteLabel>
        </InviteBtn>
      </Right>
    </HeaderPanel>
  );
}