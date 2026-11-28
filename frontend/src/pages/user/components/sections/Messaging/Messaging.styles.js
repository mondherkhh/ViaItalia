import styled, { keyframes } from 'styled-components';

const fadeIn = keyframes`
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
`;

/* كل الألوان من tokens الأدمن (--adm-*) — الـ dark mode يجي من data-theme العام */

export const MessagingContainer = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) 300px;
  gap: 1rem;
  height: calc(100vh - 8.5rem);
  min-height: 420px;
  width: 100%;
  box-sizing: border-box;
  font-family: var(--font-main);
  color: var(--adm-text);

  @media (max-width: 1100px) {
    grid-template-columns: minmax(0, 1fr);
    & > aside { display: none; }
  }
  @media (max-width: 768px) {
    height: calc(100dvh - 7rem);
  }
`;

export const ChatContainer = styled.div`
  background: var(--adm-panel);
  height: 100%;
  min-width: 0;
  display: flex;
  flex-direction: column;
  border-radius: 20px;
  border: 1px solid var(--adm-border);
  box-shadow: var(--adm-shadow);
  overflow: hidden;
`;

export const ChatHeader = styled.div`
  padding: 1.1rem 1.4rem;
  background: var(--adm-panel);
  border-bottom: 1px solid var(--adm-border);
  @media (max-width: 768px) { padding: 0.9rem 1rem; }
`;

export const ChatTitle = styled.h2`
  font-size: 1.15rem;
  font-weight: 700;
  margin: 0;
  display: flex;
  align-items: center;
  gap: 0.6rem;
  color: var(--adm-text);
  svg { color: var(--adm-accent); }
`;

export const ChatSubtitle = styled.p`
  font-size: 0.82rem;
  color: var(--adm-muted);
  margin: 0.25rem 0 0;
`;

export const MessagesContainer = styled.div`
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 1.25rem 1.4rem;
  background: var(--adm-surface);
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  scrollbar-width: thin;
  scrollbar-color: var(--adm-border) transparent;
  @media (max-width: 768px) { padding: 1rem; }
`;

export const MessageItem = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 0.4rem;
  justify-content: ${p => (p.$isOwn ? 'flex-end' : 'flex-start')};
  animation: ${fadeIn} 0.25s ease;
`;

export const MessageBubble = styled.div`
  max-width: min(75%, 520px);
  padding: 0.65rem 0.9rem;
  border-radius: 16px;
  border-bottom-right-radius: ${p => (p.$isOwn ? '4px' : '16px')};
  border-bottom-left-radius: ${p => (p.$isOwn ? '16px' : '4px')};
  background: ${p => (p.$isOwn ? 'var(--adm-accent)' : 'var(--adm-panel)')};
  color: ${p => (p.$isOwn ? '#fff' : 'var(--adm-text)')};
  border: 1px solid ${p => (p.$isOwn ? 'transparent' : 'var(--adm-border)')};
  /* léger relief pour que les bulles reçues se détachent du fond en mode clair */
  box-shadow: ${p => (p.$isOwn ? 'none' : '0 1px 2px rgba(16, 32, 24, 0.06)')};
  font-size: 0.92rem;
  line-height: 1.45;
  word-break: break-word;
  white-space: pre-wrap;

  .msg-author {
    font-size: 0.7rem;
    font-weight: 700;
    color: var(--adm-accent);
    margin-bottom: 4px;
  }
  .msg-time {
    font-size: 0.68rem;
    opacity: 0.7;
    margin-top: 6px;
    text-align: ${p => (p.$isOwn ? 'right' : 'left')};
  }
  .msg-file {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 0.25rem;
    padding: 0.45rem 0.6rem;
    border-radius: 10px;
    font-size: 0.84rem;
    background: ${p => (p.$isOwn ? 'rgba(255,255,255,0.16)' : 'var(--adm-surface)')};
  }
  .msg-file a {
    color: inherit;
    font-weight: 600;
    text-decoration: underline;
  }
  .msg-file small { opacity: 0.75; }
`;

export const MessageStatus = styled.div`
  display: flex;
  color: var(--adm-muted);
`;

export const MessageInputContainer = styled.div`
  padding: 0.8rem 1rem;
  background: var(--adm-panel);
  border-top: 1px solid var(--adm-border);
`;

export const MessageInputForm = styled.form`
  display: flex;
  align-items: center;
  gap: 0.5rem;
`;

export const MessageInput = styled.input`
  flex: 1;
  min-width: 0;
  padding: 0.7rem 1rem;
  border-radius: 12px;
  border: 1px solid var(--adm-border);
  background: var(--adm-input-bg);
  color: var(--adm-text);
  font-size: 0.92rem;
  font-family: inherit;
  outline: none;
  &::placeholder { color: var(--adm-subtle); }
  &:focus { border-color: var(--adm-accent); }
  &:disabled { opacity: 0.6; }
  /* 16px sur téléphone : évite le zoom automatique d'iOS au focus */
  @media (max-width: 768px) { font-size: 16px; }
`;

