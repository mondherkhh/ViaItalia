import styled from 'styled-components';

/* Dark mode : ton app ajoute la classe "theme-dark" sur <body> */
const DARK = `&`;

/* ───────── Titre & en-tête ───────── */

export const AppointmentsTitle = styled.h1`
  font-size: 2.25rem;
  font-weight: 800;
  background: linear-gradient(135deg, var(--adm-accent) 0%, var(--accent-hover) 60%, var(--accent-hover) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  margin: 0 0 0.5rem 0;
  letter-spacing: -0.5px;

  @media (max-width: 768px) {
    font-size: 1.75rem;
  }
  @media (max-width: 480px) {
    font-size: 1.5rem;
  }
`;

export const AppointmentsHeader = styled.div`
  text-align: center;
  margin-bottom: 2rem;

  @media (max-width: 768px) {
    margin-bottom: 1.5rem;
  }
`;

export const AppointmentsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.75rem;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;

  & * {
    box-sizing: border-box;
  }

  @media (max-width: 768px) {
    gap: 1.25rem;
  }
`;

/* ───────── Sections ───────── */

export const AppointmentsSubHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 1rem;
  margin-bottom: 1rem;

  @media (max-width: 480px) {
    flex-direction: column;
    align-items: stretch;
    gap: 0.75rem;
  }
`;

export const AppointmentsSubTitle = styled.h3`
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--adm-text);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;

  &::before {
    content: '';
    width: 4px;
    height: 1.1em;
    border-radius: 4px;
    background: linear-gradient(180deg, var(--adm-accent), var(--accent-hover));
  }

   {
    color: var(--adm-text);
  }

  @media (max-width: 480px) {
    font-size: 1rem;
  }
`;

export const AppointmentsListHeader = styled.h3`
  font-size: 1.125rem;
  font-weight: 700;
  color: var(--adm-text);
  margin: 0 0 1rem 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;

  &::before {
    content: '';
    width: 4px;
    height: 1.1em;
    border-radius: 4px;
    background: linear-gradient(180deg, var(--adm-accent), var(--accent-hover));
  }

   {
    color: var(--adm-text);
  }

  @media (max-width: 480px) {
    font-size: 1rem;
  }
`;

export const ToggleButton = styled.button`
  background: linear-gradient(135deg, var(--adm-accent), var(--accent-hover));
  border: none;
  border-radius: 999px;
  padding: 0.6rem 1.25rem;
  color: #fff;
  font-size: 0.9rem;
  font-weight: 600;
  cursor: pointer;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--adm-accent) 25%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover {
    transform: translateY(-1px);
    box-shadow: 0 8px 20px color-mix(in srgb, var(--adm-accent) 35%, transparent);
  }

  &:active {
    transform: translateY(0);
  }

  @media (max-width: 480px) {
    width: 100%;
    padding: 0.7rem 1rem;
  }
`;

/* ───────── Formulaire de réservation ───────── */

export const BookingForm = styled.form`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 1.5rem;
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 16px;
  box-shadow: 0 4px 20px color-mix(in srgb, var(--adm-text) 6%, transparent);
  margin-bottom: 1.5rem;
  animation: slideDown 0.3s ease;

   {
    background: color-mix(in srgb, var(--adm-text) 4%, transparent);
    border-color: color-mix(in srgb, var(--adm-text) 10%, transparent);
    box-shadow: none;
  }

  @keyframes slideDown {
    from { opacity: 0; transform: translateY(-16px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 768px) {
    padding: 1.125rem;
    gap: 0.875rem;
    border-radius: 14px;
  }
  @media (max-width: 480px) {
    padding: 1rem;
  }
`;

export const FormGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 1rem;

  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    gap: 0.875rem;
  }
`;

export const FormGroup = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.4rem;
  min-width: 0;
`;

export const FormLabel = styled.label`
  font-size: 0.8rem;
  font-weight: 600;
  letter-spacing: 0.02em;
  color: var(--adm-muted);

   {
    color: var(--adm-text);
  }
`;

const fieldBase = `
  width: 100%;
  background: var(--adm-surface);
  border: 1px solid var(--adm-border);
  border-radius: 10px;
  padding: 0.75rem 1rem;
  color: var(--adm-text);
  font-size: 0.95rem;
  font-family: inherit;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, background 0.2s ease;

  &::placeholder {
    color: var(--adm-subtle);
  }

  &:focus {
    outline: none;
    background: var(--adm-panel);
    border-color: var(--adm-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--adm-accent) 15%, transparent);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  & {
    background: color-mix(in srgb, var(--adm-text) 6%, transparent);
    border-color: color-mix(in srgb, var(--adm-text) 14%, transparent);
    color: var(--adm-text);
    color-scheme: dark;
  }

  &::placeholder {
    color: color-mix(in srgb, var(--adm-text) 45%, transparent);
  }

  &:focus {
    background: color-mix(in srgb, var(--adm-text) 10%, transparent);
    border-color: var(--adm-accent);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--adm-accent) 22%, transparent);
  }

  @media (max-width: 768px) {
    font-size: 16px; /* évite le zoom automatique sur téléphone */
    padding: 0.7rem 0.9rem;
  }
`;

