import React, { useState, useEffect, useCallback } from "react";
import { FiCheck, FiClock, FiX, FiSend } from "react-icons/fi";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { getVisa, updateVisa } from "../../../api/visaService";
import { C, cardShell } from "./tokens";

const STEPS = [
  { key: "PREPARING", label: "Dossier en préparation", help: "Rassembler les documents du dossier visa." },
  { key: "APPOINTMENT", label: "Rendez-vous consulaire", help: "Date du rendez-vous au consulat." },
  { key: "FILED", label: "Dossier déposé", help: "Le dossier a été remis au consulat." },
  { key: "ACCEPTED", label: "Visa accepté", help: "L'étudiant est informé dans son dashboard." },
];
const ORDER = ["PREPARING", "APPOINTMENT", "FILED", "ACCEPTED"];
const fmt = (d) => { try { return format(new Date(d), "dd MMM yyyy, HH:mm", { locale: enUS }); } catch (e) { return ""; } };
const LABEL = { PREPARING: "Dossier en préparation", APPOINTMENT: "Rendez-vous consulaire", FILED: "Dossier déposé", ACCEPTED: "Visa accepté", REFUSED: "Visa refusé" };

export default function VisaTab({ dossierId, hasFinalChoice, onChanged }) {
  const [data, setData] = useState({ tracking: null, history: [] });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [appt, setAppt] = useState("");

  const load = useCallback(() => {
    if (!dossierId) return Promise.resolve();
    return getVisa(dossierId)
      .then(d => { setData(d || { tracking: null, history: [] }); setError(""); })
      .catch(e => setError((e && e.response && e.response.data && e.response.data.message) || "Impossible de charger le suivi visa."))
      .finally(() => setLoading(false));
  }, [dossierId]);

  useEffect(() => { setLoading(true); load(); }, [load]);

  const current = data.tracking ? data.tracking.step : null;
  const currentIdx = ORDER.indexOf(current);

  const setStep = async (step) => {
    if (step === "APPOINTMENT" && !appt) { setError("Choisissez la date du rendez-vous consulaire."); return; }
    if ((step === "ACCEPTED" || step === "REFUSED") && !window.confirm(step === "ACCEPTED" ? "Confirmer « Visa accepté » ? L'étudiant sera notifié dans son dashboard." : "Confirmer « Visa refusé » ? L'étudiant sera notifié dans son dashboard.")) return;
    setBusy(true); setError("");
    try {
      const d = await updateVisa(dossierId, { step, note: note.trim() || undefined, appointmentDate: step === "APPOINTMENT" ? appt : (data.tracking && data.tracking.appointmentDate) || undefined });
      setData(d); setNote("");
      if (onChanged) onChanged();
    } catch (e) {
      setError((e && e.response && e.response.data && e.response.data.message) || "Échec de la mise à jour.");
    } finally { setBusy(false); }
  };

  if (loading) return <div style={{ padding: 20, color: C.muted }}>Chargement…</div>;

  const nextStep = current === "REFUSED" || !current ? "PREPARING" : ORDER[Math.min(currentIdx + 1, ORDER.length - 1)];
  const isFinished = current === "ACCEPTED";

  return (
    <div>
      {!hasFinalChoice && (
        <div style={{ ...cardShell, marginBottom: 12, background: "#FFF6E0", borderColor: "#F0DBA6", color: "#7A5A00", fontSize: 13 }}>
          Aucune université n'est encore verrouillée comme choix final : vous pouvez démarrer le suivi, mais l'étudiant n'apparaîtra à l'étape « Visa » qu'une fois son choix final confirmé.
        </div>
      )}
      {error && <div style={{ ...cardShell, marginBottom: 12, background: "#FBE9E9", borderColor: "#F2C6C6", color: "#B42318", fontSize: 13 }}>{error}</div>}

      {/* Stepper */}
      <div style={{ ...cardShell, marginBottom: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
          <div style={{ fontWeight: 800, fontSize: 15 }}>Suivi du visa</div>
          {current === "REFUSED" && <span style={{ background: "#FBE3E3", color: "#C62828", fontWeight: 700, fontSize: 12, padding: "3px 10px", borderRadius: 999 }}>Visa refusé</span>}
          {isFinished && <span style={{ background: "#DDF1E4", color: "#0B7A3E", fontWeight: 700, fontSize: 12, padding: "3px 10px", borderRadius: 999 }}>Visa accepté</span>}
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 10 }}>
          {STEPS.map((s, i) => {
            const done = current !== "REFUSED" && currentIdx >= i;
            const isCurrent = current === s.key;
            return (
              <div key={s.key} style={{ border: "1px solid " + (isCurrent ? "#0B7A3E" : C.border), borderRadius: 12, padding: "12px 14px", background: done ? "#E3EFE6" : "transparent" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8, fontWeight: 700, fontSize: 13, color: done ? "#0B7A3E" : C.text }}>
                  <span style={{ width: 20, height: 20, borderRadius: "50%", display: "inline-flex", alignItems: "center", justifyContent: "center", background: done ? "#0B7A3E" : "transparent", border: "1px solid " + (done ? "#0B7A3E" : C.border), color: "#fff" }}>
                    {done ? <FiCheck size={12} /> : <span style={{ color: C.muted, fontSize: 11 }}>{i + 1}</span>}
                  </span>
                  {s.label}
                </div>
                <div style={{ fontSize: 11.5, color: C.muted, marginTop: 6 }}>{s.help}</div>
                {s.key === "APPOINTMENT" && data.tracking && data.tracking.appointmentDate && (
                  <div style={{ fontSize: 12, marginTop: 6, fontWeight: 600 }}><FiClock size={11} /> {fmt(data.tracking.appointmentDate)}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Actions */}
      <div style={{ ...cardShell, marginBottom: 14 }}>
        <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 10 }}>{isFinished ? "Visa accepté — étudiant notifié" : "Faire avancer le dossier"}</div>
        {!isFinished && (
          <>
            {nextStep === "APPOINTMENT" && (
              <div style={{ marginBottom: 10 }}>
                <label style={{ fontSize: 12, color: C.muted, display: "block", marginBottom: 4 }}>Date du rendez-vous consulaire</label>
                <input type="datetime-local" value={appt} onChange={e => setAppt(e.target.value)} style={{ height: 38, borderRadius: 10, border: "1px solid " + C.border, padding: "0 10px", background: "transparent", color: C.text }} />
              </div>
            )}
            <textarea value={note} onChange={e => setNote(e.target.value)} maxLength={1000} placeholder="Note interne (facultatif)" rows={2}
              style={{ width: "100%", boxSizing: "border-box", borderRadius: 10, border: "1px solid " + C.border, padding: 10, background: "transparent", color: C.text, resize: "vertical", marginBottom: 10 }} />
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
              <button disabled={busy} onClick={() => setStep(nextStep)}
                style={{ height: 38, borderRadius: 10, background: "#0B7A3E", color: "#fff", border: "none", fontWeight: 700, padding: "0 16px", cursor: busy ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                <FiSend size={14} /> {nextStep === "ACCEPTED" ? "Visa accepté" : "Passer à : " + LABEL[nextStep]}
              </button>
              {current && current !== "REFUSED" && (
                <button disabled={busy} onClick={() => setStep("REFUSED")}
                  style={{ height: 38, borderRadius: 10, background: "#FBE9E9", color: "#C62828", border: "1px solid #F2C6C6", fontWeight: 700, padding: "0 16px", cursor: busy ? "wait" : "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}>
                  <FiX size={14} /> Visa refusé
                </button>
              )}
            </div>
            <div style={{ fontSize: 11.5, color: C.muted, marginTop: 8 }}>L'étudiant est informé dans son dashboard (notification) à chaque changement d'étape.</div>
          </>
        )}
      </div>

      {/* Historique */}
      {data.history.length > 0 && (
        <div style={cardShell}>
          <div style={{ fontWeight: 800, fontSize: 14, marginBottom: 8 }}>Historique</div>
          {data.history.map(h => (
            <div key={h.id} style={{ display: "flex", justifyContent: "space-between", gap: 12, padding: "8px 0", borderTop: "1px solid " + C.border, fontSize: 13 }}>
              <div><strong>{LABEL[h.step] || h.step}</strong>{h.note ? <span style={{ color: C.muted }}> — {h.note}</span> : null}</div>
              <div style={{ color: C.muted, whiteSpace: "nowrap" }}>{fmt(h.createdAt)}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}