// src/pages/Strategies.js — Strategy Builder cu date reale per strategie
import { useEffect, useState } from "react";
import { api } from "../api";
import { FRAMEWORKS, STRATEGY_DATA } from "../data/strategyData";
import "./Strategies.css";

const EMPTY_FORM = {
  name: "",
  framework: FRAMEWORKS[0],
  rules: { min_confluences: 3, min_rr: 2.0, max_trades_per_day: 3, max_loss_per_day: 3.0 },
  bias_timeframes: [],
  key_levels: [],
  confluences_list: [],
  session_checks: [],
  entry_types: [],
  behavior_tags: [],
};

// ── COMPONENTS ────────────────────────────────────────────────────────────

function Tag({ label, active, onClick, color = "default", onDelete }) {
  return (
    <div className={`sb-tag sb-tag--${color} ${active ? "sb-tag--active" : ""}`}>
      <span onClick={onClick} style={{ cursor: "pointer" }}>
        {active && <span className="sb-tag-check">✓ </span>}
        {label}
      </span>
      {onDelete && (
        <span className="sb-tag-del" onClick={e => { e.stopPropagation(); onDelete(); }}>×</span>
      )}
    </div>
  );
}

function Section({ title, badge, children, accent }) {
  return (
    <div className={`sb-section ${accent ? `sb-section--${accent}` : ""}`}>
      <div className="sb-section-header">
        <span className="sb-section-title">{title}</span>
        {badge && <span className="sb-section-badge">{badge}</span>}
      </div>
      <div className="sb-section-body">{children}</div>
    </div>
  );
}

function AddCustom({ placeholder, onAdd }) {
  const [val, setVal] = useState("");
  const submit = () => { if (val.trim()) { onAdd(val.trim()); setVal(""); } };
  return (
    <div className="sb-add-custom">
      <input
        value={val}
        onChange={e => setVal(e.target.value)}
        placeholder={placeholder}
        onKeyDown={e => e.key === "Enter" && submit()}
      />
      <button onClick={submit}>+ Adaugă</button>
    </div>
  );
}

function GroupedConfluences({ groups, selected, onToggle, customItems, onAddCustom, onDeleteCustom }) {
  return (
    <div className="sb-conf-groups">
      {Object.entries(groups).map(([groupName, items]) => (
        <div key={groupName} className="sb-conf-group">
          <div className="sb-conf-group-title">{groupName}</div>
          <div className="sb-tags-wrap">
            {items.map(item => (
              <Tag
                key={item}
                label={item}
                color="teal"
                active={selected.includes(item)}
                onClick={() => onToggle(item)}
              />
            ))}
          </div>
        </div>
      ))}
      {customItems.length > 0 && (
        <div className="sb-conf-group">
          <div className="sb-conf-group-title">Custom</div>
          <div className="sb-tags-wrap">
            {customItems.map(item => (
              <Tag
                key={item}
                label={item}
                color="teal"
                active={selected.includes(item)}
                onClick={() => onToggle(item)}
                onDelete={() => onDeleteCustom(item)}
              />
            ))}
          </div>
        </div>
      )}
      <AddCustom
        placeholder="Adaugă confluență proprie..."
        onAdd={onAddCustom}
      />
    </div>
  );
}