export const FormInput = styled.input`
  ${fieldBase}
`;

export const FormSelect = styled.select`
  ${fieldBase}
  cursor: pointer;

  option {
    background: var(--adm-panel);
    color: var(--adm-text);
  }

  & option {
    background: var(--adm-text);
    color: var(--adm-text);
  }
`;

export const FormTextarea = styled.textarea`
  ${fieldBase}
  resize: vertical;
  min-height: 90px;
`;

export const SubmitButton = styled.button`
  background: linear-gradient(135deg, var(--adm-accent), var(--accent-hover));
  border: none;
  border-radius: 12px;
  padding: 0.8rem 1.5rem;
  color: #fff;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  box-shadow: 0 4px 14px color-mix(in srgb, var(--adm-accent) 25%, transparent);
  transition: transform 0.2s ease, box-shadow 0.2s ease;

  &:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 10px 25px color-mix(in srgb, var(--adm-accent) 35%, transparent);
  }

  &:active:not(:disabled) {
    transform: translateY(0);
  }

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
    box-shadow: none;
  }

  @media (max-width: 768px) {
    width: 100%;
    padding: 0.75rem 1.25rem;
    font-size: 0.95rem;
  }
`;

export const LoadingSpinner = styled.svg`
  width: 20px;
  height: 20px;
  animation: spin 1s linear infinite;

  @keyframes spin {
    0% { transform: rotate(0deg); }
    100% { transform: rotate(360deg); }
  }
`;

/* ───────── Liste des rendez-vous ───────── */

export const AppointmentsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.875rem;

  @media (max-width: 480px) {
    gap: 0.75rem;
  }
`;

export const AppointmentCard = styled.div`
  position: relative;
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 16px;
  padding: 1.125rem 1.25rem 1.125rem 1.5rem;
  box-shadow: 0 2px 12px color-mix(in srgb, var(--adm-text) 5%, transparent);
  overflow: hidden;
  transition: transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease;
  animation: fadeInUp 0.3s ease;

  /* liseré vert à gauche */
  &::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 4px;
    background: linear-gradient(180deg, var(--adm-accent), var(--accent-hover));
  }

  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 10px 28px color-mix(in srgb, var(--adm-text) 10%, transparent);
    border-color: color-mix(in srgb, var(--adm-accent) 35%, transparent);
  }

   {
    background: color-mix(in srgb, var(--adm-text) 4%, transparent);
    border-color: color-mix(in srgb, var(--adm-text) 10%, transparent);
    box-shadow: none;
  }

  :hover {
    background: color-mix(in srgb, var(--adm-text) 7%, transparent);
    border-color: color-mix(in srgb, var(--adm-accent) 45%, transparent);
    box-shadow: 0 10px 28px color-mix(in srgb, var(--adm-text) 40%, transparent);
  }

  @keyframes fadeInUp {
    from { opacity: 0; transform: translateY(10px); }
    to { opacity: 1; transform: translateY(0); }
  }

  @media (max-width: 480px) {
    padding: 1rem 1rem 1rem 1.25rem;
    border-radius: 14px;
  }
`;

export const AppointmentHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 1rem;

  @media (max-width: 480px) {
    flex-direction: column;
    align-items: stretch;
    gap: 0.5rem;
  }
`;

export const AppointmentContent = styled.div`
  flex: 1;
  min-width: 0;

  @media (max-width: 480px) {
    flex: none;
  }
`;

export const AppointmentActions = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-shrink: 0;

  @media (max-width: 480px) {
    justify-content: flex-end;
    margin-top: 0.25rem;
  }
`;

export const StatusBadge = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 0.4rem;
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  font-size: 0.7rem;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.06em;

  &::before {
    content: '';
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentColor;
  }

  ${props => {
    switch (props.status) {
      case 'CONFIRMED':
        return `
          background: color-mix(in srgb, var(--adm-accent) 12%, transparent);
          color: var(--accent-hover);
        `;
      case 'CANCELLED':
        return `
          background: color-mix(in srgb, var(--adm-danger) 12%, transparent);
          color: var(--adm-danger);
        `;
      case 'PENDING':
      default:
        return `
          background: rgba(245, 158, 11, 0.14);
          color: var(--adm-warning);
        `;
    }
  }}

   {
    ${props => {
      switch (props.status) {
        case 'CONFIRMED':
          return `background: color-mix(in srgb, var(--adm-accent) 20%, transparent); color: var(--adm-accent);`;
        case 'CANCELLED':
          return `background: color-mix(in srgb, var(--adm-danger) 20%, transparent); color: var(--adm-danger);`;
        default:
          return `background: color-mix(in srgb, var(--adm-warning) 20%, transparent); color: var(--adm-warning);`;
      }
    }}
  }
`;

