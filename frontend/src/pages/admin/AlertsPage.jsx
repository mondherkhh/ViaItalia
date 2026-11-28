import React, { useState, useEffect, useCallback } from "react";
import styled from "styled-components";
import { FiAlertTriangle, FiCheck, FiMessageCircle, FiCheckCircle, FiStar, FiFileText, FiBookOpen, FiClipboard } from "react-icons/fi";
import { format } from "date-fns";
import { enUS } from "date-fns/locale";
import { getAlerts, markAlertsRead } from "../../api/alertService";

const C = { bg: "var(--adm-bg)", card: "var(--adm-panel)", border: "var(--adm-border)", text: "var(--adm-text)", muted: "var(--adm-muted)", green: "var(--adm-accent)", greenSoft: "var(--adm-accent-soft)", darkText: "var(--adm-text)", red: "#E5484D", blue: "#4C8DF6" };

/* ---------- Layout ---------- */
const Page = styled.div`
  padding: 24px;
  box-sizing: border-box;
  max-width: 100%;
  overflow-x: hidden;
  @media (max-width: 639px) { padding: 16px; }
`;
const PageTitle = styled.h2` font-weight: 900; font-size: 1.6rem; letter-spacing: -.03em; margin: 0 0 6px; `;
const PageSub = styled.p` font-size: .85rem; color: var(--adm-muted); margin: 4px 0 20px; `;
const HeaderRow = styled.div`
  display: flex; justify-content: space-between; align-items: center;
  flex-wrap: wrap; gap: 12px; margin-bottom: 6px;
`;

const GroupHeader = styled.div` display: flex; align-items: center; justify-content: space-between; margin: 18px 0 10px; `;
const GroupTitle = styled.div` font-size: 11px; font-weight: 800; letter-spacing: 1px; color: var(--adm-muted); text-transform: uppercase; `;
const GroupCount = styled.div` font-size: 11px; color: var(--adm-muted); `;

/* ---------- Card ---------- */
const Card = styled.div`
  display: flex; flex-wrap: wrap; gap: 12px 14px;
  border-radius: 14px; border: 1px solid var(--adm-border);
  background: var(--adm-panel); padding: 16px 16px 16px 18px;
  position: relative; box-sizing: border-box; max-width: 100%; overflow: hidden;
  margin-bottom: 12px;
  opacity: ${p => (p.dim ? 0.55 : 1)}; transition: opacity .2s ease;
`;
const ColorBar = styled.div` position: absolute; left: 0; top: 14px; bottom: 14px; width: 3px; border-radius: 999px; background: ${p => p.color || C.green}; `;
const IconCircle = styled.div`
  width: 36px; height: 36px; border-radius: 50%; flex-shrink: 0;
  display: flex; align-items: center; justify-content: center;
  background: ${p => p.bg || "color-mix(in srgb, #E5484D 16%, transparent)"};
  color: ${p => p.fg || C.red};
`;
const RightArea = styled.div` flex: 1; min-width: 0; `;
const TitleRow = styled.div` display: flex; align-items: center; flex-wrap: wrap; gap: 6px 8px; `;
const Chip = styled.span`
  font-size: 11px; font-weight: 700; padding: 2px 9px; border-radius: 6px;
  white-space: nowrap; background: ${p => p.bg}; color: ${p => p.fg};
`;
const TitleText = styled.div`
  font-weight: 700; font-size: 14px; color: ${C.darkText};
  flex-basis: 100%; word-break: break-word;
  @media (min-width: 640px) { flex-basis: auto; }
`;
const UnreadDot = styled.span` width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; background: ${p => p.color || C.red}; display: inline-block; `;
const Desc = styled.div` font-size: 13px; color: var(--adm-muted); margin-top: 6px; word-break: break-word; overflow-wrap: anywhere; `;
const TimeRow = styled.div` font-size: 11.5px; color: var(--adm-muted); margin-top: 8px; `;

/* ---------- Buttons ---------- */
const BtnRow = styled.div`
  display: flex; gap: 10px; align-items: center;
  width: 100%;
  & > button { flex: 1; justify-content: center; }
  @media (min-width: 640px) {
    width: auto; margin-left: auto; align-self: center;
    & > button { flex: none; }
  }
`;
const PrimaryBtn = styled.button`
  height: 34px; border-radius: 10px; background: var(--adm-accent); color: #fff;
  font-weight: 700; font-size: 12.5px; border: none; padding: 0 16px;
  cursor: pointer; white-space: nowrap;
`;
const ReadBtn = styled.button`
  height: 34px; border-radius: 10px; border: 1px solid var(--adm-border);
  background: var(--adm-surface-solid, var(--adm-panel)); color: var(--adm-text);
  font-weight: 600; font-size: 12.5px; display: flex; align-items: center;
  justify-content: center; gap: 6px; padding: 0 14px; cursor: pointer; white-space: nowrap;
`;

