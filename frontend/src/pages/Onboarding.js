// src/pages/Onboarding.js — 7 pași complet (fixed)

import { useState } from "react";
import { api } from "../api";
import "./Onboarding.css";

// ── DATE ──────────────────────────────────────────────────────────────────

const MARKETS = [
  { id: "Forex", label: "Forex", icon: "💱", desc: "EUR/USD, GBP/USD, XAU/USD" },
  { id: "Crypto", label: "Crypto", icon: "₿", desc: "BTC, ETH, altcoins" },
  { id: "Indici", label: "Indici", icon: "📈", desc: "NASDAQ, US30, SP500" },
  { id: "Stocks", label: "Stocks", icon: "🏢", desc: "Apple, Tesla, etc." },
];

const PAIRS_BY_MARKET = {
  Forex: ["EURUSD", "GBPUSD", "USDJPY", "XAUUSD", "GBPJPY", "AUDUSD", "USDCAD", "NZDUSD", "USDCHF"],
  Crypto: ["BTCUSD", "ETHUSD", "BNBUSD", "SOLUSD", "XRPUSD"],
  Indici: ["NASDAQ", "US30", "SP500", "DAX40", "FTSE100"],
  Stocks: ["AAPL", "TSLA", "NVDA", "MSFT", "AMZN"],
};

const TIMEFRAMES = [
  { id: "Scalping", label: "Scalping", sub: "1m – 5m", icon: "⚡", desc: "Traduri rapide, multe pe zi" },
  { id: "Intraday", label: "Intraday", sub: "5m – 1H", icon: "☀️", desc: "Deschizi și închizi în aceeași zi" },
  { id: "Swing", label: "Swing", sub: "4H – Daily", icon: "🌊", desc: "Ții pozițiile zile sau săptămâni" },
];

const EXECUTION_MODELS = [
  { id: "Breakout", label: "Breakout", icon: "💥", desc: "Intri când prețul sparge un nivel" },
  { id: "Reversal", label: "Reversal", icon: "🔄", desc: "Intri la inversarea trendului" },
  { id: "Trend Continuation", label: "Trend Continuation", icon: "📊", desc: "Intri în direcția trendului" },
  { id: "Range", label: "Range", icon: "↔️", desc: "Tranzacționezi între suport și rezistență" },
  { id: "Supply & Demand", label: "Supply & Demand", icon: "⚖️", desc: "Zone de cerere și ofertă" },
  { id: "Liquidity Grab", label: "Liquidity Grab", icon: "🎯", desc: "Intri după un sweep de lichiditate" },
  { id: "Nu am un model clar", label: "Nu am un model clar", icon: "🤷", desc: "Încă îmi definesc stilul" },
];

const STRATEGIES = [
  { id: "ICT", label: "ICT", sub: "Inner Circle Trader", icon: "🧠" },
  { id: "SMC", label: "SMC / SMT", sub: "Smart Money Concepts", icon: "💰" },
  { id: "Price Action", label: "Price Action", sub: "Pur, fără indicatori", icon: "📉" },
  { id: "Supply & Demand", label: "Supply & Demand", sub: "Zone S&D", icon: "⚖️" },
  { id: "Wyckoff", label: "Wyckoff", sub: "Metoda Wyckoff", icon: "📐" },
  { id: "Custom", label: "Custom / Alta", sub: "Strategia mea proprie", icon: "⚙️" },
];

const RISK_OPTIONS = ["0.5%", "1%", "2%", "3%+", "Nu folosesc %"];
const MAX_TRADES_OPTIONS = ["1–2", "3–5", "5–10", "Nelimitat"];

const TRACK_FIELDS = [
  { id: "Profit/Loss", label: "Profit / Loss", icon: "💰", required: true },
  { id: "Confluente", label: "Setup / Confluențe", icon: "✅" },
  { id: "Emotii", label: "Emoțiile mele", icon: "😌" },
  { id: "Disciplina", label: "Respectarea planului", icon: "📋" },
  { id: "Screenshot", label: "Screenshot chart", icon: "📸" },
  { id: "Risk%", label: "Risc % per trade", icon: "🎯" },
  { id: "LotSize", label: "Lot size", icon: "📦" },
  { id: "RR", label: "Risk/Reward ratio", icon: "⚖️" },
];

