import { API_BASE } from "../config";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import { FcGoogle } from "react-icons/fc";
import axios from "axios";
import AuthShell, { AuthField, AuthBanner } from "../theme/AuthShell";

export default function LoginForm() {
  const [formData, setFormData] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [shake, setShake] = useState(false);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    if (errorMessage) setErrorMessage("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/api/users/login`, {
        email: formData.email.trim(),
        password: formData.password,
      });

      localStorage.setItem("token", res.data.token);
      const role = res.data.role || res.data.user?.role || "user";
      localStorage.setItem("role", role);

      setSuccess(true);
      setTimeout(() => { window.location.href = role === "admin" ? "/dashboard" : "/"; }, 900);
    } catch (err) {
      setErrorMessage(err.response?.data?.message || "Email or password is incorrect.");
      setShake(true);
      setTimeout(() => setShake(false), 500);
      setLoading(false);
    }
  };

  const handleGoogleLogin = () => {
    window.open(`${API_BASE}/api/users/google`, "_self");
  };

  return (
    <AuthShell
      title="Welcome back"
      lead="Log in to see your cart, orders and profile."
      footer={<>New to Qandeel? <Link className="qa-link" to="/register">Create an account</Link></>}
    >
      <form className={`qa-form ${shake ? "qa-shake" : ""}`} onSubmit={handleSubmit} noValidate={false}>
        {success && <AuthBanner>Logged in. Taking you there…</AuthBanner>}
        {errorMessage && <AuthBanner variant="err">{errorMessage}</AuthBanner>}

        <AuthField label="Email" name="email" type="email" value={formData.email} onChange={handleChange}
          placeholder="you@example.com" autoComplete="email" maxLength={120} required />
        <AuthField label="Password" name="password" toggle value={formData.password} onChange={handleChange}
          placeholder="Your password" autoComplete="current-password" maxLength={128} required />

        <div className="qa-row">
          <Link to="/forgot-password" className="qa-link">Forgot password?</Link>
        </div>

        <button type="submit" className="q-btn q-btn--primary qa-submit" disabled={loading || success}>
          {loading || success ? "Logging in…" : "Log in"}
        </button>
      </form>

      <div className="qa-or">or</div>
      <button type="button" className="qa-google" onClick={handleGoogleLogin}>
        <FcGoogle size={22} aria-hidden /> Continue with Google
      </button>
    </AuthShell>
  );
}
