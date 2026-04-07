import React, { useState, useEffect, useCallback, useRef } from "react";
import ReactDOM from "react-dom/client";
import Login from "./login";
import Dashboard from "./Dashboard";

const INACTIVITY_LIMIT = 30 * 60 * 1000; // 30 minutes

const App = () => {
  const [loggedIn, setLoggedIn] = useState(() => {
    return localStorage.getItem("session") === "true";
  });

  const timerRef = useRef(null);

  const logout = useCallback(() => {
    localStorage.removeItem("session");
    localStorage.removeItem("userKey");
    setLoggedIn(false);
  }, []);

  const resetTimer = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      logout();
    }, INACTIVITY_LIMIT);
  }, [logout]);

  useEffect(() => {
    if (!loggedIn) return;

    const events = ["mousemove", "keydown", "click", "scroll", "touchstart"];
    events.forEach((e) => window.addEventListener(e, resetTimer));
    resetTimer(); // start timer on login

    return () => {
      events.forEach((e) => window.removeEventListener(e, resetTimer));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [loggedIn, resetTimer]);

  const handleLoginSuccess = () => {
    localStorage.setItem("session", "true");
    setLoggedIn(true);
  };

  return loggedIn ? (
    <Dashboard onLogout={logout} />
  ) : (
    <Login onLoginSuccess={handleLoginSuccess} />
  );
}

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(<App />);
