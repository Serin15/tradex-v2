import { useEffect, useState } from "react";
import { api } from "../api";

const MARKETS = ["Forex", "Crypto", "Indici", "Stocks"];
const TIMEFRAME_STYLES = ["Scalping", "Intraday", "Swing"];
const EXECUTION_MODELS = [
  "Breakout",
  "Reversal",
  "Trend Continuation",
  "Range",
  "Supply & Demand",
  "Liquidity Grab",
  "Nu am un model clar",
];
const TRACK_FIELDS = [
  "Profit/Loss",
  "Confluente",
  "Emotii",
  "Disciplina",
  "Screenshot",
  "Risk%",
  "LotSize",
  "RR",
];
const PROBLEMS = [
  "Overtrading",
  "FOMO",
  "SL",
  "EarlyExit",
  "BadEntry",
  "Revenge",
  "NoJournal",
  "Inconsistent",
];
const COMMON_PAIRS = [
  "XAUUSD", "EURUSD", "GBPUSD", "USDJPY", "GBPJPY", "NASDAQ", "US30",
  "SP500", "BTCUSD", "ETHUSD", "AUDUSD", "USDCAD", "NZDUSD",
];

const baseFieldStyle = {
  display: "flex",
  flexDirection: "column",
  marginBottom: 20,
};

const baseLabelStyle = {
  fontFamily: "var(--font-mono)",
  fontSize: 11,
  color: "var(--text-muted)",
  letterSpacing: "0.1em",
  textTransform: "uppercase",
  marginBottom: 8,
};

const chipsStyle = {
  display: "flex",
  flexWrap: "wrap",
  gap: 8,
};

function Chip({ val, active, onClick, disabled = false }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      style={{
        padding: "6px 14px",
        fontFamily: "var(--font-mono)",
        fontSize: 11,
        textTransform: "none",
        letterSpacing: "0.05em",
        borderRadius: 20,
        borderColor: active ? "var(--accent)" : "var(--border)",
        color: active ? "var(--accent)" : "var(--text-secondary)",
        background: active ? "var(--accent-dim)" : "var(--bg-card)",
        opacity: disabled ? 0.7 : 1,
      }}
    >
      {val}
    </button>
  );
}

export default function Profile({ onUpdate }) {
  const [form, setForm] = useState({
    markets: [],
    trading_pairs: [],
    timeframe_style: "Intraday",
    execution_model: "",
    risk_per_trade: "",
    max_trades_per_day: "",
    track_fields: ["Profit/Loss"],
    main_problems: [],
    custom_pairs: "",
  });
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    api.getProfile().then((p) => {
      setForm({
        markets: p.markets || [],
        trading_pairs: p.trading_pairs || [],
        timeframe_style: p.timeframe_style || "Intraday",
        execution_model: p.execution_model || "",
        risk_per_trade: p.risk_per_trade || "",
        max_trades_per_day: p.max_trades_per_day || "",
        track_fields: p.track_fields?.length ? p.track_fields : ["Profit/Loss"],
        main_problems: p.main_problems || [],
        custom_pairs: "",
      });
    }).catch((e) => setError(e.message));
  }, []);

  const toggle = (key, val) => {
    setForm((f) => ({
      ...f,
      [key]: f[key].includes(val)
        ? f[key].filter((x) => x !== val)
        : [...f[key], val],
    }));
  };

  const save = async () => {
    setError("");
    setSuccess("");

    try {
      const customList = form.custom_pairs
        .split(",")
        .map((p) => p.trim().toUpperCase())
        .filter(Boolean);
      const allPairs = [...new Set([...form.trading_pairs, ...customList])];

      await api.updateProfile({
        markets: form.markets,
        trading_pairs: allPairs,
        timeframe_style: form.timeframe_style,
        execution_model: form.execution_model,
        risk_per_trade: form.risk_per_trade,
        max_trades_per_day: form.max_trades_per_day,
        track_fields: form.track_fields,
        main_problems: form.main_problems,
      });

      if (onUpdate) {
        await onUpdate();
      }

      setForm((f) => ({
        ...f,
        trading_pairs: allPairs,
        custom_pairs: "",
      }));
      setSuccess("Profile updated successfully.");
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div style={{ maxWidth: 720 }}>
      <div className="page-header" style={{ marginBottom: 32 }}>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: 11, color: "var(--accent)", letterSpacing: "0.2em", marginBottom: 6 }}>ACCOUNT</div>
        <h1 style={{ fontFamily: "var(--font-display)", fontSize: 28, fontWeight: 700, letterSpacing: "-0.02em" }}>Account Settings</h1>
      </div>

      {error && <div style={{ background: "var(--red-dim)", border: "1px solid #ff4b4b44", color: "var(--red)", fontFamily: "var(--font-mono)", fontSize: 12, padding: "10px 14px", borderRadius: 4, marginBottom: 16 }}>{error}</div>}
      {success && <div style={{ background: "var(--accent-dim)", border: "1px solid #e8b84b44", color: "var(--accent)", fontFamily: "var(--font-mono)", fontSize: 12, padding: "10px 14px", borderRadius: 4, marginBottom: 16 }}>{success}</div>}

      <div className="card">
        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Markets</label>
          <div style={chipsStyle}>
            {MARKETS.map((market) => (
              <Chip key={market} val={market} active={form.markets.includes(market)} onClick={() => toggle("markets", market)} />
            ))}
          </div>
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Timeframe Style</label>
          <div style={chipsStyle}>
            {TIMEFRAME_STYLES.map((style) => (
              <Chip key={style} val={style} active={form.timeframe_style === style} onClick={() => setForm({ ...form, timeframe_style: style })} />
            ))}
          </div>
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Execution Model</label>
          <div style={chipsStyle}>
            {EXECUTION_MODELS.map((model) => (
              <Chip key={model} val={model} active={form.execution_model === model} onClick={() => setForm({ ...form, execution_model: model })} />
            ))}
          </div>
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Trading Pairs</label>
          <div style={chipsStyle}>
            {COMMON_PAIRS.map((pair) => (
              <Chip key={pair} val={pair} active={form.trading_pairs.includes(pair)} onClick={() => toggle("trading_pairs", pair)} />
            ))}
          </div>
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Other Pairs (comma separated)</label>
          <input placeholder="e.g. EURJPY, SILVER" value={form.custom_pairs} onChange={(e) => setForm({ ...form, custom_pairs: e.target.value })} />
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Risk Per Trade</label>
          <input placeholder="e.g. 1%" value={form.risk_per_trade} onChange={(e) => setForm({ ...form, risk_per_trade: e.target.value })} />
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Max Trades Per Day</label>
          <input placeholder="e.g. 3-5" value={form.max_trades_per_day} onChange={(e) => setForm({ ...form, max_trades_per_day: e.target.value })} />
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Tracked Fields</label>
          <div style={chipsStyle}>
            {TRACK_FIELDS.map((field) => (
              <Chip
                key={field}
                val={field}
                active={form.track_fields.includes(field)}
                disabled={field === "Profit/Loss"}
                onClick={() => field !== "Profit/Loss" && toggle("track_fields", field)}
              />
            ))}
          </div>
        </div>

        <div style={baseFieldStyle}>
          <label style={baseLabelStyle}>Main Problems</label>
          <div style={chipsStyle}>
            {PROBLEMS.map((problem) => (
              <Chip key={problem} val={problem} active={form.main_problems.includes(problem)} onClick={() => toggle("main_problems", problem)} />
            ))}
          </div>
        </div>

        <button className="primary" style={{ width: "100%", padding: 12 }} onClick={save}>Save Profile</button>
      </div>
    </div>
  );
}
