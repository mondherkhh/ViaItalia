import styled from 'styled-components';

/* ───────────── Variant maps (tokens مشتركة مع الأدمن) ───────────── */
const SOLID = {
  primary: 'var(--adm-accent)',
  success: 'var(--adm-accent)',
  warning: 'var(--adm-warning)',
  danger: 'var(--adm-danger)',
  secondary: 'var(--adm-surface)',
};

const TONE = {
  primary: { bg: 'var(--adm-accent-soft)', fg: 'var(--adm-accent)' },
  success: { bg: 'var(--adm-accent-soft)', fg: 'var(--adm-accent)' },
  warning: { bg: 'var(--adm-chip-amber-bg)', fg: 'var(--adm-chip-amber-text)' },
  danger: { bg: 'var(--adm-danger-soft)', fg: 'var(--adm-danger)' },
  error: { bg: 'var(--adm-danger-soft)', fg: 'var(--adm-danger)' },
  info: { bg: 'var(--adm-info-soft)', fg: 'var(--adm-info)' },
};
const tone = (variant) => TONE[variant] || TONE.primary;

/* ───────────── Cards ───────────── */

// Content Card (used throughout the dashboard)
export const ContentCard = styled.div`
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 16px;
  padding: 1.5rem;
  transition: all 0.3s ease;
  box-shadow: var(--adm-shadow);

  &:hover {
    transform: translateY(-2px);
  }

  @media (max-width: 768px) {
    padding: 1rem;
    border-radius: 12px;
  }
`;

export const Card = styled.div`
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: ${props => props.borderRadius || '16px'};
  padding: ${props => props.padding || '1.5rem'};
  transition: all 0.3s ease;
  box-shadow: var(--adm-shadow);

  ${props => props.hover && `
    &:hover {
      transform: translateY(-2px);
    }
  `}

  @media (max-width: 768px) {
    padding: ${props => props.mobilePadding || '1rem'};
    border-radius: ${props => props.mobileBorderRadius || '12px'};
  }
`;

export const CardHeader = styled.div`
  margin-bottom: ${props => props.marginBottom || '1rem'};

  @media (max-width: 768px) {
    margin-bottom: ${props => props.mobileMarginBottom || '0.75rem'};
  }
`;

export const CardBody = styled.div`
  @media (max-width: 768px) {
    font-size: ${props => props.mobileFontSize || '0.9rem'};
  }
`;

export const CardFooter = styled.div`
  margin-top: ${props => props.marginTop || '1rem'};
  padding-top: ${props => props.paddingTop || '1rem'};
  border-top: 1px solid var(--adm-border);

  @media (max-width: 768px) {
    margin-top: ${props => props.mobileMarginTop || '0.75rem'};
    padding-top: ${props => props.mobilePaddingTop || '0.75rem'};
  }
`;

/* ───────────── Buttons ───────────── */

export const Button = styled.button`
  background: ${props => SOLID[props.variant] || SOLID.primary};
  color: ${props => (props.variant === 'secondary' ? 'var(--adm-text)' : '#ffffff')};
  border: ${props => (props.variant === 'secondary' ? '1px solid var(--adm-border)' : 'none')};
  border-radius: ${props => props.borderRadius || '999px'};
  padding: ${props => `${props.paddingY || '0.75rem'} ${props.paddingX || '1.5rem'}`};
  font-size: ${props => props.fontSize || '1rem'};
  font-weight: ${props => props.fontWeight || '600'};
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  min-height: ${props => props.minHeight || '44px'};
  position: relative;
  overflow: hidden;

  &:hover {
    transform: translateY(-2px);
    box-shadow: var(--adm-shadow);
    filter: brightness(1.05);
  }

  &:active {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
    transform: none;

    &:hover {
      transform: none;
      box-shadow: none;
      filter: none;
    }
  }

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.625rem'} ${props.mobilePaddingX || '1.25rem'}`};
    font-size: ${props => props.mobileFontSize || '0.9rem'};
    min-height: ${props => props.mobileMinHeight || '40px'};
  }
`;

export const IconButton = styled(Button)`
  width: ${props => props.size || '44px'};
  height: ${props => props.size || '44px'};
  padding: 0;
  border-radius: 50%;

  @media (max-width: 768px) {
    width: ${props => props.mobileSize || '40px'};
    height: ${props => props.mobileSize || '40px'};
  }
