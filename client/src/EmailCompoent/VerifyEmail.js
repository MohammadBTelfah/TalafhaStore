import { API_BASE } from "../config";
import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import AuthShell, { AuthBanner } from "../theme/AuthShell";

export default function VerifyEmail() {
  const navigate = useNavigate();
  const [status, setStatus] = useState("loading"); // loading | success | error
  const [message, setMessage] = useState("Checking your link…");

  useEffect(() => {
    let cancelled = false;
    let timer;
    const token = new URLSearchParams(window.location.search).get("token");

    const finish = (ok, text) => {
      if (cancelled) return;
      setStatus(ok ? "success" : "error");
      setMessage(text);
      if (ok) timer = setTimeout(() => navigate("/login"), 3000);
    };

    if (!token) {
      finish(false, "This link is missing its token. Open the link from your email again.");
    } else {
      axios.get(`${API_BASE}/api/users/verify-email`, { params: { token } })
        .then(({ data }) => finish(true, data?.message || "Your email is verified."))
        .catch((err) => finish(false, err?.response?.data?.message || "This link is invalid or has expired."));
    }
    return () => { cancelled = true; clearTimeout(timer); };
  }, [navigate]);

  return (
    <AuthShell
      title="Verify your email"
      lead={status === "success" ? "All set. We'll take you to log in." : "One quick step before your first order."}
      aside="Almost home."
      footer={<Link className="qa-link" to="/login">Go to log in</Link>}
    >
      {status === "loading" ? (
        <div className="qa-status" role="status"><span className="qa-spinner" aria-hidden /> {message}</div>
      ) : (
        <AuthBanner variant={status === "success" ? "ok" : "err"}>{message}</AuthBanner>
      )}
    </AuthShell>
  );
}
