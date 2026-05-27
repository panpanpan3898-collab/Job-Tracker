import { useState, useEffect, useMemo, useRef, useCallback } from "react";

const G = "#238547";
const BG = "#F3F0EA";
const FONT = "'Oswald', sans-serif";

const STATUSES = ["Applied", "Interview", "Offer", "Rejected", "Follow-up"];

const STATUS_STYLES = {
  Applied:     { color: "#238547", dot: "#238547" },
  Interview:   { color: "#B07D2A", dot: "#C8921C" },
  Offer:       { color: "#1A6B38", dot: "#1A6B38" },
  Rejected:    { color: "#B03030", dot: "#C83030" },
  "Follow-up": { color: "#5A3F8A", dot: "#7B56B5" },
};

const TOASTS = [
  "One step forward.",
  "Application saved.",
  "Keep going.",
  "Progress made.",
  "Well done.",
];

const TODAY = () => new Date().toISOString().slice(0, 10);

const defaultApp = () => ({
  id: crypto.randomUUID(),
  date: TODAY(),
  company: "",
  title: "",
  status: "Applied",
  notes: "",
  favorite: false,
});

const defaultActivity = () => ({
  id: crypto.randomUUID(),
  date: TODAY(),
  notes: "",
  applications: 0,
  networking: 0,
});

function useLS(key, init) {
  const [val, setVal] = useState(() => {
    try { const s = localStorage.getItem(key); return s ? JSON.parse(s) : init; }
    catch { return init; }
  });
  // eslint-disable-next-line no-empty
  useEffect(() => { try { localStorage.setItem(key, JSON.stringify(val)); } catch {} }, [key, val]);
  return [val, setVal];
}

const card = {
  background: "transparent",
  border: `1px solid ${G}`,
  borderRadius: 6,
  padding: "14px 16px",
};

const favCard = {
  ...card,
  borderWidth: 2,
  background: "rgba(35,133,71,0.04)",
};

// Minimal sun — geometric rays, no emoji quality
function SunIcon({ size = 20 }) {
  const r = 4.5, cx = 12, cy = 12, rays = 8;
  const rayLines = Array.from({ length: rays }, (_, i) => {
    const angle = (i * Math.PI * 2) / rays;
    const x1 = cx + Math.cos(angle) * (r + 2.2);
    const y1 = cy + Math.sin(angle) * (r + 2.2);
    const x2 = cx + Math.cos(angle) * (r + 4.2);
    const y2 = cy + Math.sin(angle) * (r + 4.2);
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={G} strokeWidth="1.6" strokeLinecap="round" />;
  });
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flexShrink: 0 }}>
      <circle cx={cx} cy={cy} r={r} fill="none" stroke={G} strokeWidth="1.6" />
      {rayLines}
    </svg>
  );
}

// Minimal SVG star
function Star({ filled, size = 15 }) {
  const pts = "12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26";
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "block", flexShrink: 0 }}>
      <polygon points={pts} fill={filled ? G : "none"} stroke={G} strokeWidth={filled ? 0 : 1.8} strokeLinejoin="round" />
    </svg>
  );
}

// Floating sparkle particle
function Sparkle({ x, y, delay, size }) {
  return (
    <div style={{
      position: "absolute", left: x, top: y,
      width: size, height: size,
      pointerEvents: "none",
      animation: `sparkle-float 1.8s ease-out ${delay}s forwards`,
      opacity: 0,
    }}>
      <svg width={size} height={size} viewBox="0 0 12 12">
        <path d="M6 0 L6.7 5.3 L12 6 L6.7 6.7 L6 12 L5.3 6.7 L0 6 L5.3 5.3 Z"
          fill={G} opacity="0.65" />
      </svg>
    </div>
  );
}

