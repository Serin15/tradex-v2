import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import "./TradingDays.css";

const DAY_TYPES = ["LIVE", "BACKTEST", "REPLAY"];
const SESSION_OPTIONS = ["London", "New York", "Asia", "London/NY Overlap"];
const BIAS_OPTIONS = ["Bullish", "Bearish", "Neutral"];
const LONDON_OPTIONS = ["High Asia", "Low Asia", "Both", "Nothing"];
const NY_DIRECTION_OPTIONS = ["Long", "Short", "Range"];

const EMPTY_FORM = {
  date: new Date().toISOString().slice(0, 10),
  strategy_id: "",
  day_type: "LIVE",
  market: "",
  instrument: "",
  session_focus: "",
  htf_bias: "",
  key_levels: [],
  london_taken: "",
  ny_expected_direction: "",
  main_scenario: "",
  invalid_scenario: "",
  allowed_setups: [],
  rules_for_day: "",
  daily_notes_pre: "",
  daily_notes_post: "",
  lesson_learned: "",
  discipline_score: 0,
  execution_score: 0,
  psychology_score: 0,
};

function ScoreField({ label, value, onChange }) {
  return (
    <div className="td-score-field">
      <label>{label}</label>
      <input
        type="range"
        min="0"
        max="10"
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      <span>{value}/10</span>
    </div>
  );
}

