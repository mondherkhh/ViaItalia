import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../../../context/AuthContext';
import { FiCalendar, FiCheck, FiClock, FiLock, FiMessageCircle, FiPaperclip, FiX } from 'react-icons/fi';
import { useMessaging } from '../../../hooks/useMessaging';
import {
  MessagingContainer,
  ChatContainer,
  MessagesContainer,
  MessageItem,
  MessageBubble,
  MessageStatus,
  MessageInputContainer,
  MessageInputForm,
  MessageInput,
  SendButton,
  AttachButton,
  ContactInfoContainer,
  ContactHeader,
  ContactBody,
  ContactSection,
  ContactSectionTitle,
  ContactItem,
  ContactIcon,
  ContactContent,
  ContactItemLabel,
  ContactItemValue,
  EmptyStateContainer,
  EmptyStateIcon,
  EmptyStateTitle,
  EmptyStateSubtitle,
  ErrorMessage,
  FileAttachment,
  FileAttachmentInfo,
  FileAttachmentRemove,
  LoadingContainer,
  LoadingSpinner,
  ChatHeader,
  ChatTitle,
  ChatSubtitle,
} from './Messaging.styles';

const MessagingSection = () => {
  const { user } = useAuth();
  const {
    messages,
    isLoading,
    isSending,
    newMessage,
    attachedFile,
    error,
    sendMessage,
    setNewMessage,
    handleKeyPress,
    handleFileAttach,
    removeAttachedFile
  } = useMessaging(user?.id);

  const [inputValue, setInputValue] = useState('');
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (messagesContainerRef.current) {
      const container = messagesContainerRef.current;
      container.scrollTop = container.scrollHeight;
    }
  }, [messages]);

  // Focus input when component mounts
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.focus();
    }
  }, []);
  
  // Check if user is authenticated
  if (!user) {
    return (
      <MessagingContainer className="messaging-root">
        <ChatContainer>
          <ChatHeader>
            <ChatTitle>
              <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
              </svg>
              Messagerie
            </ChatTitle>
            <ChatSubtitle>
              Veuillez vous connecter pour accéder à la messagerie
            </ChatSubtitle>
          </ChatHeader>
          <MessagesContainer>
            <EmptyStateContainer>
              <EmptyStateIcon><FiLock size={32} aria-hidden="true" /></EmptyStateIcon>
              <EmptyStateTitle>Non authentifié</EmptyStateTitle>
              <EmptyStateSubtitle>
                Vous devez être connecté pour utiliser la messagerie
              </EmptyStateSubtitle>
            </EmptyStateContainer>
          </MessagesContainer>
        </ChatContainer>
      </MessagingContainer>
    );
  }

  const handleInputChange = (e) => {
    const value = e.target.value;
    setInputValue(value);
    setNewMessage(value);
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      handleFileAttach(file);
    }
  };

  const triggerFileSelect = () => {
    fileInputRef.current?.click();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Allow sending if we have content (even just whitespace) OR a file
    if (inputValue || attachedFile) {
      await sendMessage(inputValue || '');
      setInputValue('');
    }
  };

  const renderMessage = (message) => {
    const isOwn = message.sender === 'USER';
    const isAdmin = message.sender === 'ADMIN';

    return (
      <MessageItem key={message.id} $isOwn={isOwn}>
        <MessageBubble $isOwn={isOwn}>
          {!isOwn && (
            <div className="msg-author">
              {isAdmin ? 'Support Viatalia' : `${message.user?.firstName || ''} ${message.user?.lastName || ''}`.trim()}
            </div>
          )}
          {message.content && <span>{message.content}</span>}
          {message.fileName && (
            <div className="msg-file">
              <FiPaperclip size={16} aria-hidden="true" />
              <a href={`/api/messages/${message.id}/download`} download={message.fileName}>{message.fileName}</a>
              {message.fileSize ? <small>({(message.fileSize / 1024 / 1024).toFixed(2)} MB)</small> : null}
            </div>
          )}
          <div className="msg-time">
            {new Date(message.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
          </div>
        </MessageBubble>
        {isOwn && (
          <MessageStatus>
            {message.seen ? <><FiCheck size={14} aria-hidden="true" /><FiCheck size={14} aria-hidden="true" /></> : message.delivered ? <FiCheck size={14} aria-hidden="true" /> : <FiClock size={14} aria-hidden="true" />}
          </MessageStatus>
        )}
      </MessageItem>
    );
  };

  const renderEmptyState = () => (
    <EmptyStateContainer>
      <EmptyStateIcon><FiMessageCircle size={32} aria-hidden="true" /></EmptyStateIcon>
      <EmptyStateTitle>Aucun message pour le moment</EmptyStateTitle>
      <EmptyStateSubtitle>
        Envoyez votre premier message pour commencer la conversation avec notre équipe
      </EmptyStateSubtitle>
    </EmptyStateContainer>
  );

  const renderLoadingState = () => (
    <LoadingContainer>
      <LoadingSpinner />
      <EmptyStateTitle>Chargement des messages...</EmptyStateTitle>
    </LoadingContainer>
  );

  return (
    <MessagingContainer className="messaging-root">
      <ChatContainer>
        <ChatHeader>
          <ChatTitle>
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            Messagerie
          </ChatTitle>
          <ChatSubtitle>
            Support client ViaItalia - Nous répondons en quelques minutes
          </ChatSubtitle>
        </ChatHeader>
        
        <MessagesContainer ref={messagesContainerRef}>
          {isLoading ? (
            renderLoadingState()
          ) : messages.length === 0 ? (
            renderEmptyState()
          ) : (
            messages.map(renderMessage)
          )}
        </MessagesContainer>
        
        <MessageInputContainer>
          {error && (
            <ErrorMessage>
              {error}
            </ErrorMessage>
          )}
          
          {attachedFile && (
            <FileAttachment>
              <FileAttachmentInfo>
                <FiPaperclip size={16} aria-hidden="true" /> {attachedFile.name}
                {attachedFile.size && (
                  <span style={{ fontSize: '0.8rem', opacity: 0.9 }}>
                    ({(attachedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                )}
              </FileAttachmentInfo>
              <FileAttachmentRemove onClick={removeAttachedFile}>
                <FiX size={16} aria-hidden="true" />
              </FileAttachmentRemove>
            </FileAttachment>
          )}
          
          <MessageInputForm onSubmit={handleSubmit}>
            <AttachButton
              type="button"
              onClick={triggerFileSelect}
              disabled={isSending}
              aria-label="Joindre un fichier"
             
            >
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" />
              </svg>
            </AttachButton>
            
            <MessageInput
              value={inputValue}
              onChange={handleInputChange}
              placeholder="Tapez votre message..."
              disabled={isSending}
              aria-label="Message"
             
            />
            
            <SendButton
              type="submit"
              disabled={isSending}
              aria-label="Envoyer"
             
            >
              {isSending ? (
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" opacity="0.3" />
                  <path fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
              ) : (
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
                </svg>
              )}
            </SendButton>
          </MessageInputForm>
          
          <input
            ref={fileInputRef}
            type="file"
            onChange={handleFileChange}
            style={{ display: 'none' }}
            accept="image/*,.pdf,.doc,.docx,.txt"
            aria-label="Fichier à joindre"
          />
        </MessageInputContainer>
      </ChatContainer>
      
      <ContactInfoContainer>
        <ContactHeader>Disponibilité</ContactHeader>
        
        <ContactBody>
          <ContactSection>
            <ContactSectionTitle>Disponibilité</ContactSectionTitle>
            <ContactItem>
              <ContactIcon>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </ContactIcon>
              <ContactContent>
                <ContactItemLabel><FiCalendar className="inline-block mr-2 align-middle" size={16} aria-hidden="true" />Horaires</ContactItemLabel>
                <ContactItemValue>Lundi – Vendredi</ContactItemValue>
              </ContactContent>
            </ContactItem>
            <ContactItem>
              <ContactIcon>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </ContactIcon>
              <ContactContent>
                <ContactItemLabel><FiClock className="inline-block mr-2 align-middle" size={16} aria-hidden="true" />Heures</ContactItemLabel>
                <ContactItemValue>09:00 – 18:00 (GMT+1)</ContactItemValue>
              </ContactContent>
            </ContactItem>
            <ContactItem>
              <ContactIcon>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
              </ContactIcon>
              <ContactContent>
                <ContactItemLabel><FiClock className="inline-block mr-2 align-middle" size={16} aria-hidden="true" />Temps de réponse moyen</ContactItemLabel>
                <ContactItemValue>~3 à 10 minutes</ContactItemValue>
              </ContactContent>
            </ContactItem>
          </ContactSection>
          
          <ContactSection>
            <ContactSectionTitle>Statistiques</ContactSectionTitle>
            <ContactItem>
              <ContactIcon>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                </svg>
              </ContactIcon>
              <ContactContent>
                <ContactItemLabel>Total messages</ContactItemLabel>
                <ContactItemValue>{messages.length}</ContactItemValue>
              </ContactContent>
            </ContactItem>
            <ContactItem>
              <ContactIcon>
                <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                </svg>
              </ContactIcon>
              <ContactContent>
                <ContactItemLabel>Fichiers partagés</ContactItemLabel>
                <ContactItemValue>{messages.filter(m => m.fileName).length}</ContactItemValue>
              </ContactContent>
            </ContactItem>
          </ContactSection>
        </ContactBody>
      </ContactInfoContainer>
    </MessagingContainer>
  );
};

export default MessagingSection;
