import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api.js";
import { useAuth } from "../context/AuthContext.jsx";

const navForRole = {
  resident: [["overview", "⌂", "Overview"], ["notices", "▤", "Notices"], ["complaints", "◉", "My complaints"], ["dues", "$", "Maintenance dues"], ["visitors", "↗", "Visitor passes"]],
  guard: [["overview", "⌂", "Overview"], ["notices", "▤", "Notices"], ["complaints", "◉", "Complaints"], ["visitors", "↗", "Gate & visitors"]],
  admin: [["overview", "⌂", "Overview"], ["notices", "▤", "Notice board"], ["complaints", "◉", "Complaints"], ["dues", "$", "Maintenance dues"], ["visitors", "↗", "Visitor passes"], ["people", "♙", "People"]],
};

const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const formatDate = (value, options = { month: "short", day: "numeric", year: "numeric" }) => value ? new Date(value).toLocaleDateString(undefined, options) : "—";
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(Number(value || 0));
const statusLabel = (value) => String(value || "").replaceAll("_", " ");

function IconBadge({ children, tone = "blue" }) {
  return <span className={"stat-icon tone-" + tone}>{children}</span>;
}

function EmptyState({ icon = "✦", title, copy, action }) {
  return <div className="empty-state"><span>{icon}</span><strong>{title}</strong><p>{copy}</p>{action}</div>;
}