const iconBtn = `
  width: 42px;
  height: 42px;
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  cursor: pointer;
  transition: background .15s, opacity .15s, filter .15s;
  &:disabled { opacity: .5; cursor: not-allowed; }
`;

/* Bouton Envoyer : fond vert toujours défini (la variable --accent-hover n'existait pas,
   ce qui rendait le fond transparent après un appui sur téléphone).
   Le hover ne s'applique qu'aux appareils avec souris. */
export const SendButton = styled.button`
  ${iconBtn}
  border: none !important;
  background: var(--adm-accent, #0B7A3E) !important;
  background-color: var(--adm-accent, #0B7A3E) !important;
  color: #fff !important;
  box-shadow: none;

  svg { color: #fff !important; stroke: #fff; }

  @media (hover: hover) {
    &:hover:not(:disabled) { filter: brightness(1.08); }
  }
  &:active:not(:disabled) { filter: brightness(0.95); }
`;

export const AttachButton = styled.button`
  ${iconBtn}
  border: 1px solid var(--adm-border);
  background: var(--adm-surface);
  color: var(--adm-muted);

  @media (hover: hover) {
    &:hover:not(:disabled) { background: var(--adm-hover); color: var(--adm-accent); }
  }
`;

export const ContactInfoContainer = styled.aside`
  background: var(--adm-panel);
  border: 1px solid var(--adm-border);
  border-radius: 20px;
  box-shadow: var(--adm-shadow);
  overflow: hidden;
  display: flex;
  flex-direction: column;
  min-height: 0;
`;

export const ContactHeader = styled.div`
  padding: 1.1rem 1.2rem;
  font-weight: 700;
  color: var(--adm-text);
  border-bottom: 1px solid var(--adm-border);
`;

export const ContactBody = styled.div`
  padding: 1rem 1.2rem;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1.1rem;
`;

export const ContactSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.7rem;
`;

export const ContactSectionTitle = styled.h4`
  margin: 0;
  font-size: 0.72rem;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--adm-muted);
  font-weight: 700;
`;

export const ContactItem = styled.div`
  display: flex;
  gap: 0.7rem;
  align-items: flex-start;
`;

export const ContactIcon = styled.div`
  width: 34px;
  height: 34px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 10px;
  background: var(--adm-accent-soft);
  color: var(--adm-accent);
`;

export const ContactContent = styled.div`
  min-width: 0;
`;

export const ContactItemLabel = styled.div`
  font-size: 0.76rem;
  color: var(--adm-muted);
`;

export const ContactItemValue = styled.div`
  font-size: 0.88rem;
  font-weight: 600;
  color: var(--adm-text);
`;

export const EmptyStateContainer = styled.div`
  margin: auto;
  text-align: center;
  padding: 2rem 1rem;
  color: var(--adm-muted);
`;

export const EmptyStateIcon = styled.div`
  width: 64px;
  height: 64px;
  margin: 0 auto 1rem;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--adm-accent-soft);
  color: var(--adm-accent);
`;

export const EmptyStateTitle = styled.div`
  font-weight: 700;
  color: var(--adm-text);
  margin-bottom: 0.3rem;
`;

export const EmptyStateSubtitle = styled.div`
  font-size: 0.85rem;
  color: var(--adm-muted);
  max-width: 320px;
  margin: 0 auto;
`;

export const ErrorMessage = styled.div`
  margin-bottom: 0.6rem;
  padding: 0.6rem 0.8rem;
  border-radius: 10px;
  font-size: 0.85rem;
  background: var(--adm-danger-soft);
  color: var(--adm-danger);
  border: 1px solid color-mix(in srgb, var(--adm-danger) 25%, transparent);
`;

export const FileAttachment = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.6rem;
  margin-bottom: 0.6rem;
  padding: 0.5rem 0.75rem;
  border-radius: 10px;
  background: var(--adm-accent-soft);
  color: var(--adm-accent);
  font-size: 0.85rem;
`;

export const FileAttachmentInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

export const FileAttachmentRemove = styled.button`
  border: none;
  background: transparent;
  color: inherit;
  cursor: pointer;
  display: flex;
  padding: 2px;
  border-radius: 6px;
  @media (hover: hover) {
    &:hover { background: var(--adm-hover); }
  }
`;

export const LoadingContainer = styled.div`
  margin: auto;
  text-align: center;
  color: var(--adm-muted);
`;

export const LoadingSpinner = styled.div`
  width: 32px;
  height: 32px;
  margin: 0 auto 0.8rem;
  border-radius: 50%;
  border: 3px solid var(--adm-border);
  border-top-color: var(--adm-accent);
  animation: spin 0.8s linear infinite;
  @keyframes spin { to { transform: rotate(360deg); } }
`;

/* الـ dark mode صار global (زر الهيدر) — هالـ exports تبقى no-op باش ما يتكسّر import قديم */
export const DarkModeButton = styled.button` display: none; `;
export const MobileDarkModeContainer = styled.div` display: none; `;
export const MobileDarkModeLabel = styled.div` display: none; `;
export const MobileDarkModeToggle = styled.button` display: none; `;
export const MobileDarkModeToggleThumb = styled.div` display: none; `;