// Toast notification with sparkles
function Toast({ message, onDone }) {
  const [phase, setPhase] = useState("enter"); // enter → hold → exit
  useEffect(() => {
    const t1 = setTimeout(() => setPhase("hold"), 400);
    const t2 = setTimeout(() => setPhase("exit"), 2200);
    const t3 = setTimeout(() => onDone(), 2800);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, [onDone]);

  // Deterministic sparkle positions around the toast
  const sparkles = useMemo(() => [
    { x: "8%",  y: "10%", delay: 0,    size: 7  },
    { x: "85%", y: "5%",  delay: 0.1,  size: 5  },
    { x: "20%", y: "-18px", delay: 0.15, size: 6 },
    { x: "55%", y: "-14px", delay: 0.05, size: 4 },
    { x: "75%", y: "12%", delay: 0.2,  size: 5  },
    { x: "40%", y: "75%", delay: 0.25, size: 4  },
    { x: "5%",  y: "60%", delay: 0.12, size: 6  },
    { x: "90%", y: "55%", delay: 0.18, size: 5  },
  ], []);

  const opacity = phase === "enter" ? 0 : phase === "hold" ? 1 : 0;
  const translateY = phase === "enter" ? 8 : phase === "hold" ? 0 : -6;

  return (
    <div style={{
      position: "relative",
      display: "inline-flex", alignItems: "center", gap: 10,
      padding: "10px 20px",
      border: `1px solid ${G}`,
      borderRadius: 6,
      background: BG,
      opacity,
      transform: `translateY(${translateY}px)`,
      transition: "opacity 0.4s ease, transform 0.4s ease",
      pointerEvents: "none",
      overflow: "visible",
    }}>
      {sparkles.map((s, i) => <Sparkle key={i} {...s} />)}
      <SunIcon size={14} />
      <span style={{ fontSize: 12, fontWeight: 500, color: G, fontFamily: FONT, letterSpacing: "0.1em", textTransform: "uppercase" }}>
        {message}
      </span>
    </div>
  );
}

function StatusBadge({ status }) {
  const s = STATUS_STYLES[status] || STATUS_STYLES["Applied"];
  return (
    <span style={{
      background: "transparent", color: s.color,
      border: `1px solid ${s.dot}`,
      fontSize: 11, fontWeight: 600, letterSpacing: "0.06em",
      padding: "3px 9px", borderRadius: 4, whiteSpace: "nowrap",
      display: "inline-flex", alignItems: "center", gap: 5,
      fontFamily: FONT, textTransform: "uppercase",
    }}>
      <span style={{ width: 5, height: 5, borderRadius: "50%", background: s.dot, flexShrink: 0 }} />
      {status}
    </span>
  );
}

function StatCard({ label, value, accent, solid }) {
  const style = {
    ...card,
    ...(accent ? favCard : {}),
    ...(solid ? { background: G, color: BG } : {}),
  };

  return (
    <div style={{ ...style, minWidth: 0 }}>
      <p style={{ fontSize: 11, color: solid ? BG : G, margin: "0 0 6px", letterSpacing: "0.1em", textTransform: "uppercase", fontFamily: FONT, display: "flex", alignItems: "center", gap: 5 }}>
        {accent && <Star filled size={11} />}{label}
      </p>
      <p style={{ fontSize: 30, fontWeight: 600, margin: 0, lineHeight: 1, color: solid ? BG : G, fontFamily: FONT }}>{value}</p>
    </div>
  );
}

const inputStyle = {
  width: "100%", boxSizing: "border-box", fontSize: 14,
  background: "transparent", border: `1px solid ${G}`,
  borderRadius: 4, padding: "7px 10px",
  color: G, fontFamily: FONT, outline: "none",
};

function Input({ label, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 500, color: G, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: FONT }}>{label}</label>}
      <input style={inputStyle} {...props} />
    </div>
  );
}

function Select({ label, children, style, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 500, color: G, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: FONT }}>{label}</label>}
      <select style={{ ...inputStyle, ...style }} {...props}>{children}</select>
    </div>
  );
}

function Textarea({ label, ...props }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
      {label && <label style={{ fontSize: 11, fontWeight: 500, color: G, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: FONT }}>{label}</label>}
      <textarea style={{ ...inputStyle, resize: "vertical", minHeight: 72 }} {...props} />
    </div>
  );
}

