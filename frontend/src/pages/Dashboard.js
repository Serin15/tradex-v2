// src/pages/Dashboard.js — Fixed bug #4: undefined când stats e gol sau lipsesc trades
import { useEffect, useState } from "react";
import { api } from "../api";
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer,
  BarChart, Bar, Cell,
} from "recharts";
import "./Dashboard.css";

const GREEN = "#4ade80";
const RED = "#ff4b4b";
const BLUE = "#3b82f6";
const AMBER = "#f59e0b";

function Metric({ label, value, color, sub }) {
  return (
    <div className="metric-card">
      <div className="metric-label">{label}</div>
      <div className="metric-value" style={{ color: color || "var(--text-primary)" }}>
        {value}
      </div>
      {sub && <div className="metric-sub">{sub}</div>}
    </div>
  );
}

function BreakdownTable({ title, data, labelKey, color }) {
  if (!data?.length) return null;

  return (
    <div className="breakdown-card">
      <div className="chart-title">{title}</div>
      <table className="breakdown-table">
        <thead>
          <tr>
            <th>{labelKey}</th>
            <th>Total R</th>
            <th>Win%</th>
            <th>Trades</th>
            <th>Avg R</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row, index) => (
            <tr key={index}>
              <td style={{ color: color || "inherit" }}>{row[labelKey]}</td>
              <td style={{ color: row.total_r >= 0 ? GREEN : RED }}>
                {row.total_r >= 0 ? "+" : ""}{row.total_r}R
              </td>
              <td>{row.win_rate}%</td>
              <td>{row.trades}</td>
              <td style={{ color: row.avg_r >= 0 ? GREEN : RED }}>
                {row.avg_r >= 0 ? "+" : ""}{row.avg_r}R
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function HorizBar({ title, data, labelKey, color = GREEN }) {
  if (!data?.length) return null;

  return (
    <div className="chart-card">
      <div className="chart-title">{title}</div>
      <ResponsiveContainer width="100%" height={Math.max(120, data.length * 38)}>
        <BarChart data={data} layout="vertical" margin={{ left: 10, right: 20, top: 4, bottom: 4 }}>
          <XAxis
            type="number"
            tick={{ fill: "#4a4840", fontSize: 11, fontFamily: "DM Mono" }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey={labelKey}
            tick={{ fill: "#9d9a8e", fontSize: 11, fontFamily: "DM Mono" }}
            axisLine={false}
            tickLine={false}
            width={140}
          />
          <Tooltip
            contentStyle={{ background: "#1a1a16", border: "1px solid #2a2a22", borderRadius: 4, fontFamily: "DM Mono", fontSize: 12 }}
            formatter={(value) => [`${value >= 0 ? "+" : ""}${value}R`, "Total R"]}
          />
          <Bar dataKey="total_r" radius={[0, 4, 4, 0]}>
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.total_r >= 0 ? color : RED} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function StrategyFilter({ strategies, selected, onSelect }) {
  return (
    <div className="strategy-filter">
      <button className={`sf-btn ${selected === null ? "active" : ""}`} onClick={() => onSelect(null)}>
        Toate
      </button>
      {strategies.map((strategy) => (
        <button
          key={strategy.id}
          className={`sf-btn ${selected === strategy.id ? "active" : ""}`}
          onClick={() => onSelect(strategy.id)}
        >
          {strategy.name}
        </button>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [strategies, setStrategies] = useState([]);
  const [selectedStrategy, setSelectedStrategy] = useState(null);

  const loadStats = async (strategyId) => {
    setLoading(true);
    try {
      const data = strategyId
        ? await api.getStatsByStrategy(strategyId)
        : await api.getStats();
      setStats(data);
    } catch (e) {
      console.error(e);
      setStats(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    api.getStrategies().then(setStrategies).catch(() => setStrategies([]));
    loadStats(null);
  }, []);

  const handleStrategySelect = (id) => {
    setSelectedStrategy(id);
    loadStats(id);
  };

  if (loading) return <div className="page-loading">Se incarca dashboard-ul...</div>;

  // FIX BUG #4: verificam si total_trades (nu doar === 0)
  // Inainte: stats.total_trades === 0 nu prindea cazul cand stats era {} sau undefined
  const hasNoData = !stats || !stats.total_trades;

  if (hasNoData) {
    return (
      <div className="empty-state">
        <div className="empty-icon">📊</div>
        <h2>Niciun trade logat</h2>
        <p>Logheaza primul tau trade pentru a vedea statisticile.</p>
      </div>
    );
  }

  const rColor = (value) => (value >= 0 ? GREEN : RED);

  return (
    <div className="dashboard">
      <div className="page-header">
        <div className="page-header-dot">LIVE</div>
        <h1>Dashboard</h1>
      </div>

      {strategies.length > 1 && (
        <StrategyFilter
          strategies={strategies}
          selected={selectedStrategy}
          onSelect={handleStrategySelect}
        />
      )}

      <div className="metrics-grid">
        <Metric
          label="Total R"
          value={`${stats.total_r >= 0 ? "+" : ""}${stats.total_r}R`}
          color={rColor(stats.total_r)}
        />
        <Metric
          label="Win Rate"
          value={`${stats.win_rate}%`}
          sub={`${stats.wins}W / ${stats.losses}L`}
        />
        <Metric
          label="Profit Factor"
          value={stats.profit_factor ?? "N/A"}
        />
        <Metric label="Total Trades" value={stats.total_trades} />
        <Metric label="Max Drawdown" value={`${stats.max_drawdown}R`} color={RED} />
        <Metric
          label="Avg R/Trade"
          value={`${stats.avg_r >= 0 ? "+" : ""}${stats.avg_r}R`}
          color={rColor(stats.avg_r)}
        />
        <Metric label="Avg Win" value={`+${stats.avg_win}R`} color={GREEN} />
        <Metric label="Avg Loss" value={`${stats.avg_loss}R`} color={RED} />
        <Metric label="Max Win Streak" value={stats.max_win_streak} color={GREEN} />
        <Metric label="Max Loss Streak" value={stats.max_loss_streak} color={RED} />
        <Metric label="Best Trade" value={`+${stats.best_trade}R`} color={GREEN} />
        <Metric label="Worst Trade" value={`${stats.worst_trade}R`} color={RED} />
      </div>

      <div className="chart-card">
        <div className="chart-title">Equity Curve</div>
        <ResponsiveContainer width="100%" height={220}>
          <LineChart data={stats.equity_curve}>
            <XAxis
              dataKey="date"
              tick={{ fill: "#4a4840", fontSize: 11, fontFamily: "DM Mono" }}
              axisLine={false}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: "#4a4840", fontSize: 11, fontFamily: "DM Mono" }}
              axisLine={false}
              tickLine={false}
            />
            <Tooltip
              contentStyle={{ background: "#1a1a16", border: "1px solid #2a2a22", borderRadius: 4, fontFamily: "DM Mono", fontSize: 12 }}
              formatter={(value) => [`${value}R`, "Cumulative"]}
            />
            <Line type="monotone" dataKey="value" stroke={GREEN} strokeWidth={2} dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <div className="section-title">Performanta pe confluente</div>
      <HorizBar title="Confluente care aduc rezultate" data={stats.by_confluence} labelKey="confluence" color={GREEN} />
      <HorizBar title="Tipuri de entry" data={stats.by_entry_type} labelKey="entry_type" color={BLUE} />
      <HorizBar title="Verificari de sesiune" data={stats.by_session_check} labelKey="session_check" color={BLUE} />
      <HorizBar title="Niveluri cheie" data={stats.by_key_level} labelKey="key_level" color={AMBER} />

      {stats.by_confluence_count?.length > 0 && (
        <div className="chart-card">
          <div className="chart-title">Numar confluente per trade</div>
          <div className="chart-subtitle">Vezi cu cate confluente ai cele mai bune rezultate.</div>
          <div className="breakdown-card" style={{ marginTop: 0 }}>
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th>Confluente</th>
                  <th>Total R</th>
                  <th>Win%</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {[...stats.by_confluence_count]
                  .sort((a, b) => parseInt(a.confluence_count, 10) - parseInt(b.confluence_count, 10))
                  .map((row, index) => (
                    <tr key={index}>
                      <td style={{ color: GREEN }}>{row.confluence_count} confluente</td>
                      <td style={{ color: rColor(row.total_r) }}>
                        {row.total_r >= 0 ? "+" : ""}{row.total_r}R
                      </td>
                      <td>{row.win_rate}%</td>
                      <td>{row.trades}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {stats.by_behavior?.length > 0 && (
        <div className="chart-card">
          <div className="chart-title">Comportament</div>
          <div className="chart-subtitle">Tagurile negative te ajuta sa vezi ce trebuie eliminat.</div>
          <div className="breakdown-card" style={{ marginTop: 0 }}>
            <table className="breakdown-table">
              <thead>
                <tr>
                  <th>Tag</th>
                  <th>Total R</th>
                  <th>Win%</th>
                  <th>Trades</th>
                </tr>
              </thead>
              <tbody>
                {stats.by_behavior.map((row, index) => (
                  <tr key={index}>
                    <td style={{ color: row.total_r >= 0 ? GREEN : AMBER }}>{row.behavior}</td>
                    <td style={{ color: rColor(row.total_r) }}>
                      {row.total_r >= 0 ? "+" : ""}{row.total_r}R
                    </td>
                    <td>{row.win_rate}%</td>
                    <td>{row.trades}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="section-title">Breakdown general</div>
      <div className="breakdown-grid">
        <BreakdownTable title="Pe pereche" data={stats.by_pair} labelKey="pair" />
        <BreakdownTable title="Pe sesiune" data={stats.by_session} labelKey="session" />
      </div>
    </div>
  );
}
