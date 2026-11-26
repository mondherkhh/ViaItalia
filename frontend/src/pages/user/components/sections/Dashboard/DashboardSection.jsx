import React, { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../../../../context/AuthContext';
import { useTheme } from '../../../../../contexts/ThemeContext';
import dashboardService from '../../../../../api/dashboardService';
import reviewService from '../../../../../api/reviewService';
import { getFinanceSummary } from '../../../../../services/financeService';
import { FiCreditCard, FiMessageSquare, FiFileText, FiTrendingUp } from 'react-icons/fi';

const money = value => {
  const n = Number(value || 0);
  // Entier : « 3900 DT » (sans .00) ; décimal : « 3900.5 DT »
  return `${Number.isInteger(n) ? n : parseFloat(n.toFixed(2))} DT`;
};

// Couleurs par thème (appliquées comme variables CSS sur la racine de la page)
// En mode clair : couleurs plus foncées (lisibles sur fond blanc) + fonds teintés.
// نفس الـ tokens متاع الأدمن (styles/theme.css): الـ light/dark تتبدل تلقائيًا
const SHARED_VARS = {
  '--dash-card': 'var(--adm-panel)',
  '--dash-border': 'var(--adm-border)',
  '--dash-text': 'var(--adm-text)',
  '--dash-muted': 'var(--adm-muted)',
  '--dash-divider': 'var(--adm-border)',
  '--dash-icon-bg': 'var(--adm-accent-soft)',
  '--dash-accent': 'var(--adm-accent)',
  '--dash-soft': 'var(--adm-accent-soft)',
  '--dash-shadow': 'var(--adm-shadow)',
  '--dash-hover-shadow': 'var(--adm-shadow)',

  '--green': 'var(--adm-accent)',  '--green-soft': 'var(--adm-accent-soft)',
  '--amber': 'var(--adm-warning)', '--amber-soft': 'var(--adm-chip-amber-bg)',
  '--teal': 'var(--adm-accent)',   '--teal-soft': 'var(--adm-accent-soft)',
  '--blue': 'var(--adm-info)',     '--blue-soft': 'var(--adm-info-soft)',
  '--purple': 'var(--adm-purple)', '--purple-soft': 'var(--adm-chip-gray-bg)',
  '--red': 'var(--adm-danger)',
  '--link': 'var(--adm-info)',
};
const THEME_VARS = { dark: SHARED_VARS, light: SHARED_VARS };

const initialOf = (item) => (item.sender === 'ADMIN' ? 'E' : item.sender === 'USER' ? 'V' : '?');

// accent : 'green' | 'amber' | 'teal' | 'blue' | 'purple'
const accentVars = (accent) => ({ '--acc': `var(--${accent})`, '--acc-soft': `var(--${accent}-soft)` });

const Panel = ({ icon, title, action, children, accent = 'green', className = '', style = {} }) => (
  <section className={`dash-panel ${className}`} style={{ ...accentVars(accent), ...style }}>
    <header className="dash-panel-head">
      <span className="dash-ico">{icon}</span>
      <h2 className="dash-panel-title">{title}</h2>
      {action ? <div className="dash-panel-action">{action}</div> : null}
    </header>
    {children}
  </section>
);

const Kpi = ({ icon, label, value, hint, accent = 'green', link, onLink }) => (
  <div className="dash-kpi" style={accentVars(accent)}>
    <div className="dash-kpi-top">
      <span className="dash-kpi-label">{label}</span>
      <span className="dash-ico dash-ico-lg">{icon}</span>
    </div>
    <div className="dash-kpi-value">{value}</div>
    <div className="dash-kpi-hint">{hint}</div>
    {link ? <a href="#" className="dash-link" onClick={(e) => { e.preventDefault(); if (onLink) onLink(); }}>{link} →</a> : null}
  </div>
);

const DashboardSection = ({ onNavigate }) => {
  const go = (id) => () => { if (typeof onNavigate === 'function') onNavigate(id); };
  const { user } = useAuth();
  const { theme } = useTheme();
  const themeVars = THEME_VARS[theme === 'light' ? 'light' : 'dark'];
  const [data, setData] = useState({ payment: null, payments: [], agreedFees: 0, dossier: null, messages: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reviewForm, setReviewForm] = useState({ rating: 5, content: '' });
  const [reviewStatus, setReviewStatus] = useState(null);
  const [userReview, setUserReview] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      if (!user?.id) {
        if (!active) return;
        setError('Session utilisateur introuvable. Veuillez vous reconnecter.');
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const payload = await dashboardService.getDashboardData();
        if (!active) return;
        const payments = Array.isArray(payload.payments?.items) ? payload.payments.items : [];

        // Frais convenus : même notion que côté admin (agreedFees).
        const agreedFeesRaw =
          payload.agreedFees ??
          payload.dossier?.agreedFees ??
          payload.contract?.agreedFees ??
          payload.user?.agreedFees ??
          user?.agreedFees ??
          0;

        // Si l'API ne renvoie pas agreedFees : total prévu = paiements PAID + PENDING
        const plannedTotal = payments
          .filter(p => p.status === 'PAID' || p.status === 'PENDING')
          .reduce((s, p) => s + (Number(p.amount) || 0), 0);

        const agreedFees = Number(agreedFeesRaw) || plannedTotal;

        setData({
          // Dernier paiement réellement encaissé (PAID)
          payment: [...payments]
            .filter(p => p.status === 'PAID')
            .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0] || null,
          payments,
          agreedFees,
          dossier: payload.dossier || null,
          contract: payload.contract || null,
          // Étape = celle calculée par le backend (même règle que le dashboard admin).
          // Repli si l'API ne l'envoie pas : approuvé -> Intégration, puis selon documents / candidatures.
          pipelineStage: payload.pipelineStage || (
            payload.profile?.isApproved === false ? 'Invited'
              : (payload.counts?.applications || 0) > 0 ? 'Applications'
              : (payload.counts?.documents || 0) > 0 ? 'Documents'
              : 'Onboarded'
          ),
          documentsValidated: payload.documentsValidated ?? (payload.counts?.documents || 0),
          documentsMissing: payload.documentsMissing ?? 0,
          visa: payload.visa || null,
          unreadMessages: payload.unreadMessages ?? 0,
          messages: Array.isArray(payload.messages) ? payload.messages : [],
        });
      } catch (err) {
        if (!active) return;
        setError('Impossible de charger vos données. Vérifiez votre connexion puis réessayez.');
      } finally {
        if (active) setLoading(false);
      }
    };
    load();
    return () => { active = false; };
  }, [user?.id, reloadKey]);

  useEffect(() => {
    if (!user?.id) return;
    const tick = () => setReloadKey(k => k + 1);
    const id = setInterval(tick, 30000);
    const onVis = () => { if (document.hidden) clearInterval(id); else setInterval(tick, 30000); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [user?.id]);

  const handleRetry = () => {
    dashboardService.invalidateCache();
    setReloadKey(key => key + 1);
  };

  const stageLabels = { 'Invited': 'Invitation', 'Onboarded': 'Intégration', 'Documents': 'Pièces à fournir', 'Applications': 'Candidatures', 'Acceptance': 'Acceptation', 'Choice locked': 'Choix', 'Visa': 'Visa' };
  const stages = ['Invited', 'Onboarded', 'Documents', 'Applications', 'Acceptance', 'Choice locked', 'Visa'];
  const stageIndex = stages.indexOf(data.pipelineStage || 'Invited');

  // Suivi du visa saisi par l'agence (même source que l'onglet Visa de l'admin)
  const visaStep = data.visa && data.visa.step;
  const visaAccepted = visaStep === 'ACCEPTED';
  const fmtVisaDate = (d) => { try { return d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : ''; } catch (_) { return ''; } };
  const visaHints = {
    PREPARING: 'Votre conseiller prépare votre dossier de visa',
    APPOINTMENT: `Rendez-vous consulaire${data.visa && data.visa.appointmentDate ? ' le ' + fmtVisaDate(data.visa.appointmentDate) : ''}`,
    FILED: 'Dossier de visa déposé au consulat',
    ACCEPTED: 'Félicitations ! Votre visa a été accepté',
    REFUSED: 'Décision du consulat : votre conseiller vous contactera'
  };

  // Même règle que l'admin : source unique getFinanceSummary
  const totals = useMemo(() => {
    const summary = getFinanceSummary(data.payments, data.agreedFees);
    return {
      totalDue: summary.agreedFees,
      paid: summary.collected,
      remaining: summary.outstanding,
    };
  }, [data.payments, data.agreedFees]);

  const progress = data.dossier ? [data.dossier.traductionStatus, data.dossier.inscriptionStatus, data.dossier.visaStatus].filter(s => s === 'VALIDE').length : 0;
  const progressPercent = Math.round(progress * 33.33);

  const submitReview = async event => {
    event.preventDefault();
    setReviewStatus(null);
    try {
      const response = await reviewService.create(reviewForm);
      setReviewStatus({ type: 'success', text: response.data?.message || 'Votre avis a été envoyé.' });
      setReviewForm({ rating: 5, content: '' });
    } catch (error) {
      setReviewStatus({ type: 'error', text: error.response?.data?.message || 'Impossible d’envoyer votre avis.' });
    }
  };

  if (loading) return <div style={{ ...themeVars, color: 'var(--dash-muted)', padding: 32 }}>Chargement du tableau de bord...</div>;
  if (error) return (
    <div style={{ color: 'var(--adm-danger)', padding: 32, background: 'color-mix(in srgb, var(--adm-danger) 8%, transparent)', border: '1px solid color-mix(in srgb, var(--adm-danger) 25%, transparent)', borderRadius: 12 }}>
      <div style={{ marginBottom: 12 }}>{error}</div>
      <button onClick={handleRetry} style={{ background: 'var(--adm-accent)', color: '#fff', border: 0, borderRadius: 7, padding: '10px 18px', fontWeight: 700, cursor: 'pointer' }}>Réessayer</button>
    </div>
  );

  const paidPercent = totals.totalDue > 0 ? Math.min(100, Math.round((totals.paid / totals.totalDue) * 100)) : 0;
  const baseLabel = stageLabels[data.pipelineStage] || data.pipelineStage || '—';
  const inVisa = data.pipelineStage === 'Visa';
  const currentLabel = inVisa && visaStep === 'ACCEPTED' ? 'Visa accepté' : inVisa && visaStep === 'REFUSED' ? 'Visa refusé' : baseLabel;
  const stageHint = inVisa && visaStep && visaHints[visaStep] ? visaHints[visaStep] : (data.dossier ? 'Statut du dossier' : 'Aucun dossier');

  return (
    <div className="dash-page" style={themeVars}>
      <header className="dash-hero">
        <h1>Tableau de bord</h1>
        <div className="dash-crumb">Tableau de bord <span>›</span> Vue d'ensemble</div>
      </header>

      {/* ── Indicateurs clés ── */}
      <div className="dash-kpis client-dashboard-keys">
        <Kpi accent="green" icon={<FiTrendingUp aria-hidden="true" />} label="Étape actuelle" value={currentLabel} hint={stageHint} />
        <Kpi accent="amber" icon={<FiFileText aria-hidden="true" />} label="À faire" value={data.documentsMissing ?? 0}
          hint={(data.documentsMissing ?? 0) === 0 ? (visaAccepted ? 'Dossier complet — rien à fournir' : 'Tous vos documents sont à jour') : <>Document(s) manquant(s){(data.documentsMissingDetail || []).map((d) => (<span key={d.folder} style={{ display: 'block', fontSize: 12, opacity: 0.85 }}>{d.folder} : {d.count} sur {d.required} envoyé(s){d.open === false ? ' · verrouillé' : ''}</span>))}</>}
          link="Voir mon dossier" onLink={go('dossier')} />
        <Kpi accent="teal" icon={<FiCreditCard aria-hidden="true" />} label="Payé / Restant" value={money(totals.paid)}
          hint={<>Restant dû : <b className="dash-neg">{money(totals.remaining)}</b></>} />
        <Kpi accent="blue" icon={<FiMessageSquare aria-hidden="true" />} label="Messages" value={data.unreadMessages ?? 0} hint="Non lus de l'équipe" />
      </div>

      {/* ── Parcours (stepper horizontal) ── */}
      <Panel accent="green" icon={<FiTrendingUp aria-hidden="true" />} title="Mon parcours"
        action={<span className="dash-pill">{inVisa && visaAccepted ? 'Parcours terminé 🎉' : `Étape ${Math.max(stageIndex, 0) + 1} sur ${stages.length}`}</span>}>
        <ol className="dash-steps">
          {stages.map((stage, idx) => {
            const completed = idx < stageIndex || (stage === 'Visa' && inVisa && visaAccepted);
            const current = idx === stageIndex && !completed;
            return (
              <li key={stage} className={`dash-step ${completed ? 'is-done' : ''} ${current ? 'is-current' : ''}`} aria-current={current ? 'step' : undefined}>
                <span className="dash-step-dot">{completed ? '✓' : idx + 1}</span>
                <span className="dash-step-label">{stageLabels[stage] || stage}</span>
              </li>
            );
          })}
        </ol>
      </Panel>

      {/* ── Paiement + Messages ── */}
      <div className="dash-two client-dashboard-middle">
        <Panel accent="amber" icon={<FiCreditCard aria-hidden="true" />} title="Paiement">
          <div className="dash-body">
            {data.payment ? (
              <>
                <div className="dash-big">{money(data.payment.amount ?? data.payment.prixPaye)}</div>
                <div className="dash-muted">Dernier paiement enregistré</div>
                <div className="dash-meter" role="progressbar" aria-valuenow={paidPercent} aria-valuemin={0} aria-valuemax={100}>
                  <div style={{ width: `${paidPercent}%` }} />
                </div>
                <div className="dash-meter-row"><span>{paidPercent}% réglé</span><span>{money(totals.totalDue)}</span></div>
                <div className="dash-mini">
                  <div><span>Total payé</span><b className="dash-pos">{money(totals.paid)}</b></div>
                  <div><span>Restant</span><b className="dash-neg">{money(totals.remaining)}</b></div>
                </div>
              </>
            ) : <div className="dash-empty">Aucun paiement trouvé</div>}
          </div>
        </Panel>

        <Panel accent="blue" icon={<FiMessageSquare aria-hidden="true" />} title="Messages"
          action={<a href="#" className="dash-link" onClick={(e) => { e.preventDefault(); go('messagerie')(); }}>Messagerie →</a>}>
          <div className="dash-body">
            {data.messages.length ? (
              <ul className="dash-msgs">
                {data.messages.slice(0, 3).map((item) => {
                  const text = item.content || item.message || '';
                  return (
                    <li key={item.id} className="dash-msg">
                      <span className="dash-avatar" aria-hidden="true">{initialOf(item)}</span>
                      <div className="dash-msg-main">
                        <div className="dash-msg-head">
                          <strong>{item.sender === 'ADMIN' ? "L'équipe" : (item.sender === 'USER' ? 'Vous' : '—')}</strong>
                          <time>{item.createdAt ? new Date(item.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : '-'}</time>
                        </div>
                        <div className="dash-msg-text">{text.slice(0, 80)}{text.length > 80 ? '…' : ''}</div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : <div className="dash-empty">Aucun message reçu</div>}
          </div>
        </Panel>
      </div>

      {/* ── Contrat ── */}
      <Panel accent="purple" icon={<FiFileText aria-hidden="true" />} title="Contrat"
        action={data.contract ? <a href="#" className="dash-link" onClick={(e) => { e.preventDefault(); go('parcours')(); }}>Accéder au contrat →</a> : null}>
        <div className="dash-body">
          {data.contract ? (
            <div className="dash-contract">
              <strong>Contrat disponible</strong>
              <span className="dash-pill">{data.contract.status || 'En cours'}</span>
            </div>
          ) : <div className="dash-empty">Aucun contrat enregistré</div>}
        </div>
      </Panel>

      <style>{DASH_CSS}</style>
    </div>
  );
};

export default DashboardSection;

/* Style moderne : cartes épurées, tokens --adm-* (clair / sombre automatiques) */
const DASH_CSS = `
.dash-page { color: var(--dash-text); padding: 0 0 2rem; display: flex; flex-direction: column; gap: 18px; min-width: 0; }
.dash-page *, .dash-page *::before, .dash-page *::after { box-sizing: border-box; }
.dash-hero h1 { margin: 0; font-size: clamp(24px, 3vw, 30px); font-weight: 800; letter-spacing: -0.03em; }
.dash-crumb { margin-top: 4px; color: var(--dash-muted); font-size: 13px; }
.dash-crumb span { padding: 0 8px; opacity: .5; }

/* Carte de base */
.dash-panel, .dash-kpi {
  background: var(--dash-card); border: 1px solid var(--dash-border); border-radius: 20px;
  box-shadow: var(--dash-shadow); min-width: 0;
  transition: transform .2s ease, box-shadow .2s ease, border-color .2s ease;
}
.dash-panel:hover, .dash-kpi:hover { transform: translateY(-2px); border-color: color-mix(in srgb, var(--acc) 35%, var(--dash-border)); }

.dash-ico { width: 34px; height: 34px; border-radius: 11px; display: grid; place-items: center; flex-shrink: 0;
  background: var(--acc-soft); color: var(--acc); font-size: 17px; }
.dash-ico-lg { width: 42px; height: 42px; border-radius: 13px; font-size: 20px; }

/* KPI */
.dash-kpis { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
.dash-kpi { padding: 18px 20px; position: relative; overflow: hidden;
  background: radial-gradient(120% 90% at 100% 0%, var(--acc-soft) 0%, transparent 55%), var(--dash-card); }
.dash-kpi-top { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 14px; }
.dash-kpi-label { font-size: 12px; font-weight: 600; color: var(--dash-muted); text-transform: uppercase; letter-spacing: .07em; }
.dash-kpi-value { font-size: clamp(24px, 2.4vw, 30px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; overflow-wrap: anywhere; }
.dash-kpi-hint { margin-top: 6px; font-size: 13px; color: var(--dash-muted); }
.dash-kpi .dash-link { display: inline-block; margin-top: 10px; }

/* En-tête de panneau */
.dash-panel-head { display: flex; align-items: center; gap: 10px; padding: 18px 22px 0; }
.dash-panel-title { margin: 0; font-size: 15px; font-weight: 700; letter-spacing: -0.01em; }
.dash-panel-action { margin-left: auto; }
.dash-body { padding: 14px 22px 22px; }

.dash-link { color: var(--link); font-weight: 600; font-size: 13px; text-decoration: none; }
.dash-link:hover { text-decoration: underline; }
.dash-pill { display: inline-flex; align-items: center; padding: 4px 12px; border-radius: 999px; font-size: 12px; font-weight: 700;
  background: var(--acc-soft); color: var(--acc); white-space: nowrap; }
.dash-muted { color: var(--dash-muted); font-size: 13px; }
.dash-pos { color: var(--green); }
.dash-neg { color: var(--red); }
.dash-empty { padding: 22px; text-align: center; color: var(--dash-muted); font-size: 13px; border: 1px dashed var(--dash-border); border-radius: 14px; }

/* Stepper horizontal */
.dash-steps { list-style: none; margin: 0; padding: 22px 22px 24px; display: flex; }
.dash-step { position: relative; flex: 1 1 0; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 10px; text-align: center; }
.dash-step:not(:last-child)::after { content: ''; position: absolute; top: 16px; left: calc(50% + 22px); right: calc(-50% + 22px);
  height: 2px; border-radius: 2px; background: var(--dash-border); }
.dash-step.is-done:not(:last-child)::after { background: var(--green); }
.dash-step-dot { width: 32px; height: 32px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700;
  background: var(--adm-surface-2, var(--dash-soft)); color: var(--dash-muted); border: 2px solid var(--dash-border); }
.dash-step.is-done .dash-step-dot { background: var(--green); border-color: var(--green); color: #fff; }
.dash-step.is-current .dash-step-dot { background: var(--dash-card); border-color: var(--green); color: var(--green);
  box-shadow: 0 0 0 5px var(--green-soft); }
.dash-step-label { font-size: 12.5px; font-weight: 600; color: var(--dash-muted); line-height: 1.25; padding: 0 4px; }
.dash-step.is-done .dash-step-label { color: var(--dash-text); }
.dash-step.is-current .dash-step-label { color: var(--green); font-weight: 700; }

/* Paiement */
.dash-big { font-size: clamp(28px, 3vw, 36px); font-weight: 800; letter-spacing: -0.03em; line-height: 1.1; }
.dash-meter { height: 10px; border-radius: 999px; background: var(--adm-surface-2, var(--dash-soft)); overflow: hidden; margin-top: 18px; }
.dash-meter > div { height: 100%; border-radius: 999px; background: linear-gradient(90deg, var(--green), color-mix(in srgb, var(--green) 65%, #fff)); transition: width .6s ease; }
.dash-meter-row { display: flex; justify-content: space-between; margin-top: 8px; font-size: 12px; color: var(--dash-muted); font-weight: 600; }
.dash-mini { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; margin-top: 16px; }
.dash-mini > div { padding: 12px 14px; border-radius: 14px; background: var(--adm-surface-2, var(--dash-soft)); display: flex; flex-direction: column; gap: 2px; }
.dash-mini span { font-size: 12px; color: var(--dash-muted); }
.dash-mini b { font-size: 15px; }

/* Layout 2 colonnes */
.dash-two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; align-items: stretch; }

/* Messages */
.dash-msgs { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 4px; }
.dash-msg { display: flex; gap: 12px; align-items: flex-start; padding: 10px; border-radius: 14px; }
.dash-msg:hover { background: var(--adm-hover, var(--dash-soft)); }
.dash-avatar { width: 36px; height: 36px; border-radius: 50%; display: grid; place-items: center; font-size: 13px; font-weight: 700;
  background: var(--acc-soft); color: var(--acc); flex-shrink: 0; }
.dash-msg-main { min-width: 0; flex: 1; }
.dash-msg-head { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; }
.dash-msg-head time { color: var(--dash-muted); font-size: 11.5px; }
.dash-msg-text { color: var(--dash-muted); font-size: 12.5px; margin-top: 2px; overflow-wrap: anywhere; }

.dash-contract { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }

@media (max-width: 900px) { .dash-two { grid-template-columns: 1fr; } }
@media (max-width: 700px) {
  .dash-steps { flex-direction: column; gap: 0; padding: 18px 22px; }
  .dash-step { flex-direction: row; text-align: left; gap: 14px; padding: 8px 0; align-items: center; }
  .dash-step:not(:last-child)::after { top: 40px; bottom: -8px; left: 15px; right: auto; width: 2px; height: auto; }
}
@media (prefers-reduced-motion: reduce) {
  .dash-panel, .dash-kpi, .dash-meter > div { transition: none !important; }
  .dash-panel:hover, .dash-kpi:hover { transform: none; }
}
`;