`;

export const LinkButton = styled.button`
  background: transparent;
  color: ${props => props.color || 'var(--adm-text)'};
  border: none;
  padding: 0;
  font-size: ${props => props.fontSize || '1rem'};
  font-weight: ${props => props.fontWeight || '500'};
  cursor: pointer;
  transition: all 0.2s ease;
  text-decoration: ${props => (props.underline ? 'underline' : 'none')};

  &:hover {
    color: ${props => props.hoverColor || 'var(--adm-accent)'};
    text-decoration: ${props => (props.hoverUnderline !== false ? 'underline' : 'none')};
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

/* ───────────── Form controls ───────────── */

const fieldBase = `
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  color: var(--adm-text);
  transition: all 0.3s ease;

  &::placeholder {
    color: var(--adm-muted);
  }

  &:focus {
    outline: none;
    border-color: var(--adm-accent);
    box-shadow: 0 0 0 3px var(--adm-accent-soft);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export const Input = styled.input`
  ${fieldBase}
  border-radius: ${props => props.borderRadius || '8px'};
  padding: ${props => `${props.paddingY || '0.75rem'} ${props.paddingX || '1rem'}`};
  font-size: ${props => props.fontSize || '1rem'};
  width: ${props => props.width || '100%'};

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.625rem'} ${props.mobilePaddingX || '0.875rem'}`};
    font-size: ${props => props.mobileFontSize || '0.9rem'};
  }
`;

export const Textarea = styled.textarea`
  ${fieldBase}
  border-radius: ${props => props.borderRadius || '8px'};
  padding: ${props => `${props.paddingY || '0.75rem'} ${props.paddingX || '1rem'}`};
  font-size: ${props => props.fontSize || '1rem'};
  width: ${props => props.width || '100%'};
  min-height: ${props => props.minHeight || '100px'};
  resize: ${props => props.resize || 'vertical'};
  font-family: inherit;

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.625rem'} ${props.mobilePaddingX || '0.875rem'}`};
    font-size: ${props => props.mobileFontSize || '0.9rem'};
    min-height: ${props => props.mobileMinHeight || '80px'};
  }
`;

export const Select = styled.select`
  ${fieldBase}
  border-radius: ${props => props.borderRadius || '8px'};
  padding: ${props => `${props.paddingY || '0.75rem'} ${props.paddingX || '1rem'}`};
  font-size: ${props => props.fontSize || '1rem'};
  color: ${props => props.color || 'var(--adm-text)'};
  width: ${props => props.width || '100%'};
  cursor: pointer;

  option {
    background: var(--adm-panel);
    color: var(--adm-text);
  }

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.625rem'} ${props.mobilePaddingX || '0.875rem'}`};
    font-size: ${props => props.mobileFontSize || '0.9rem'};
  }
`;

export const Checkbox = styled.input.attrs({ type: 'checkbox' })`
  width: ${props => props.size || '20px'};
  height: ${props => props.size || '20px'};
  accent-color: ${props => props.accentColor || 'var(--adm-accent)'};
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

export const Radio = styled.input.attrs({ type: 'radio' })`
  width: ${props => props.size || '20px'};
  height: ${props => props.size || '20px'};
  accent-color: ${props => props.accentColor || 'var(--adm-accent)'};
  cursor: pointer;

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

/* ───────────── Badge / Notification / Alert ───────────── */

export const Badge = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: ${props => `${props.paddingY || '0.25rem'} ${props.paddingX || '0.75rem'}`};
  font-size: ${props => props.fontSize || '0.75rem'};
  font-weight: ${props => props.fontWeight || '600'};
  border-radius: ${props => props.borderRadius || '999px'};
  background: ${props => tone(props.variant).bg};
  color: ${props => tone(props.variant).fg};
  border: 1px solid var(--adm-border);
  gap: 0.25rem;

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.2rem'} ${props.mobilePaddingX || '0.625rem'}`};
    font-size: ${props => props.mobileFontSize || '0.7rem'};
  }
`;

export const Notification = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: ${props => `${props.paddingY || '1rem'} ${props.paddingX || '1.25rem'}`};
  border-radius: ${props => props.borderRadius || '12px'};
  background: ${props => tone(props.variant).bg};
  border: 1px solid var(--adm-border);
  color: ${props => tone(props.variant).fg};
  box-shadow: var(--adm-shadow);

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.75rem'} ${props.mobilePaddingX || '1rem'}`};
  }