function Btn({ children, variant = "primary", ...props }) {
  const base = {
    borderRadius: 4, padding: "8px 18px", fontSize: 13, fontWeight: 500,
    cursor: "pointer", transition: "opacity 0.15s", fontFamily: FONT,
    letterSpacing: "0.06em", textTransform: "uppercase",
  };
  const styles = variant === "primary"
    ? { ...base, background: G, color: BG, border: `1px solid ${G}` }
    : variant === "ghost"
    ? { ...base, background: "transparent", color: G, border: "1px solid transparent" }
    : { ...base, background: "transparent", color: G, border: `1px solid ${G}` };
  return <button style={styles} {...props}>{children}</button>;
}

function getWeekStart(date) {
  const d = new Date(date + "T00:00:00");
  d.setDate(d.getDate() - d.getDay());
  return d.toISOString().slice(0, 10);
}

function AppForm({ onSave, initial, onCancel }) {
  const [form, setForm] = useState(initial || defaultApp());
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div style={card}>
      <h3 style={{ margin: "0 0 1rem", fontSize: 15, fontWeight: 500, color: G, fontFamily: FONT, textTransform: "uppercase", letterSpacing: "0.06em" }}>
        {initial ? "Edit application" : "New application"}
      </h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
        <Input label="Company" value={form.company} onChange={e => set("company", e.target.value)} placeholder="Company name" />
        <Input label="Job title" value={form.title} onChange={e => set("title", e.target.value)} placeholder="e.g. Product Designer" />
        <Select label="Status" value={form.status} onChange={e => set("status", e.target.value)}>
          {STATUSES.map(s => <option key={s}>{s}</option>)}
        </Select>
        <Input label="Date" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
        <div style={{ gridColumn: "1 / -1" }}>
          <Textarea label="Notes" value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="Anything worth noting…" />
        </div>
      </div>
      <div style={{ display: "flex", gap: 8, marginTop: 14, justifyContent: "flex-end" }}>
        {onCancel && <Btn variant="ghost" onClick={onCancel}>Cancel</Btn>}
        <Btn onClick={() => { if (!form.company.trim()) return; onSave(form); }}>
          {initial ? "Save changes" : "Add application"}
        </Btn>
      </div>
    </div>
  );
}

function ActivityForm({ onSave }) {
  const [form, setForm] = useState(defaultActivity());
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  return (
    <div style={card}>
      <h3 style={{ margin: "0 0 1rem", fontSize: 15, fontWeight: 500, color: G, fontFamily: FONT, textTransform: "uppercase", letterSpacing: "0.06em" }}>Log today's activity</h3>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
        <Input label="Date" type="date" value={form.date} onChange={e => set("date", e.target.value)} />
        <Input label="Applications" type="number" min={0} value={form.applications} onChange={e => set("applications", +e.target.value)} />
        <Input label="Networking msgs" type="number" min={0} value={form.networking} onChange={e => set("networking", +e.target.value)} />
        <div style={{ gridColumn: "1 / -1" }}>
          <Textarea label="Daily notes" value={form.notes} onChange={e => set("notes", e.target.value)} placeholder="What did you work on today?" />
        </div>
      </div>
      <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 14 }}>
        <Btn onClick={() => { onSave({ ...form, id: crypto.randomUUID() }); setForm(defaultActivity()); }}>
          Save activity
        </Btn>
      </div>
    </div>
  );
}

