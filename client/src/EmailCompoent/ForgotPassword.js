import { API_BASE } from "../config";
import React, { useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import AuthShell, { AuthField, AuthBanner } from "../theme/AuthShell";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await axios.post(`${API_BASE}/api/users/request-password-reset`, { email: email.trim() });
      setResult({ ok: true, text: res.data.message || "If this email has an account, a reset link is on its way." });
    } catch (err) {
      setResult({ ok: false, text: err.response?.data?.message || "We couldn't send the link. Please try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Reset your password"
      lead="Enter the email you signed up with and we'll send you a link to choose a new password."
      aside="Lost your key? We'll let you in."
      footer={<>Remembered it? <Link className="qa-link" to="/login">Back to log in</Link></>}
    >
      <form className="qa-form" onSubmit={handleSubmit}>
        {result && <AuthBanner variant={result.ok ? "ok" : "err"}>{result.text}</AuthBanner>}
        <AuthField label="Email" name="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com" autoComplete="email" maxLength={120} required />
        <button type="submit" className="q-btn q-btn--primary qa-submit" disabled={loading}>
          {loading ? "Sending…" : "Send reset link"}
        </button>
      </form>
    </AuthShell>
  );
}