`;

export const Alert = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  padding: ${props => `${props.paddingY || '1rem'} ${props.paddingX || '1.25rem'}`};
  border-radius: ${props => props.borderRadius || '12px'};
  background: ${props => tone(props.variant).bg};
  border: 1px solid var(--adm-border);
  color: var(--adm-text);
  box-shadow: var(--adm-shadow);

  @media (max-width: 768px) {
    padding: ${props => `${props.mobilePaddingY || '0.75rem'} ${props.mobilePaddingX || '1rem'}`};
  }
`;

/* ───────────── Loading ───────────── */

export const LoadingDots = styled.div`
  display: inline-flex;
  gap: 0.25rem;

  span {
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: currentColor;
    animation: loadingDots 1.4s ease-in-out infinite both;

    &:nth-child(1) { animation-delay: -0.32s; }
    &:nth-child(2) { animation-delay: -0.16s; }
    &:nth-child(3) { animation-delay: 0; }
  }

  @keyframes loadingDots {
    0%, 80%, 100% {
      transform: scale(0);
      opacity: 0.5;
    }
    40% {
      transform: scale(1);
      opacity: 1;
    }
  }
`;

export const LoadingBar = styled.div`
  width: 100%;
  height: 4px;
  background: var(--adm-border);
  border-radius: 2px;
  overflow: hidden;
  position: relative;

  &::after {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    height: 100%;
    width: 30%;
    background: var(--adm-accent);
    animation: loadingBar 1.5s ease-in-out infinite;
  }

  @keyframes loadingBar {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(333%); }
  }
`;

export const ProgressBar = styled.div`
  width: 100%;
  height: ${props => props.height || '8px'};
  background: var(--adm-border);
  border-radius: ${props => props.borderRadius || '999px'};
  overflow: hidden;
  position: relative;

  .progress-fill {
    height: 100%;
    background: ${props => SOLID[props.variant] && props.variant !== 'secondary'
      ? SOLID[props.variant]
      : 'var(--adm-accent)'};
    border-radius: inherit;
    transition: width 0.3s ease;
  }
`;

/* ───────────── Lists / Divider ───────────── */

export const List = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0;

  ${props => props.spaced && `
    > li {
      margin-bottom: 1rem;

      &:last-child {
        margin-bottom: 0;
      }
    }
  `}
`;

export const ListItem = styled.li`
  display: flex;
  align-items: ${props => props.align || 'center'};
  gap: ${props => props.gap || '0.75rem'};
  padding: ${props => props.padding || '0.75rem 0'};
  border-bottom: ${props => (props.borderBottom ? '1px solid var(--adm-border)' : 'none')};

  &:last-child {
    border-bottom: none;
  }

  @media (max-width: 768px) {
    padding: ${props => props.mobilePadding || '0.5rem 0'};
  }
`;

export const Divider = styled.div`
  height: 1px;
  background: var(--adm-border);
  margin: ${props => props.margin || '1rem 0'};

  @media (max-width: 768px) {
    margin: ${props => props.mobileMargin || '0.75rem 0'};
  }
`;

/* ───────────── Skeletons ───────────── */

export const Skeleton = styled.div`
  background: linear-gradient(
    90deg,
    var(--adm-surface) 25%,
    var(--adm-surface-2) 50%,
    var(--adm-surface) 75%
  );
  background-size: 200% 100%;
  animation: skeleton 1.5s ease-in-out infinite;
  border-radius: ${props => props.borderRadius || '4px'};

  @keyframes skeleton {
    0% { background-position: 200% 0; }
    100% { background-position: -200% 0; }
  }
`;

export const SkeletonText = styled(Skeleton)`
  height: ${props => props.height || '1rem'};
  width: ${props => props.width || '100%'};
  margin-bottom: ${props => props.marginBottom || '0.5rem'};

  &:last-child {
    margin-bottom: 0;
  }
`;

export const SkeletonAvatar = styled(Skeleton)`
  width: ${props => props.size || '40px'};
  height: ${props => props.size || '40px'};
  border-radius: 50%;
`;

export const SkeletonCard = styled.div`
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 16px;
  padding: 1.5rem;

  @media (max-width: 768px) {
    padding: 1rem;
    border-radius: 12px;
  }
`;
