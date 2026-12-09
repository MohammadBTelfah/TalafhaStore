import { API_BASE } from "../config";
import React, { useState } from "react";
import "../styles/ContactUs.css";
import { FaInstagram, FaGithub, FaFacebook, FaXTwitter } from "react-icons/fa6";

const API_URL_CREATE = `${API_BASE}/api/contact/create`;

export default function ContactUs() {
  const [values, setValues] = useState({
    name: "", email: "", phone: "", subject: "", message: ""
  });
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  const SOCIAL_LINKS = {
    instagram: "https://www.instagram.com/M0_TF/",
    github: "https://github.com/MohammadBTelfah",
    facebook: "https://www.facebook.com/mohammed.telfah.35/",
    x: "https://x.com/m7mdte",
  };

  const socials = [
    { name: "Instagram", icon: <FaInstagram />, href: SOCIAL_LINKS.instagram, desc: "Photos and new arrivals" },
    { name: "GitHub", icon: <FaGithub />, href: SOCIAL_LINKS.github, desc: "The code behind this store" },
    { name: "Facebook", icon: <FaFacebook />,  href: SOCIAL_LINKS.facebook, desc: "News and offers" },
    { name: "X", icon: <FaXTwitter />, href: SOCIAL_LINKS.x, desc: "Quick updates" },
  ];

  const handleChange = (e) => {
    setValues((v) => ({ ...v, [e.target.name]: e.target.value }));
    setErrors((old) => ({ ...old, [e.target.name]: "", form: "" }));
  };

  const validate = () => {
    const e = {};
    if (!values.name.trim() || values.name.trim().length < 2) e.name = "Full name is required (min 2 chars).";
    if (!values.email.trim()) e.email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) e.email = "Please enter a valid email address.";
    if (values.phone && !/^[0-9+\-\s()]+$/.test(values.phone)) e.phone = "Digits and common phone symbols only.";
    if (!values.subject.trim() || values.subject.trim().length < 3) e.subject = "Subject is required (min 3 chars).";
    if (!values.message.trim() || values.message.trim().length < 10) e.message = "Message must be at least 10 characters.";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;

    setLoading(true);
    setSent(false);
    setErrors({});

    try {
      const res = await fetch(API_URL_CREATE, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const json = await res.json();

      if (!res.ok || !json.ok) {
        if (json.errors?.length) {
          const mapped = {};
          for (const err of json.errors) {
            if (err.path) mapped[err.path] = err.msg || "Invalid value";
          }
          setErrors(mapped);
        } else {
          setErrors({ form: json.error || "Failed to send. Please try again." });
        }
        return;
      }

      setSent(true);
      setValues({ name: "", email: "", phone: "", subject: "", message: "" });
      setTimeout(() => setSent(false), 4000);
    } catch {
      setErrors({ form: "Could not reach the server." });
    } finally {
      setLoading(false);
    }
  };

  const field = (id, label, props = {}) => (
    <div className={`cu-field ${errors[id] ? "has-error" : ""}`}>
      <label htmlFor={id}>{label}</label>
      {props.as === "textarea" ? (
        <textarea id={id} name={id} rows={6} value={values[id]} onChange={handleChange} aria-invalid={!!errors[id]}
          aria-describedby={errors[id] ? `${id}-err` : undefined} placeholder={props.placeholder} maxLength={props.max} />
      ) : (
        <input id={id} name={id} type={props.type || "text"} value={values[id]} onChange={handleChange} aria-invalid={!!errors[id]}
          aria-describedby={errors[id] ? `${id}-err` : undefined} placeholder={props.placeholder} maxLength={props.max}
          autoComplete={props.auto} />
      )}
      {errors[id] && <p className="cu-error" id={`${id}-err`}>{errors[id]}</p>}
    </div>
  );

  return (
    <main className="cu">
      <div className="q-container cu-grid">
        <section className="cu-intro">
          <h1 className="q-display cu-title">Write to us.</h1>
          <p className="q-lead">
            Questions about an order, a product you'd like us to stock, or anything else. Send a message and we'll reply by email.
          </p>
          <ul className="cu-socials" aria-label="Qandeel on social media">
            {socials.map((s) => (
              <li key={s.name}>
                <a href={s.href} target="_blank" rel="noopener noreferrer">
                  <span className="cu-social-icon" aria-hidden>{s.icon}</span>
                  <span className="cu-social-name">{s.name}</span>
                  <span className="cu-social-desc">{s.desc}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <form className="cu-form" onSubmit={handleSubmit} noValidate>
          <h2 className="cu-form-title">Send a message</h2>
          {sent && <div className="cu-banner cu-banner--ok" role="status">Message sent. We'll get back to you soon.</div>}
          {errors.form && <div className="cu-banner cu-banner--err" role="alert">{errors.form}</div>}

          <div className="cu-row">
            {field("name", "Full name", { placeholder: "Your name", max: 80, auto: "name" })}
            {field("email", "Email", { type: "email", placeholder: "you@example.com", max: 120, auto: "email" })}
          </div>
          <div className="cu-row">
            {field("phone", "Phone (optional)", { type: "tel", placeholder: "07X XXX XXXX", max: 20, auto: "tel" })}
            {field("subject", "Subject", { placeholder: "What is it about?", max: 120 })}
          </div>
          {field("message", "Message", { as: "textarea", placeholder: "Write your message", max: 2000 })}

          <button type="submit" className="q-btn q-btn--primary cu-submit" disabled={loading}>
            {loading ? "Sending…" : "Send message"}
          </button>
        </form>
      </div>
    </main>
  );
}
