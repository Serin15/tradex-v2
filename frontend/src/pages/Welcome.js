import "./Welcome.css";

function StyleInfo({ label, value }) {
  return (
    <div className="wl-info-row">
      <span className="wl-info-label">{label}</span>
      <span className="wl-info-value">{value || "-"}</span>
    </div>
  );
}

export default function Welcome({ user, onDone }) {
  return (
    <div className="wl-page">
      <div className="wl-box">
        <div className="wl-logo">TRADEX</div>
        <div className="wl-phase-label">SETUP COMPLET</div>
        <h1 className="wl-title">Jurnalul tau este gata</h1>
        <p className="wl-subtitle">Profilul tau a fost salvat. De acum intri direct in dashboard, fara sa mai fie nevoie sa adaugi imediat un trade.</p>

        <div className="wl-profile-card">
          <StyleInfo label="Piete" value={(user.markets || []).join(", ")} />
          <StyleInfo label="Stil" value={user.timeframe_style} />
          <StyleInfo label="Executie" value={user.execution_model} />
          <StyleInfo label="Strategie" value={user.strategy_type || "Nesetat"} />
          <StyleInfo label="Risc per trade" value={user.risk_per_trade} />
          <StyleInfo label="Max trade-uri pe zi" value={user.max_trades_per_day} />
          {(user.main_problems || []).length > 0 && (
            <StyleInfo label="De imbunatatit" value={(user.main_problems || []).join(", ")} />
          )}
        </div>

        {(user.track_fields || []).length > 0 && (
          <div className="wl-tracking-note">
            <div className="wl-tracking-title">Campuri urmarite in jurnal</div>
            {(user.track_fields || []).map((field) => (
              <div key={field} className="wl-tracking-item">- {field}</div>
            ))}
          </div>
        )}

        <p className="wl-note">Daca vrei sa schimbi ceva, poti face asta oricand din pagina Profile sau Strategies.</p>

        <button className="primary wl-btn" onClick={onDone}>
          Mergi la dashboard
        </button>
      </div>
    </div>
  );
}
