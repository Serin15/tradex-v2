// src/api.js - All backend API calls

const BASE = "http://localhost:8000/api";
const AUTH_EXPIRED_EVENT = "tradex:auth-expired";

function getToken() {
  return localStorage.getItem("token");
}

function headers() {
  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${getToken()}`,
  };
}

async function request(method, path, body = null) {
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers: headers(),
    body: body ? JSON.stringify(body) : null,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    if (res.status === 401) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT, {
        detail: err.detail || "Invalid or expired token.",
      }));
    }
    throw new Error(err.detail || "Request failed");
  }
  return res.json();
}

export const api = {
  // AUTH
  register: (username, password) =>
    request("POST", "/auth/register", { username, password }),
  login: (username, password) =>
    request("POST", "/auth/login", { username, password }),

  // PROFILE
  getProfile: () => request("GET", "/profile/"),
  completeOnboarding: (data) => request("PUT", "/profile/onboarding", data),
  updateProfile: (data) => request("PUT", "/profile/", data),

  // STRATEGIES
  getStrategies: () => request("GET", "/strategies/"),
  createStrategy: (data) => request("POST", "/strategies/", data),
  updateStrategy: (id, data) => request("PUT", `/strategies/${id}`, data),
  deleteStrategy: (id) => request("DELETE", `/strategies/${id}`),
  addConfluence: (strategyId, data) =>
    request("POST", `/strategies/${strategyId}/confluences`, data),
  deleteConfluence: (strategyId, confId) =>
    request("DELETE", `/strategies/${strategyId}/confluences/${confId}`),

  // TRADING DAYS
  getTradingDays: () => request("GET", "/trading-days/"),
  getTradingDay: (id) => request("GET", `/trading-days/${id}`),
  createTradingDay: (data) => request("POST", "/trading-days/", data),
  updateTradingDay: (id, data) => request("PUT", `/trading-days/${id}`, data),
  deleteTradingDay: (id) => request("DELETE", `/trading-days/${id}`),

  // TRADES
  getTrades: () => request("GET", "/trades/"),
  createTrade: (data) => request("POST", "/trades/", data),
  updateTrade: (id, data) => request("PUT", `/trades/${id}`, data),
  deleteTrade: (id) => request("DELETE", `/trades/${id}`),

  // STATS
  getStats: () => request("GET", "/stats/"),
  getStatsByStrategy: (strategyId) => request("GET", `/stats/strategy/${strategyId}`),
};

export { AUTH_EXPIRED_EVENT };
