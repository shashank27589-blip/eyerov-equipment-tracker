import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Waves, Eye, EyeOff } from "lucide-react";
import Dashboard from "./Dashboard";
import { api, errorText } from "./api";
import "./style.css";
export function Brand() {
  return (
    <strong className="flex items-center gap-3 text-2xl tracking-tight">
      <Waves size={35} color="#26c7bc" />
      ROVTrack
    </strong>
  );
}
function Login({ onLogin, message }) {
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post(
        "/auth/login",
        Object.fromEntries(new FormData(e.target)),
      );
      onLogin(data.token);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login">
      <form onSubmit={submit} className="panel">
        <Brand />
        <p>Equipment Management System</p>
        <h1>Sign in</h1>
        <label>
          Email
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label>
          Password
          <span className="relative block">
            <input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              required
              name="password"
            />
            <button
              className="absolute right-1 top-1"
              type="button"
              aria-label={show ? "Hide password" : "Show password"}
              onClick={() => setShow(!show)}
            >
              {show ? <EyeOff /> : <Eye />}
            </button>
          </span>
        </label>
        <div role="alert">{error || message}</div>
        <button disabled={busy} className="primary w-full mt-5">
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </main>
  );
}
function App() {
  const [token, setToken] = useState(localStorage.token);
  const [user, setUser] = useState();
  const [message, setMessage] = useState("");
  function login(value) {
    localStorage.token = value;
    setToken(value);
    setMessage("");
  }
  function logout(reason = "") {
    localStorage.removeItem("token");
    setUser(null);
    setToken(null);
    setMessage(reason);
  }
  useEffect(() => {
    if (!token) return;
    let alive = true;
    api
      .get("/auth/me")
      .then(({ data }) => {
        if (alive) setUser(data);
      })
      .catch((err) => {
        if (alive) logout(errorText(err));
      });
    return () => {
      alive = false;
    };
  }, [token]);
  if (token && !user) return <p>Loading account…</p>;
  return (
    <Routes>
      <Route
        path="/login"
        element={
          user ? (
            <Navigate to="/" replace />
          ) : (
            <Login onLogin={login} message={message} />
          )
        }
      />
      <Route
        path="*"
        element={
          user ? (
            <Dashboard user={user} token={token} logout={logout} />
          ) : (
            <Navigate to="/login" replace />
          )
        }
      />
    </Routes>
  );
}
createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
