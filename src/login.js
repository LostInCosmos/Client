import React, { useState } from "react";
import "./login.css";

export default function Login({ onLoginSuccess }) {
  const [isLogin, setIsLogin] = useState(true);
  const [form, setForm] = useState({ name: "", password: "", email: "" });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isLogin ? "http://localhost:8000/api/v1/authenticate" : "http://localhost:8000/api/v1/register";
    const body = isLogin
      ? { email: form.name, password: form.password }
      : { name: form.name, password: form.password, email: form.email };

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      const data = await res.json();
      console.log("login response:", data);

      if (!res.ok) {
        setError(data.message || data.detail || "Something went wrong.");
      } else {
        if (isLogin) {
          if (data.key) localStorage.setItem("userKey", data.key);
          onLoginSuccess();
        } else {
          alert("Registration successful! Please login.");
          setIsLogin(true);
          setForm({ name: "", password: "", email: "" });
        }
      }
    } catch (err) {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="card">
        <h2 className="title">{isLogin ? "Login" : "Sign Up"}</h2>

        <form onSubmit={handleSubmit} className="form">
          <input
            className="input"
            type="text"
            name="name"
            placeholder="Name"
            value={form.name}
            onChange={handleChange}
            required
          />

          {!isLogin && (
            <input
              className="input"
              type="email"
              name="email"
              placeholder="Email"
              value={form.email}
              onChange={handleChange}
              required
            />
          )}

          <input
            className="input"
            type="password"
            name="password"
            placeholder="Password"
            value={form.password}
            onChange={handleChange}
            required
          />

          {error && <p className="error">{error}</p>}

          <button className="button" type="submit" disabled={loading}>
            {loading ? "Please wait..." : isLogin ? "Login" : "Register"}
          </button>
        </form>

        <p className="toggle">
          {isLogin ? "Don't have an account?" : "Already have an account?"}{" "}
          <span
            className="link"
            onClick={() => {
              setIsLogin(!isLogin);
              setError("");
              setForm({ name: "", password: "", email: "" });
            }}
          >
            {isLogin ? "Sign Up" : "Login"}
          </span>
        </p>
      </div>
    </div>
  );
}
