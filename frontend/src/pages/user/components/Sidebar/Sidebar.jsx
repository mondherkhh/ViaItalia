import React, { useEffect, useRef } from 'react';
import { animateSidebarSlide, animateSidebarItem } from '../../utils/animations';
import { useLanguage } from '../../../../contexts/LanguageContext';
import { useAuth } from '../../../../context/AuthContext';
import { getDesktopMenuGroups, isMenuItemVisible } from '../navigation/menuConfig';
import {
  SidebarContainer,
  SidebarList,
  SidebarItem,
  SidebarButton,
  SidebarIcon,
  SidebarText,
  SidebarBadge,
  SidebarSection,
  SidebarSectionTitle,
  SidebarDivider,
  SidebarBackdrop
} from './Sidebar.styles';
import {
  PanelBrand,
  PanelBrandTitle,
  PanelBrandSub,
  PanelProfile,
  PanelAvatar,
  PanelProfileInfo,
  PanelProfileName,
  PanelProfileEmail,
  PanelLogoutButton,
} from '../../../../components/layout/shell.styles';

const Sidebar = ({ activeMenu, menuItems, onMenuClick, isCollapsed = false, onLogout }) => {
  const sidebarRef = useRef(null);
  const itemRefs = useRef([]);
  const { language } = useLanguage();
  const { user, logout } = useAuth();
  const t = (key) => {
    if (language === 'fr') {
      const map = {
        'Messagerie': 'Messagerie',
        'Annonces': 'Annonces',
        'Utilisateurs': 'Utilisateurs',
        'Rendez-vous': 'Rendez-vous',
        'Contrats': 'Contrats',
        'Dossiers': 'Dossiers',
        'Formulaires d\'étude': 'Formulaires d\'étude',
        'Paiements': 'Paiements',
        'Invoices': 'Factures',
        'University Programs': 'Programmes Universitaires',
        'Avis clients': 'Avis clients',
        'other': 'Autre',
      };
      return map[key] || key;
    }
    return key;
  };

  // Animate sidebar on mount
  useEffect(() => {
    if (sidebarRef.current) {
      animateSidebarSlide(sidebarRef.current);

      // Animate individual items with stagger
      itemRefs.current.forEach((ref, index) => {
        if (ref) {
          animateSidebarItem(ref, index * 0.1);
        }
      });
    }
  }, []);

  const handleMenuClick = (menuId) => {
    if (onMenuClick) {
      onMenuClick(menuId);
    }
  };

  const getBadgeCount = (menuId) => {
    // You can implement badge logic here based on your data
    // For example, unread messages count, pending appointments, etc.
    switch (menuId) {
      case 'messagerie':
        return 0; // Would come from messaging hook
      case 'rendezvous':
        return 0; // Would come from appointments hook
      case 'dossier':
        return 0; // Would come from dossier hook
      default:
        return 0;
    }
  };

  const renderMenuItem = (item, index) => {
    const isActive = activeMenu === item.id;
    const badgeCount = getBadgeCount(item.id);

    return (
      <SidebarItem key={item.id}>
        <SidebarButton
          ref={el => itemRefs.current[index] = el}
          $isActive={isActive}
          onClick={() => handleMenuClick(item.id)}
        >
          <SidebarIcon>{item.icon}</SidebarIcon>
          <SidebarText>{t(item.text)}</SidebarText>
          {badgeCount > 0 && (
            <SidebarBadge $red={item.badgeRed !== false}>{badgeCount}</SidebarBadge>
          )}
        </SidebarButton>
      </SidebarItem>
    );
  };

  // Navigation comes from the shared client menu config so the desktop
  // sidebar and the mobile drawer always expose the exact same links.
  const menuGroups = getDesktopMenuGroups();
  const visibleItems = (menuItems || []).filter(isMenuItemVisible);

  return (
    <SidebarContainer ref={sidebarRef}>
      <PanelBrand>
        <PanelBrandTitle>Via Italia</PanelBrandTitle>
        <PanelBrandSub>ESPACE ÉTUDIANT</PanelBrandSub>
      </PanelBrand>
      {menuGroups.map(group => (
        <SidebarSection key={group.id}>
          <SidebarSectionTitle>{group.title}</SidebarSectionTitle>
          <SidebarList>
            {group.items.map((item, idx) => renderMenuItem(item, idx))}
          </SidebarList>
        </SidebarSection>
      ))}

      {/* نفس بطاقة المستخدم متاع الأدمن، مع زر Déconnexion صريح */}
      <PanelProfile>
        <PanelAvatar>{user?.firstName?.[0] || ''}{user?.lastName?.[0] || ''}</PanelAvatar>
        <PanelProfileInfo>
          <PanelProfileName>{user?.firstName} {user?.lastName}</PanelProfileName>
          <PanelProfileEmail>{user?.email}</PanelProfileEmail>
        </PanelProfileInfo>
        <PanelLogoutButton type="button" onClick={onLogout} aria-label="Déconnexion">
          Déconnexion
        </PanelLogoutButton>
      </PanelProfile>
    </SidebarContainer>
  );
};

export default Sidebar;