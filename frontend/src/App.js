// src/App.js
import { useEffect, useState } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Onboarding from "./pages/Onboarding";
import Welcome from "./pages/Welcome";
import Layout from "./components/Layout";
import Dashboard from "./pages/Dashboard";
import TradingDays from "./pages/TradingDays";
import AddTrade from "./pages/AddTrade";
import Strategies from "./pages/Strategies";
import Profile from "./pages/Profile";
import TradeHistory from "./pages/TradeHistory";
import { AUTH_EXPIRED_EVENT } from "./api";
import "./index.css";

function getStoredUser() {
  const saved = localStorage.getItem("user");
  if (!saved) return null;

  try {
    return JSON.parse(saved);
  } catch (error) {
    console.warn("Invalid user data found in localStorage. Resetting session.", error);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
    return null;
  }
}

export default function App() {
  const [user, setUser] = useState(getStoredUser);
  const [showWelcome, setShowWelcome] = useState(false);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const handleAuthExpired = (event) => {
      setUser(null);
      setShowWelcome(false);
      setSessionError(event.detail?.detail || event.detail || "Your session expired. Please sign in again.");
    };

    window.addEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
    return () => window.removeEventListener(AUTH_EXPIRED_EVENT, handleAuthExpired);
  }, []);

  const login = (userData, token) => {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(userData));
    setUser(userData);
  };

  const logout = () => {
    localStorage.clear();
    setUser(null);
    setShowWelcome(false);
  };

  const completeOnboarding = (profileData) => {
    const updated = { ...user, ...profileData, onboarding_done: true };
    localStorage.setItem("user", JSON.stringify(updated));
    setUser(updated);
    setShowWelcome(true);
  };

  const refreshUser = async () => {
    try {
      const { api } = await import("./api");
      const profile = await api.getProfile();
      const updated = { ...user, ...profile };
      localStorage.setItem("user", JSON.stringify(updated));
      setUser(updated);
      return updated;
    } catch (e) {
      console.log("Refresh failed:", e);
    }
  };

  const completeWelcome = () => {
    setShowWelcome(false);
  };

  if (!user) return <Login onLogin={login} initialError={sessionError} />;

  if (!user.onboarding_done) {
    return <Onboarding onComplete={completeOnboarding} />;
  }

  if (showWelcome) {
    return <Welcome user={user} onDone={completeWelcome} />;
  }

  return (
    <BrowserRouter>
      <Layout user={user} onLogout={logout}>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/days" element={<TradingDays />} />
          <Route path="/add-trade" element={<AddTrade />} />
          <Route path="/strategies" element={<Strategies />} />
          <Route path="/history" element={<TradeHistory />} />
          <Route path="/profile" element={<Profile user={user} onUpdate={refreshUser} />} />
          <Route path="*" element={<Navigate to="/" />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
}