function AppRow({ a, onToggleFav, onEdit, onDelete, compact }) {
  const isFav = !!a.favorite;
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: compact ? "34px 1fr auto auto" : "34px 1fr auto auto auto",
      alignItems: "center", gap: 10,
      padding: "11px 14px",
      ...(isFav ? favCard : card),
      transition: "border-color 0.15s, background 0.15s",
    }}>
      <div style={{
        width: 34, height: 34, borderRadius: 4,
        border: `${isFav ? 2 : 1}px solid ${G}`,
        display: "flex", alignItems: "center", justifyContent: "center",
        fontSize: 11, fontWeight: 700, color: G, letterSpacing: "0.04em", fontFamily: FONT, flexShrink: 0,
      }}>
        {a.company.slice(0, 2).toUpperCase()}
      </div>
      <div style={{ minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 7, flexWrap: "wrap" }}>
          <span style={{ fontWeight: 500, fontSize: 14, color: G, fontFamily: FONT }}>{a.company}</span>
          {isFav && <Star filled size={12} />}
          <span style={{ fontSize: 12, color: G, opacity: 0.6, fontFamily: FONT }}>{a.title}</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
          <span style={{ fontSize: 11, color: G, opacity: 0.45, fontFamily: FONT }}>{a.date}</span>
          {a.notes && <span style={{ fontSize: 11, color: G, opacity: 0.4, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 180, fontFamily: FONT }}>{a.notes}</span>}
        </div>
      </div>
      <StatusBadge status={a.status} />
      <button
        title={isFav ? "Remove from favorites" : "Mark as favorite"}
        onClick={() => onToggleFav(a.id)}
        style={{
          background: "transparent", border: `1px solid ${isFav ? G : "rgba(35,133,71,0.35)"}`,
          borderRadius: 4, width: 30, height: 30, cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          transition: "border-color 0.15s", flexShrink: 0,
          opacity: isFav ? 1 : 0.55,
        }}
      >
        <Star filled={isFav} size={13} />
      </button>
      {!compact && (
        <div style={{ display: "flex", gap: 5 }}>
          <button onClick={() => onEdit(a.id)} style={{ background: "transparent", border: `1px solid ${G}`, borderRadius: 4, padding: "4px 10px", cursor: "pointer", fontSize: 11, color: G, fontFamily: FONT, letterSpacing: "0.06em", textTransform: "uppercase" }}>Edit</button>
          <button onClick={() => { if (confirm("Delete this application?")) onDelete(a.id); }} style={{ background: "transparent", border: `1px solid ${G}`, borderRadius: 4, padding: "4px 10px", cursor: "pointer", fontSize: 13, color: G, fontFamily: FONT, opacity: 0.55 }}>×</button>
        </div>
      )}
    </div>
  );
}

