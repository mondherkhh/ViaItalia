import styled, { keyframes } from "styled-components";

const fadeUp = keyframes`
  from { opacity: 0; transform: translateY(14px); }
  to   { opacity: 1; transform: translateY(0); }
`;

const shimmer = keyframes`
  0%   { background-position: -200% center; }
  100% { background-position:  200% center; }
`;

/*
  Thèmes : le mode sombre est le style par défaut.
  Le mode clair est appliqué via body.theme-light / data-theme="light".
  Les cartes ont un fond SOLIDE (pas de dégradé hérité) pour rester
  lisibles quel que soit le fond de la page.
*/
const LIGHT = `:root[data-theme="light"] &&, body[data-theme="light"] &&, body.theme-light &&`;

/* ─── Page wrapper ─────────────────────────────────────────── */

export const DashboardContainer = styled.div`
  padding: 1.5rem 1.5rem 2rem;
  max-width: 1200px;
  margin: 0 auto;
  min-height: 0;
  animation: ${fadeUp} 0.45s ease both;

  @media (max-width: 768px) { padding: 0.75rem 1rem 1.5rem; }
`;

/* ─── Header ───────────────────────────────────────────────── */

export const DashboardHeader = styled.div`
  margin-bottom: 1.5rem;
`;

export const DashboardTitle = styled.h1`
  font-size: clamp(1.5rem, 3.2vw, 2rem);
  font-weight: 700;
  color: var(--adm-text);
  margin: 0 0 0.25rem;
  letter-spacing: -0.02em;
  line-height: 1.2;

  ${LIGHT} { color: var(--adm-text); }
`;

export const DashboardSubtitle = styled.p`
  font-size: 0.95rem;
  color: color-mix(in srgb, var(--adm-text) 60%, transparent);
  margin: 0;

  ${LIGHT} { color: var(--adm-muted); }
`;

/* ─── Welcome banner ───────────────────────────────────────── */

export const WelcomeCard = styled.div`
  position: relative;
  overflow: hidden;
  background: linear-gradient(135deg, var(--adm-surface-solid) 0%, var(--adm-surface) 100%);
  border: 1px solid color-mix(in srgb, var(--adm-text) 10%, transparent);
  border-radius: 20px;
  padding: 1.5rem 2rem;
  margin-bottom: 1.25rem;
  box-shadow:
    0 10px 30px color-mix(in srgb, var(--adm-text) 30%, transparent),
    inset 0 1px 0 color-mix(in srgb, var(--adm-text) 6%, transparent);

  /* halo vert décoratif */
  &::before {
    content: '';
    position: absolute;
    top: -60%;
    right: -10%;
    width: 340px;
    height: 340px;
    border-radius: 50%;
    background: radial-gradient(circle, color-mix(in srgb, var(--adm-accent) 28%, transparent) 0%, transparent 65%);
    pointer-events: none;
  }

  ${LIGHT} {
    background: linear-gradient(135deg, var(--adm-panel) 0%, var(--adm-surface) 100%);
    border-color: color-mix(in srgb, var(--adm-text) 8%, transparent);
    box-shadow: 0 10px 30px color-mix(in srgb, var(--adm-text) 7%, transparent);

    &::before {
      background: radial-gradient(circle, color-mix(in srgb, var(--adm-accent) 18%, transparent) 0%, transparent 65%);
    }
  }

  @media (max-width: 480px) { padding: 1.25rem; }
`;

export const WelcomeMessage = styled.div`
  position: relative;
  font-size: clamp(1.2rem, 2.6vw, 1.6rem);
  font-weight: 700;
  color: var(--adm-text);
  margin-bottom: 0.25rem;
  letter-spacing: -0.01em;

  ${LIGHT} { color: var(--adm-text); }
`;

export const WelcomeUser = styled.span`
  background: linear-gradient(90deg, var(--adm-accent), var(--adm-accent), var(--adm-accent));
  background-size: 200% auto;
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  animation: ${shimmer} 4s linear infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export const WelcomeSubtext = styled.p`
  position: relative;
  margin: 0;
  font-size: 0.9rem;
  color: color-mix(in srgb, var(--adm-text) 65%, transparent);

  ${LIGHT} { color: var(--adm-muted); }
