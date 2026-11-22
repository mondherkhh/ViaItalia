import styled from 'styled-components';
import {
  SidePanel,
  navItemBase,
  navItemActive,
  navBadge,
  navBadgeRed,
} from '../../../../components/layout/shell.styles';

/* نفس الـ panel متاع الأدمن (components/layout/shell.styles.js) */
export const SidebarContainer = styled(SidePanel)``;

export const SidebarList = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;
`;

export const SidebarItem = styled.li`
  margin-bottom: 2px;
`;

export const SidebarButton = styled.button`
  ${navItemBase}
  ${props => props.$isActive && navItemActive}

  &:active {
    transform: scale(0.99);
  }
`;

export const SidebarIcon = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  text-align: center;
  flex-shrink: 0;

  svg {
    width: 1.05rem;
    height: 1.05rem;
    stroke-width: 2;
  }
`;

export const SidebarText = styled.span`
  flex: 1;
  min-width: 0;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

export const SidebarBadge = styled.span`
  ${navBadge}
  ${props => props.$red !== false && navBadgeRed}
`;

export const SidebarSection = styled.div`
  margin-bottom: 0.25rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;

  &:last-child {
    margin-bottom: 0;
  }
`;

export const SidebarSectionTitle = styled.div`
  padding: 0.5rem 0.75rem 0.25rem;
  font-size: 0.6rem;
  font-weight: 600;
  color: var(--adm-muted);
  text-transform: uppercase;
  letter-spacing: 0.16em;
`;

export const SidebarDivider = styled.div`
  height: 1px;
  background: var(--adm-border);
  margin: 1rem 0;
`;

export const SidebarBackdrop = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(10, 20, 15, 0.3);
  z-index: 998;
`;
