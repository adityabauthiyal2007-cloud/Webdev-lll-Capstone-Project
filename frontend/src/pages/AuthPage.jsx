import { useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

function Brand({ light = false }) {
  return <div className={"brand" + (light ? " brand-light" : "")}><span className="brand-mark">S</span><span>Society<span className="brand-accent">Hub</span></span></div>;
}

function AuthPage({ mode }) {
  const isRegister = mode === "register";
  const { user, login, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ name: "", flatNumber: "", email: location.state?.email || "", password: "" });
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(location.state?.message || "");

  useEffect(() => {
    if (location.state?.message) navigate(location.pathname, { replace: true, state: null });
  }, []);

  if (user) return <Navigate to="/dashboard" replace />;

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    try {
      if (isRegister) {
        const result = await register(form);
        navigate("/login", { replace: true, state: { email: form.email, message: result.msg + " You can log in now." } });
      } else {
        await login(form.email, form.password);
        navigate("/dashboard", { replace: true });
      }
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-layout">
      <section className="auth-showcase">
        <div className="showcase-glow glow-a" /><div className="showcase-glow glow-b" />
        <div className="showcase-inner">
          <Brand light />
          <div className="showcase-copy">
            <span className="eyebrow eyebrow-light">YOUR COMMUNITY, IN SYNC</span>
            <h1>Make room for a better kind of <em>neighbourhood.</em></h1>
            <p>One calm place for the little things that make a community feel like home.</p>
          </div>
          <div className="showcase-footer">
            <div className="avatar-stack"><span>R</span><span>G</span><span>A</span><b>+</b></div>
            <div><strong>Residents. Guards. Admins.</strong><small>Everyone has a place here.</small></div>
          </div>
          <div className="floating-note"><span className="floating-icon">✦</span><div><small>COMMUNITY UPDATE</small><strong>Everything in one helpful place.</strong></div><span className="floating-dot" /></div>
        </div>
      </section>

      <section className="auth-panel">
        <div className="auth-top-brand"><Brand /></div>
        <div className="auth-card-wrap">
          <div className="auth-heading">
            <span className="eyebrow">{isRegister ? "A WARM WELCOME" : "WELCOME BACK"}</span>
            <h2>{isRegister ? "Join your community." : "Good to see you."}</h2>
            <p>{isRegister ? "Create a resident account to get started." : "Sign in to pick up where your community left off."}</p>
          </div>

          <form className="auth-form" onSubmit={submit}>
            {isRegister && <>
              <label className="field-label">Full name
                <input autoComplete="name" required minLength="2" maxLength="80" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. Aditi Sharma" />
              </label>
              <label className="field-label">Flat number
                <input required maxLength="20" value={form.flatNumber} onChange={(event) => setForm({ ...form, flatNumber: event.target.value.toUpperCase() })} placeholder="e.g. B-204" />
              </label>
            </>}
            <label className="field-label">Email address
              <span className="input-wrap"><span className="input-icon">✉</span><input autoComplete="email" type="email" required maxLength="160" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="you@example.com" /></span>
            </label>
            <label className="field-label">Password
              <span className="input-wrap"><span className="input-icon">⌑</span><input autoComplete={isRegister ? "new-password" : "current-password"} type={visible ? "text" : "password"} required minLength="8" maxLength="72" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} placeholder={isRegister ? "At least 8 characters" : "Enter your password"} /><button className="password-toggle" type="button" onClick={() => setVisible(!visible)}>{visible ? "Hide" : "Show"}</button></span>
            </label>
            {isRegister && <p className="resident-note"><span>●</span> New accounts start with the resident role.</p>}
            {message && <div className={message.includes("created") || message.includes("created") ? "form-alert success-alert" : "form-alert"} role="status">{message}</div>}
            <button className="auth-submit" disabled={busy}>{busy ? <><span className="button-spinner" /> Please wait…</> : <>{isRegister ? "Create resident account" : "Sign in to SocietyHub"}<span>→</span></>}</button>
          </form>

          <div className="auth-switch">{isRegister ? "Already part of the community?" : "New to SocietyHub?"} <Link to={isRegister ? "/login" : "/register"}>{isRegister ? "Sign in" : "Create an account"}</Link></div>
          <div className="auth-security"><span>◈</span> Your community account is protected and private.</div>
        </div>
        <div className="auth-bottom"><span>© 2026 SocietyHub</span><span>Made for neighbours, by neighbours</span></div>
      </section>
    </main>
  );
}

export default AuthPage;