`;

/* ─── Section grid ─────────────────────────────────────────── */

export const SectionGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 1rem;
  margin-bottom: 1.25rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

/* SectionCard doit être défini AVANT CardPaiement (sinon erreur d'initialisation) */
export const SectionCard = styled.div`
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  background: var(--adm-surface-solid);
  border: 1px solid color-mix(in srgb, var(--adm-text) 8%, transparent);
  border-radius: 16px;
  padding: 1.25rem 1.4rem;
  color: var(--adm-text);
  box-shadow: 0 2px 12px color-mix(in srgb, var(--adm-text) 18%, transparent);
  cursor: pointer;
  transition: transform 0.25s ease, box-shadow 0.25s ease,
    background 0.25s ease, border-color 0.25s ease;
  overflow: hidden;

  /* reflet subtil */
  &::after {
    content: '';
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(135deg, color-mix(in srgb, var(--adm-text) 4%, transparent) 0%, transparent 55%);
    pointer-events: none;
  }

  &:hover {
    transform: translateY(-3px);
    box-shadow: 0 14px 32px color-mix(in srgb, var(--adm-text) 32%, transparent);
    background: var(--adm-surface-2);
    border-color: color-mix(in srgb, var(--adm-accent) 45%, transparent);
  }

  &:focus-visible {
    outline: none;
    border-color: var(--adm-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--adm-accent) 22%, transparent);
  }

  ${LIGHT} {
    background: var(--adm-panel);
    color: var(--adm-text);
    border-color: color-mix(in srgb, var(--adm-text) 8%, transparent);
    box-shadow: 0 2px 10px color-mix(in srgb, var(--adm-text) 5%, transparent);

    &::after { background: none; }

    &:hover {
      background: var(--adm-panel);
      box-shadow: 0 14px 30px color-mix(in srgb, var(--adm-text) 10%, transparent);
      border-color: color-mix(in srgb, var(--adm-accent) 50%, transparent);
    }
  }
`;

/* Each card gets its area name */
export const CardPaiement = styled(SectionCard)`
  grid-area: auto;
`;

export const SectionIcon = styled.div`
  font-size: 1.4rem;
  margin-bottom: 0.85rem;
  width: 44px;
  height: 44px;
  display: grid;
  place-items: center;
  color: var(--adm-accent);
  background: color-mix(in srgb, var(--adm-accent) 14%, transparent);
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--adm-accent) 22%, transparent);
  transition: transform 0.25s ease;

  ${SectionCard}:hover & {
    transform: scale(1.06);
  }

  ${LIGHT} {
    color: var(--accent-hover);
    background: color-mix(in srgb, var(--adm-accent) 12%, transparent);
    border-color: color-mix(in srgb, var(--adm-accent) 25%, transparent);
  }
`;

export const SectionTitle = styled.h3`
  font-size: 0.75rem;
  font-weight: 700;
  color: var(--adm-muted);
  margin: 0 0 0.4rem 0;
  text-transform: uppercase;
  letter-spacing: 0.1em;

  ${LIGHT} { color: var(--adm-muted); }
`;

export const SectionDescription = styled.p`
  font-size: 0.9rem;
  color: color-mix(in srgb, var(--adm-text) 65%, transparent);
  margin: 0 0 1rem;
  line-height: 1.5;
  flex: 1;

  ${LIGHT} { color: var(--adm-muted); }
`;

export const SectionBadge = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  background: color-mix(in srgb, var(--adm-accent) 14%, transparent);
  color: var(--adm-accent);
  border: 1px solid color-mix(in srgb, var(--adm-accent) 25%, transparent);
  border-radius: 999px;
  padding: 0.3rem 0.8rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.02em;

  ${LIGHT} { color: var(--accent-hover); }
`;

/* ─── Stats / progress grid ────────────────────────────────── */

export const Grid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
  gap: 1rem;
  margin-bottom: 1.25rem;

  @media (max-width: 480px) {
    grid-template-columns: 1fr;
  }