// ── MAIN ──────────────────────────────────────────────────────────────────
export default function Strategies() {
  const [strategies, setStrategies] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [mode, setMode] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  // Custom items added by user
  const [customTF, setCustomTF] = useState([]);
  const [customLevels, setCustomLevels] = useState([]);
  const [customConf, setCustomConf] = useState([]);
  const [customSession, setCustomSession] = useState([]);
  const [customEntry, setCustomEntry] = useState([]);
  const [customBehavior, setCustomBehavior] = useState([]);

  const load = async () => {
    const s = await api.getStrategies();
    setStrategies(s);
  };

  useEffect(() => { load(); }, []);

  const getDefaults = (fw) => STRATEGY_DATA[fw] || STRATEGY_DATA["Custom / Alta"];

  const toggle = (key, val) => {
    setForm(f => ({
      ...f,
      [key]: f[key].includes(val) ? f[key].filter(x => x !== val) : [...f[key], val]
    }));
  };

  const toggleConf = (val) => {
    setForm(f => ({
      ...f,
      confluences_list: f.confluences_list.includes(val)
        ? f.confluences_list.filter(x => x !== val)
        : [...f.confluences_list, val]
    }));
  };

  const addCustom = (key, setCustom, val) => {
    setCustom(p => [...p, val]);
    setForm(f => ({ ...f, [key]: [...f[key], val] }));
  };

  const deleteCustom = (key, setCustom, val) => {
    setCustom(p => p.filter(x => x !== val));
    setForm(f => ({ ...f, [key]: f[key].filter(x => x !== val) }));
  };

  const deleteCustomConf = (val) => {
    setCustomConf(p => p.filter(x => x !== val));
    setForm(f => ({ ...f, confluences_list: f.confluences_list.filter(x => x !== val) }));
  };

  const startCreate = () => {
    setForm(EMPTY_FORM);
    setCustomTF([]); setCustomLevels([]); setCustomConf([]);
    setCustomSession([]); setCustomEntry([]); setCustomBehavior([]);
    setSelected(null); setMode("create");
    setError(""); setSuccess(""); setConfirmDelete(false);
  };

  const startEdit = (s) => {
    setForm({
      name: s.name,
      framework: s.framework,
      rules: s.rules || EMPTY_FORM.rules,
      bias_timeframes: s.bias_timeframes || [],
      key_levels: s.key_levels || [],
      confluences_list: s.confluences_list || [],
      session_checks: s.session_checks || [],
      entry_types: s.entry_types || [],
      behavior_tags: s.behavior_tags || [],
    });
    setCustomTF([]); setCustomLevels([]); setCustomConf([]);
    setCustomSession([]); setCustomEntry([]); setCustomBehavior([]);
    setSelected(s); setMode("edit");
    setError(""); setSuccess(""); setConfirmDelete(false);
  };

  const onFrameworkChange = (fw) => {
    const defaults = getDefaults(fw);
    setForm(f => ({
      ...f,
      framework: fw,
      bias_timeframes: defaults.bias_timeframes.slice(0, 4),
      key_levels: [],
      confluences_list: [],
      session_checks: defaults.session_checks,
      entry_types: [],
      behavior_tags: defaults.behavior_tags,
    }));
    setCustomTF([]); setCustomLevels([]); setCustomConf([]);
    setCustomSession([]); setCustomEntry([]); setCustomBehavior([]);
  };

  const save = async () => {
    if (!form.name.trim()) { setError("Numele strategiei este obligatoriu."); return; }
    setSaving(true); setError(""); setSuccess("");
    try {
      if (mode === "create") {
        const s = await api.createStrategy(form);
        await load();
        startEdit(s);
        setSuccess("Strategie creată!");
      } else {
        await api.updateStrategy(selected.id, form);
        await load();
        setSuccess("Salvat!");
      }
    } catch (e) { setError(e.message); }
    finally { setSaving(false); }
  };

  const deleteStrat = async () => {
    await api.deleteStrategy(selected.id);
    setMode(null); setSelected(null); setConfirmDelete(false);
    load();
  };

  const defaults = getDefaults(form.framework);
  const allTF = [...defaults.bias_timeframes, ...customTF];
  const allLevels = [...defaults.key_levels, ...customLevels];
  const allSession = [...defaults.session_checks, ...customSession];
  const allEntry = [...defaults.entry_types, ...customEntry];
  const allBehavior = [...defaults.behavior_tags, ...customBehavior];

  return (
    <div className="sb-page">
      <div className="sb-header">
        <div className="sb-eyebrow">● STRATEGIES</div>
        <h1 className="sb-title">Strategy Builder</h1>
        <p className="sb-subtitle">
          Configurează-ți strategia — jurnalul se adaptează automat la ce definești aici.
        </p>
      </div>

      <div className="sb-layout">
        {/* LIST */}
        <div className="sb-list">
          <button className="sb-new-btn" onClick={startCreate}>+ Strategie nouă</button>
          {strategies.length === 0 && mode !== "create" && (
            <div className="sb-empty-list">Nicio strategie. Creează prima ta.</div>
          )}
          {strategies.map(s => (
            <button
              key={s.id}
              className={`sb-list-item ${selected?.id === s.id ? "active" : ""}`}
              onClick={() => startEdit(s)}
            >
              <div className="sb-list-item-name">{s.name}</div>
              <div className="sb-list-item-meta">
                {s.framework} · {(s.confluences_list || []).length} confluențe
              </div>
            </button>
          ))}
        </div>

        {/* EDITOR */}
        {mode ? (
          <div className="sb-editor">
            {error && <div className="sb-alert sb-alert--error">{error}</div>}
            {success && <div className="sb-alert sb-alert--success">{success}</div>}

            {/* GENERAL */}
            <Section title="Informații generale">
              <div className="sb-field-row">
                <div className="sb-field">
                  <label>Nume strategie</label>
                  <input
                    value={form.name}
                    onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
                    placeholder="ex: ICT Main Setup"
                  />
                </div>
                <div className="sb-field">
                  <label>Framework / Metodologie</label>
                  <select value={form.framework} onChange={e => onFrameworkChange(e.target.value)}>
                    {FRAMEWORKS.map(fw => <option key={fw}>{fw}</option>)}
                  </select>
                </div>
              </div>
              {defaults.description && (
                <div className="sb-formula">
                  <span className="sb-formula-label">Formula:</span>
                  <span className="sb-formula-text">{defaults.description}</span>
                </div>
              )}
              <div className="sb-rules-grid">
                {[
                  ["Min confluențe", "min_confluences", 1, 20, 1],
                  ["Min R:R", "min_rr", 0.5, 20, 0.5],
                  ["Max trades/zi", "max_trades_per_day", 1, 20, 1],
                  ["Max loss/zi (R)", "max_loss_per_day", 0.5, 20, 0.5],
                ].map(([lbl, key, min, max, step]) => (
                  <div className="sb-rule" key={key}>
                    <label>{lbl}</label>
                    <input
                      type="number" min={min} max={max} step={step}
                      value={form.rules[key] || min}
                      onChange={e => setForm(f => ({ ...f, rules: { ...f.rules, [key]: parseFloat(e.target.value) } }))}
                    />
                  </div>
                ))}
              </div>
            </Section>

            {/* TIMEFRAME BIAS */}
            <Section title="Timeframe Bias" badge="apare în jurnal" accent="green">
              <p className="sb-hint">Pe ce timeframe-uri analizezi bias-ul? Poți șterge ce nu folosești sau adăuga altele.</p>
              <div className="sb-tags-wrap">
                {allTF.map(tf => (
                  <Tag
                    key={tf}
                    label={tf}
                    color="green"
                    active={form.bias_timeframes.includes(tf)}
                    onClick={() => toggle("bias_timeframes", tf)}
                    onDelete={customTF.includes(tf) ? () => deleteCustom("bias_timeframes", setCustomTF, tf) : undefined}
                  />
                ))}
              </div>
              <AddCustom
                placeholder="Adaugă timeframe custom (ex: Monthly, 2H)..."
                onAdd={v => addCustom("bias_timeframes", setCustomTF, v)}
              />
            </Section>

            {/* KEY LEVELS */}
            <Section title="Niveluri cheie urmărite" badge="apare în jurnal">
              <p className="sb-hint">Ce niveluri verifici înainte de entry? Bifează-le pe cele relevante.</p>
              <div className="sb-tags-wrap">
                {allLevels.map(lv => (
                  <Tag
                    key={lv}
                    label={lv}
                    active={form.key_levels.includes(lv)}
                    onClick={() => toggle("key_levels", lv)}
                    onDelete={customLevels.includes(lv) ? () => deleteCustom("key_levels", setCustomLevels, lv) : undefined}
                  />
                ))}
              </div>
              <AddCustom
                placeholder="Nivel custom (ex: Monthly Open, Yearly High)..."
                onAdd={v => addCustom("key_levels", setCustomLevels, v)}
              />
            </Section>

            {/* CONFLUENCES — GROUPED */}
            <Section title="Confluențe per trade" badge="checkboxuri în jurnal" accent="teal">
              <p className="sb-hint">
                Confluențele sunt grupate pe categorii specifice metodologiei{" "}
                <strong style={{ color: "var(--accent)" }}>{form.framework}</strong>.
                Bifează ce folosești, adaugă ce lipsește, șterge ce nu vrei.
              </p>
              <GroupedConfluences
                groups={defaults.confluences}
                selected={form.confluences_list}
                onToggle={toggleConf}
                customItems={customConf}
                onAddCustom={v => { setCustomConf(p => [...p, v]); setForm(f => ({ ...f, confluences_list: [...f.confluences_list, v] })); }}
                onDeleteCustom={deleteCustomConf}
              />
            </Section>

            {/* SESSIONS */}
            <Section title="Sesiuni & Context" badge="apare în jurnal" accent="blue">
              <p className="sb-hint">Ce verifici legat de sesiuni și context de piață înainte să intri?</p>
              <div className="sb-tags-wrap">
                {allSession.map(s => (
                  <Tag
                    key={s}
                    label={s}
                    color="blue"
                    active={form.session_checks.includes(s)}
                    onClick={() => toggle("session_checks", s)}
                    onDelete={customSession.includes(s) ? () => deleteCustom("session_checks", setCustomSession, s) : undefined}
                  />
                ))}
              </div>
              <AddCustom
                placeholder="Verificare sesiune custom..."
                onAdd={v => addCustom("session_checks", setCustomSession, v)}
              />
            </Section>

            {/* ENTRY TYPES */}
            <Section title="Tip entry" badge="apare în jurnal">
              <p className="sb-hint">Cum intri de obicei în trade?</p>
              <div className="sb-tags-wrap">
                {allEntry.map(e => (
                  <Tag
                    key={e}
                    label={e}
                    active={form.entry_types.includes(e)}
                    onClick={() => toggle("entry_types", e)}
                    onDelete={customEntry.includes(e) ? () => deleteCustom("entry_types", setCustomEntry, e) : undefined}
                  />
                ))}
              </div>
              <AddCustom
                placeholder="Tip entry custom (ex: Sweep & Reverse)..."
                onAdd={v => addCustom("entry_types", setCustomEntry, v)}
              />
            </Section>

            {/* BEHAVIOR TAGS */}
            <Section title="Taguri comportamentale" badge="apare în jurnal" accent="warn">
              <p className="sb-hint">Ce comportamente vrei să urmărești și să îmbunătățești?</p>
              <div className="sb-tags-wrap">
                {allBehavior.map(b => (
                  <Tag
                    key={b}
                    label={b}
                    color="warn"
                    active={form.behavior_tags.includes(b)}
                    onClick={() => toggle("behavior_tags", b)}
                    onDelete={customBehavior.includes(b) ? () => deleteCustom("behavior_tags", setCustomBehavior, b) : undefined}
                  />
                ))}
              </div>
              <AddCustom
                placeholder="Tag comportamental custom..."
                onAdd={v => addCustom("behavior_tags", setCustomBehavior, v)}
              />
            </Section>

            {/* ACTIONS */}
            <div className="sb-actions">
              <button className="sb-save-btn" onClick={save} disabled={saving}>
                {saving ? "Se salvează..." : mode === "create" ? "Creează strategia →" : "Salvează modificările →"}
              </button>
              {mode === "edit" && !confirmDelete && (
                <button className="sb-delete-btn" onClick={() => setConfirmDelete(true)}>Șterge</button>
              )}
              {confirmDelete && (
                <div className="sb-confirm-delete">
                  <span>Ești sigur?</span>
                  <button className="sb-confirm-yes" onClick={deleteStrat}>Da, șterge</button>
                  <button className="sb-confirm-no" onClick={() => setConfirmDelete(false)}>Anulează</button>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="sb-placeholder">
            <div className="sb-placeholder-icon">🧩</div>
            <div className="sb-placeholder-text">Selectează o strategie sau creează una nouă</div>
            <button className="sb-new-btn-lg" onClick={startCreate}>+ Creează prima strategie</button>
          </div>
        )}
      </div>
    </div>
  );
}
