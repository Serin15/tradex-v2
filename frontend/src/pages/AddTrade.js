import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import "./AddTrade.css";

const SESSIONS = ["London", "New York", "Asia", "London/NY Overlap"];
const EMOTIONS = ["Calm", "Confident", "Focused", "Nervous", "FOMO", "Hesitant"];
const FOLLOW_OPTIONS = [
  { id: "Da", label: "Da, am respectat planul" },
  { id: "Partial", label: "Partial" },
  { id: "Nu", label: "Nu" },
];
const RESULT_PRESETS = [-2, -1, -0.5, 0, 1, 2, 3];

const BASE_FORM = {
  strategy_id: "",
  trading_day_id: "",
  pair: "",
  custom_pair: "",
  session: "",
  direction: "Long",
  result_r: "",
  notes: "",
  confluences_hit: [],
  entry_type: "",
  behavior_tags_hit: [],
  session_checks_hit: [],
  key_levels_hit: [],
  bias_confirmation: "",
  emotion: "",
  followed_plan: "",
  risk_percent: "",
  lot_size: "",
  rr_value: "",
  screenshot: "",
};

function ToggleTag({ label, active, onClick, color }) {
  return (
    <button
      className={`tag-toggle ${active ? "active" : ""} ${color ? `tag-${color}` : ""}`}
      onClick={onClick}
      type="button"
    >
      {active ? <span>OK </span> : null}
      {label}
    </button>
  );
}

function SectionTitle({ children }) {
  return <div className="trade-section-label">{children}</div>;
}

function getPairValue(form) {
  if (form.pair === "OTHER") {
    return form.custom_pair.trim().toUpperCase();
  }
  return form.pair;
}

