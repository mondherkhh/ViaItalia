import React, { useEffect, useState, useMemo, useRef, useCallback } from 'react';
import { useAuth } from '../../../../../context/AuthContext';
import { useDossier } from '../../../hooks/useDossier';
import dashboardService from '../../../../../api/dashboardService';
import {
  FiFileText, FiEdit3, FiCheckCircle, FiCreditCard, FiSearch, FiGrid, FiList,
  FiUpload, FiDownload, FiTrash2, FiMoreVertical, FiLock,
} from 'react-icons/fi';
import { submitMyDocuments,
  getStudentDocuments, uploadStudentDocument, downloadStudentDocument, deleteStudentDocument,
} from '../../../../../api/documentService';

/* ───────────────────────── Constantes (mêmes que admin/dossier/DocumentsTab) ───────────────────────── */
const FOLDERS = ['Personal', 'Academic journey', 'Visa documents', 'Translations', 'Admissions'];
const FOLDER_LABELS = {
  Personal: 'Personal',
  'Academic journey': 'Academic journey',
  'Visa documents': 'Visa documents',
  Translations: 'Translations',
  Admissions: 'Admissions',
};
const REQUIRED_FILES = { Personal: 2, 'Academic journey': 3, 'Visa documents': 2, Translations: 2, Admissions: 2 };
const LEGACY_MAP = { Traduction: 'Translations', Inscription: 'Admissions', Visa: 'Visa documents' };
const FOLDER_STATE_LABEL = { Complete: 'Complet', Incomplete: 'En cours', Empty: 'Vide' };

/* statuts: même vocabulaire que l'admin (Verified / Pending / Rejected) */
const normStatus = (s) => {
  const v = String(s || '').toLowerCase();
  if (/valid|verif|vérif/.test(v)) return 'Verified';
  if (/reject|refus/.test(v)) return 'Rejected';
  return 'Pending';
};
const STATUS_LABEL = { Verified: 'Vérifié', Pending: 'En attente', Rejected: 'Refusé' };
const STATUS_COLOR = { Verified: 'var(--adm-accent)', Pending: 'var(--adm-warning)', Rejected: 'var(--adm-danger)' };

const STEPS_CONFIG = [
  { id: 'traduction', title: 'Documents', icon: FiFileText, description: 'Traduction et validation des documents', statusKey: 'traductionStatus' },
  { id: 'inscription', title: 'Application', icon: FiEdit3, description: "Inscription académique et demande d'admission", statusKey: 'inscriptionStatus' },
  { id: 'acceptation', title: 'Acceptation', icon: FiCheckCircle, description: "En attente de réponse de l'institution", statusKey: 'acceptationStatus' },
  { id: 'visa', title: 'Visa', icon: FiCreditCard, description: 'Demande et approbation du visa', statusKey: 'visaStatus' },
];

const kindOf = (doc) => {
  const t = (doc.type || doc.extension || '').toString().toLowerCase().replace('.', '');
  const n = (doc.fileName || '').toLowerCase();
  if (t.includes('pdf') || n.endsWith('.pdf')) return { label: 'PDF', color: 'var(--adm-danger)', bg: 'var(--adm-chip-red-bg)' };
  if (t === 'doc' || t === 'docx' || n.endsWith('.doc') || n.endsWith('.docx')) return { label: 'DOC', color: 'var(--adm-info)', bg: 'var(--adm-chip-blue-bg)' };
  if (t.includes('jpg') || t.includes('jpeg') || n.endsWith('.jpg') || n.endsWith('.jpeg')) return { label: 'JPG', color: 'var(--adm-accent)', bg: 'var(--adm-chip-green-bg)' };
  if (t.includes('png') || n.endsWith('.png')) return { label: 'PNG', color: 'var(--adm-accent)', bg: 'var(--adm-chip-green-bg)' };
  return { label: (t || 'FILE').toUpperCase().slice(0, 4), color: 'var(--adm-muted)', bg: 'var(--adm-chip-gray-bg)' };
};

const fmtSize = (s) => (!s ? '-' : s < 1024 ? `${s} B` : s < 1048576 ? `${(s / 1024).toFixed(1)} KB` : `${(s / 1048576).toFixed(1)} MB`);
const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) : '-');
const folderOf = (d) => { const c = (d.category || d.folder || '').toString(); return LEGACY_MAP[c] || c; };

