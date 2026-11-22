/**
 * Shell مشترك بين dashboard العميل و dashboard الأدمن.
 * أي تغيير في الـ layout (عرض الـ sidebar، الـ radius، المسافات...) يتعمل هنا مرة وحدة.
 * الألوان كلها من tokens `--adm-*` في styles/theme.css.
 */
import styled, { css } from "styled-components";

/* ───────────── Page shell ───────────── */

export const ShellRoot = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  overflow-x: hidden;
  color: var(--adm-text);
  font-family: var(--font-main);
  background-color: var(--adm-bg);
  background-image:
    linear-gradient(to right, var(--adm-grid) 1px, transparent 1px),
    linear-gradient(to bottom, var(--adm-grid) 1px, transparent 1px);
  background-size: 32px 32px;
  transition: background-color 220ms ease, color 220ms ease;

  @media (max-width: 768px) {
    flex-direction: column;
  }
`;

/* $collapseAt: العرض (px) اللي تحتو الـ sidebar تتحول drawer (الأدمن 768، العميل 1024) */
export const ShellMain = styled.div`
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  padding: 1.25rem 1.25rem 0 0;

  @media (max-width: ${(p) => p.$collapseAt || 768}px) {
    padding: 1rem 1rem 0;
  }
`;

export const ShellContent = styled.div`
  flex: 1;
  min-width: 0;
  padding: 0.5rem 0 2.5rem;

  @media (max-width: 768px) {
    padding-bottom: 5rem;
  }
`;

/* ───────────── Header bar ───────────── */

export const HeaderBar = styled.header`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
  min-width: 0;
  min-height: 72px;
  padding: 0.85rem 1.25rem;
  margin-bottom: 1.25rem;
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 20px;
  box-shadow: var(--adm-shadow);

  @media (max-width: 700px) {
    gap: 0.5rem;
    padding: 0.6rem 0.7rem;
    border-radius: 18px;
    margin-bottom: 1rem;
  }
`;

export const HeaderIconButton = styled.button`
  width: 38px;
  height: 38px;
  flex-shrink: 0;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  border: 1px solid var(--adm-border);
  background: var(--adm-surface);
  color: var(--adm-text);
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: var(--adm-accent-soft);
    color: var(--adm-accent);
    border-color: var(--adm-accent-soft);
  }

  @media (max-width: 380px) {
    width: 34px;
    height: 34px;
    border-radius: 9px;
  }
`;

export const HeaderPrimaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.4rem;
  height: 38px;
  padding: 0 16px;
  flex-shrink: 0;
  white-space: nowrap;
  font-size: 13px;
  font-weight: 700;
  color: #fff;
  background: var(--adm-accent);
  border: none;
  border-radius: 999px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover:not(:disabled) {
    filter: brightness(1.08);
    box-shadow: var(--adm-shadow);
  }
  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }
`;

export const HeaderSearchInput = styled.input`
  width: 100%;
  height: 38px;
  padding: 0.45rem 0.8rem 0.45rem 2.2rem;
  border-radius: 999px;
  border: 1px solid var(--adm-border);
  background: var(--adm-surface);
  color: var(--adm-text);
  font-size: 0.82rem;
  outline: none;
  transition: all 0.2s ease;

  &::placeholder {
    color: var(--adm-muted);
  }
  &:focus {
    border-color: var(--adm-accent);
    box-shadow: 0 0 0 3px var(--adm-accent-soft);
  }
`;

/* ───────────── Side panel (sidebar flottante) ───────────── */

export const SidePanel = styled.aside`
  position: sticky;
  top: 1.25rem;
  align-self: flex-start;
  flex-shrink: 0;
  width: 250px;
  height: calc(100vh - 2.5rem);
  margin: 1.25rem;
  padding: 1.25rem 0.75rem;
  display: flex;
  flex-direction: column;
  gap: 0.25rem;
  overflow-y: auto;
  color: var(--adm-text);
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 24px;
  box-shadow: var(--adm-shadow);
  scrollbar-width: thin;
`;

export const PanelBrand = styled.div`
  padding: 0 0.75rem 1rem;
  margin-bottom: 0.75rem;
  border-bottom: 1px solid var(--adm-border);
`;
export const PanelBrandTitle = styled.div`
  font-weight: 900;
  font-size: 1.15rem;
  letter-spacing: -0.02em;
  color: var(--adm-text);
`;
export const PanelBrandSub = styled.div`
  margin-top: 0.25rem;
  font-size: 0.65rem;
  text-transform: uppercase;
  letter-spacing: 0.18em;
  color: var(--adm-muted);
`;
export const PanelGroupTitle = styled.div`
  padding: 0.5rem 0.75rem 0.25rem;
  font-size: 0.6rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.16em;
  color: var(--adm-muted);
`;

/* عنصر قائمة: base + active (مشترك بين الأدمن والعميل) */
export const navItemBase = css`
  width: 100%;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  padding: 0.65rem 0.75rem;
  text-align: left;
  font-size: 0.85rem;
  font-weight: 500;
  line-height: 1.35;
  color: var(--adm-muted);
  background: transparent;
  border: none;
  border-radius: 10px;
  cursor: pointer;
  transition: all 0.15s ease;

  &:hover {
    background: var(--adm-hover);
    color: var(--adm-text);
  }
`;

export const navItemActive = css`
  background: var(--adm-accent-soft);
  color: var(--adm-accent);
  font-weight: 600;

  &:hover {
    background: var(--adm-accent-soft);
    color: var(--adm-accent);
  }
`;

export const navBadge = css`
  margin-left: auto;
  flex-shrink: 0;
  padding: 0.15rem 0.45rem;
  font-size: 0.7rem;
  font-weight: 700;
  border-radius: 999px;
  background: var(--adm-chip-gray-bg);
  color: var(--adm-chip-gray-text);
`;

export const navBadgeRed = css`
  background: var(--adm-danger-soft);
  color: var(--adm-danger);
`;

/* بطاقة المستخدم تحت الـ sidebar */
export const PanelProfile = styled.div`
  margin-top: auto;
  padding: 0.75rem;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  border-top: 1px solid var(--adm-border);
`;
export const PanelAvatar = styled.div`
  position: relative;
  width: 36px;
  height: 36px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--adm-accent);
  color: #fff;
  font-weight: 700;
  font-size: 0.85rem;

  &::after {
    content: "";
    position: absolute;
    right: 2px;
    bottom: 2px;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--adm-chip-green-text);
    border: 2px solid var(--adm-panel);
  }
`;
export const PanelProfileInfo = styled.div`
  min-width: 0;
  flex: 1;
`;
export const PanelProfileName = styled.div`
  font-weight: 700;
  font-size: 0.82rem;
  color: var(--adm-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
export const PanelProfileEmail = styled.div`
  font-size: 0.7rem;
  color: var(--adm-muted);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
export const PanelLogoutButton = styled.button`
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.4rem;
  background: none;
  border: none;
  color: var(--adm-muted);
  font-size: 0.8rem;
  text-decoration: underline;
  white-space: nowrap;
  cursor: pointer;

  &:hover {
    color: var(--adm-danger);
  }
`;