export default function AddTrade() {
  const [strategies, setStrategies] = useState([]);
  const [tradingDays, setTradingDays] = useState([]);
  const [profile, setProfile] = useState(null);
  const [selectedStrategy, setSelectedStrategy] = useState(null);
  const [form, setForm] = useState(BASE_FORM);
  const [success, setSuccess] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    api.getStrategies().then((items) => {
      setStrategies(items);
      if (items.length) {
        setForm((current) => ({ ...current, strategy_id: items[0].id }));
        setSelectedStrategy(items[0]);
      }
    }).catch(() => {
      setStrategies([]);
      setSelectedStrategy(null);
    });

    api.getTradingDays().then((items) => {
      setTradingDays(items);
      if (items.length) {
        setForm((current) => ({ ...current, trading_day_id: items[0].id }));
      }
    }).catch(() => {
      setTradingDays([]);
    });

    api.getProfile().then(setProfile).catch(() => setProfile(null));
  }, []);

  const trackFields = profile?.track_fields || [];
  const rules = selectedStrategy?.rules || {};
  const pairs = profile?.trading_pairs || [];
  const confluencesList = selectedStrategy?.confluences_list || [];
  const entryTypes = selectedStrategy?.entry_types || [];
  const behaviorTags = selectedStrategy?.behavior_tags || [];
  const sessionChecks = selectedStrategy?.session_checks || [];
  const keyLevels = selectedStrategy?.key_levels || [];
  const biasTimeframes = selectedStrategy?.bias_timeframes || [];

  const resultValue = parseFloat(form.result_r || 0);
  const rrValue = form.rr_value === "" ? null : parseFloat(form.rr_value);
  const confCount = form.confluences_hit.length;
  const minConf = rules.min_confluences || 0;
  const requiresEmotion = trackFields.includes("Emotii");
  const requiresDiscipline = trackFields.includes("Disciplina");
  const requiresRisk = trackFields.includes("Risk%");
  const requiresLotSize = trackFields.includes("LotSize");
  const requiresRR = trackFields.includes("RR");
  const effectivePair = getPairValue(form);

  const qualityChecks = useMemo(() => {
    const checks = [];
    if (minConf > 0) {
      checks.push({ label: `Minim ${minConf} confluente`, passed: confCount >= minConf });
    }
    if (rules.min_rr && requiresRR) {
      checks.push({
        label: `Minim ${rules.min_rr} R:R`,
        passed: rrValue !== null && !Number.isNaN(rrValue) && rrValue >= rules.min_rr,
      });
    }
    if (sessionChecks.length > 0) {
      checks.push({ label: "Context de sesiune bifat", passed: form.session_checks_hit.length > 0 });
    }
    if (keyLevels.length > 0) {
      checks.push({ label: "Nivel cheie identificat", passed: form.key_levels_hit.length > 0 });
    }
    return checks;
  }, [confCount, form.key_levels_hit.length, form.session_checks_hit.length, keyLevels.length, minConf, requiresRR, rrValue, rules.min_rr, sessionChecks.length]);

  const readinessScore = qualityChecks.length
    ? Math.round((qualityChecks.filter((item) => item.passed).length / qualityChecks.length) * 100)
    : 100;

  const updateField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const toggleList = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  };

  const selectStrategy = (id) => {
    const parsedId = parseInt(id, 10);
    const strategy = strategies.find((item) => item.id === parsedId) || null;
    setSelectedStrategy(strategy);
    setForm((current) => ({
      ...BASE_FORM,
      strategy_id: parsedId,
      trading_day_id: current.trading_day_id,
      pair: current.pair,
      session: current.session,
      direction: current.direction,
    }));
    setSuccess("");
    setError("");
  };

  const validate = () => {
    if (!form.strategy_id) return "Selecteaza strategia.";
    if (!effectivePair) return "Selecteaza perechea tranzactionata.";
    if (!form.session) return "Selecteaza sesiunea.";
    if (form.result_r === "" || Number.isNaN(resultValue)) return "Introdu rezultatul in R.";
    if (requiresEmotion && !form.emotion) return "Completeaza emotia dominanta a trade-ului.";
    if (requiresDiscipline && !form.followed_plan) return "Completeaza daca ai respectat planul.";
    if (requiresRisk && form.risk_percent === "") return "Completeaza riscul per trade.";
    if (requiresLotSize && !form.lot_size.trim()) return "Completeaza lot size.";
    if (requiresRR && (form.rr_value === "" || Number.isNaN(rrValue))) return "Completeaza R:R-ul trade-ului.";
    return "";
  };

  const resetAfterSubmit = () => {
    setForm((current) => ({
      ...BASE_FORM,
      strategy_id: current.strategy_id,
      trading_day_id: current.trading_day_id,
      pair: current.pair,
      session: current.session,
      direction: current.direction,
    }));
  };

  const submit = async () => {
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      setSuccess("");
      return;
    }

    setError("");
    setSuccess("");
    setLoading(true);
    try {
      await api.createTrade({
        ...form,
        trading_day_id: form.trading_day_id ? Number(form.trading_day_id) : null,
        pair: effectivePair,
        result_r: resultValue,
        risk_percent: form.risk_percent === "" ? null : parseFloat(form.risk_percent),
        rr_value: form.rr_value === "" ? null : parseFloat(form.rr_value),
      });
      setSuccess("Trade logat cu succes. Statistica se actualizeaza automat.");
      resetAfterSubmit();
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="add-trade-page">
      <div className="page-header">
        <div className="page-header-dot">NEW TRADE</div>
        <h1>Log New Trade</h1>
      </div>

      <div className="trade-form-card">
        {error ? <div className="form-error">{error}</div> : null}
        {success ? <div className="form-success">{success}</div> : null}

        <SectionTitle>Strategie</SectionTitle>
        <div className="form-row single">
          <div className="form-field">
            <label>Strategia activa</label>
            <select value={form.strategy_id} onChange={(e) => selectStrategy(e.target.value)}>
              {strategies.map((strategy) => (
                <option key={strategy.id} value={strategy.id}>
                  {strategy.name} ({strategy.framework})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="form-row single">
          <div className="form-field">
            <label>Trading Day</label>
            <select value={form.trading_day_id} onChange={(e) => updateField("trading_day_id", e.target.value)}>
              <option value="">Trade fara zi asociata</option>
              {tradingDays.map((day) => (
                <option key={day.id} value={day.id}>
                  {day.date} · {day.instrument || day.market || "Trading Day"} · {day.strategy_name || "No strategy"}
                </option>
              ))}
            </select>
            <div className="field-hint">Leaga trade-ul de o zi ca sa pastrezi contextul complet al executiei.</div>
          </div>
        </div>

        {selectedStrategy ? (
          <div className="strategy-summary">
            <div className="strategy-summary-title">{selectedStrategy.framework}</div>
            <div className="strategy-summary-rules">
              <span>Min confluente: <b>{rules.min_confluences || 0}</b></span>
              <span>Min R:R: <b>{rules.min_rr || 0}</b></span>
              <span>Max trades/zi: <b>{rules.max_trades_per_day || "-"}</b></span>
              <span>Max loss/zi: <b>{rules.max_loss_per_day || 0}R</b></span>
            </div>
          </div>
        ) : null}

        <SectionTitle>Detalii Trade</SectionTitle>
        <div className="form-row">
          <div className="form-field">
            <label>Pereche</label>
            <select value={form.pair} onChange={(e) => updateField("pair", e.target.value)}>
              <option value="">Selecteaza perechea</option>
              {pairs.map((pair) => (
                <option key={pair} value={pair}>{pair}</option>
              ))}
              <option value="OTHER">Alta pereche</option>
            </select>
          </div>
          <div className="form-field">
            <label>Sesiune</label>
            <select value={form.session} onChange={(e) => updateField("session", e.target.value)}>
              <option value="">Selecteaza sesiunea</option>
              {SESSIONS.map((session) => (
                <option key={session} value={session}>{session}</option>
              ))}
            </select>
          </div>
        </div>

        {form.pair === "OTHER" ? (
          <div className="form-row single">
            <div className="form-field">
              <label>Scrie perechea manual</label>
              <input
                value={form.custom_pair}
                onChange={(e) => updateField("custom_pair", e.target.value.toUpperCase())}
                placeholder="ex: XAUUSD"
              />
            </div>
          </div>
        ) : null}

        <div className="form-row">
          <div className="form-field">
            <label>Directie</label>
            <div className="outcome-toggle">
              {["Long", "Short"].map((direction) => (
                <button
                  key={direction}
                  type="button"
                  className={`outcome-btn ${form.direction === direction ? "selected" : ""}`}
                  onClick={() => updateField("direction", direction)}
                >
                  {direction}
                </button>
              ))}
            </div>
          </div>
          <div className="form-field">
            <label>Rezultat (R)</label>
            <input
              type="number"
              step="0.25"
              value={form.result_r}
              onChange={(e) => updateField("result_r", e.target.value)}
              placeholder="ex: 1.5"
            />
          </div>
        </div>

        <div className="preset-row">
          {RESULT_PRESETS.map((value) => (
            <button
              key={value}
              type="button"
              className={`preset-pill ${String(form.result_r) === String(value) ? "active" : ""}`}
              onClick={() => updateField("result_r", String(value))}
            >
              {value > 0 ? `+${value}R` : `${value}R`}
            </button>
          ))}
        </div>

        {form.result_r !== "" ? (
          <div className={`result-indicator ${resultValue >= 0 ? "win" : "loss"}`}>
            {resultValue >= 0 ? `Win / BE: ${resultValue > 0 ? "+" : ""}${resultValue}R` : `Loss: ${resultValue}R`}
          </div>
        ) : null}

        {biasTimeframes.length > 0 ? (
          <>
            <SectionTitle>Bias si Context</SectionTitle>
            <div className="form-row single">
              <div className="form-field">
                <label>Bias confirmat</label>
                <input
                  type="text"
                  placeholder={`ex: ${biasTimeframes.slice(0, 3).join(" / ")} bullish`}
                  value={form.bias_confirmation}
                  onChange={(e) => updateField("bias_confirmation", e.target.value)}
                />
                <div className="field-hint">Timeframe-urile strategiei: {biasTimeframes.join(", ")}</div>
              </div>
            </div>
          </>
        ) : null}

        {keyLevels.length > 0 ? (
          <div className="form-field">
            <label>Niveluri cheie atinse ({form.key_levels_hit.length})</label>
            <div className="conf-grid">
              {keyLevels.map((level) => (
                <ToggleTag
                  key={level}
                  label={level}
                  active={form.key_levels_hit.includes(level)}
                  onClick={() => toggleList("key_levels_hit", level)}
                />
              ))}
            </div>
          </div>
        ) : null}

        {sessionChecks.length > 0 ? (
          <div className="form-field">
            <label>Verificari de sesiune ({form.session_checks_hit.length})</label>
            <div className="conf-grid">
              {sessionChecks.map((check) => (
                <ToggleTag
                  key={check}
                  label={check}
                  active={form.session_checks_hit.includes(check)}
                  onClick={() => toggleList("session_checks_hit", check)}
                  color="blue"
                />
              ))}
            </div>
          </div>
        ) : null}

        {confluencesList.length > 0 ? (
          <>
            <SectionTitle>Confluente</SectionTitle>
            <div className="form-field">
              <label>
                Confluente prezente ({confCount}/{confluencesList.length})
                {confCount < minConf ? <span className="label-warn"> - mai ai nevoie de {minConf - confCount}</span> : null}
              </label>
              <div className="conf-grid">
                {confluencesList.map((confluence) => (
                  <ToggleTag
                    key={confluence}
                    label={confluence}
                    active={form.confluences_hit.includes(confluence)}
                    onClick={() => toggleList("confluences_hit", confluence)}
                    color="teal"
                  />
                ))}
              </div>
              {confCount > 0 && confCount < minConf ? (
                <div className="conf-warning">Strategia cere minim {minConf} confluente. Momentan ai bifat {confCount}.</div>
              ) : null}
              {confCount >= minConf && confCount > 0 ? (
                <div className="conf-ok">Setup-ul trece pragul minim de confluente.</div>
              ) : null}
            </div>
          </>
        ) : null}

        {entryTypes.length > 0 ? (
          <div className="form-field">
            <label>Tip entry</label>
            <div className="conf-grid">
              {entryTypes.map((entryType) => (
                <ToggleTag
                  key={entryType}
                  label={entryType}
                  active={form.entry_type === entryType}
                  onClick={() => updateField("entry_type", form.entry_type === entryType ? "" : entryType)}
                />
              ))}
            </div>
          </div>
        ) : null}

        {behaviorTags.length > 0 ? (
          <div className="form-field">
            <label>Taguri comportamentale ({form.behavior_tags_hit.length})</label>
            <div className="conf-grid">
              {behaviorTags.map((tag) => (
                <ToggleTag
                  key={tag}
                  label={tag}
                  active={form.behavior_tags_hit.includes(tag)}
                  onClick={() => toggleList("behavior_tags_hit", tag)}
                  color="warn"
                />
              ))}
            </div>
          </div>
        ) : null}

        <SectionTitle>Jurnalizare</SectionTitle>
        <div className="form-row">
          {requiresEmotion ? (
            <div className="form-field">
              <label>Emotie</label>
              <select value={form.emotion} onChange={(e) => updateField("emotion", e.target.value)}>
                <option value="">Selecteaza emotia</option>
                {EMOTIONS.map((emotion) => (
                  <option key={emotion} value={emotion}>{emotion}</option>
                ))}
              </select>
            </div>
          ) : null}
          {requiresDiscipline ? (
            <div className="form-field">
              <label>Respectarea planului</label>
              <select value={form.followed_plan} onChange={(e) => updateField("followed_plan", e.target.value)}>
                <option value="">Selecteaza</option>
                {FOLLOW_OPTIONS.map((option) => (
                  <option key={option.id} value={option.id}>{option.label}</option>
                ))}
              </select>
            </div>
          ) : null}
        </div>

        <div className="form-row triple">
          {requiresRisk ? (
            <div className="form-field">
              <label>Risc % per trade</label>
              <input
                type="number"
                step="0.1"
                value={form.risk_percent}
                onChange={(e) => updateField("risk_percent", e.target.value)}
                placeholder="ex: 1"
              />
            </div>
          ) : null}
          {requiresLotSize ? (
            <div className="form-field">
              <label>Lot size</label>
              <input
                type="text"
                value={form.lot_size}
                onChange={(e) => updateField("lot_size", e.target.value)}
                placeholder="ex: 0.50"
              />
            </div>
          ) : null}
          {requiresRR ? (
            <div className="form-field">
              <label>R:R</label>
              <input
                type="number"
                step="0.25"
                value={form.rr_value}
                onChange={(e) => updateField("rr_value", e.target.value)}
                placeholder="ex: 2.5"
              />
            </div>
          ) : null}
        </div>

        {trackFields.includes("Screenshot") ? (
          <div className="form-row single">
            <div className="form-field">
              <label>Screenshot / link chart</label>
              <input
                type="text"
                value={form.screenshot}
                onChange={(e) => updateField("screenshot", e.target.value)}
                placeholder="link, nume fisier sau referinta chart"
              />
            </div>
          </div>
        ) : null}

        <div className="form-row single">
          <div className="form-field">
            <label>Note</label>
            <textarea
              rows={4}
              placeholder="Ce ai vazut, ce a mers bine, ce ai face diferit?"
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
            />
          </div>
        </div>

        <SectionTitle>Calitate Setup</SectionTitle>
        <div className="setup-score-card">
          <div className="setup-score-header">
            <span>Readiness score</span>
            <b>{readinessScore}%</b>
          </div>
          <div className="setup-checks">
            {qualityChecks.map((check) => (
              <div key={check.label} className={`setup-check ${check.passed ? "passed" : "missing"}`}>
                {check.passed ? "OK" : "WAIT"} {check.label}
              </div>
            ))}
            {!qualityChecks.length ? <div className="setup-check passed">OK Formularul are toate datele de baza.</div> : null}
          </div>
        </div>

        <div className="trade-form-actions">
          <button className="primary trade-submit-btn" onClick={submit} disabled={loading || !strategies.length}>
            {loading ? "Se salveaza..." : "Salveaza trade-ul"}
          </button>
        </div>
      </div>
    </div>
  );
}