function Modal({ title, subtitle, onClose, children }) {
  return <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="modal-card" role="dialog" aria-modal="true" aria-label={title}>
      <button className="modal-close" onClick={onClose} aria-label="Close">×</button>
      <span className="eyebrow">SOCIETYHUB</span><h2>{title}</h2><p>{subtitle}</p>{children}
    </section>
  </div>;
}

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [active, setActive] = useState("overview");
  const [search, setSearch] = useState("");
  const [data, setData] = useState({ notices: [], complaints: [], dues: [], passes: [], residents: [], people: [], report: null });
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState("");
  const [toast, setToast] = useState("");
  const [formError, setFormError] = useState("");
  const [editingNotice, setEditingNotice] = useState(null);
  const [verifiedPass, setVerifiedPass] = useState(null);
  const isAdmin = user.role === "admin";
  const isGuard = user.role === "guard";
  const isResident = user.role === "resident";

  const reload = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    const jobs = [
      ["notices", "/api/notices"],
      ["complaints", "/api/complaints"],
      ["passes", "/api/visitor-passes"],
    ];
    if (isAdmin || isResident) jobs.push(["dues", "/api/dues"]);
    if (isAdmin) {
      jobs.push(["residents", "/api/users/residents"]);
      jobs.push(["people", "/api/users/directory"]);
      jobs.push(["report", "/api/reports/admin-summary"]);
    }
    const results = await Promise.allSettled(jobs.map(([, path]) => api(path)));
    const next = {};
    const failures = [];
    results.forEach((result, index) => {
      const [key] = jobs[index];
      if (result.status === "fulfilled") next[key] = result.value;
      else failures.push(result.reason.message);
    });
    setData((current) => ({ ...current, ...next }));
    if (failures.length) setToast(failures[0]);
    setLoading(false);
  }, [isAdmin, isResident]);

  useEffect(() => { reload(); }, [reload]);
  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(""), 4200);
    return () => clearTimeout(timer);
  }, [toast]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    const source = active === "notices" ? data.notices
      : active === "complaints" ? data.complaints
      : active === "dues" ? data.dues
      : active === "visitors" ? data.passes
      : [];
    if (!term) return source;
    return source.filter((item) => JSON.stringify(item).toLocaleLowerCase().includes(term));
  }, [active, data, search]);

  async function createRecord(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const fields = Object.fromEntries(form.entries());
    setBusy(true);
    setFormError("");
    try {
      if (modal === "notice") {
        fields.pinned = form.has("pinned");
        await api(editingNotice ? "/api/notices/" + editingNotice._id : "/api/notices", { method: editingNotice ? "PATCH" : "POST", body: fields });
      } else if (modal === "complaint") {
        await api("/api/complaints", { method: "POST", body: fields });
      } else if (modal === "due") {
        fields.amount = Number(fields.amount);
        fields.month = Number(fields.month);
        fields.year = Number(fields.year);
        await api("/api/dues", { method: "POST", body: fields });
      } else if (modal === "pass") {
        fields.visitAt = new Date(fields.visitAt).toISOString();
        await api("/api/visitor-passes", { method: "POST", body: fields });
      } else if (modal === "staff") {
        await api("/api/users/staff", { method: "POST", body: fields });
      }
      setModal("");
      setEditingNotice(null);
      setToast("Saved successfully");
      await reload(true);
    } catch (error) {
      setFormError(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateStatus(path, status) {
    try {
      await api(path, { method: "PATCH", body: { status } });
      setToast("Status updated");
      await reload(true);
    } catch (error) { setToast(error.message); }
  }

  async function deleteNotice(id) {
    if (!window.confirm("Delete this notice?")) return;
    try {
      await api("/api/notices/" + id, { method: "DELETE" });
      setToast("Notice removed");
      await reload(true);
    } catch (error) { setToast(error.message); }
  }

  async function verifyCode(event) {
    event.preventDefault();
    const code = new FormData(event.currentTarget).get("code");
    try {
      const result = await api("/api/visitor-passes/verify", { method: "POST", body: { code } });
      setVerifiedPass(result);
      setToast(result.valid ? "Pass is valid" : "Pass is not active");
    } catch (error) {
      setVerifiedPass(null);
      setToast(error.message);
    }
  }

  async function signOut() {
    await logout();
    navigate("/login", { replace: true });
  }

  const nav = navForRole[user.role] || navForRole.resident;
  const pageNames = Object.fromEntries(nav.map(([id, , label]) => [id, label]));
  const title = pageNames[active] || "Overview";
  const greeting = new Date().getHours() < 12 ? "Good morning" : new Date().getHours() < 18 ? "Good afternoon" : "Good evening";
  const pendingComplaints = data.complaints.filter((item) => ["open", "in_progress"].includes(item.status)).length;
  const pendingDues = data.dues.filter((item) => item.status === "pending");
  const dueAmount = pendingDues.reduce((sum, item) => sum + Number(item.amount || 0), 0);
  const pendingPasses = data.passes.filter((item) => ["requested", "approved"].includes(item.status)).length;

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <div className="sidebar-brand"><span className="brand-mark">S</span><span>Society<span>Hub</span></span></div>
        <div className="society-picker"><span className="society-avatar">GH</span><span><b>Greenhaven</b><small>Community space</small></span><span className="picker-chevron">⌄</span></div>
        <div className="nav-caption">WORKSPACE</div>
        <nav className="side-nav">
          {nav.map(([id, icon, label]) => <button key={id} className={"nav-link" + (active === id ? " selected" : "")} onClick={() => { setActive(id); setSearch(""); }}><span className="nav-icon">{icon}</span><span>{label}</span>{id === "complaints" && pendingComplaints > 0 && <b className="nav-count">{pendingComplaints}</b>}</button>)}
        </nav>
        <div className="sidebar-bottom">
          <div className="sidebar-help"><span>✦</span><b>Neighbourhood, made easier</b><small>All your society essentials in one place.</small></div>
          <button className="user-chip" onClick={signOut}><span className="user-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span className="user-chip-copy"><b>{user.name}</b><small>{user.role}{user.flatNumber ? " · Flat " + user.flatNumber : ""}</small></span><span className="logout-mark">↗</span></button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumb"><span>SocietyHub</span><i>/</i><b>{title}</b></div>
          <div className="topbar-actions">
            <label className="top-search"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search this page" aria-label="Search this page" />{search && <button onClick={() => setSearch("")} aria-label="Clear search">×</button>}</label>
            <button className="icon-button" onClick={() => reload()} title="Refresh data">↻</button>
            <button className="top-user" onClick={signOut} title="Sign out"><span className="user-avatar">{user.name.slice(0, 1).toUpperCase()}</span><span>{user.name}</span><b>⌄</b></button>
          </div>
        </header>

        <div className="page-scroll">
          <section className="page-heading">
            <div><div className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" }).toUpperCase()}</div><h1>{active === "overview" ? greeting + ", " + user.name.split(" ")[0] : title}<span className="heading-period">.</span></h1><p>{active === "overview" ? "Here’s what’s happening around your community today." : pageDescription(active, user.role)}</p></div>
            <div className="heading-right"><span className="role-pill"><i />{user.role}{user.flatNumber ? " · " + user.flatNumber : ""}</span>{active === "notices" && isAdmin && <button className="primary-button" onClick={() => { setFormError(""); setModal("notice"); }}><b>＋</b> New notice</button>}{active === "complaints" && isResident && <button className="primary-button" onClick={() => { setFormError(""); setModal("complaint"); }}><b>＋</b> Raise complaint</button>}{active === "dues" && isAdmin && <button className="primary-button" onClick={() => { setFormError(""); setModal("due"); }}><b>＋</b> Add monthly due</button>}{active === "visitors" && isResident && <button className="primary-button" onClick={() => { setFormError(""); setModal("pass"); }}><b>＋</b> Request a pass</button>}{active === "people" && <button className="primary-button" onClick={() => { setFormError(""); setModal("staff"); }}><b>＋</b> Add staff</button>}</div>
          </section>

          {loading ? <div className="loading-panel"><span className="loader" />Getting your community ready…</div> : <>
            {active === "overview" && <Overview user={user} data={data} pendingComplaints={pendingComplaints} pendingDues={pendingDues} dueAmount={dueAmount} pendingPasses={pendingPasses} onNavigate={setActive} onAction={(name) => { setFormError(""); setModal(name); }} isAdmin={isAdmin} isResident={isResident} />}
            {active === "notices" && <Notices items={filtered} isAdmin={isAdmin} onCreate={() => { setEditingNotice(null); setModal("notice"); }} onEdit={(notice) => { setEditingNotice(notice); setModal("notice"); }} onDelete={deleteNotice} />}
            {active === "complaints" && <Complaints items={filtered} user={user} onCreate={() => setModal("complaint")} onStatus={updateStatus} />}
            {active === "dues" && <Dues items={filtered} residents={data.residents} isAdmin={isAdmin} onCreate={() => setModal("due")} onStatus={updateStatus} />}
            {active === "visitors" && <Visitors items={filtered} user={user} onCreate={() => setModal("pass")} onStatus={updateStatus} onVerify={verifyCode} verifiedPass={verifiedPass} />}
            {active === "people" && <People people={data.people} onCreate={() => setModal("staff")} />}
          </>}
          <footer className="page-footer"><span>SocietyHub <i>•</i> Your community, in sync</span><span>Secure space for your society</span></footer>
        </div>
      </main>

      {toast && <div className={"toast" + (toast.toLowerCase().includes("could not") || toast.toLowerCase().includes("invalid") ? " toast-error" : "")} role="status"><span>{toast.toLowerCase().includes("success") || toast.toLowerCase().includes("valid") ? "✓" : "✦"}</span>{toast}<button onClick={() => setToast("")}>×</button></div>}
      {modal && <ActionModal kind={modal} onClose={() => { setModal(""); setEditingNotice(null); }} onSubmit={createRecord} error={formError} busy={busy} residents={data.residents} initialNotice={editingNotice} />}
    </div>
  );
}

function pageDescription(id, role) {
  const text = {
    notices: "Helpful updates from your society, all together.",
    complaints: role === "resident" ? "Keep an eye on the things you’ve reported." : "Help neighbours get the support they need.",
    dues: role === "admin" ? "Keep monthly maintenance simple and up to date." : "Your maintenance payments, clearly laid out.",
    visitors: role === "resident" ? "Make guest arrivals a little smoother." : "A clear view of who’s expected at the gate.",
    people: "Residents and team members in your society.",
  };
  return text[id] || "A clear view of your community.";
}

function Overview({ user, data, pendingComplaints, pendingDues, dueAmount, pendingPasses, onNavigate, onAction, isAdmin, isResident }) {
  const cards = isAdmin ? [
    ["Residents", (data.residents || []).length, "registered neighbours", "♙", "blue"],
    ["Open complaints", data.report?.complaintStatuses?.filter((x) => ["open", "in_progress"].includes(x._id)).reduce((sum, x) => sum + x.count, 0) || 0, "need a little attention", "◉", "amber"],
    ["Maintenance due", money((data.report?.dueTotals || []).find((item) => item._id === "pending")?.totalAmount), "pending payments", "$", "violet"],
    ["Visitor requests", pendingPasses, "passes in progress", "↗", "mint"],
  ] : isResident ? [
    ["My complaints", data.complaints.length, pendingComplaints + " still in progress", "◉", "blue"],
    ["Dues to pay", money(dueAmount), pendingDues.length + " pending", "$", "amber"],
    ["Visitor passes", data.passes.length, "requested by you", "↗", "violet"],
    ["Community notices", data.notices.length, "updates to catch up on", "▤", "mint"],
  ] : [
    ["Open complaints", pendingComplaints, "need a little attention", "◉", "amber"],
    ["Visitor requests", pendingPasses, "passes in progress", "↗", "blue"],
    ["Community notices", data.notices.length, "updates to catch up on", "▤", "mint"],
    ["Today's date", new Date().toLocaleDateString(undefined, { day: "numeric", month: "short" }), "you’re on gate duty", "✦", "violet"],
  ];

  return <>
    <div className="stats-grid">{cards.map(([label, value, caption, icon, tone]) => <article className="stat-card" key={label}><div className="stat-top"><span>{label}</span><IconBadge tone={tone}>{icon}</IconBadge></div><strong className="stat-value">{value}</strong><small>{caption}</small><div className={"stat-spark spark-" + tone}><i /><i /><i /><i /><i /><i /><i /><i /></div></article>)}</div>
    <div className="overview-grid">
      <section className="content-card notice-preview-card"><div className="card-heading"><div><span className="eyebrow">AROUND THE SOCIETY</span><h2>Latest notices</h2></div><button className="quiet-link" onClick={() => onNavigate("notices")}>See all <span>→</span></button></div>
        {data.notices.length ? <div className="mini-notices">{data.notices.slice(0, 3).map((notice) => <div className="mini-notice" key={notice._id}><span className={"notice-dot dot-" + notice.category}>{notice.category?.slice(0, 1) || "N"}</span><div><strong>{notice.title}</strong><p>{notice.body}</p><small>{formatDate(notice.createdAt)}{notice.createdBy?.name ? " · by " + notice.createdBy.name : ""}</small></div>{notice.pinned && <span className="pin-label">PINNED</span>}</div>)}</div> : <EmptyState icon="▤" title="A fresh notice board" copy="When your admin posts a community update, it will show up here." />}
      </section>
      <section className="content-card quick-card"><span className="eyebrow">QUICK ACCESS</span><h2>What would you like to do?</h2><p>Jump into the things that keep your community moving.</p><div className="quick-links">
        {isResident && <><button onClick={() => { onNavigate("complaints"); onAction("complaint"); }}><span className="quick-icon quick-blue">◉</span><span><b>Raise a complaint</b><small>Let the team know what needs fixing</small></span><i>→</i></button><button onClick={() => { onNavigate("visitors"); onAction("pass"); }}><span className="quick-icon quick-purple">↗</span><span><b>Request a visitor pass</b><small>Prepare for your guest’s arrival</small></span><i>→</i></button></>}
        {isAdmin && <><button onClick={() => { onNavigate("notices"); onAction("notice"); }}><span className="quick-icon quick-blue">▤</span><span><b>Post an announcement</b><small>Share an update with residents</small></span><i>→</i></button><button onClick={() => { onNavigate("people"); onAction("staff"); }}><span className="quick-icon quick-purple">♙</span><span><b>Add a team member</b><small>Invite a guard or another admin</small></span><i>→</i></button></>}
        {user.role === "guard" && <><button onClick={() => onNavigate("visitors")}><span className="quick-icon quick-blue">↗</span><span><b>Check visitor requests</b><small>Review passes at the gate</small></span><i>→</i></button><button onClick={() => onNavigate("complaints")}><span className="quick-icon quick-amber">◉</span><span><b>Review complaints</b><small>Help move an issue forward</small></span><i>→</i></button></>}
      </div></section>
    </div>
    <section className="welcome-strip"><div className="welcome-art"><span>✦</span><i /><i /><i /></div><div><b>Small things make a community.</b><p>Notices, requests, and everyday updates — a little more organized.</p></div><span className="welcome-chip">COMMUNITY FIRST</span></section>
  </>;
}

function Notices({ items, isAdmin, onCreate, onEdit, onDelete }) {
  return items.length ? <div className="notice-grid">{items.map((item, index) => <article className={"notice-card notice-color-" + (index % 4)} key={item._id}>
    <div className="notice-card-top"><span className="category-chip">{item.category || "general"}</span>{item.pinned && <span className="pin-label">✦ pinned</span>}{isAdmin && <div className="notice-actions"><button className="notice-edit" onClick={() => onEdit(item)}>Edit</button><button className="notice-delete" onClick={() => onDelete(item._id)} title="Delete notice">×</button></div>}</div>
    <h3>{item.title}</h3><p>{item.body}</p><div className="notice-card-foot"><span className="small-avatar">{item.createdBy?.name?.slice(0, 1) || "S"}</span><span>{item.createdBy?.name || "Society admin"}</span><time>{formatDate(item.createdAt)}</time></div>
  </article>)}</div> : <EmptyState icon="▤" title="No notices here yet" copy="New society updates will appear here as soon as they’re posted." action={isAdmin && <button className="primary-button" onClick={onCreate}>＋ Create the first notice</button>} />;
}

function Complaints({ items, user, onCreate, onStatus }) {
  const canManage = user.role === "admin" || user.role === "guard";
  return <section className="content-card table-card"><div className="table-title"><div><span className="eyebrow">ISSUE TRACKER</span><h2>{canManage ? "Community complaints" : "Your complaints"}</h2></div><span className="soft-count">{items.length} total</span></div>
    {items.length ? <div className="responsive-table"><table><thead><tr><th>Issue</th>{canManage && <th>Resident / flat</th>}<th>Category</th><th>Submitted</th><th>Status</th></tr></thead><tbody>{items.map((item) => <tr key={item._id}><td><b>{item.title}</b><small className="table-subtext">{item.description}</small>{item.staffNote && <small className="staff-note">Team: {item.staffNote}</small>}</td>{canManage && <td>{item.resident?.name || "Resident"}<small className="table-subtext">Flat {item.flatNumber}</small></td>}<td><span className="category-chip">{item.category}</span></td><td>{formatDate(item.createdAt)}</td><td>{canManage ? <select className="status-select" value={item.status} onChange={(event) => onStatus("/api/complaints/" + item._id + "/status", event.target.value)}><option value="open">Open</option><option value="in_progress">In progress</option><option value="resolved">Resolved</option><option value="rejected">Rejected</option></select> : <span className={"status-pill status-" + item.status}>{statusLabel(item.status)}</span>}</td></tr>)}</tbody></table></div> : <EmptyState icon="◉" title="Nothing to track" copy={canManage ? "There aren’t any community complaints right now." : "When you raise an issue, its progress will show up here."} action={!canManage && <button className="primary-button" onClick={onCreate}>＋ Raise a complaint</button>} />}
  </section>;
}

function Dues({ items, residents, isAdmin, onCreate, onStatus }) {
  return <section className="content-card table-card"><div className="table-title"><div><span className="eyebrow">MONTHLY MAINTENANCE</span><h2>{isAdmin ? "Society dues" : "Your maintenance dues"}</h2></div>{isAdmin && <span className="soft-count">{residents.length} residents</span>}</div>
    {items.length ? <div className="responsive-table"><table><thead><tr><th>Flat / resident</th><th>Billing period</th><th>Amount</th><th>Status</th>{isAdmin && <th>Action</th>}</tr></thead><tbody>{items.map((item) => <tr key={item._id}><td><b>{item.flatNumber}</b><small className="table-subtext">{item.resident?.name || "Resident"}</small></td><td>{monthNames[item.month - 1]} {item.year}</td><td><b>{money(item.amount)}</b></td><td><span className={"status-pill status-" + item.status}>{item.status}</span></td>{isAdmin && <td><button className="table-action" onClick={() => onStatus("/api/dues/" + item._id + "/status", item.status === "paid" ? "pending" : "paid")}>{item.status === "paid" ? "Mark pending" : "Mark paid"}</button></td>}</tr>)}</tbody></table></div> : <EmptyState icon="$" title="No dues posted" copy={isAdmin ? "Add a monthly charge to get the dues board started." : "Your admin hasn’t posted a maintenance due yet."} action={isAdmin && <button className="primary-button" onClick={onCreate}>＋ Add monthly due</button>} />}
  </section>;
}

function Visitors({ items, user, onCreate, onStatus, onVerify, verifiedPass }) {
  const staff = user.role !== "resident";
  const nextSteps = { requested: ["approved", "denied"], approved: ["checked_in", "denied"], checked_in: ["checked_out"], denied: [], checked_out: [] };
  const labels = { approved: "Approve", denied: "Decline", checked_in: "Check in", checked_out: "Check out" };
  return <div className="visitors-layout">
    {staff && <section className="verify-panel"><div className="verify-icon">⌗</div><div className="verify-copy"><span className="eyebrow">GATE DESK</span><h2>Verify a visitor pass</h2><p>Enter the short code from a resident’s pass.</p></div><form onSubmit={onVerify}><input name="code" required minLength="6" maxLength="20" placeholder="e.g. 8F3A19C2" /><button className="primary-button">Check code <span>→</span></button></form>{verifiedPass && <div className={"verify-result " + (verifiedPass.valid ? "valid" : "invalid")}><b>{verifiedPass.valid ? "Pass looks good" : "Pass isn’t active"}</b><span>{verifiedPass.pass?.visitorName} · Flat {verifiedPass.pass?.flatNumber} · {verifiedPass.pass?.code}</span></div>}</section>}
    <section className="content-card table-card"><div className="table-title"><div><span className="eyebrow">GUEST ARRIVALS</span><h2>{staff ? "Visitor pass list" : "Your visitor passes"}</h2></div><span className="soft-count">{items.length} total</span></div>
      {items.length ? <div className="responsive-table"><table><thead><tr><th>Visitor</th>{staff && <th>Resident / flat</th>}<th>Visit time</th><th>Pass code</th><th>Status</th>{staff && <th>Next step</th>}</tr></thead><tbody>{items.map((item) => <tr key={item._id}><td><b>{item.visitorName}</b><small className="table-subtext">{item.purpose}</small></td>{staff && <td>{item.resident?.name || "Resident"}<small className="table-subtext">Flat {item.flatNumber}</small></td>}<td>{formatDate(item.visitAt, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</td><td><code className="pass-code">{item.code}</code></td><td><span className={"status-pill status-" + item.status}>{statusLabel(item.status)}</span></td>{staff && <td><div className="row-actions">{nextSteps[item.status]?.map((next) => <button key={next} className={next === "denied" ? "small-danger" : "table-action"} onClick={() => onStatus("/api/visitor-passes/" + item._id + "/status", next)}>{labels[next]}</button>)}</div></td>}</tr>)}</tbody></table></div> : <EmptyState icon="↗" title="No visitor passes yet" copy={staff ? "Resident requests will appear here for the gate team." : "Request a pass before your guest arrives."} action={!staff && <button className="primary-button" onClick={onCreate}>＋ Request a visitor pass</button>} />}
    </section>
  </div>;
}

function People({ people, onCreate }) {
  return <section className="content-card table-card"><div className="table-title"><div><span className="eyebrow">SOCIETY DIRECTORY</span><h2>People &amp; team</h2></div><button className="primary-button" onClick={onCreate}>＋ Add staff</button></div>
    {people.length ? <div className="resident-grid">{people.map((person) => <article className="resident-card" key={person._id}><span className="resident-avatar">{person.name.slice(0, 1).toUpperCase()}</span><div><b>{person.name}</b><small>{person.role === "resident" ? `Resident · Flat ${person.flatNumber}` : person.role}</small><small>{person.email}</small></div><span className="role-pill"><i />{person.role}</span></article>)}</div> : <EmptyState icon="♙" title="No people yet" copy="Residents and staff accounts will appear here." />}
  </section>;
}

function ActionModal({ kind, onClose, onSubmit, error, busy, residents, initialNotice }) {
  const details = {
    notice: ["Post a notice", "Share an update with everyone in your society."],
    complaint: ["Raise a complaint", "Tell your society team what needs attention."],
    due: ["Add a monthly due", "Create a maintenance charge for one resident’s flat."],
    pass: ["Request a visitor pass", "Add a guest and we’ll generate a unique entry code."],
    staff: ["Add a team member", "Create a guard or admin login for your society."],
  }[kind];
  const nowLocal = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16);

  return <Modal title={details[0]} subtitle={details[1]} onClose={onClose}>
    <form className="modal-form" onSubmit={onSubmit}>
      {kind === "notice" && <>
        <label>Headline<input required name="title" minLength="3" maxLength="140" defaultValue={initialNotice?.title || ""} placeholder="e.g. Lift maintenance on Friday" /></label>
        <label>Details<textarea required name="body" minLength="5" maxLength="10000" rows="4" defaultValue={initialNotice?.body || ""} placeholder="Write the details residents need to know…" /></label>
        <div className="form-row"><label>Category<select name="category" defaultValue={initialNotice?.category || "general"}><option value="general">General</option><option value="maintenance">Maintenance</option><option value="event">Event</option><option value="urgent">Urgent</option></select></label><label className="check-field"><input name="pinned" type="checkbox" defaultChecked={initialNotice?.pinned || false} /> Pin to the top</label></div>
      </>}
      {kind === "complaint" && <>
        <label>What needs attention?<input required name="title" minLength="4" maxLength="140" placeholder="Short, clear summary" /></label>
        <label>More details<textarea required name="description" minLength="10" maxLength="5000" rows="4" placeholder="Where is it, and what happened?" /></label>
        <label>Category<select required name="category"><option value="">Choose a category</option><option value="plumbing">Plumbing</option><option value="electrical">Electrical</option><option value="security">Security</option><option value="cleanliness">Cleanliness</option><option value="noise">Noise</option><option value="other">Other</option></select></label>
      </>}
      {kind === "due" && <>
        <label>Resident / flat<select required name="residentId" defaultValue=""><option value="" disabled>Select a resident</option>{residents.map((resident) => <option key={resident._id} value={resident._id}>{resident.flatNumber} · {resident.name}</option>)}</select></label>
        {!residents.length && <p className="inline-hint">Register a resident first, then add their monthly due.</p>}
        <div className="form-row"><label>Amount (₹)<input required name="amount" type="number" min="0.01" step="0.01" placeholder="1500" /></label><label>Month<select name="month" defaultValue={String(new Date().getMonth() + 1)}>{monthNames.map((month, index) => <option key={month} value={index + 1}>{month}</option>)}</select></label></div>
        <label>Year<input required name="year" type="number" min="2020" max="2100" defaultValue={new Date().getFullYear()} /></label>
      </>}
      {kind === "pass" && <>
        <label>Visitor’s name<input required name="visitorName" minLength="2" maxLength="100" placeholder="Who’s visiting?" /></label>
        <div className="form-row"><label>Phone (optional)<input name="visitorPhone" maxLength="30" placeholder="Contact number" /></label><label>Visit date & time<input required name="visitAt" type="datetime-local" min={nowLocal} /></label></div>
        <label>Purpose of visit<input required name="purpose" minLength="3" maxLength="300" placeholder="e.g. Family visit" /></label>
        <p className="inline-hint">A unique code will be generated for the gate.</p>
      </>}
      {kind === "staff" && <>
        <label>Full name<input required name="name" minLength="2" maxLength="80" placeholder="Team member name" /></label>
        <label>Email address<input required name="email" type="email" maxLength="160" placeholder="name@society.com" /></label>
        <label>Temporary password<input required name="password" type="password" minLength="8" maxLength="72" placeholder="At least 8 characters" /></label>
        <label>Role<select name="role"><option value="guard">Guard</option><option value="admin">Admin</option></select></label>
      </>}
      {error && <div className="form-alert" role="alert">{error}</div>}
      <div className="modal-actions"><button className="secondary-button" type="button" onClick={onClose}>Cancel</button><button className="primary-button" disabled={busy}>{busy ? "Saving…" : kind === "notice" ? "Post notice" : kind === "complaint" ? "Submit complaint" : kind === "due" ? "Add due" : kind === "pass" ? "Create pass" : "Create account"}<span>→</span></button></div>
    </form>
  </Modal>;
}

export { formatDate, money, statusLabel };