const PROBLEMS = [
  { id: "Overtrading", label: "Overtrading", icon: "🔁" },
  { id: "FOMO", label: "Intru din FOMO", icon: "😰" },
  { id: "SL", label: "Nu respect Stop Loss", icon: "🚫" },
  { id: "EarlyExit", label: "Ies prea devreme", icon: "🏃" },
  { id: "BadEntry", label: "Intrări slabe", icon: "🎯" },
  { id: "Revenge", label: "Revenge trading", icon: "😡" },
  { id: "NoJournal", label: "Nu îmi jurnalizez tradurile", icon: "📓" },
  { id: "Inconsistent", label: "Inconsistență în strategie", icon: "🎲" },
];

// ── HELPER COMPONENTS ─────────────────────────────────────────────────────

function ProgressBar({ step, total = 7 }) {
  return (
    <div className="ob-progress">
      <div className="ob-progress-info">
        <span>SETUP</span>
        <span>{step} / {total}</span>
      </div>
      <div className="ob-progress-bar">
        <div className="ob-progress-fill" style={{ width: `${(step / total) * 100}%` }} />
      </div>
      <div className="ob-steps-dots">
        {Array.from({ length: total }).map((_, i) => (
          <div key={i} className={`ob-dot ${i < step ? "done" : i === step - 1 ? "active" : ""}`} />
        ))}
      </div>
    </div>
  );
}

function StepHeader({ step, title, subtitle }) {
  return (
    <div className="ob-step-header">
      <div className="ob-step-label">PASUL {step} DIN 7</div>
      <h2 className="ob-step-title">{title}</h2>
      {subtitle && <p className="ob-step-subtitle">{subtitle}</p>}
    </div>
  );
}

function BigCard({ item, active, onClick }) {
  return (
    <button className={`ob-big-card ${active ? "active" : ""}`} onClick={onClick}>
      <div className="ob-big-card-icon">{item.icon}</div>
      <div className="ob-big-card-content">
        <div className="ob-big-card-label">{item.label}</div>
        {item.sub && <div className="ob-big-card-sub">{item.sub}</div>}
        {item.desc && <div className="ob-big-card-desc">{item.desc}</div>}
      </div>
      {active && <div className="ob-big-card-check">✓</div>}
    </button>
  );
}

function Chip({ label, active, onClick, required = false }) {
  return (
    <button
      className={`ob-chip ${active ? "active" : ""} ${required ? "required" : ""}`}
      onClick={onClick}
      disabled={required}
    >
      {active && "✓ "}{label}{required && " *"}
    </button>
  );
}

function NavButtons({ onBack, onNext, onSkip, nextLabel = "Continuă →", loading = false, canNext = true }) {
  return (
    <div className="ob-nav">
      {onBack && <button className="ob-back" onClick={onBack}>← Înapoi</button>}
      <div className="ob-nav-right">
        {onSkip && <button className="ob-skip" onClick={onSkip}>Sari peste</button>}
        <button className="primary ob-next" onClick={onNext} disabled={!canNext || loading}>
          {loading ? "Se salvează..." : nextLabel}
        </button>
      </div>
    </div>
  );
}

// ── MAIN COMPONENT ────────────────────────────────────────────────────────

