import { useEffect, useMemo, useState } from "react";
import { api } from "../api";
import "./TradeHistory.css";

const RESULT_FILTERS = [
  { value: "all", label: "Toate" },
  { value: "win", label: "WIN" },
  { value: "loss", label: "LOSS" },
  { value: "be", label: "BE" },
];

function formatDate(value) {
  return new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "2-digit" });
}

function matchesResult(result, filter) {
  if (filter === "all") return true;
  if (filter === "win") return result > 0;
  if (filter === "loss") return result < 0;
  return result === 0;
}

export default function TradeHistory() {
  const [trades, setTrades] = useState([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [strategyFilter, setStrategyFilter] = useState("all");
  const [sessionFilter, setSessionFilter] = useState("all");
  const [resultFilter, setResultFilter] = useState("all");
  const [selectedTradeId, setSelectedTradeId] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState(null);

  const load = () => api.getTrades().then(setTrades).catch(() => setTrades([])).finally(() => setLoading(false));

  useEffect(() => {
    load();
  }, []);

  const filteredTrades = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();
    return trades.filter((trade) => {
      const strategyName = trade.strategy_snapshot?.strategy_name || "";
      const haystack = [
        trade.pair,
        trade.session,
        trade.direction,
        trade.entry_type,
        trade.emotion,
        strategyName,
        ...(trade.confluences_hit || []),
        ...(trade.behavior_tags_hit || []),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      const matchesQuery = !normalizedQuery || haystack.includes(normalizedQuery);
      const matchesStrategy = strategyFilter === "all" || strategyName === strategyFilter;
      const matchesSession = sessionFilter === "all" || trade.session === sessionFilter;
      const matchesOutcome = matchesResult(trade.result_r, resultFilter);

      return matchesQuery && matchesStrategy && matchesSession && matchesOutcome;
    });
  }, [query, resultFilter, sessionFilter, strategyFilter, trades]);

  useEffect(() => {
    if (!filteredTrades.length) {
      setSelectedTradeId(null);
      return;
    }

    const stillExists = filteredTrades.some((trade) => trade.id === selectedTradeId);
    if (!stillExists) {
      setSelectedTradeId(filteredTrades[0].id);
    }
  }, [filteredTrades, selectedTradeId]);

  const selectedTrade = filteredTrades.find((trade) => trade.id === selectedTradeId) || null;

  useEffect(() => {
    if (!selectedTrade || isEditing) return;
    setEditForm(null);
  }, [isEditing, selectedTrade]);

  const strategyOptions = Array.from(new Set(trades.map((trade) => trade.strategy_snapshot?.strategy_name).filter(Boolean)));
  const sessionOptions = Array.from(new Set(trades.map((trade) => trade.session).filter(Boolean)));

  const summary = useMemo(() => {
    const totalR = filteredTrades.reduce((sum, trade) => sum + trade.result_r, 0);
    const wins = filteredTrades.filter((trade) => trade.result_r > 0).length;
    const losses = filteredTrades.filter((trade) => trade.result_r < 0).length;
    return {
      total: filteredTrades.length,
      totalR: totalR.toFixed(2),
      wins,
      losses,
    };
  }, [filteredTrades]);

  const del = async (id) => {
    if (!window.confirm("Delete this trade?")) return;
    await api.deleteTrade(id);
    load();
  };

  const startEdit = () => {
    if (!selectedTrade) return;
    setEditForm({
      strategy_id: selectedTrade.strategy_snapshot?.strategy_id,
      trading_day_id: selectedTrade.trading_day_id || "",
      pair: selectedTrade.pair,
      session: selectedTrade.session || "",
      direction: selectedTrade.direction || "Long",
      result_r: selectedTrade.result_r,
      entry_type: selectedTrade.entry_type || "",
      emotion: selectedTrade.emotion || "",
      followed_plan: selectedTrade.followed_plan || "",
      risk_percent: selectedTrade.risk_percent ?? "",
      rr_value: selectedTrade.rr_value ?? "",
      notes: selectedTrade.notes || "",
      screenshot: selectedTrade.screenshot || "",
      bias_confirmation: selectedTrade.bias_confirmation || "",
      lot_size: selectedTrade.lot_size || "",
      confluences_hit: [...(selectedTrade.confluences_hit || [])],
      behavior_tags_hit: [...(selectedTrade.behavior_tags_hit || [])],
      session_checks_hit: [...(selectedTrade.session_checks_hit || [])],
      key_levels_hit: [...(selectedTrade.key_levels_hit || [])],
    });
    setIsEditing(true);
  };

  const cancelEdit = () => {
    setIsEditing(false);
    setEditForm(null);
  };

  const updateEditField = (key, value) => {
    setEditForm((current) => ({ ...current, [key]: value }));
  };

  const toggleEditList = (key, value) => {
    setEditForm((current) => ({
      ...current,
      [key]: current[key].includes(value)
        ? current[key].filter((item) => item !== value)
        : [...current[key], value],
    }));
  };

  const saveEdit = async () => {
    if (!selectedTrade || !editForm) return;
    await api.updateTrade(selectedTrade.id, {
      ...editForm,
      trading_day_id: editForm.trading_day_id ? Number(editForm.trading_day_id) : null,
      result_r: parseFloat(editForm.result_r),
      risk_percent: editForm.risk_percent === "" ? null : parseFloat(editForm.risk_percent),
      rr_value: editForm.rr_value === "" ? null : parseFloat(editForm.rr_value),
    });
    setIsEditing(false);
    await load();
    setSelectedTradeId(selectedTrade.id);
  };

  if (loading) {
    return <div className="trade-history-loading">Loading history...</div>;
  }

  return (
    <div className="trade-history-page">
      <div className="page-header trade-history-header">
        <div className="page-header-dot">TRADES</div>
        <h1>Trade Archive</h1>
        <p className="trade-history-subtitle">Filtreaza, cauta si verifica rapid fiecare trade logat.</p>
      </div>

      <div className="trade-history-toolbar">
        <div className="history-search">
          <label htmlFor="history-search">Cautare</label>
          <input
            id="history-search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="pair, strategie, confluenta, emotie..."
          />
        </div>

        <div className="history-filter">
          <label htmlFor="history-strategy">Strategie</label>
          <select id="history-strategy" value={strategyFilter} onChange={(event) => setStrategyFilter(event.target.value)}>
            <option value="all">Toate</option>
            {strategyOptions.map((strategy) => (
              <option key={strategy} value={strategy}>{strategy}</option>
            ))}
          </select>
        </div>

        <div className="history-filter">
          <label htmlFor="history-session">Sesiune</label>
          <select id="history-session" value={sessionFilter} onChange={(event) => setSessionFilter(event.target.value)}>
            <option value="all">Toate</option>
            {sessionOptions.map((session) => (
              <option key={session} value={session}>{session}</option>
            ))}
          </select>
        </div>

        <div className="history-filter">
          <label htmlFor="history-result">Rezultat</label>
          <select id="history-result" value={resultFilter} onChange={(event) => setResultFilter(event.target.value)}>
            {RESULT_FILTERS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="trade-history-summary">
        <div className="history-stat-card">
          <span>Total</span>
          <strong>{summary.total}</strong>
        </div>
        <div className="history-stat-card">
          <span>Total R</span>
          <strong className={Number(summary.totalR) >= 0 ? "positive" : "negative"}>
            {Number(summary.totalR) >= 0 ? "+" : ""}{summary.totalR}R
          </strong>
        </div>
        <div className="history-stat-card">
          <span>WIN</span>
          <strong>{summary.wins}</strong>
        </div>
        <div className="history-stat-card">
          <span>LOSS</span>
          <strong>{summary.losses}</strong>
        </div>
      </div>

      {!filteredTrades.length ? (
        <div className="trade-history-empty">Nu exista trade-uri pentru filtrele selectate.</div>
      ) : (
        <div className="trade-history-layout">
          <div className="trade-history-list">
            {filteredTrades.map((trade) => {
              const strategyName = trade.strategy_snapshot?.strategy_name || "Fara strategie";
              const isSelected = trade.id === selectedTradeId;
              const resultClass = trade.result_r > 0 ? "positive" : trade.result_r < 0 ? "negative" : "";

              return (
                <button
                  key={trade.id}
                  type="button"
                  className={`history-row-card ${isSelected ? "active" : ""}`}
                  onClick={() => setSelectedTradeId(trade.id)}
                >
                  <div className="history-row-main">
                    <div>
                      <div className="history-row-pair">{trade.pair}</div>
                      <div className="history-row-meta">{strategyName}</div>
                    </div>
                    <div className={`history-row-result ${resultClass}`}>
                      {trade.result_r > 0 ? "+" : ""}{trade.result_r}R
                    </div>
                  </div>

                  <div className="history-row-sub">
                    <span>{trade.session}</span>
                    <span>{trade.direction}</span>
                    <span>{formatDate(trade.created_at)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="trade-history-detail">
            {selectedTrade ? (
              <>
                <div className="history-detail-top">
                  <div>
                    <div className="history-detail-eyebrow">{selectedTrade.strategy_snapshot?.strategy_name || "Trade"}</div>
                    <h2>{selectedTrade.pair}</h2>
                  </div>
                  <div className={`history-detail-result ${selectedTrade.result_r > 0 ? "positive" : selectedTrade.result_r < 0 ? "negative" : ""}`}>
                    {selectedTrade.result_r > 0 ? "+" : ""}{selectedTrade.result_r}R
                  </div>
                </div>

                {isEditing && editForm ? (
                  <>
                    <div className="history-edit-grid">
                      <div className="history-edit-field">
                        <label>Pair</label>
                        <input value={editForm.pair} onChange={(event) => updateEditField("pair", event.target.value.toUpperCase())} />
                      </div>
                      <div className="history-edit-field">
                        <label>Sesiune</label>
                        <select value={editForm.session} onChange={(event) => updateEditField("session", event.target.value)}>
                          <option value="">Selecteaza</option>
                          {["London", "New York", "Asia", "London/NY Overlap"].map((session) => (
                            <option key={session} value={session}>{session}</option>
                          ))}
                        </select>
                      </div>
                      <div className="history-edit-field">
                        <label>Directie</label>
                        <select value={editForm.direction} onChange={(event) => updateEditField("direction", event.target.value)}>
                          <option value="Long">Long</option>
                          <option value="Short">Short</option>
                        </select>
                      </div>
                      <div className="history-edit-field">
                        <label>Rezultat (R)</label>
                        <input type="number" step="0.25" value={editForm.result_r} onChange={(event) => updateEditField("result_r", event.target.value)} />
                      </div>
                      <div className="history-edit-field">
                        <label>Entry</label>
                        <select value={editForm.entry_type} onChange={(event) => updateEditField("entry_type", event.target.value)}>
                          <option value="">-</option>
                          {(selectedTrade.strategy_snapshot?.entry_types || []).map((entryType) => (
                            <option key={entryType} value={entryType}>{entryType}</option>
                          ))}
                        </select>
                      </div>
                      <div className="history-edit-field">
                        <label>Emotie</label>
                        <input value={editForm.emotion} onChange={(event) => updateEditField("emotion", event.target.value)} />
                      </div>
                      <div className="history-edit-field">
                        <label>Disciplina</label>
                        <select value={editForm.followed_plan} onChange={(event) => updateEditField("followed_plan", event.target.value)}>
                          <option value="">-</option>
                          {["Da", "Partial", "Nu"].map((option) => (
                            <option key={option} value={option}>{option}</option>
                          ))}
                        </select>
                      </div>
                      <div className="history-edit-field">
                        <label>R:R</label>
                        <input type="number" step="0.25" value={editForm.rr_value} onChange={(event) => updateEditField("rr_value", event.target.value)} />
                      </div>
                      <div className="history-edit-field">
                        <label>Risk %</label>
                        <input type="number" step="0.1" value={editForm.risk_percent} onChange={(event) => updateEditField("risk_percent", event.target.value)} />
                      </div>
                      <div className="history-edit-field">
                        <label>Lot size</label>
                        <input value={editForm.lot_size} onChange={(event) => updateEditField("lot_size", event.target.value)} />
                      </div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Confluente</div>
                      <div className="history-detail-tags">
                        {(selectedTrade.strategy_snapshot?.confluences_list || []).map((item) => (
                          <button key={item} type="button" className={`detail-tag detail-tag-button ${editForm.confluences_hit.includes(item) ? "active" : ""}`} onClick={() => toggleEditList("confluences_hit", item)}>{item}</button>
                        ))}
                      </div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Taguri comportamentale</div>
                      <div className="history-detail-tags">
                        {(selectedTrade.strategy_snapshot?.behavior_tags || []).map((item) => (
                          <button key={item} type="button" className={`detail-tag detail-tag-button warn ${editForm.behavior_tags_hit.includes(item) ? "active" : ""}`} onClick={() => toggleEditList("behavior_tags_hit", item)}>{item}</button>
                        ))}
                      </div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Notite</div>
                      <textarea className="history-edit-notes" rows={4} value={editForm.notes} onChange={(event) => updateEditField("notes", event.target.value)} />
                    </div>

                    <div className="history-detail-actions">
                      <button type="button" className="secondary-btn" onClick={cancelEdit}>Cancel</button>
                      <button type="button" className="primary-btn" onClick={saveEdit}>Save changes</button>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="history-detail-grid">
                      <div className="history-detail-item"><span>Sesiune</span><strong>{selectedTrade.session || "-"}</strong></div>
                      <div className="history-detail-item"><span>Directie</span><strong>{selectedTrade.direction || "-"}</strong></div>
                      <div className="history-detail-item"><span>Entry</span><strong>{selectedTrade.entry_type || "-"}</strong></div>
                      <div className="history-detail-item"><span>Emotie</span><strong>{selectedTrade.emotion || "-"}</strong></div>
                      <div className="history-detail-item"><span>Disciplina</span><strong>{selectedTrade.followed_plan || "-"}</strong></div>
                      <div className="history-detail-item"><span>R:R</span><strong>{selectedTrade.rr_value ? `${selectedTrade.rr_value}R` : "-"}</strong></div>
                      <div className="history-detail-item"><span>Risk %</span><strong>{selectedTrade.risk_percent != null ? `${selectedTrade.risk_percent}%` : "-"}</strong></div>
                      <div className="history-detail-item"><span>Data</span><strong>{formatDate(selectedTrade.created_at)}</strong></div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Confluente</div>
                      <div className="history-detail-tags">
                        {(selectedTrade.confluences_hit || []).length ? (
                          selectedTrade.confluences_hit.map((item) => <span key={item} className="detail-tag">{item}</span>)
                        ) : (
                          <span className="history-detail-muted">Nicio confluenta salvata.</span>
                        )}
                      </div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Taguri comportamentale</div>
                      <div className="history-detail-tags">
                        {(selectedTrade.behavior_tags_hit || []).length ? (
                          selectedTrade.behavior_tags_hit.map((item) => <span key={item} className="detail-tag warn">{item}</span>)
                        ) : (
                          <span className="history-detail-muted">Fara taguri comportamentale.</span>
                        )}
                      </div>
                    </div>

                    <div className="history-detail-section">
                      <div className="history-detail-label">Notite</div>
                      <div className="history-detail-notes">{selectedTrade.notes || "Nu exista notite pentru acest trade."}</div>
                    </div>

                    <div className="history-detail-actions">
                      <button type="button" className="secondary-btn" onClick={startEdit}>Edit trade</button>
                      <button type="button" className="danger-btn" onClick={() => del(selectedTrade.id)}>Delete trade</button>
                    </div>
                  </>
                )}
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
