import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import AuthShell from "../theme/AuthShell";

const Success = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const role = params.get("role") === "admin" ? "admin" : "user";

    if (!token) { navigate("/login"); return; }
    localStorage.setItem("token", token);
    localStorage.setItem("role", role);
    const t = setTimeout(() => navigate(role === "admin" ? "/dashboard" : "/"), 100);
    return () => clearTimeout(t);
  }, [navigate]);

  return (
    <AuthShell title="Signing you in" lead="One moment while we finish logging you in with Google.">
      <div className="qa-status" role="status"><span className="qa-spinner" aria-hidden /> Redirecting…</div>
    </AuthShell>
  );
};

export default Success;
