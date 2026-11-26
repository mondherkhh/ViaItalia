const prisma = require("../config/prisma");

// Un événement lié à un étudiant (champ « For ») est visible par cet étudiant dans sa page « Rendez-vous »
// et lui envoie une notification. Un événement sans étudiant reste interne à l'agence.
const fmtWhen = (d, allDay) => {
  try {
    const dt = new Date(d);
    const day = dt.toLocaleDateString("fr-FR", { timeZone: "Africa/Tunis", weekday: "long", day: "numeric", month: "long", year: "numeric" });
    if (allDay) return day;
    const time = dt.toLocaleTimeString("fr-FR", { timeZone: "Africa/Tunis", hour: "2-digit", minute: "2-digit" });
    return `${day} à ${time}`;
  } catch (_) { return ""; }
};
const notifyStudentOfEvent = (ev, updated) => {
  if (!ev || !ev.studentId) return;
  const isDeadline = ev.kind === "DEADLINE";
  const label = isDeadline ? "échéance" : "réunion";
  const content = `${isDeadline ? "⏰" : "📅"} ${updated ? "Mise à jour de votre" : "Nouvelle"} ${label} : « ${ev.title} » — ${fmtWhen(ev.startsAt, ev.allDay)}${ev.location ? ` (${ev.location})` : ""}`;
  prisma.notification.create({ data: { userId: ev.studentId, content } }).catch((e) => console.error("notification calendrier:", e.message));
};

exports.getSummary = async (req, res) => {
  try {
    const overdue = await prisma.calendarEvent.count({
      where: {
        kind: "DEADLINE",
        done: false,
        startsAt: { lt: new Date() },
      },
    });
    const upcoming = await prisma.calendarEvent.count({
      where: {
        startsAt: {
          gte: new Date(),
          lte: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
      },
    });
    res.json({ overdueDeadlines: overdue, upcoming7: upcoming });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.listEvents = async (req, res) => {
  try {
    const from = req.query.from ? new Date(req.query.from) : new Date();
    const to = req.query.to ? new Date(req.query.to) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);
    const events = await prisma.calendarEvent.findMany({
      where: {
        startsAt: { gte: from, lte: to },
      },
      include: {
        // No relations defined yet for user; include minimal
      },
      orderBy: { startsAt: "asc" },
    });
    res.json(events);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.createEvent = async (req, res) => {
  try {
    const { title, notes, kind, allDay, startsAt, endsAt, location, studentId, ownerId, remindMinutes, repeatRule, done } = req.body;
    const data = { title, notes: notes||null, kind: kind||"EVENT", allDay: !!allDay, startsAt: startsAt ? new Date(startsAt) : new Date(), endsAt: endsAt ? new Date(endsAt) : null, location: location||null, studentId: studentId ? parseInt(studentId) : null, ownerId: ownerId ? parseInt(ownerId) : null, remindMinutes: remindMinutes ? parseInt(remindMinutes) : null, repeatRule: repeatRule||null, done: !!done };
    const event = await prisma.calendarEvent.create({ data });
    notifyStudentOfEvent(event, false);
    res.status(201).json(event);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.updateEvent = async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const b = req.body || {};
    const data = {};
    for (const k of ["notes", "location", "repeatRule"]) if (b[k] !== undefined) data[k] = b[k] === "" ? null : b[k];
    if (b.title !== undefined && String(b.title).trim()) data.title = String(b.title).trim();
    if (b.kind !== undefined) data.kind = b.kind || "EVENT";
    for (const k of ["allDay", "done"]) if (b[k] !== undefined) data[k] = !!b[k];
    for (const k of ["startsAt", "endsAt"]) if (b[k] !== undefined) data[k] = b[k] ? new Date(b[k]) : null;
    for (const k of ["studentId", "ownerId", "remindMinutes"]) if (b[k] !== undefined) data[k] = b[k] === null || b[k] === "" ? null : parseInt(b[k]);
    const before = await prisma.calendarEvent.findUnique({ where: { id } });
    const event = await prisma.calendarEvent.update({ where: { id }, data });
    // Prévenir l'étudiant si la date, le titre lui ou le lieu changent (pas pour « terminé »)
    const changed = before && (
      (data.startsAt && new Date(data.startsAt).getTime() !== new Date(before.startsAt).getTime()) ||
      (data.title !== undefined && data.title !== before.title) ||
      (data.location !== undefined && (data.location || null) !== (before.location || null)) ||
      (data.studentId !== undefined && data.studentId !== before.studentId)
    );
    if (changed) notifyStudentOfEvent(event, !(data.studentId !== undefined && data.studentId !== before.studentId));
    res.json(event);
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};

exports.deleteEvent = async (req, res) => {
  try {
    await prisma.calendarEvent.delete({ where: { id: parseInt(req.params.id) } });
    res.json({ deleted: true });
  } catch (e) {
    res.status(500).json({ message: e.message });
  }
};