export const AppointmentTitle = styled.h4`
  font-size: 1.05rem;
  font-weight: 700;
  color: var(--adm-text);
  margin: 0 0 0.4rem 0;
  overflow-wrap: anywhere;

   {
    color: var(--adm-text);
  }

  @media (max-width: 480px) {
    font-size: 0.95rem;
  }
`;

export const AppointmentDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.3rem;
`;

export const AppointmentDetail = styled.p`
  font-size: 0.875rem;
  color: var(--adm-muted);
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  overflow-wrap: anywhere;

   {
    color: var(--adm-subtle);
  }

  @media (max-width: 480px) {
    font-size: 0.8rem;
  }
`;

export const DetailIcon = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 0.875rem;
  color: var(--adm-accent);
`;

export const CancelButton = styled.button`
  background: color-mix(in srgb, var(--adm-danger) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--adm-danger) 35%, transparent);
  border-radius: 999px;
  padding: 0.4rem 0.9rem;
  color: var(--adm-danger);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: linear-gradient(135deg, var(--adm-danger), var(--adm-danger));
    border-color: transparent;
    color: #fff;
    box-shadow: 0 6px 16px color-mix(in srgb, var(--adm-danger) 30%, transparent);
  }

  &:active {
    transform: scale(0.97);
  }

   {
    color: var(--adm-danger);
    background: color-mix(in srgb, var(--adm-danger) 15%, transparent);
  }

  :hover {
    color: #fff;
  }

  @media (max-width: 480px) {
    padding: 0.5rem 1rem;
  }
`;

export const StatusText = styled.span`
  font-size: 0.8rem;
  font-weight: 600;

  ${props => {
    switch (props.status) {
      case 'CONFIRMED':
        return `color: var(--accent-hover);`;
      case 'CANCELLED':
        return `color: var(--adm-danger);`;
      case 'PENDING':
      default:
        return `color: var(--adm-warning);`;
    }
  }}
`;

/* ───────── États vides ───────── */

export const EmptyState = styled.div`
  text-align: center;
  padding: 2.5rem 1.5rem;
  color: var(--adm-muted);
  background: var(--adm-surface);
  border: 1.5px dashed var(--adm-border);
  border-radius: 16px;

   {
    color: color-mix(in srgb, var(--adm-text) 70%, transparent);
    background: color-mix(in srgb, var(--adm-text) 3%, transparent);
    border-color: color-mix(in srgb, var(--adm-text) 15%, transparent);
  }

  @media (max-width: 480px) {
    padding: 1.75rem 1rem;
    border-radius: 14px;
  }
`;

export const EmptyStateIcon = styled.div`
  font-size: 2.75rem;
  margin-bottom: 0.75rem;
  opacity: 0.75;

  @media (max-width: 480px) {
    font-size: 2.25rem;
  }
`;

export const EmptyStateText = styled.p`
  font-size: 0.95rem;
  line-height: 1.5;
  margin: 0;

  &:first-of-type {
    font-weight: 600;
    color: var(--adm-text);
  }

  :first-of-type {
    color: var(--adm-text);
  }

  &:not(:last-child) {
    margin-bottom: 0.25rem;
  }

  @media (max-width: 480px) {
    font-size: 0.85rem;
  }
`;

/* ───────── Notification (toast) ───────── */

export const NotificationMessage = styled.div`
  position: fixed;
  top: 1rem;
  right: 1rem;
  max-width: calc(100vw - 2rem);
  padding: 0.8rem 1.25rem;
  border-radius: 12px;
  color: #fff;
  font-weight: 600;
  font-size: 0.9rem;
  z-index: 1000;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  animation: slideInRight 0.3s ease;

  ${props => {
    switch (props.type) {
      case 'success':
        return `
          background: linear-gradient(135deg, var(--adm-accent), var(--accent-hover));
          box-shadow: 0 8px 24px color-mix(in srgb, var(--adm-accent) 35%, transparent);
        `;
      case 'error':
        return `
          background: linear-gradient(135deg, var(--adm-danger), var(--adm-danger));
          box-shadow: 0 8px 24px color-mix(in srgb, var(--adm-danger) 35%, transparent);
        `;
      default:
        return `
          background: linear-gradient(135deg, var(--adm-muted), var(--adm-muted));
          box-shadow: 0 8px 24px color-mix(in srgb, var(--adm-muted) 35%, transparent);
        `;
    }
  }}

  @keyframes slideInRight {
    from { opacity: 0; transform: translateX(40px); }
    to { opacity: 1; transform: translateX(0); }
  }

  @media (max-width: 768px) {
    top: 0.5rem;
    right: 0.5rem;
    left: 0.5rem;
    max-width: none;
    font-size: 0.85rem;
  }
`;