export default function Onboarding({ onComplete }) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const [data, setData] = useState({
    markets: [],
    trading_pairs: [],
    timeframe_style: "",
    execution_model: "",
    has_strategy: null,
    strategy_type: "",
    risk_per_trade: "",
    max_trades_per_day: "",
    track_fields: ["Profit/Loss"],
    main_problems: [],
  });

  const toggle = (key, val) => {
    setData(d => ({
      ...d,
      [key]: d[key].includes(val) ? d[key].filter(x => x !== val) : [...d[key], val]
    }));
  };

  const set = (key, val) => setData(d => ({ ...d, [key]: val }));

  const next = () => { setError(""); setStep(s => s + 1); };
  const back = () => { setError(""); setStep(s => s - 1); };
  const skip = () => { setError(""); setStep(s => s + 1); };

  const suggestedPairs = [...new Set(data.markets.flatMap(m => PAIRS_BY_MARKET[m] || []))];

  const finish = async () => {
    setLoading(true);
    setError("");
    try {
      // Salvam profilul complet
      const profileData = {
        markets: data.markets,
        trading_pairs: data.trading_pairs,
        timeframe_style: data.timeframe_style || "",
        execution_model: data.execution_model || "",
        has_strategy: data.has_strategy === true,
        strategy_type: data.strategy_type || "",
        risk_per_trade: data.risk_per_trade || "",
        max_trades_per_day: data.max_trades_per_day || "",
        track_fields: data.track_fields,
        main_problems: data.main_problems,
        onboarding_done: true,
      };

      await api.completeOnboarding(profileData);

      // Cream strategia daca are
      if (data.has_strategy === true && data.strategy_type) {
        try {
          await api.createStrategy({
            name: `${data.strategy_type} — Principal`,
            framework: data.strategy_type,
            rules: {
              min_confluences: 2,
              min_rr: 2.0,
              max_trades_per_day: data.max_trades_per_day === "1–2" ? 2 :
                                  data.max_trades_per_day === "3–5" ? 5 :
                                  data.max_trades_per_day === "5–10" ? 10 : 99,
              max_loss_per_day: 3.0
            }
          });
        } catch (e) {
          // Nu blocam onboarding-ul daca strategia nu se salveaza
          console.log("Strategy create failed:", e);
        }
      }

      onComplete(profileData);
    } catch (e) {
      setError(e.message || "Eroare la salvare. Încearcă din nou.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="ob-page">
      <div className="ob-box">
        <div className="ob-logo">TRADEX</div>
        <ProgressBar step={step} />
        {error && <div className="ob-error">{error}</div>}

        {/* STEP 1 */}
        {step === 1 && (
          <div className="ob-step">
            <StepHeader step={1} title="Ce tranzacționezi?" subtitle="Poți alege mai multe. Îți vom sugera perechile potrivite." />
            <div className="ob-grid-2">
              {MARKETS.map(m => (
                <BigCard key={m.id} item={m} active={data.markets.includes(m.id)} onClick={() => toggle("markets", m.id)} />
              ))}
            </div>
            {data.markets.length > 0 && suggestedPairs.length > 0 && (
              <div className="ob-pairs-section">
                <div className="ob-pairs-label">Selectează perechile tale:</div>
                <div className="ob-chips-wrap">
                  {suggestedPairs.map(p => (
                    <Chip key={p} label={p} active={data.trading_pairs.includes(p)} onClick={() => toggle("trading_pairs", p)} />
                  ))}
                </div>
              </div>
            )}
            <NavButtons onSkip={skip} onNext={next} canNext={data.markets.length > 0} />
          </div>
        )}

        {/* STEP 2 */}
        {step === 2 && (
          <div className="ob-step">
            <StepHeader step={2} title="Pe ce timeframe tranzacționezi?" subtitle="Stilul tău de trading definește structura jurnalului." />
            <div className="ob-grid-1">
              {TIMEFRAMES.map(t => (
                <BigCard key={t.id} item={t} active={data.timeframe_style === t.id} onClick={() => set("timeframe_style", t.id)} />
              ))}
            </div>
            <NavButtons onBack={back} onSkip={skip} onNext={next} canNext={!!data.timeframe_style} />
          </div>
        )}

        {/* STEP 3 */}
        {step === 3 && (
          <div className="ob-step">
            <StepHeader step={3} title="Cum intri de obicei în trade?" subtitle="Modelul de execuție definește setup-urile tale implicite." />
            <div className="ob-grid-2">
              {EXECUTION_MODELS.map(e => (
                <BigCard key={e.id} item={e} active={data.execution_model === e.id} onClick={() => set("execution_model", e.id)} />
              ))}
            </div>
            <NavButtons onBack={back} onSkip={skip} onNext={next} canNext={!!data.execution_model} />
          </div>
        )}

        {/* STEP 4 */}
        {step === 4 && (
          <div className="ob-step">
            <StepHeader step={4} title="Folosești o strategie structurată?" subtitle="Nu e obligatoriu. Dacă nu ai, trecem mai departe." />

            <div className="ob-yesno">
              <button className={`ob-yn-btn ${data.has_strategy === true ? "active" : ""}`} onClick={() => set("has_strategy", true)}>
                ✅ Da, am o strategie
              </button>
              <button className={`ob-yn-btn ${data.has_strategy === false ? "active" : ""}`} onClick={() => { set("has_strategy", false); set("strategy_type", ""); }}>
                🤷 Nu încă
              </button>
            </div>

            {data.has_strategy === false && (
              <div className="ob-note">Poți adăuga o strategie oricând din secțiunea Strategies.</div>
            )}

            {data.has_strategy === true && (
              <div className="ob-grid-2" style={{ marginTop: 16 }}>
                {STRATEGIES.map(s => (
                  <BigCard key={s.id} item={s} active={data.strategy_type === s.id} onClick={() => set("strategy_type", s.id)} />
                ))}
              </div>
            )}

            <NavButtons
              onBack={back}
              onSkip={skip}
              onNext={next}
              canNext={data.has_strategy !== null && (data.has_strategy === false || !!data.strategy_type)}
            />
          </div>
        )}

        {/* STEP 5 */}
        {step === 5 && (
          <div className="ob-step">
            <StepHeader step={5} title="Care sunt regulile tale de risc?" subtitle="Ne ajută să îți oferim alerte și statistici relevante." />
            <div className="ob-risk-section">
              <div className="ob-risk-label">Risc per trade:</div>
              <div className="ob-chips-wrap">
                {RISK_OPTIONS.map(r => (
                  <Chip key={r} label={r} active={data.risk_per_trade === r} onClick={() => set("risk_per_trade", r)} />
                ))}
              </div>
            </div>
            <div className="ob-risk-section">
              <div className="ob-risk-label">Număr maxim de trade-uri pe zi:</div>
              <div className="ob-chips-wrap">
                {MAX_TRADES_OPTIONS.map(m => (
                  <Chip key={m} label={m} active={data.max_trades_per_day === m} onClick={() => set("max_trades_per_day", m)} />
                ))}
              </div>
            </div>
            <NavButtons onBack={back} onSkip={skip} onNext={next} canNext={true} />
          </div>
        )}

        {/* STEP 6 */}
        {step === 6 && (
          <div className="ob-step">
            <StepHeader step={6} title="Ce vrei să notezi la fiecare trade?" subtitle="Alege ce contează pentru tine. Profit/Loss este obligatoriu." />
            <div className="ob-track-grid">
              {TRACK_FIELDS.map(f => (
                <button
                  key={f.id}
                  className={`ob-track-btn ${data.track_fields.includes(f.id) ? "active" : ""} ${f.required ? "required" : ""}`}
                  onClick={() => !f.required && toggle("track_fields", f.id)}
                  disabled={f.required}
                >
                  <span className="ob-track-icon">{f.icon}</span>
                  <span className="ob-track-label">{f.label}</span>
                  {data.track_fields.includes(f.id) && <span className="ob-track-check">✓</span>}
                </button>
              ))}
            </div>
            <NavButtons onBack={back} onSkip={skip} onNext={next} canNext={true} />
          </div>
        )}

        {/* STEP 7 */}
        {step === 7 && (
          <div className="ob-step">
            <StepHeader step={7} title="Unde simți că pierzi cel mai mult?" subtitle="Alege 1–3 probleme principale. Vom urmări progresul." />
            <div className="ob-grid-2">
              {PROBLEMS.map(pr => (
                <button
                  key={pr.id}
                  className={`ob-problem-btn ${data.main_problems.includes(pr.id) ? "active" : ""}`}
                  onClick={() => toggle("main_problems", pr.id)}
                >
                  <span>{pr.icon}</span>
                  <span>{pr.label}</span>
                  {data.main_problems.includes(pr.id) && <span className="ob-check">✓</span>}
                </button>
              ))}
            </div>
            <NavButtons
              onBack={back}
              onNext={finish}
              nextLabel="🚀 Lansează Jurnalul"
              loading={loading}
              canNext={true}
            />
          </div>
        )}
      </div>
    </div>
  );
}
