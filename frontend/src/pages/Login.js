import { useState } from "react";
import { api } from "../api";
import "./Login.css";

const PRODUCT_POINTS = [
  "Strategii personalizate pe fiecare user",
  "Statistici pe confluente, emotii si disciplina",
  "Istoric clar pentru fiecare trade logat",
];

export default function Login({ onLogin, initialError = "" }) {
  const [tab, setTab] = useState("login");
  const [form, setForm] = useState({ username: "", password: "", password2: "" });
  const [error, setError] = useState(initialError);
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);

  const set = (key) => (event) => setForm({ ...form, [key]: event.target.value });

  const handleLogin = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await api.login(form.username, form.password);
      onLogin(res.user, res.token);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    setError("");
    setSuccess("");
    if (form.username.trim().length < 3) return setError("Username-ul trebuie sa aiba minim 3 caractere.");
    if (form.password.length < 6) return setError("Parola trebuie sa aiba minim 6 caractere.");
    if (form.password !== form.password2) return setError("Passwords do not match.");

    setLoading(true);
    try {
      await api.register(form.username, form.password);
      setSuccess("Account created. You can sign in now.");
      setTab("login");
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-shell">
        <div className="login-brand-panel">
          <div className="login-logo">
            <span className="login-logo-text">TRADEX</span>
            <span className="login-logo-sub">Professional Trading Journal</span>
          </div>

          <h1 className="login-hero-title">Jurnalul de trading construit pentru traderi care vor consistenta.</h1>
          <p className="login-hero-copy">
            Configurezi strategia, loghezi trade-urile si vezi rapid ce iti aduce edge-ul real.
          </p>

          <div className="login-points">
            {PRODUCT_POINTS.map((point) => (
              <div key={point} className="login-point">{point}</div>
            ))}
          </div>

          <div className="login-footer">YOUR DATA. YOUR EDGE.</div>
        </div>

        <div className="login-box">
          <div className="login-card-title">{tab === "login" ? "Welcome back" : "Create your account"}</div>
          <div className="login-card-subtitle">
            {tab === "login" ? "Intra in dashboard si continua jurnalizarea." : "Pornesti setup-ul si iti configurezi jurnalul in cativa pasi."}
          </div>

          <div className="login-tabs">
            <button
              className={`login-tab ${tab === "login" ? "active" : ""}`}
              onClick={() => {
                setTab("login");
                setError("");
                setSuccess("");
              }}
            >
              Sign In
            </button>
            <button
              className={`login-tab ${tab === "register" ? "active" : ""}`}
              onClick={() => {
                setTab("register");
                setError("");
                setSuccess("");
              }}
            >
              Create Account
            </button>
          </div>

          {error && <div className="login-error">{error}</div>}
          {success && <div className="login-success">{success}</div>}

          {tab === "login" ? (
            <div className="login-form">
              <div className="field">
                <label>Username</label>
                <input
                  placeholder="your username"
                  value={form.username}
                  onChange={set("username")}
                  onKeyDown={(event) => event.key === "Enter" && handleLogin()}
                />
              </div>
              <div className="field">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="********"
                  value={form.password}
                  onChange={set("password")}
                  onKeyDown={(event) => event.key === "Enter" && handleLogin()}
                />
              </div>
              <button className="primary login-btn" onClick={handleLogin} disabled={loading}>
                {loading ? "Signing in..." : "Sign In"}
              </button>
            </div>
          ) : (
            <div className="login-form">
              <div className="field">
                <label>Username</label>
                <input placeholder="trader123" value={form.username} onChange={set("username")} />
              </div>
              <div className="field">
                <label>Password</label>
                <input type="password" placeholder="min. 6 characters" value={form.password} onChange={set("password")} />
              </div>
              <div className="field">
                <label>Confirm Password</label>
                <input
                  type="password"
                  placeholder="repeat password"
                  value={form.password2}
                  onChange={set("password2")}
                  onKeyDown={(event) => event.key === "Enter" && handleRegister()}
                />
              </div>
              <button className="primary login-btn" onClick={handleRegister} disabled={loading}>
                {loading ? "Creating..." : "Create Account"}
              </button>
            </div>
          )}

          <div className="login-card-note">
            {tab === "login" ? "Ai deja cont si intri direct in jurnal." : "Dupa creare, intri in onboarding si iti personalizezi dashboard-ul."}
          </div>
        </div>
      </div>
    </div>
  );
}
