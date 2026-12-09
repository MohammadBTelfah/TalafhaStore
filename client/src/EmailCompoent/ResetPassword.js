import { API_BASE } from "../config";
import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate, Link } from "react-router-dom";
import axios from "axios";
import AuthShell, { AuthField, AuthBanner } from "../theme/AuthShell";

const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

export default function ResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // a missing or expired link goes back to the request form
  useEffect(() => {
    if (!token) { navigate("/forgot-password"); return; }
    axios.post(`${API_BASE}/api/users/verify-reset-token`, { token })
      .then((res) => { if (!res.data.valid) navigate("/forgot-password"); })
      .catch(() => navigate("/forgot-password"));
  }, [token, navigate]);

  const handleReset = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!PASSWORD_RE.test(newPassword)) errs.newPassword = "Use 8+ characters with an uppercase letter, a lowercase letter and a number.";
    if (newPassword !== confirmPassword) errs.confirmPassword = "Passwords don't match.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    try {
      setLoading(true);
      const res = await axios.post(`${API_BASE}/api/users/reset-password`, { token, newPassword });
      setResult({ ok: true, text: res.data.message || "Password changed. Taking you to log in…" });
      setTimeout(() => navigate("/login"), 2200);
    } catch (err) {
      setResult({ ok: false, text: err.response?.data?.message || "We couldn't change your password. Request a new link and try again." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Choose a new password"
      lead="Pick something you haven't used here before."
      aside="A fresh key for the same door."
      footer={<Link className="qa-link" to="/login">Back to log in</Link>}
    >
      <form className="qa-form" onSubmit={handleReset} noValidate>
        {result && <AuthBanner variant={result.ok ? "ok" : "err"}>{result.text}</AuthBanner>}
        <AuthField label="New password" name="newPassword" toggle value={newPassword} onChange={(e) => setNewPassword(e.target.value)}
          error={errors.newPassword} placeholder="8+ characters" autoComplete="new-password" maxLength={128} required />
        <AuthField label="Confirm new password" name="confirmPassword" toggle value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)}
          error={errors.confirmPassword} placeholder="Type it again" autoComplete="new-password" maxLength={128} required />
        <button type="submit" className="q-btn q-btn--primary qa-submit" disabled={loading || !token}>
          {loading ? "Saving…" : "Save new password"}
        </button>
      </form>
    </AuthShell>
  );
}