export default function App() {
  const [apps, setApps] = useLS("jt_apps", []);
  const [activities, setActivities] = useLS("jt_activities", []);
  const [view, setView] = useState("dashboard");
  const [editId, setEditId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("All");
  const [filterFav, setFilterFav] = useState(false);
  const [filterDate, setFilterDate] = useState("");
  const [showAppForm, setShowAppForm] = useState(false);
  const [toast, setToast] = useState(null); // { id, message }
  const toastCounter = useRef(0);

  const showToast = useCallback(() => {
    const msg = TOASTS[toastCounter.current % TOASTS.length];
    toastCounter.current++;
    setToast({ id: Date.now(), message: msg });
  }, []);

  const toggleFav = (id) => setApps(prev => prev.map(a => a.id === id ? { ...a, favorite: !a.favorite } : a));
  const deleteApp = (id) => setApps(prev => prev.filter(a => a.id !== id));

  const weekStart = getWeekStart(TODAY());
  const thisWeekApps = apps.filter(a => a.date >= weekStart);
  const thisWeekActs = activities.filter(a => a.date >= weekStart);
  const weekApplications = thisWeekActs.reduce((s, a) => s + (a.applications || 0), 0) + thisWeekApps.length;
  const weekNetworking = thisWeekActs.reduce((s, a) => s + (a.networking || 0), 0);
  const totalFavs = apps.filter(a => a.favorite).length;

  const statusCounts = useMemo(() => {
    const c = {};
    STATUSES.forEach(s => c[s] = 0);
    apps.forEach(a => { if (c[a.status] !== undefined) c[a.status]++; });
    return c;
  }, [apps]);

  const filteredApps = useMemo(() => apps.filter(a => {
    if (filterFav && !a.favorite) return false;
    if (filterStatus !== "All" && a.status !== filterStatus) return false;
    if (filterDate && a.date !== filterDate) return false;
    return true;
  }).sort((a, b) => {
    if (b.favorite !== a.favorite) return b.favorite ? 1 : -1;
    return b.date.localeCompare(a.date);
  }), [apps, filterStatus, filterFav, filterDate]);

  const sortedActivities = useMemo(() => [...activities].sort((a, b) => b.date.localeCompare(a.date)), [activities]);

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "applications", label: "Applications" },
    { id: "activity", label: "Daily Log" },
  ];

  const navStyle = (id) => ({
    padding: "6px 16px", borderRadius: 4, fontSize: 13,
    fontWeight: view === id ? 600 : 400,
    background: view === id ? G : "transparent",
    color: view === id ? BG : G,
    border: `1px solid ${view === id ? G : "transparent"}`,
    cursor: "pointer", fontFamily: FONT,
    letterSpacing: "0.06em", textTransform: "uppercase",
    transition: "background 0.15s, color 0.15s",
  });

  const sectionLabel = {
    fontSize: 11, color: G, margin: "0 0 10px",
    letterSpacing: "0.1em", textTransform: "uppercase",
    fontFamily: FONT, fontWeight: 500,
  };

  const emptyBox = {
    textAlign: "center", padding: "2.5rem", color: G, fontSize: 13,
    border: `1px dashed ${G}`, borderRadius: 6, fontFamily: FONT, opacity: 0.6,
  };

  const tabStyle = (active) => ({
    display: "inline-flex", alignItems: "center", gap: 5,
    padding: "5px 12px", borderRadius: 4, fontSize: 11, fontWeight: active ? 600 : 400,
    background: active ? G : "transparent",
    color: active ? BG : G,
    border: `1px solid ${active ? G : "rgba(35,133,71,0.4)"}`,
    cursor: "pointer", fontFamily: FONT,
    letterSpacing: "0.06em", textTransform: "uppercase",
    transition: "background 0.15s, color 0.15s",
  });

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Oswald:wght@300;400;500;600&display=swap');
        html, body, #root { margin: 0; min-height: 100vh; background: ${BG} !important; }
        * { font-family: ${FONT}; }
        input::placeholder, textarea::placeholder { color: ${G}; opacity: 0.45; }
        input[type="date"]::-webkit-calendar-picker-indicator { filter: invert(40%) sepia(80%) saturate(400%) hue-rotate(100deg); }
        select option { background: ${BG}; color: ${G}; }

        @keyframes sparkle-float {
          0%   { opacity: 0; transform: translateY(0px) scale(0.6); }
          20%  { opacity: 0.9; transform: translateY(-8px) scale(1); }
          70%  { opacity: 0.7; transform: translateY(-18px) scale(0.9); }
          100% { opacity: 0; transform: translateY(-28px) scale(0.5); }
        }
      `}</style>

      {/* Toast portal — fixed bottom center */}
      {toast && (
        <div style={{
          position: "fixed", bottom: 32, left: "50%", transform: "translateX(-50%)",
          zIndex: 1000, pointerEvents: "none",
        }}>
          <Toast key={toast.id} message={toast.message} onDone={() => setToast(null)} />
        </div>
      )}

      <div style={{ width: "100vw", minHeight: "100vh", background: BG, color: G }}>
        <div style={{ width: "100%", maxWidth: 820, margin: "0 auto", padding: "1.5rem 1rem 4rem", boxSizing: "border-box", fontFamily: FONT, background: BG, color: G }}>

          {/* Header */}
        <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: "1.75rem", flexWrap: "wrap", gap: 12 }}>
          <div>
            <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
              <SunIcon size={20} />
              <h1 style={{ margin: 0, fontSize: 26, fontWeight: 600, letterSpacing: "0.04em", color: G, textTransform: "uppercase" }}>Job Search</h1>
            </div>
            <p style={{ margin: "3px 0 0", fontSize: 12, color: G, opacity: 0.6, letterSpacing: "0.06em" }}>{apps.length} applications tracked</p>
          </div>
          <nav style={{ display: "flex", gap: 4, padding: 4, border: `1px solid ${G}`, borderRadius: 6 }}>
            {navItems.map(n => <button key={n.id} style={navStyle(n.id)} onClick={() => setView(n.id)}>{n.label}</button>)}
          </nav>
        </div>

        {/* DASHBOARD */}
        {view === "dashboard" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem" }}>
            <div>
              <p style={sectionLabel}>This week</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(130px, 1fr))", gap: 10 }}>
                <StatCard label="Applications" value={weekApplications} solid />
                <StatCard label="Networking" value={weekNetworking} solid />
                <StatCard label="Interviews" value={thisWeekApps.filter(a => a.status === "Interview").length} solid />
                <StatCard label="Offers" value={thisWeekApps.filter(a => a.status === "Offer").length} solid />
                <StatCard label="Favorites" value={totalFavs} accent solid />
              </div>
            </div>

            {/* Status tiles — borderless, typography only */}
            <div>
              <p style={sectionLabel}>All time by status</p>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 6 }}>
                {STATUSES.map(s => (
                  <div key={s} style={{ padding: "10px 12px", borderRadius: 4 }}>
                    <p style={{ fontSize: 10, fontWeight: 600, color: STATUS_STYLES[s].color, margin: "0 0 5px", letterSpacing: "0.1em", fontFamily: FONT, opacity: 0.7 }}>{s.toUpperCase()}</p>
                    <p style={{ fontSize: 28, fontWeight: 600, margin: 0, color: STATUS_STYLES[s].color, fontFamily: FONT, lineHeight: 1 }}>{statusCounts[s]}</p>
                  </div>
                ))}
              </div>
            </div>

            {totalFavs > 0 && (
              <div>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                  <p style={{ ...sectionLabel, margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
                    <Star filled size={12} /> Favorites
                  </p>
                  <button style={{ fontSize: 11, color: G, background: "none", border: "none", cursor: "pointer", fontFamily: FONT, letterSpacing: "0.06em", opacity: 0.65 }} onClick={() => { setView("applications"); setFilterFav(true); }}>View all →</button>
                </div>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {apps.filter(a => a.favorite).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 3).map(a => (
                    <AppRow key={a.id} a={a} onToggleFav={toggleFav} compact onEdit={() => {}} onDelete={() => {}} />
                  ))}
                </div>
              </div>
            )}

            <div>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                <p style={{ ...sectionLabel, margin: 0 }}>Recent applications</p>
                <button style={{ fontSize: 11, color: G, background: "none", border: "none", cursor: "pointer", fontFamily: FONT, letterSpacing: "0.06em", opacity: 0.65 }} onClick={() => setView("applications")}>View all →</button>
              </div>
              {apps.length === 0 ? (
                <div style={emptyBox}>No applications yet. Add your first one →</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {[...apps].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5).map(a => (
                    <AppRow key={a.id} a={a} onToggleFav={toggleFav} compact onEdit={() => {}} onDelete={() => {}} />
                  ))}
                </div>
              )}
            </div>

            {sortedActivities.slice(0, 3).length > 0 && (
              <div>
                <p style={sectionLabel}>Recent daily logs</p>
                <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  {sortedActivities.slice(0, 3).map(a => (
                    <div key={a.id} style={{ padding: "10px 14px", ...card }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: a.notes ? 6 : 0 }}>
                        <span style={{ fontSize: 13, fontWeight: 500, color: G, fontFamily: FONT }}>{a.date}</span>
                        <div style={{ display: "flex", gap: 12 }}>
                          <span style={{ fontSize: 12, color: G, opacity: 0.75, fontFamily: FONT }}>{a.applications} apps</span>
                          <span style={{ fontSize: 12, color: G, opacity: 0.75, fontFamily: FONT }}>{a.networking} msgs</span>
                        </div>
                      </div>
                      {a.notes && <p style={{ margin: 0, fontSize: 13, color: G, opacity: 0.7, lineHeight: 1.5, fontFamily: FONT }}>{a.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* APPLICATIONS */}
        {view === "applications" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            {(showAppForm || editId) ? null : (
              <div style={{ display: "flex", justifyContent: "flex-end" }}>
                <Btn onClick={() => setShowAppForm(true)}>+ Add application</Btn>
              </div>
            )}
            {showAppForm && (
              <AppForm
                onSave={a => {
                  setApps(prev => [a, ...prev]);
                  setShowAppForm(false);
                  showToast();
                }}
                onCancel={() => setShowAppForm(false)}
              />
            )}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                <label style={{ fontSize: 11, fontWeight: 500, color: G, letterSpacing: "0.08em", textTransform: "uppercase", fontFamily: FONT }}>Show</label>
                <div style={{ display: "flex", gap: 5 }}>
                  <button style={tabStyle(!filterFav)} onClick={() => setFilterFav(false)}>All</button>
                  <button style={tabStyle(filterFav)} onClick={() => setFilterFav(true)}>
                    <Star filled={filterFav} size={11} /> Favorites
                  </button>
                </div>
              </div>
              <Select label="Status" value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ width: "auto" }}>
                <option>All</option>
                {STATUSES.map(s => <option key={s}>{s}</option>)}
              </Select>
              <Input label="Date" type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} style={{ width: "auto" }} />
              {(filterStatus !== "All" || filterDate || filterFav) && (
                <Btn variant="ghost" onClick={() => { setFilterStatus("All"); setFilterDate(""); setFilterFav(false); }}>Clear</Btn>
              )}
            </div>
            {filteredApps.length === 0 ? (
              <div style={emptyBox}>
                {apps.length === 0 ? "No applications yet. Add your first one above."
                  : filterFav ? "No favorites yet. Star an application to mark it as high priority."
                  : "No results match your filters."}
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {filteredApps.map(a => (
                  editId === a.id ? (
                    <AppForm
                      key={a.id}
                      initial={a}
                      onSave={updated => { setApps(prev => prev.map(x => x.id === a.id ? updated : x)); setEditId(null); }}
                      onCancel={() => setEditId(null)}
                    />
                  ) : (
                    <AppRow key={a.id} a={a} onToggleFav={toggleFav} onEdit={setEditId} onDelete={deleteApp} />
                  )
                ))}
              </div>
            )}
          </div>
        )}

        {/* ACTIVITY LOG */}
        {view === "activity" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem" }}>
            <ActivityForm onSave={a => setActivities(prev => [a, ...prev])} />
            {sortedActivities.length === 0 ? (
              <div style={emptyBox}>No daily logs yet. Add your first entry above.</div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                {sortedActivities.map(a => (
                  <div key={a.id} style={{ padding: "12px 14px", ...card }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                      <span style={{ fontSize: 13, fontWeight: 500, color: G, fontFamily: FONT }}>{a.date}</span>
                      <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 11, background: "transparent", border: `1px solid ${G}`, color: G, padding: "3px 10px", borderRadius: 4, fontWeight: 500, fontFamily: FONT, letterSpacing: "0.06em", textTransform: "uppercase" }}>{a.applications} apps</span>
                        <span style={{ fontSize: 11, background: "transparent", border: `1px solid ${G}`, color: G, padding: "3px 10px", borderRadius: 4, fontWeight: 500, fontFamily: FONT, letterSpacing: "0.06em", textTransform: "uppercase" }}>{a.networking} msgs</span>
                        <button onClick={() => setActivities(prev => prev.filter(x => x.id !== a.id))} style={{ background: "none", border: "none", cursor: "pointer", fontSize: 16, color: G, padding: 0, opacity: 0.5, fontFamily: FONT }}>×</button>
                      </div>
                    </div>
                    {a.notes && <p style={{ margin: "8px 0 0", fontSize: 13, color: G, opacity: 0.75, lineHeight: 1.6, fontFamily: FONT }}>{a.notes}</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
      </div>
    </>
  );
}