import styled from "styled-components";

export const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.35rem;
  padding: 0.35rem 0.9rem;
  font-size: 0.72rem;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--adm-accent);
  background: transparent;
  border: 1px solid var(--adm-accent);
  border-radius: 999px;
`;

export const PrimaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.65rem 1.4rem;
  font-weight: 700;
  font-size: 0.95rem;
  color: #fff;
  background: var(--adm-accent);
  border: none;
  border-radius: 999px;
  cursor: pointer;
  transition: transform 120ms ease, box-shadow 120ms ease, filter 120ms ease;
  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--adm-shadow);
    filter: brightness(1.08);
  }
`;

export const SecondaryButton = styled.button`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.65rem 1.4rem;
  font-weight: 600;
  font-size: 0.95rem;
  color: var(--adm-text);
  background: transparent;
  border: 1px solid var(--adm-border);
  border-radius: 999px;
  cursor: pointer;
  transition: background 120ms ease, border-color 120ms ease;
  &:hover {
    background: var(--adm-hover);
    border-color: var(--adm-accent);
  }
`;

export const Card = styled.article`
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 16px;
  padding: 1.5rem;
  box-shadow: var(--adm-shadow);
  transition: transform 150ms ease, box-shadow 150ms ease;
  &:hover {
    transform: translateY(-4px);
  }
`;