function FolderIcon({ state }) {
  const color = state === 'Complete' ? 'var(--adm-accent)' : state === 'Incomplete' ? 'var(--adm-warning)' : 'var(--adm-subtle)';
  return (
    <svg width="72" height="58" viewBox="0 0 72 58" style={{ display: 'block' }} aria-hidden="true">
      <path d="M4 12a6 6 0 0 1 6-6h16l6 7h30a6 6 0 0 1 6 6v31a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V12z" fill={color} opacity="0.55" />
      <path d="M4 20a6 6 0 0 1 6-6h52a6 6 0 0 1 6 6v28a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6V20z" fill={color} />
    </svg>
  );
}

/* ───────────────────────── Composant ───────────────────────── */
const DossierSection = () => {
  const { user } = useAuth();
  const { dossier, isLoading } = useDossier(user?.id);

  // Étape réelle du parcours + suivi du visa (même source que le dashboard étudiant et l'admin)
  const [journey, setJourney] = useState(null); // { stage, visa }
  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const p = await dashboardService.getDashboardData();
        if (active && p) setJourney({ stage: p.pipelineStage || null, visa: p.visa || null });
      } catch (_) { /* on retombe sur les statuts du dossier */ }
    })();
    return () => { active = false; };
  }, []);

  const [docs, setDocs] = useState([]);
  const drafts = docs.filter((d) => !d.fromAgency && d.submitted === false); // fichiers ajoutés, pas encore envoyés à l'agence
  const [loadingDocs, setLoadingDocs] = useState(false);
  const [docError, setDocError] = useState(null);
  const [notice, setNotice] = useState(null); // { type: 'ok'|'err', text }
  const [uploading, setUploading] = useState(false);
  const [allowed, setAllowed] = useState([]);

  const [selectedFolder, setSelectedFolder] = useState(null);
  const [viewGrid, setViewGrid] = useState(true);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState('Tous les types');
  const [filterState, setFilterState] = useState('Tous les états');
  const [filterSort, setFilterSort] = useState('Dernière modification');
  const [openDocMenu, setOpenDocMenu] = useState(null);
  const [openFolderMenu, setOpenFolderMenu] = useState(null);
  const fileRef = useRef(null);
  const uploadFolderRef = useRef(null);

  const flash = useCallback((type, text) => {
    setNotice({ type, text });
    setTimeout(() => setNotice(null), 3500);
  }, []);

  const fetchDocs = useCallback(async () => {
    setLoadingDocs(true);
    setDocError(null);
    try {
      const arr = await getStudentDocuments();
      setDocs(Array.isArray(arr) ? arr : arr && Array.isArray(arr.data) ? arr.data : []);
    } catch (e) {
      setDocError('Erreur de chargement des documents');
    }
    setLoadingDocs(false);
  }, []);

  useEffect(() => { fetchDocs(); }, [fetchDocs]);
  useEffect(() => {
    const t = setInterval(() => { if (!document.hidden) fetchDocs(); }, 30000);
    return () => clearInterval(t);
  }, [fetchDocs]);

  // Accès aux dossiers (géré par l'admin: PUT /admin/students/:id/folder-access/:folder)
  useEffect(() => {
    (async () => {
      try {
        const token = localStorage.getItem('token');
        const res = await fetch('/api/documents/access', { headers: { Authorization: `Bearer ${token || ''}` } });
        if (res.ok) {
          const json = await res.json();
          setAllowed(json?.data?.allowedFolders || []);
        } else setAllowed([]);
      } catch (e) { setAllowed([]); }
    })();
  }, []);

  useEffect(() => {
    const close = () => { setOpenDocMenu(null); setOpenFolderMenu(null); };
    const esc = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('click', close);
    document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('click', close); document.removeEventListener('keydown', esc); };
  }, []);

  /* ── dossiers (cartes) ── */
  const folders = FOLDERS.map((name) => {
    const count = docs.filter((d) => folderOf(d).toLowerCase() === name.toLowerCase()).length;
    const req = REQUIRED_FILES[name] || 2;
    const state = count === 0 ? 'Empty' : count >= req ? 'Complete' : 'Incomplete';
    return { name, count, state, selected: selectedFolder === name, canUpload: allowed.includes(name) };
  });
  const neededFolders = folders.filter((f) => f.canUpload && f.state !== 'Complete').map((f) => f.name);

  /* ── liste filtrée ── */
  const filtered = useMemo(() => {
    let rows = Array.isArray(docs) ? docs : [];
    if (selectedFolder) rows = rows.filter((d) => folderOf(d) === selectedFolder);
    if (search.trim()) {
      const q = search.toLowerCase();
      rows = rows.filter((d) => (d.title || d.name || d.fileName || '').toLowerCase().includes(q));
    }
    if (filterType !== 'Tous les types') rows = rows.filter((d) => kindOf(d).label === filterType);
    if (filterState !== 'Tous les états') rows = rows.filter((d) => STATUS_LABEL[normStatus(d.status)] === filterState);
    const t = (d) => new Date(d.uploadedAt || d.createdAt || 0);
    if (filterSort === 'Dernière modification') rows = [...rows].sort((a, b) => t(b) - t(a));
    else if (filterSort === 'Plus ancien') rows = [...rows].sort((a, b) => t(a) - t(b));
    else rows = [...rows].sort((a, b) => (a.title || a.fileName || '').localeCompare(b.title || b.fileName || ''));
    return rows;
  }, [docs, selectedFolder, search, filterType, filterState, filterSort]);

  /* ── actions ── */
  const doUpload = async (files, folder) => {
    if (!folder) { flash('err', "Sélectionnez d'abord un dossier"); return; }
    if (!allowed.includes(folder)) { flash('err', `Le dossier « ${folder} » est verrouillé par votre conseiller`); return; }
    setUploading(true);
    let ok = 0;
    for (const file of files) {
      const ext = file.name.split('.').pop().toLowerCase();
      if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) { flash('err', `Format non accepté (PDF, JPG ou PNG) : ${file.name}`); continue; }
      if (file.size > 10 * 1024 * 1024) { flash('err', `Fichier trop volumineux (10 Mo max) : ${file.name}`); continue; }
      const form = new FormData();
      form.append('file', file);
      form.append('category', folder);
      try { await uploadStudentDocument(form, { onUploadProgress: () => {} }); ok += 1; }
      catch (err) { flash('err', err?.response?.data?.message || `Échec de l'envoi : ${file.name}`); }
    }
    setUploading(false);
    if (ok) { flash('ok', ok > 1 ? `${ok} fichiers ajoutés — cliquez sur « Envoyer » pour les transmettre à votre conseiller` : 'Fichier ajouté — cliquez sur « Envoyer » pour le transmettre à votre conseiller'); fetchDocs(); }
  };

  // Menu « Upload » d'un dossier : ouvre l'explorateur de fichiers du PC
  const pickFiles = (folder) => {
    if (!folder || !allowed.includes(folder)) { flash('err', `Le dossier « ${folder || ''} » est verrouillé par votre conseiller`); return; }
    uploadFolderRef.current = folder;
    fileRef.current && fileRef.current.click();
  };

  // Bouton « Envoyer » : transmet à l'admin les fichiers déjà ajoutés (pas d'explorateur de fichiers)
  const sendAll = async () => {
    if (!drafts.length) { flash('err', "Aucun document à envoyer. Ajoutez d'abord des fichiers avec « Upload » (menu ⋮ d'un dossier ouvert)."); return; }
    setUploading(true);
    try {
      const r = await submitMyDocuments();
      flash('ok', r?.message || `${drafts.length} document(s) envoyé(s) à votre conseiller`);
      await fetchDocs();
    } catch (err) { flash('err', err?.response?.data?.message || "Échec de l'envoi"); }
    setUploading(false);
  };

  const download = async (doc) => {
    try {
      const res = await downloadStudentDocument(doc.id);
      const blob = res.data || res;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url; a.download = doc.fileName || 'document';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (e) { flash('err', 'Téléchargement échoué'); }
  };

  const remove = async (doc) => {
    if (!window.confirm('Supprimer ce document ?')) return;
    try { await deleteStudentDocument(doc.id); fetchDocs(); flash('ok', 'Document supprimé'); }
    catch (e) { flash('err', 'Suppression échouée'); }
  };

  /* ── progression globale (4 étapes) ── */
  // Une étape est terminée si le dossier la marque VALIDE OU si le parcours réel est déjà plus loin
  // (ex. candidatures déposées => Documents terminé ; visa accepté => toutes les étapes sont terminées).
  const STAGE_ORDER = ['Invited', 'Onboarded', 'Documents', 'Applications', 'Acceptance', 'Choice locked', 'Visa'];
  const stageIdx = journey && journey.stage ? STAGE_ORDER.indexOf(journey.stage) : -1;
  const visaAccepted = !!dossier && ((journey && journey.visa && journey.visa.step === 'ACCEPTED') || dossier.visaStatus === 'VALIDE');
  const reachedByJourney = {
    traductionStatus: stageIdx >= 3,   // candidatures commencées
    inscriptionStatus: stageIdx >= 4,  // au moins une acceptation
    acceptationStatus: stageIdx >= 5,  // choix final verrouillé
    visaStatus: false
  };
  const done = (k) => !!dossier && (visaAccepted || dossier[k] === 'VALIDE' || !!reachedByJourney[k]);
  const progress = dossier ? Math.round((STEPS_CONFIG.filter((s) => done(s.statusKey)).length / 4) * 100) : 0;
  const nextStep = !dossier ? null
    : !done('traductionStatus') ? 'Traduction des documents'
    : !done('inscriptionStatus') ? 'Inscription académique'
    : !done('acceptationStatus') ? "Acceptation de l'institution"
    : !done('visaStatus') ? 'Dossier de visa' : 'Processus terminé';

  if (isLoading) {
    return <div className="dos-root"><style>{CSS}</style><div className="dos-empty">Chargement de votre dossier...</div></div>;
  }
  if (!dossier) {
    return (
      <div className="dos-root"><style>{CSS}</style>
        <div className="dos-panel dos-empty"><strong>Aucun dossier trouvé</strong><br />Vous n'avez pas encore de dossier administratif</div>
      </div>
    );
  }

  return (
    <div className="dos-root">
      <style>{CSS}</style>
      <input
        ref={fileRef} type="file" multiple accept=".pdf,.jpg,.jpeg,.png" style={{ display: 'none' }}
        onChange={(e) => { const f = Array.from(e.target.files || []); if (f.length) doUpload(f, uploadFolderRef.current); e.target.value = ''; }}
      />

      <div className="dos-wrap">
        {/* ── Barre d'outils ── */}
        <div className="doc-toolbar">
          <div className="doc-h1">Mes documents</div>
          <div className="doc-actions">
            <div className="doc-search">
              <FiSearch size={14} />
              <input className="doc-search-input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Rechercher un document..." />
            </div>
            <div className="doc-toggle">
              <button aria-pressed={viewGrid} onClick={() => setViewGrid(true)} aria-label="Grille"><FiGrid size={16} /></button>
              <button aria-pressed={!viewGrid} onClick={() => setViewGrid(false)} aria-label="Liste"><FiList size={16} /></button>
            </div>
            <button className="doc-btn doc-upload-btn" onClick={sendAll} disabled={uploading}>
              <FiUpload size={14} /> {uploading ? 'Envoi...' : drafts.length ? `Envoyer (${drafts.length})` : 'Envoyer'}
            </button>
          </div>
        </div>

        {notice && <div className={`dos-notice ${notice.type === 'ok' ? 'ok' : 'err'}`}>{notice.text}</div>}


        {!visaAccepted && neededFolders.length > 0 && (
          <div className="dos-warn">
            <span className="dos-dot" />
            <div>
              <strong>Votre conseiller a besoin de documents dans {neededFolders.join(', ')}</strong>
              <div>Seuls les dossiers marqués « Envoi autorisé » sont ouverts pour vous. Le reste est géré par votre agence.</div>
            </div>
          </div>
        )}

        {/* ── Grille des dossiers ── */}
        {viewGrid && (
          <div className="folder-grid">
            {folders.map((f) => (
              <div
                key={f.name} role="button" tabIndex={0}
                className="admin-folder-card" data-selected={f.selected ? 'true' : 'false'}
                onClick={() => setSelectedFolder(f.selected ? null : f.name)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedFolder(f.selected ? null : f.name); } }}
              >
                <div className="doc-folder-menu" onClick={(e) => e.stopPropagation()}>
                  <button type="button" className="doc-icon-btn" aria-label="Menu"
                    onClick={(e) => { e.stopPropagation(); setOpenFolderMenu((p) => (p === f.name ? null : f.name)); }}>
                    <FiMoreVertical size={16} />
                  </button>
                  {openFolderMenu === f.name && (
                    <div className="doc-menu" role="menu">
                      <button type="button" disabled={!f.canUpload} title={f.canUpload ? 'Choisir des fichiers sur votre ordinateur' : 'Dossier verrouillé par votre conseiller'}
                        onClick={() => { setOpenFolderMenu(null); pickFiles(f.name); }}>
                        <FiUpload size={14} /> Upload
                      </button>
                    </div>
                  )}
                </div>
                <div style={{ marginTop: 14 }}><FolderIcon state={f.state} /></div>
                <div className="doc-folder-name">{FOLDER_LABELS[f.name]}</div>
                <div className="doc-folder-meta">
                  <span className={`dos-chip st-${f.state}`}>{FOLDER_STATE_LABEL[f.state]}</span>
                  <span className="doc-folder-count">{f.count === 0 ? 'Aucun fichier' : f.count === 1 ? '1 fichier' : `${f.count} fichiers`}</span>
                </div>
                <span className={`doc-lock-badge ${f.canUpload ? 'is-allowed' : 'is-locked'}`}>
                  <FiLock size={10} /> {f.canUpload ? 'Envoi autorisé' : 'Verrouillé'}
                </span>
              </div>
            ))}
          </div>
        )}

        {/* ── Tous les documents ── */}
        <div className="doc-panel">
          <div style={{ marginBottom: 12 }}>
            <div className="doc-panel-title">{selectedFolder ? `Dossier : ${selectedFolder}` : 'Tous les documents'}</div>
            <div className="doc-panel-sub">Tout ce qui est dans votre dossier, du plus récent au plus ancien</div>
          </div>

          <div className="doc-filters">
            <select className="doc-select" value={filterType} onChange={(e) => setFilterType(e.target.value)}>
              {['Tous les types', 'PDF', 'DOC', 'JPG', 'PNG'].map((v) => <option key={v}>{v}</option>)}
            </select>
            <select className="doc-select" value={selectedFolder || 'Tous les dossiers'} onChange={(e) => setSelectedFolder(e.target.value === 'Tous les dossiers' ? null : e.target.value)}>
              {['Tous les dossiers', ...FOLDERS].map((v) => <option key={v}>{v}</option>)}
            </select>
            <select className="doc-select" value={filterState} onChange={(e) => setFilterState(e.target.value)}>
              {['Tous les états', 'Vérifié', 'En attente', 'Refusé'].map((v) => <option key={v}>{v}</option>)}
            </select>
            <select className="doc-select" value={filterSort} onChange={(e) => setFilterSort(e.target.value)}>
              {['Dernière modification', 'Nom A-Z', 'Plus ancien'].map((v) => <option key={v}>{v}</option>)}
            </select>
          </div>

          {loadingDocs && docs.length === 0 ? (
            <div className="dos-empty">Chargement...</div>
          ) : docError ? (
            <div className="dos-empty" style={{ color: 'var(--adm-warning)' }}>{docError}</div>
          ) : filtered.length === 0 ? (
            <div className="dos-empty">
              <div style={{ fontWeight: 600, marginBottom: 10 }}>Aucun document pour le moment</div>
              <button className="doc-btn doc-upload-btn" onClick={() => (allowed.length ? pickFiles(selectedFolder && allowed.includes(selectedFolder) ? selectedFolder : allowed[0]) : flash('err', "Aucun dossier ouvert : demandez l'accès à votre conseiller"))}><FiUpload size={14} /> Upload</button>
            </div>
          ) : (
            <table className="doc-table">
              <thead>
                <tr>
                  {['Document', 'Dossier', 'Envoyé le', 'Taille', 'État'].map((h) => <th key={h}>{h}</th>)}
                  <th style={{ width: 36 }} />
                </tr>
              </thead>
              <tbody>
                {filtered.map((doc, i) => {
                  const kind = kindOf(doc);
                  const ext = (doc.extension || 'pdf').toString().replace('.', '');
                  const title = (doc.title || doc.fileName || '-').replace(new RegExp(`\\.${ext}$`, 'i'), '');
                  const key = doc.id ?? `${doc.fileName}-${i}`;
                  const st = normStatus(doc.status);
                  return (
                    <tr key={key}>
                      <td className="doc-first">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
                          <div className="doc-kind" style={{ background: kind.bg, color: kind.color }}>{kind.label}</div>
                          <div style={{ minWidth: 0 }}>
                            <div className="doc-fname">{title}</div>
                            <div className="doc-file">{doc.fileName || '-'}</div>
                            {(!doc.fromAgency && doc.submitted === false) ? <div style={{ fontSize: 11, fontWeight: 700, color: '#b45309', marginTop: 2 }}>À envoyer</div> : null}
                            {doc.fromAgency ? <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--adm-accent)', marginTop: 2 }}>Reçu de l'agence</div> : null}
                          </div>
                        </div>
                      </td>
                      <td data-label="Dossier">{folderOf(doc) || '-'}</td>
                      <td data-label="Envoyé le" className="mono">{fmtDate(doc.uploadedAt || doc.createdAt)}</td>
                      <td data-label="Taille" className="mono">{fmtSize(doc.size || doc.fileSize)}</td>
                      <td data-label="État">
                        <span style={{ fontWeight: 700, color: STATUS_COLOR[st] }}>{STATUS_LABEL[st]}</span>
                        {st === 'Rejected' && doc.rejectionReason ? <div className="doc-file">{doc.rejectionReason}</div> : null}
                      </td>
                      <td className="doc-menu-cell" onClick={(e) => e.stopPropagation()}>
                        <div style={{ position: 'relative' }}>
                          <button type="button" className="doc-icon-btn" aria-label="Menu"
                            onClick={(e) => { e.stopPropagation(); setOpenDocMenu((p) => (p === key ? null : key)); }}>
                            <FiMoreVertical size={16} />
                          </button>
                          {openDocMenu === key && (
                            <div className="doc-menu" role="menu">
                              <button type="button" onClick={() => { setOpenDocMenu(null); download(doc); }}><FiDownload size={14} /> Télécharger</button>
                              {st !== 'Verified' && !doc.fromAgency && (
                                <>
                                  <div className="doc-menu-sep" />
                                  <button type="button" className="danger" onClick={() => { setOpenDocMenu(null); remove(doc); }}><FiTrash2 size={14} /> Supprimer</button>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>

        {/* ── Progression (4 étapes) ── */}
        <div className="dos-panel" style={{ marginTop: 18 }}>
          <div className="dos-head">
            <div>
              <div className="dos-title">{dossier.title || 'Mon dossier'}</div>
              <div className="dos-sub">
                Créé le {fmtDate(dossier.createdAt)} · Prochaine étape : <strong>{nextStep}</strong>
              </div>
            </div>
            <span className="dos-chip dos-chip-green">{progress}%</span>
          </div>
          <div className="dos-progress"><div style={{ width: `${progress}%` }} /></div>
          <div className="dos-steps">
            {STEPS_CONFIG.map((step, i) => {
              const completed = done(step.statusKey);
              const prevDone = i === 0 || done(STEPS_CONFIG[i - 1].statusKey);
              const inProgress = !completed && (dossier[step.statusKey] === 'EN_COURS' || prevDone);
              const Icon = step.icon;
              return (
                <div key={step.id} className="dos-step">
                  <div className={`dos-step-ico ${completed ? 'is-done' : inProgress ? 'is-run' : ''}`}>
                    {completed ? '✓' : <Icon size={18} />}
                  </div>
                  <div className="dos-step-name">{step.title}</div>
                  <span className={`dos-chip ${completed ? 'dos-chip-green' : inProgress ? 'dos-chip-amber' : 'dos-chip-gray'}`}>
                    {completed ? 'Terminé' : inProgress ? 'En cours' : 'À venir'}
                  </span>
                  <div className="dos-step-desc">{step.description}</div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default DossierSection;

/* Tout le style sur tokens --adm-* (light/dark automatique) — même rendu que l'admin */
const CSS = `
.dos-root, .dos-root * { box-sizing: border-box; }
.dos-root { width: 100%; min-width: 0; color: var(--adm-text); font-family: var(--font-main); }
.dos-wrap { container-type: inline-size; container-name: doc; width: 100%; min-width: 0; }

.dos-panel, .doc-panel { border-radius: 16px; border: 1px solid var(--adm-border); background: var(--adm-panel);
  box-shadow: var(--adm-shadow); padding: clamp(14px, 4cqi, 20px); width: 100%; min-width: 0; }
.dos-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 12px; margin-bottom: 12px; }
.dos-title { font-weight: 700; font-size: 16px; color: var(--adm-text); }
.dos-sub { font-size: 12px; color: var(--adm-muted); margin-top: 2px; }
.dos-sub strong { color: var(--adm-text); }
.dos-progress { height: 8px; border-radius: 999px; background: var(--adm-surface-2); overflow: hidden; margin-bottom: 18px; }
.dos-progress > div { height: 100%; background: var(--adm-accent); border-radius: 999px; transition: width .4s ease; }
.dos-steps { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.dos-step { text-align: center; min-width: 0; }
.dos-step-ico { width: 44px; height: 44px; border-radius: 50%; margin: 0 auto 8px; display: flex; align-items: center; justify-content: center;
  background: var(--adm-surface); border: 2px solid var(--adm-border); color: var(--adm-muted); font-weight: 700; }
.dos-step-ico.is-done { background: var(--adm-accent); border-color: var(--adm-accent); color: #fff; }
.dos-step-ico.is-run { background: var(--adm-chip-amber-bg); border-color: var(--adm-warning); color: var(--adm-chip-amber-text); }
.dos-step-name { font-size: 12px; font-weight: 700; margin-bottom: 4px; }
.dos-step-desc { font-size: 11px; color: var(--adm-muted); margin-top: 6px; line-height: 1.3; }
.dos-chip { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 11px; font-weight: 700; white-space: nowrap; }
.dos-chip-green { background: var(--adm-chip-green-bg); color: var(--adm-chip-green-text); }
.dos-chip-amber { background: var(--adm-chip-amber-bg); color: var(--adm-chip-amber-text); }
.dos-chip-gray { background: var(--adm-chip-gray-bg); color: var(--adm-chip-gray-text); }
.dos-empty { padding: 30px; text-align: center; color: var(--adm-muted); }
.dos-notice { margin-bottom: 12px; padding: 9px 12px; border-radius: 10px; font-size: 13px; font-weight: 600; }
.dos-notice.ok { background: var(--adm-chip-green-bg); color: var(--adm-chip-green-text); }
.dos-notice.err { background: var(--adm-danger-soft); color: var(--adm-danger); }
.dos-warn { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 16px; padding: 12px 14px; border-radius: 14px;
  background: var(--adm-chip-amber-bg); color: var(--adm-chip-amber-text); font-size: 13px; line-height: 1.4; }
.dos-dot { width: 8px; height: 8px; border-radius: 50%; background: var(--adm-warning); margin-top: 6px; flex-shrink: 0; }

.doc-toolbar { display: flex; gap: 12px; align-items: center; justify-content: space-between; flex-wrap: wrap; margin-bottom: 16px; }
.doc-h1 { font-weight: 700; font-size: clamp(16px, 5cqi, 18px); color: var(--adm-text); }
.doc-actions { display: flex; align-items: center; gap: 8px; flex-wrap: nowrap; justify-content: flex-end; flex: 1 1 auto; min-width: 0; }
.doc-search { position: relative; flex: 1 1 180px; min-width: 120px; max-width: 360px; }
.doc-search svg { position: absolute; left: 11px; top: 50%; transform: translateY(-50%); color: var(--adm-subtle); pointer-events: none; }
.doc-search-input { width: 100%; padding: 9px 12px 9px 32px; border-radius: 999px; border: 1px solid var(--adm-border);
  background: var(--adm-input-bg); font-size: 14px; color: var(--adm-text); outline: none; min-width: 0; }
.doc-search-input::placeholder { color: var(--adm-subtle); }
.doc-toggle { display: inline-flex; border: 1px solid var(--adm-border); border-radius: 10px; overflow: hidden; flex-shrink: 0; }
.doc-toggle button { border: none; padding: 9px 11px; cursor: pointer; display: inline-flex; align-items: center;
  background: var(--adm-panel); color: var(--adm-muted); }
.doc-toggle button[aria-pressed="true"] { background: var(--adm-accent-soft); color: var(--adm-accent); }
.doc-btn { display: inline-flex; align-items: center; justify-content: center; gap: 6px; padding: 9px 16px; border-radius: 999px;
  font-weight: 600; font-size: 13px; white-space: nowrap; cursor: pointer; }
.doc-upload-btn { border: none; background: var(--adm-accent); color: #fff; }
.doc-upload-btn:hover:not(:disabled) { background: var(--accent-hover); }
.doc-upload-btn:disabled { opacity: .6; cursor: not-allowed; }

.folder-grid { display: grid; gap: 14px; margin-bottom: 22px; min-width: 0;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 150px), 1fr)); width: 100%; }
.admin-folder-card { border-radius: 16px; padding: 16px; background: var(--adm-panel); color: var(--adm-text);
  border: 1px solid var(--adm-border); box-shadow: var(--adm-shadow); text-align: center; cursor: pointer; min-height: 180px;
  display: flex; flex-direction: column; align-items: center; gap: 10px; min-width: 0; position: relative; }
.admin-folder-card:hover { background: var(--adm-hover); }
.admin-folder-card[data-selected="true"] { border: 1.5px solid var(--adm-accent); }
.doc-folder-menu { position: absolute; top: 8px; right: 8px; }
.doc-folder-name { font-weight: 600; font-size: 14px; margin-top: 4px; overflow-wrap: anywhere; }
.doc-folder-meta { display: flex; align-items: center; gap: 6px; justify-content: center; flex-wrap: wrap; }
.doc-folder-count { font-size: 12px; color: var(--adm-muted); }
.st-Complete { background: transparent; color: var(--adm-accent); }
.st-Incomplete { background: var(--adm-chip-amber-bg); color: var(--adm-chip-amber-text); }
.st-Empty { background: var(--adm-chip-gray-bg); color: var(--adm-chip-gray-text); }
.doc-lock-badge { display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px; border-radius: 999px; font-size: 10px; font-weight: 700; }
.doc-lock-badge.is-locked { background: var(--adm-chip-gray-bg); color: var(--adm-chip-gray-text); }
.doc-lock-badge.is-allowed { background: var(--adm-chip-green-bg); color: var(--adm-chip-green-text); }
.doc-icon-btn { border: none; background: transparent; cursor: pointer; padding: 6px; color: var(--adm-muted); border-radius: 8px; }
.doc-icon-btn:hover { background: var(--adm-hover); }
.doc-menu { position: absolute; right: 0; top: calc(100% + 4px); background: var(--adm-panel); border: 1px solid var(--adm-border);
  border-radius: 12px; box-shadow: var(--adm-shadow); padding: 6px; min-width: 170px; z-index: 50; text-align: left; }
.doc-menu button { display: flex; align-items: center; gap: 8px; width: 100%; padding: 10px; border: none; background: transparent;
  font-size: 13px; font-weight: 600; color: var(--adm-text); cursor: pointer; border-radius: 8px; }
.doc-menu button:hover:not(:disabled) { background: var(--adm-hover); }
.doc-menu button:disabled { opacity: .45; cursor: not-allowed; }
.doc-menu button.danger { color: var(--adm-danger); }
.doc-menu-sep { height: 1px; background: var(--adm-border); margin: 2px 0; }

.doc-panel-title { font-weight: 700; font-size: 16px; color: var(--adm-text); }
.doc-panel-sub { font-size: 12px; color: var(--adm-muted); }
.doc-filters { display: flex; gap: 10px; margin-bottom: 16px; flex-wrap: wrap; }
.doc-select { flex: 1 1 120px; min-width: 0; padding: 8px 28px 8px 12px; border-radius: 999px; border: 1px solid var(--adm-border);
  font-size: 13px; background: var(--adm-input-bg); color: var(--adm-text); cursor: pointer; }

.doc-table { width: 100%; border-collapse: collapse; font-size: 13px; }
.doc-table th { text-align: left; padding: 8px 10px; font-size: 10px; text-transform: uppercase; letter-spacing: .08em;
  color: var(--adm-muted); font-weight: 700; white-space: nowrap; border-bottom: 1px solid var(--adm-border); }
.doc-table td { padding: 10px; color: var(--adm-muted); vertical-align: middle; }
.doc-table tr { border-bottom: 1px solid var(--adm-border); height: 60px; }
.doc-table tbody tr:last-child { border-bottom: none; }
.doc-table .mono { font-family: monospace; }
.doc-kind { width: 32px; height: 32px; border-radius: 8px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; font-size: 10px; font-weight: 800; }
.doc-fname { font-weight: 600; color: var(--adm-text); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 260px; }
.doc-file { font-size: 11px; color: var(--adm-muted); font-family: monospace; overflow-wrap: anywhere; }

@container doc (max-width: 599px) {
  .doc-toolbar { flex-direction: column; align-items: stretch; gap: 10px; }
  .doc-actions { width: 100%; flex-wrap: wrap; justify-content: stretch; }
  .doc-search { flex: 1 1 100%; max-width: none; }
  .doc-btn { flex: 1 1 auto; padding: 10px 12px; }
  .folder-grid { grid-template-columns: 1fr; gap: 10px; }
  .admin-folder-card { min-height: 0; padding: 14px 40px 14px 14px; text-align: left; align-items: flex-start; }
  .dos-steps { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@container doc (max-width: 759px) {
  .doc-table, .doc-table tbody { display: block; width: 100%; }
  .doc-table thead { display: none; }
  .doc-table tr { display: grid; grid-template-columns: minmax(0, 1fr); gap: 6px; position: relative; height: auto; padding: 12px 0; }
  .doc-table td { display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 0; min-width: 0; }
  .doc-table td[data-label]::before { content: attr(data-label); font-size: 11px; font-weight: 700; text-transform: uppercase;
    letter-spacing: .06em; color: var(--adm-muted); flex-shrink: 0; }
  .doc-table td.doc-first { padding-right: 32px; }
  .doc-table td.doc-menu-cell { position: absolute; top: 10px; right: 0; width: auto; }
  .doc-fname { max-width: 100%; }
}
`;