export default function AlertsPage({ openDossier, openConversation, openReviews, onChanged }) {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [readIds, setReadIds] = useState(new Set());

  const load = useCallback(() => {
    return getAlerts()
      .then(data => {
        const list = Array.isArray(data) ? data : [];
        setAlerts(list);
        setReadIds(new Set(list.filter(a => a.isRead).map(a => a.id)));
        setError("");
      })
      .catch(e => setError((e?.message || "Failed to load alerts") + ". Retry."));
  }, []);

  useEffect(() => {
    setLoading(true);
    load().finally(() => setLoading(false));
    const t = setInterval(load, 30000); // rafraîchit toutes les 30 s
    return () => clearInterval(t);
  }, [load]);

  const updateRead = useCallback((id) => {
    setReadIds(prev => { const next = new Set(prev); next.add(id); return next; });
    markAlertsRead([id]).then(() => onChanged && onChanged()).catch(() => {});
  }, [onChanged]);

  const markAllRead = () => {
    setReadIds(new Set(alerts.map(a => a.id)));
    markAlertsRead().then(() => onChanged && onChanged()).catch(() => {});
  };

  const unreadCount = alerts.filter(a => !readIds.has(a.id)).length;
  const today = new Date().toDateString();
  const todayAlerts = alerts.filter(a => new Date(a.createdAt).toDateString() === today && !readIds.has(a.id));
  const earlierAlerts = alerts.filter(a => new Date(a.createdAt).toDateString() !== today && !readIds.has(a.id));

  const groups = [];
  if (unreadCount > 0 && todayAlerts.length > 0) groups.push({ label: "TODAY", items: todayAlerts });
  if (unreadCount > 0 && earlierAlerts.length > 0) groups.push({ label: "EARLIER", items: earlierAlerts });

  const chipConfig = (type) => {
    if (type === "unanswered" || type === "abandoned") return { bg: "color-mix(in srgb, #E5484D 16%, transparent)", fg: C.red, color: C.red, icon: type === "abandoned" ? FiAlertTriangle : FiMessageCircle };
    if (type === "task_done" || type === "acceptance") return { bg: "color-mix(in srgb, #1FA463 18%, transparent)", fg: "#1FA463", color: C.green, icon: FiCheck };
    if (type === "review") return { bg: "color-mix(in srgb, #F5A524 18%, transparent)", fg: "#C98A00", color: "#C98A00", icon: FiStar };
    if (type === "document") return { bg: "color-mix(in srgb, #4C8DF6 18%, transparent)", fg: C.blue, color: C.blue, icon: FiFileText };
    if (type === "university") return { bg: "color-mix(in srgb, #8B6AE6 18%, transparent)", fg: "#8B6AE6", color: "#5B3FA6", icon: FiBookOpen };
    if (type === "study_form") return { bg: "color-mix(in srgb, #4C8DF6 18%, transparent)", fg: C.blue, color: C.blue, icon: FiClipboard };
    return { bg: "color-mix(in srgb, #4C8DF6 18%, transparent)", fg: C.blue, color: C.blue, icon: FiMessageCircle };
  };

  const label = (type) => {
    if (type === "unanswered") return "Unanswered";
    if (type === "abandoned") return "Abandoned";
    if (type === "task_done") return "Task done";
    if (type === "review") return "New review";
    if (type === "document") return "Document";
    if (type === "university") return "Application";
    if (type === "acceptance") return "Acceptance";
    if (type === "study_form") return "New lead";
    return "New message";
  };

  const btnAction = (item) => {
    if (item.type === "unanswered" || item.type === "new_message") {
      if (openConversation) openConversation(item.userId);
    } else if (item.type === "review") {
      if (openReviews) openReviews();
    } else if (item.type === "document") {
      if (openDossier) openDossier(item.userId || item.dossierId, "documents");
    } else if (item.type === "university" || item.type === "acceptance") {
      if (openDossier) openDossier(item.userId || item.dossierId, "universities");
    } else if (item.type === "study_form") {
      if (openDossier) openDossier(item.userId || item.dossierId, "profile");
    } else if (item.type === "abandoned") {
      if (openDossier) openDossier(item.userId || item.dossierId, "profile");
    } else {
      if (openDossier) openDossier(item.userId || item.dossierId, "tasks");
    }
  };

  const btnLabel = (type) => {
    if (type === "unanswered" || type === "new_message") return "Open the conversation";
    if (type === "abandoned" || type === "document" || type === "university" || type === "acceptance" || type === "study_form") return "Open case";
    if (type === "review") return "Open reviews";
    return "Review";
  };

  const formatTime = (createdAt) => {
    const d = new Date(createdAt);
    return d.toDateString() === new Date().toDateString()
      ? "Today · " + format(d, "hh:mm a", { locale: enUS })
      : format(d, "MMM d · hh:mm a", { locale: enUS });
  };

  if (loading) {
    return (
      <Page>
        <PageTitle>Alerts</PageTitle>
        <PageSub>What changed while you were away, and what needs you now.</PageSub>
        {[1, 2, 3].map(i => (
          <div key={i} style={{ height: 100, background: C.card, borderRadius: 14, border: `1px solid ${C.border}`, marginBottom: 10, opacity: 0.5 }} />
        ))}
      </Page>
    );
  }

  if (error) {
    return (
      <Page style={{ color: C.red }}>
        {error}{" "}
        <button
          onClick={() => window.location.reload()}
          style={{ marginLeft: 8, padding: "4px 12px", borderRadius: 8, border: `1px solid ${C.border}`, background: C.green, color: "#fff", cursor: "pointer", fontWeight: 700 }}
        >
          Retry
        </button>
      </Page>
    );
  }

  if (alerts.length === 0 || unreadCount === 0) {
    return (
      <Page>
        <PageTitle>Alerts</PageTitle>
        <PageSub>What changed while you were away, and what needs you now.</PageSub>
        <div style={{ textAlign: "center", padding: "60px 16px", color: C.muted }}>
          <FiCheckCircle size={48} style={{ marginBottom: 12 }} />
          <div style={{ fontWeight: 700, fontSize: "1.1rem" }}>You're all caught up</div>
          <div style={{ fontSize: ".85rem" }}>No new alerts to review.</div>
        </div>
      </Page>
    );
  }

  return (
    <Page>
      <HeaderRow>
        <div style={{ flex: 1, minWidth: 0 }}>
          <PageTitle style={{ margin: 0 }}>Alerts</PageTitle>
          <PageSub style={{ margin: "4px 0 0" }}>What changed while you were away, and what needs you now.</PageSub>
        </div>
        <ReadBtn onClick={markAllRead}><FiCheck size={14} /> Mark all read</ReadBtn>
      </HeaderRow>

      {groups.map(g => (
        <div key={g.label}>
          <GroupHeader>
            <GroupTitle>{g.label}</GroupTitle>
            <GroupCount>{g.items.length} alert{g.items.length > 1 ? "s" : ""}</GroupCount>
          </GroupHeader>

          {g.items.map(item => {
            const cfg = chipConfig(item.type);
            const Icon = cfg.icon;
            const isRead = readIds.has(item.id);
            return (
              <Card key={item.id} dim={isRead}>
                <ColorBar color={cfg.color} />
                <IconCircle fg={cfg.fg} bg={cfg.bg}>
                  <Icon size={16} />
                </IconCircle>
                <RightArea>
                  <TitleRow>
                    <Chip bg={cfg.bg} fg={cfg.fg}>{label(item.type)}</Chip>
                    {!isRead && <UnreadDot color={cfg.color} />}
                    <TitleText>{item.title || item.description || "—"}</TitleText>
                  </TitleRow>
                  <Desc>{item.description}</Desc>
                  <TimeRow>{formatTime(item.createdAt)}</TimeRow>
                </RightArea>
                <BtnRow>
                  <PrimaryBtn onClick={() => btnAction(item)}>{btnLabel(item.type)}</PrimaryBtn>
                  {!isRead ? (
                    <ReadBtn onClick={() => updateRead(item.id)}><FiCheck size={14} /> Mark read</ReadBtn>
                  ) : (
                    <ReadBtn disabled style={{ opacity: 0.5, cursor: "not-allowed" }}><FiCheck size={14} /> Read</ReadBtn>
                  )}
                </BtnRow>
              </Card>
            );
          })}
        </div>
      ))}
    </Page>
  );
}