function toggleInList(list, value) {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export default function TradingDays() {
  const [days, setDays] = useState([]);
  const [strategies, setStrategies] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // FIX BUG #1: folosim ref pentru selectedId in loc sa il punem in deps
  // Asta previne loop-ul infinit: load → setSelectedId → load → ...
  const selectedIdRef = useRef(selectedId);
  useEffect(() => {
    selectedIdRef.current = selectedId;
  }, [selectedId]);

  // FIX BUG #1: load nu mai depinde de selectedId — deps array gol
  const load = useCallback(async (keepSelectedId) => {
    setLoading(true);
    try {
      const [dayItems, strategyItems] = await Promise.all([
        api.getTradingDays(),
        api.getStrategies(),
      ]);
      setDays(dayItems);
      setStrategies(strategyItems);

      // keepSelectedId explicit > selectedId curent > primul din lista
      const nextId = keepSelectedId !== undefined
        ? keepSelectedId
        : (selectedIdRef.current || dayItems[0]?.id || null);

      setSelectedId(nextId);

      if (nextId) {
        const detail = await api.getTradingDay(nextId);
        setSelectedDay(detail);
        setForm({
          ...EMPTY_FORM,
          ...detail,
          strategy_id: detail.strategy_id || "",
        });
      } else {
        setSelectedDay(null);
        setForm({
          ...EMPTY_FORM,
          strategy_id: strategyItems[0]?.id || "",
        });
      }
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setLoading(false);
    }
  }, []); // FIX: deps array gol — load e stabil, nu se recreaza

  // FIX BUG #6: useEffect cu load stabil — ruleaza O SINGURA DATA la mount
  useEffect(() => {
    load(null);
  }, [load]);

  const selectedStrategy = useMemo(
    () => strategies.find((strategy) => strategy.id === Number(form.strategy_id)) || null,
    [strategies, form.strategy_id]
  );

  const changeField = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }));
  };

  const selectDay = async (id) => {
    setSelectedId(id);
    setError("");
    setSuccess("");
    try {
      const detail = await api.getTradingDay(id);
      setSelectedDay(detail);
      setForm({
        ...EMPTY_FORM,
        ...detail,
        strategy_id: detail.strategy_id || "",
      });
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const startCreate = () => {
    setSelectedId(null);
    setSelectedDay(null);
    setForm({
      ...EMPTY_FORM,
      strategy_id: strategies[0]?.id || "",
      market: selectedDay?.market || "",
      instrument: selectedDay?.instrument || "",
      session_focus: selectedDay?.session_focus || "",
    });
    setError("");
    setSuccess("");
  };

  const saveDay = async () => {
    if (!form.date) {
      setError("Selecteaza data zilei de trading.");
      return;
    }

    setSaving(true);
    setError("");
    setSuccess("");
    try {
      const payload = {
        ...form,
        strategy_id: form.strategy_id ? Number(form.strategy_id) : null,
      };

      const saved = selectedId
        ? await api.updateTradingDay(selectedId, payload)
        : await api.createTradingDay(payload);

      await load(saved.id);
      setSuccess(selectedId ? "Ziua de trading a fost actualizata." : "Ziua de trading a fost creata.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setSaving(false);
    }
  };

  const deleteDay = async () => {
    if (!selectedId) return;
    const confirmed = window.confirm(
      "Stergi aceasta zi de trading? Trade-urile raman in istoric, dar nu vor mai fi legate de zi."
    );
    if (!confirmed) return;

    try {
      await api.deleteTradingDay(selectedId);
      await load(null);
      setSuccess("Ziua de trading a fost stearsa.");
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const setupOptions = selectedStrategy?.entry_types || [];
  const keyLevelOptions = selectedStrategy?.key_levels || [];
  const trades = selectedDay?.trades || [];

  if (loading && !days.length && !selectedDay) {
    return <div className="trade-history-loading">Se incarca zilele de trading...</div>;
  }

  return (
    <div className="td-page">
      <div className="td-header">
        <div className="td-eyebrow">JOURNAL</div>
        <h1>Trading Journal</h1>
        <p>
          Jurnalul complet al zilei: context, plan, executie si review.
        </p>
      </div>

      <div className="td-layout">
        <aside className="td-sidebar-card">
          <button className="td-primary-btn" type="button" onClick={startCreate}>
            + Open Trading Day
          </button>
          <div className="td-day-list">
            {days.map((day) => (
              <button
                key={day.id}
                className={`td-day-item ${selectedId === day.id ? "active" : ""}`}
                type="button"
                onClick={() => selectDay(day.id)}
              >
                <div className="td-day-top">
                  <strong>{day.instrument || day.market || "Trading Day"}</strong>
                  {/* FIX BUG #3: caractere mojibake inlocuite cu text curat */}
                  <span>{day.total_r > 0 ? `+${day.total_r}` : day.total_r}R</span>
                </div>
                <div className="td-day-meta">
                  {day.date} &middot; {day.day_type}
                </div>
                <div className="td-day-submeta">
                  {day.strategy_name || "Fara strategie"} &middot; {day.trade_count} trade-uri
                </div>
              </button>
            ))}
            {!days.length ? (
              <div className="td-empty-list">
                Nu ai zile create inca. Deschide prima zi si construieste flow-ul complet.
              </div>
            ) : null}
          </div>
        </aside>

        <section className="td-editor-card">
          {error ? <div className="td-alert td-alert-error">{error}</div> : null}
          {success ? <div className="td-alert td-alert-success">{success}</div> : null}

          <div className="td-editor-header">
            <div>
              <div className="td-editor-kicker">{selectedId ? "EDIT DAY" : "NEW DAY"}</div>
              <h2>{form.date || "Trading Day"}</h2>
            </div>
            {selectedId ? (
              <div className="td-editor-metrics">
                <span>{selectedDay?.trade_count || 0} trade-uri</span>
                <span>
                  {selectedDay?.total_r > 0
                    ? `+${selectedDay.total_r}`
                    : selectedDay?.total_r || 0}R
                </span>
              </div>
            ) : null}
          </div>

          <div className="td-section-grid">
            {/* CONTEXT */}
            <div className="td-section">
              <h3>Context</h3>
              <div className="td-form-grid td-form-grid-3">
                <label>
                  Data
                  <input
                    type="date"
                    value={form.date}
                    onChange={(event) => changeField("date", event.target.value)}
                  />
                </label>
                <label>
                  Tip zi
                  <select
                    value={form.day_type}
                    onChange={(event) => changeField("day_type", event.target.value)}
                  >
                    {DAY_TYPES.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Strategie
                  <select
                    value={form.strategy_id}
                    onChange={(event) => changeField("strategy_id", event.target.value)}
                  >
                    <option value="">Fara strategie</option>
                    {strategies.map((strategy) => (
                      <option key={strategy.id} value={strategy.id}>{strategy.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="td-form-grid td-form-grid-4">
                <label>
                  Market
                  <input
                    value={form.market}
                    onChange={(event) => changeField("market", event.target.value)}
                    placeholder="Forex / Indices / Crypto"
                  />
                </label>
                <label>
                  Instrument
                  <input
                    value={form.instrument}
                    onChange={(event) => changeField("instrument", event.target.value.toUpperCase())}
                    placeholder="EURUSD / NAS100"
                  />
                </label>
                <label>
                  Session focus
                  <select
                    value={form.session_focus}
                    onChange={(event) => changeField("session_focus", event.target.value)}
                  >
                    <option value="">Selecteaza</option>
                    {SESSION_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label>
                  HTF Bias
                  <select
                    value={form.htf_bias}
                    onChange={(event) => changeField("htf_bias", event.target.value)}
                  >
                    <option value="">Selecteaza</option>
                    {BIAS_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="td-form-grid td-form-grid-2">
                <label>
                  Ce a luat London
                  <select
                    value={form.london_taken}
                    onChange={(event) => changeField("london_taken", event.target.value)}
                  >
                    <option value="">Selecteaza</option>
                    {LONDON_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
                <label>
                  NY expected direction
                  <select
                    value={form.ny_expected_direction}
                    onChange={(event) => changeField("ny_expected_direction", event.target.value)}
                  >
                    <option value="">Selecteaza</option>
                    {NY_DIRECTION_OPTIONS.map((option) => (
                      <option key={option} value={option}>{option}</option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            {/* PLAN */}
            <div className="td-section">
              <h3>Plan</h3>
              {keyLevelOptions.length ? (
                <div className="td-chip-block">
                  <span className="td-chip-label">Key levels</span>
                  <div className="td-chip-wrap">
                    {keyLevelOptions.map((level) => (
                      <button
                        key={level}
                        type="button"
                        className={`td-chip ${form.key_levels.includes(level) ? "active" : ""}`}
                        onClick={() => changeField("key_levels", toggleInList(form.key_levels, level))}
                      >
                        {level}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              {setupOptions.length ? (
                <div className="td-chip-block">
                  <span className="td-chip-label">Allowed setups</span>
                  <div className="td-chip-wrap">
                    {setupOptions.map((setup) => (
                      <button
                        key={setup}
                        type="button"
                        className={`td-chip td-chip-teal ${form.allowed_setups.includes(setup) ? "active" : ""}`}
                        onClick={() => changeField("allowed_setups", toggleInList(form.allowed_setups, setup))}
                      >
                        {setup}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

              <label>
                Main scenario
                <textarea
                  rows="3"
                  value={form.main_scenario}
                  onChange={(event) => changeField("main_scenario", event.target.value)}
                  placeholder="Care este scenariul principal al zilei?"
                />
              </label>
              <label>
                Invalid scenario
                <textarea
                  rows="3"
                  value={form.invalid_scenario}
                  onChange={(event) => changeField("invalid_scenario", event.target.value)}
                  placeholder="Ce invalideaza biasul sau planul?"
                />
              </label>
              <label>
                Rules for the day
                <textarea
                  rows="3"
                  value={form.rules_for_day}
                  onChange={(event) => changeField("rules_for_day", event.target.value)}
                  placeholder="Max 2 trade-uri, doar A+ setups, fara revenge etc."
                />
              </label>
              <label>
                Pre-market notes
                <textarea
                  rows="4"
                  value={form.daily_notes_pre}
                  onChange={(event) => changeField("daily_notes_pre", event.target.value)}
                  placeholder="Context, plan, observatii pentru deschiderea zilei."
                />
              </label>
            </div>

            {/* REVIEW */}
            <div className="td-section">
              <h3>Review</h3>
              <div className="td-score-grid">
                <ScoreField
                  label="Discipline"
                  value={form.discipline_score}
                  onChange={(value) => changeField("discipline_score", value)}
                />
                <ScoreField
                  label="Execution"
                  value={form.execution_score}
                  onChange={(value) => changeField("execution_score", value)}
                />
                <ScoreField
                  label="Psychology"
                  value={form.psychology_score}
                  onChange={(value) => changeField("psychology_score", value)}
                />
              </div>

              <label>
                Post-market notes
                <textarea
                  rows="4"
                  value={form.daily_notes_post}
                  onChange={(event) => changeField("daily_notes_post", event.target.value)}
                  placeholder="Cum s-a desfasurat ziua si unde ai respectat / incalcat planul?"
                />
              </label>
              <label>
                Lesson learned
                <textarea
                  rows="3"
                  value={form.lesson_learned}
                  onChange={(event) => changeField("lesson_learned", event.target.value)}
                  placeholder="Care este lectia clara pe care vrei sa o duci in ziua urmatoare?"
                />
              </label>
            </div>
          </div>

          <div className="td-actions">
            <button
              className="td-primary-btn"
              type="button"
              onClick={saveDay}
              disabled={saving}
            >
              {saving ? "Se salveaza..." : selectedId ? "Salveaza ziua" : "Creeaza ziua"}
            </button>
            {selectedId ? (
              <button className="td-secondary-btn" type="button" onClick={deleteDay}>
                Sterge ziua
              </button>
            ) : null}
          </div>

          {/* TRADES */}
          <div className="td-section td-trades-section">
            <div className="td-trades-header">
              <h3>Trades in this day</h3>
              <span>
                Trade-urile legate de aceasta zi apar mai jos automat.
              </span>
            </div>
            <div className="td-trades-list">
              {trades.map((trade) => (
                <div key={trade.id} className="td-trade-card">
                  <div className="td-trade-top">
                    <strong>{trade.pair}</strong>
                    <span>{trade.result_r > 0 ? `+${trade.result_r}` : trade.result_r}R</span>
                  </div>
                  {/* FIX BUG #3: inlocuit caractere corupte cu &middot; */}
                  <div className="td-trade-meta">
                    {trade.direction} &middot; {trade.session} &middot; {trade.entry_type || "No entry type"}
                  </div>
                  <div className="td-trade-tags">
                    {(trade.confluences_hit || []).slice(0, 4).map((item) => (
                      <span key={item}>{item}</span>
                    ))}
                  </div>
                </div>
              ))}
              {!trades.length ? (
                <div className="td-empty-trades">
                  Nu exista trade-uri legate de aceasta zi inca.
                </div>
              ) : null}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