`;

export const Card = styled.div`
  background: var(--adm-surface-solid);
  border: 1px solid color-mix(in srgb, var(--adm-text) 8%, transparent);
  border-radius: 16px;
  padding: 1.25rem 1.4rem;
  box-shadow: 0 2px 12px color-mix(in srgb, var(--adm-text) 18%, transparent);
  color: var(--adm-text);
  transition: box-shadow 0.25s ease, transform 0.25s ease;

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 28px color-mix(in srgb, var(--adm-text) 30%, transparent);
  }

  p {
    color: color-mix(in srgb, var(--adm-text) 65%, transparent);
    margin: 0 0 0.35rem;
    font-size: 0.9rem;
    line-height: 1.5;
  }

  ul {
    list-style: none;
    padding: 0;
    margin: 0;

    li {
      color: color-mix(in srgb, var(--adm-text) 75%, transparent);
      margin-bottom: 0.4rem;
      font-size: 0.9rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;

      &::before {
        content: '';
        width: 6px;
        height: 6px;
        border-radius: 50%;
        background: var(--adm-accent);
        flex-shrink: 0;
      }
    }
  }

  ${LIGHT} {
    background: var(--adm-panel);
    color: var(--adm-text);
    border-color: color-mix(in srgb, var(--adm-text) 8%, transparent);
    box-shadow: 0 2px 10px color-mix(in srgb, var(--adm-text) 5%, transparent);

    &:hover { box-shadow: 0 10px 26px color-mix(in srgb, var(--adm-text) 9%, transparent); }

    p { color: var(--adm-muted); }
    ul li { color: var(--adm-text); }
  }
`;

export const CardTitle = styled.h3`
  font-size: 0.95rem;
  font-weight: 700;
  color: var(--adm-text);
  margin: 0 0 1rem;
  letter-spacing: -0.01em;
  display: flex;
  align-items: center;
  gap: 0.5rem;

  /* petit point d'accent */
  &::before {
    content: '';
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: var(--adm-accent);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--adm-accent) 20%, transparent);
    flex-shrink: 0;
  }

  ${LIGHT} { color: var(--adm-text); }
`;

export const ProgressBar = styled.div`
  width: 100%;
  height: 8px;
  background: color-mix(in srgb, var(--adm-text) 10%, transparent);
  border-radius: 999px;
  margin: 0.6rem 0;
  overflow: hidden;

  ${LIGHT} { background: color-mix(in srgb, var(--adm-text) 8%, transparent); }
`;

export const ProgressFill = styled.div`
  width: ${(p) => p.width};
  height: 100%;
  border-radius: 999px;
  background: linear-gradient(90deg, var(--adm-accent), var(--adm-accent));
  box-shadow: 0 0 10px color-mix(in srgb, var(--adm-accent) 45%, transparent);
  transition: width 0.8s cubic-bezier(0.22, 1, 0.36, 1);
`;

export const Row = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 0.6rem;
`;

export const Status = styled.div`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  font-size: 0.75rem;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: ${(p) => (p.active ? "var(--adm-accent)" : "color-mix(in srgb, var(--adm-text) 45%, transparent)")};

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  ${LIGHT} {
    color: ${(p) => (p.active ? "var(--accent-hover)" : "var(--adm-muted)")};
  }
`;

export const Button = styled.button`
  margin-top: 1rem;
  background: linear-gradient(135deg, var(--adm-accent), var(--accent-hover));
  border: none;
  padding: 0.6rem 1.2rem;
  border-radius: 10px;
  color: #ffffff;
  cursor: pointer;
  font-weight: 600;
  font-size: 0.875rem;
  letter-spacing: 0.01em;
  box-shadow: 0 4px 12px color-mix(in srgb, var(--adm-accent) 30%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 18px color-mix(in srgb, var(--adm-accent) 42%, transparent);
  }

  &:active {
    transform: translateY(0);
  }

  &:focus-visible {
    outline: none;
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--adm-accent) 30%, transparent);
  }
`;