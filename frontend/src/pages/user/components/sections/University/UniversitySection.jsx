import React from 'react';
import { useAuth } from '../../../../../context/AuthContext';
import UniversityProposals from './UniversityProposals';
import { UniversityContainer } from './University.styles';

/**
 * Page « Programmes » de l'étudiant.
 *
 * Fonctionnement :
 *  - l'équipe (admin/agent) ajoute les universités disponibles pour l'étudiant ;
 *  - l'étudiant en choisit UNE dans UniversityProposals ;
 *  - ses informations personnelles / souhaits ne se modifient pas ici (page Profil).
 *    Ils sont affichés en lecture seule pour rappeler le contexte.
 */
const UniversitySection = () => {
  const { user } = useAuth();

  const wishes = [
    ['Niveau', user?.level],
    ['Spécialité', user?.specialty],
    ['Université visée', user?.university],
    ['Villes', user?.cities]
  ].filter(([, value]) => String(value || '').trim());

  return (
    <UniversityContainer>
      {wishes.length > 0 && (
        <section
          aria-label="Vos souhaits indiqués à l'inscription"
          style={{
            background: 'var(--adm-panel, #fff)',
            border: '1px solid var(--adm-border, #E2E8F0)',
            borderRadius: 16,
            padding: '1.1rem 1.25rem',
            marginBottom: '1.25rem',
            textAlign: 'left'
          }}
        >
          <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--adm-text, #0F172A)' }}>
            Vos souhaits indiqués à l'inscription
          </h3>
          <p style={{ margin: '.25rem 0 .8rem', fontSize: '.85rem', color: 'var(--adm-muted, #64748B)' }}>
            Ces informations aident votre conseiller à vous proposer des universités.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '.6rem 1.5rem', fontSize: '.9rem', color: 'var(--adm-text, #0F172A)' }}>
            {wishes.map(([label, value]) => (
              <div key={label}>
                <span style={{ color: 'var(--adm-muted, #64748B)' }}>{label} : </span>
                <strong>{value}</strong>
              </div>
            ))}
          </div>
        </section>
      )}

      <UniversityProposals userId={user?.id} />
    </UniversityContainer>
  );
};

export default UniversitySection;