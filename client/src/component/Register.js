import { API_BASE } from "../config";
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import axios from "axios";
import { FiCamera } from "react-icons/fi";
import AuthShell, { AuthField, AuthBanner } from "../theme/AuthShell";

const PASSWORD_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_RE = /^[0-9+\-\s()]{7,20}$/;
const USERNAME_RE = /^[a-zA-Z0-9_.]{4,30}$/;
const EMPTY = { fullName: "", username: "", email: "", phone: "", password: "", confirmPassword: "" };

export default function RegistrationForm() {
  const fileInputRef = useRef(null);
  const debounce = useRef(null);
  const [imagePreview, setImagePreview] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState(null); // { ok, text }
  const [usernameAvailable, setUsernameAvailable] = useState(null);
  const [formData, setFormData] = useState(EMPTY);
  const [errors, setErrors] = useState({});

  useEffect(() => () => clearTimeout(debounce.current), []);

  const checkUsername = async (username) => {
    try {
      const res = await axios.post(`${API_BASE}/api/users/check-username`, { username });
      setUsernameAvailable(res.data.available);
      setErrors((prev) => ({ ...prev, username: res.data.available ? "" : "That username is taken. Try another." }));
    } catch {
      setUsernameAvailable(null);
    }
  };

  const validateField = (name, value, all) => {
    switch (name) {
      case "fullName": return value.trim().length >= 2 ? "" : "Enter your full name.";
      case "username": return USERNAME_RE.test(value) ? "" : "Use 4 to 30 letters, numbers, dots or underscores.";
      case "email": return EMAIL_RE.test(value.trim()) ? "" : "Enter a valid email address.";
      case "phone": return PHONE_RE.test(value) ? "" : "Enter a valid phone number.";
      case "password": return PASSWORD_RE.test(value) ? "" : "Use 8+ characters with an uppercase letter, a lowercase letter and a number.";
      case "confirmPassword": return value === all.password ? "" : "Passwords don't match.";
      default: return "";
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    const next = { ...formData, [name]: value };
    setFormData(next);
    setResult(null);
    setErrors((prev) => ({
      ...prev,
      [name]: value ? validateField(name, value, next) : "",
      ...(name === "password" && next.confirmPassword ? { confirmPassword: validateField("confirmPassword", next.confirmPassword, next) } : {}),
    }));

    if (name === "username") {
      clearTimeout(debounce.current);
      setUsernameAvailable(null);
      if (USERNAME_RE.test(value)) debounce.current = setTimeout(() => checkUsername(value), 450);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!/^image\/(jpeg|png|webp|gif)$/.test(file.type) || file.size > 5 * 1024 * 1024) {
      setErrors((prev) => ({ ...prev, image: "Choose a JPG, PNG, WebP or GIF under 5 MB." }));
      e.target.value = "";
      return;
    }
    setErrors((prev) => ({ ...prev, image: "" }));
    const reader = new FileReader();
    reader.onload = () => setImagePreview(reader.result);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const all = {};
    Object.keys(EMPTY).forEach((k) => { const m = validateField(k, formData[k], formData); if (m) all[k] = m; });
    if (usernameAvailable === false) all.username = "That username is taken. Try another.";
    setErrors((prev) => ({ ...prev, ...all }));
    if (Object.keys(all).length) return;

    setIsSubmitting(true);
    const data = new FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key !== "confirmPassword") data.append(key, key === "email" ? value.trim() : value);
    });
    data.append("address", "N/A");
    if (fileInputRef.current.files[0]) data.append("profileImage", fileInputRef.current.files[0]);

    try {
      const res = await axios.post(`${API_BASE}/api/users/register`, data);
      setResult({ ok: true, text: res.data?.message || "Account created." });
      setFormData(EMPTY);
      setImagePreview(null);
      setUsernameAvailable(null);
      fileInputRef.current.value = "";
    } catch (err) {
      setResult({ ok: false, text: err.response?.data?.message || "We couldn't create your account. Please try again." });
    } finally {
      setIsSubmitting(false);
    }
  };

  const ok = (name) => (formData[name] && !errors[name] ? "ok" : undefined);

  return (
    <AuthShell
      wide
      title="Create your account"
      lead="Save your cart, check out faster and follow your orders."
      aside="Pull up a chair. We'll keep the light on."
      footer={<>Already have an account? <Link className="qa-link" to="/login">Log in</Link></>}
    >
      <form className="qa-form" onSubmit={handleSubmit} noValidate>
        {result && (
          <AuthBanner variant={result.ok ? "ok" : "err"}>
            {result.text} {result.ok && <Link className="qa-link" to="/login">Go to log in</Link>}
          </AuthBanner>
        )}

        <div className="qa-avatar">
          <button type="button" className="qa-avatar-btn" onClick={() => fileInputRef.current.click()} aria-label="Choose a profile photo">
            {imagePreview ? <img src={imagePreview} alt="" /> : <FiCamera aria-hidden />}
          </button>
          <p><strong>Profile photo</strong>{errors.image ? <span className="qa-error">{errors.image}</span> : "Optional. JPG, PNG or WebP."}</p>
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" ref={fileInputRef} onChange={handleImageChange} hidden />
        </div>

        <div className="qa-grid">
          <AuthField label="Full name" name="fullName" value={formData.fullName} onChange={handleChange}
            error={errors.fullName} state={ok("fullName")} placeholder="Your name" autoComplete="name" maxLength={80} required />
          <AuthField label="Username" name="username" value={formData.username} onChange={handleChange}
            error={errors.username} state={usernameAvailable ? "ok" : undefined}
            hint={usernameAvailable ? "Username is available." : undefined}
            placeholder="e.g. sara_k" autoComplete="username" maxLength={30} required />
          <AuthField label="Email" name="email" type="email" value={formData.email} onChange={handleChange}
            error={errors.email} state={ok("email")} placeholder="you@example.com" autoComplete="email" maxLength={120} required />
          <AuthField label="Phone" name="phone" type="tel" value={formData.phone} onChange={handleChange}
            error={errors.phone} state={ok("phone")} placeholder="07X XXX XXXX" autoComplete="tel" maxLength={20} required />
          <AuthField label="Password" name="password" toggle value={formData.password} onChange={handleChange}
            error={errors.password} state={ok("password")} placeholder="8+ characters" autoComplete="new-password" maxLength={128} required />
          <AuthField label="Confirm password" name="confirmPassword" toggle value={formData.confirmPassword} onChange={handleChange}
            error={errors.confirmPassword} state={ok("confirmPassword")} placeholder="Type it again" autoComplete="new-password" maxLength={128} required />
        </div>

        <button type="submit" className="q-btn q-btn--primary qa-submit" disabled={isSubmitting}>
          {isSubmitting ? "Creating account…" : "Create account"}
        </button>
      </form>
    </AuthShell>
  );
}
