import React, { useCallback, useEffect, useState } from 'react';
import universityService from '../../../../../api/universityInfoService';

const STATUS = {
  AWAITING_PAYMENT: { label: 'En attente de paiement', bg: 'color-mix(in srgb, #94A3B8 18%, transparent)', fg: 'color-mix(in srgb, #64748B 65%, var(--adm-text, #475569))' },
  APPLIED: { label: 'Candidature envoyée', bg: 'color-mix(in srgb, #F59E0B 18%, transparent)', fg: 'color-mix(in srgb, #D97706 65%, var(--adm-text, #B45309))' },
  ACCEPTED: { label: 'Acceptée', bg: 'color-mix(in srgb, #22C55E 18%, transparent)', fg: 'color-mix(in srgb, #16A34A 65%, var(--adm-text, #166534))' },
  REJECTED: { label: 'Refusée', bg: 'color-mix(in srgb, #EF4444 18%, transparent)', fg: 'color-mix(in srgb, #DC2626 65%, var(--adm-text, #B91C1C))' },
};

/**
 * Universités proposées par votre conseiller : l'étudiant voit les candidatures ajoutées par l'équipe
 * et choisit son université (un seul choix à la fois).
 */
const UniversityProposals = ({ userId }) => {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const res = await universityService.getUniversityInfoByUserId(userId);
      setItems(Array.isArray(res && res.data) ? res.data : []);
    } catch (e) {
      setError('Impossible de charger vos universités.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => { load(); }, [load]);

  const choose = async (it) => {
    if (!window.confirm('Choisir « ' + it.university + ' » comme votre université ?')) return;
    setBusyId(it.id);
    setError(null);
    try {
      const res = await universityService.chooseUniversity(it.id);
      if (res && res.success && Array.isArray(res.data)) setItems(res.data);
      else await load();
    } catch (e) {
      setError((e && e.response && e.response.data && e.response.data.message) || "Impossible d'enregistrer votre choix.");
    } finally {
      setBusyId(null);
    }
  };

  if (loading) return null;

  // Aucune proposition pour l'instant : message clair au lieu d'une page vide
  if (items.length === 0 && !error) {
    return (
      <section
        aria-label="Universités proposées"
        style={{ background: 'var(--adm-panel, #fff)', border: '1px solid var(--adm-border, #E2E8F0)', borderRadius: 16, padding: '1.1rem 1.25rem', marginBottom: '1.25rem', textAlign: 'left' }}
      >
        <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--adm-text, #0F172A)' }}>Universités proposées par votre conseiller</h3>
        <p style={{ margin: '.5rem 0 0', fontSize: '.9rem', color: 'var(--adm-muted, #64748B)' }}>
          Aucune université ne vous a encore été proposée. Votre conseiller vous en proposera prochainement :
          vous pourrez alors en choisir une ici.
        </p>
      </section>
    );
  }

  const hasChoice = items.some((i) => i.isFinalChoice);
  const sorted = [...items].sort((a, b) => Number(!!b.isFinalChoice) - Number(!!a.isFinalChoice));

  return (
    <section
      aria-label="Universités proposées"
      style={{ background: 'var(--adm-panel, #fff)', border: '1px solid var(--adm-border, #E2E8F0)', borderRadius: 16, padding: '1.1rem 1.25rem', marginBottom: '1.25rem', textAlign: 'left' }}
    >
      <h3 style={{ margin: 0, fontSize: '1.05rem', color: 'var(--adm-text, #0F172A)' }}>Universités proposées par votre conseiller</h3>
      <p style={{ margin: '.25rem 0 .9rem', fontSize: '.85rem', color: 'var(--adm-muted, #64748B)' }}>
        {hasChoice
          ? 'Votre choix est enregistré. Pour le modifier, contactez votre conseiller.'
          : 'Choisissez l’université qui vous convient.'}
      </p>

      {error && <div role="alert" style={{ color: '#B91C1C', fontSize: '.85rem', marginBottom: '.6rem' }}>{error}</div>}

      <div style={{ display: 'grid', gap: '.7rem' }}>
        {sorted.map((it) => {
          const st = STATUS[it.status] || STATUS.APPLIED;
          const chosen = !!it.isFinalChoice;
          const details = [it.city, it.specialty, it.level, it.language].filter(Boolean).join(' · ');
          return (
            <div
              key={it.id}
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '.75rem', flexWrap: 'wrap',
                padding: '.8rem 1rem', borderRadius: 12,
                border: chosen ? '2px solid var(--adm-accent, #138a5b)' : '1px solid var(--adm-border, #E2E8F0)',
                background: chosen ? 'var(--adm-accent-soft, #F0FDF4)' : 'var(--adm-panel, #fff)',
              }}
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 700, color: 'var(--adm-text, #0F172A)' }}>{it.university}</div>
                <div style={{ fontSize: '.8rem', color: 'var(--adm-muted, #64748B)', marginTop: 2 }}>{details || '—'}</div>
                <span style={{ display: 'inline-block', marginTop: 6, padding: '.15rem .55rem', borderRadius: 999, fontSize: '.72rem', fontWeight: 700, background: st.bg, color: st.fg }}>
                  {st.label}
                </span>
              </div>
              {chosen ? (
                <span style={{ fontWeight: 700, color: 'var(--adm-accent, #138a5b)', fontSize: '.9rem' }}>✓ Votre choix</span>
              ) : !hasChoice && it.status !== 'REJECTED' ? (
                <button
                  type="button"
                  onClick={() => choose(it)}
                  disabled={busyId === it.id}
                  style={{ background: 'var(--adm-accent, #138a5b)', color: '#fff', border: 'none', borderRadius: 999, padding: '.5rem 1.1rem', fontWeight: 700, cursor: busyId === it.id ? 'wait' : 'pointer', opacity: busyId === it.id ? 0.7 : 1 }}
                >
                  {busyId === it.id ? 'Enregistrement…' : 'Choisir cette université'}
                </button>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
};

export default UniversityProposals;