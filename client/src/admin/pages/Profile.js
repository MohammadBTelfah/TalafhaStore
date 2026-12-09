import React, { useMemo, useState } from "react";
import PhotoCameraOutlined from "@mui/icons-material/PhotoCameraOutlined";
import { api, errMsg, imgUrl, fmtDate, AVATAR_FALLBACK } from "../api";
import { Page, PageHeader, useToast } from "../ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Same rule the server enforces on new passwords
const PASS_RE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[A-Za-z\d@$!%*?&]{8,}$/;

function strength(p) {
  let s = 0;
  if (p.length >= 8) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[@$!%*?&]/.test(p) || p.length >= 12) s++;
  return [
    { w: "10%", c: "var(--a-danger)", t: "Too short" },
    { w: "30%", c: "var(--a-danger)", t: "Weak" },
    { w: "55%", c: "var(--a-warning)", t: "Fair" },
    { w: "80%", c: "var(--a-success)", t: "Good" },
    { w: "100%", c: "var(--a-success)", t: "Strong" },
  ][s];
}

export default function Profile({ me, onChange }) {
  const toast = useToast();
  const [form, setForm] = useState({
    fullName: me.fullName || "",
    username: me.username || "",
    email: me.email || "",
    phone: me.phone || "",
  });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pw, setPw] = useState({ current: "", next: "", confirm: "" });
  const [pwErr, setPwErr] = useState("");
  const [pwSaving, setPwSaving] = useState(false);

  const dirty = useMemo(
    () => ["fullName", "username", "email", "phone"].some((k) => (form[k] || "") !== (me[k] || "")),
    [form, me]
  );

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const saveDetails = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.username.trim()) errs.username = "Username is required.";
    if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = new FormData();
    Object.entries(form).forEach(([k, v]) => body.append(k, v.trim()));
    setSaving(true);
    try {
      const { data } = await api.put("/api/users/update-profile", body);
      onChange(data?.user || form);
      toast("Profile saved");
    } catch (err) {
      toast(errMsg(err, "Couldn't save your profile."), "error");
    } finally {
      setSaving(false);
    }
  };

  const uploadAvatar = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast("Choose an image under 5 MB.", "error");
      return;
    }
    const body = new FormData();
    body.append("profileImage", file);
    setUploading(true);
    try {
      const { data } = await api.put("/api/users/update-profile", body);
      onChange(data?.user || {});
      toast("Photo updated");
    } catch (err) {
      toast(errMsg(err, "Couldn't upload the photo."), "error");
    } finally {
      setUploading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwErr("");
    if (!PASS_RE.test(pw.next)) return setPwErr("Use 8+ characters with an uppercase letter, a lowercase letter and a number.");
    if (pw.next !== pw.confirm) return setPwErr("The new passwords don't match.");
    setPwSaving(true);
    try {
      await api.post("/api/users/change-password", { currentPassword: pw.current, newPassword: pw.next });
      setPw({ current: "", next: "", confirm: "" });
      toast("Password changed");
    } catch (err) {
      setPwErr(errMsg(err, "Couldn't change the password."));
    } finally {
      setPwSaving(false);
    }
  };

  const st = strength(pw.next);

  return (
    <Page>
      <PageHeader title="Your profile" sub="Your account details and sign-in." />

      <div className="a-profile">
        <section className="a-card a-id-card">
          <div className="a-id-avatar">
            <img
              src={imgUrl(me.profileImage) || AVATAR_FALLBACK}
              alt=""
              onError={(e) => {
                e.currentTarget.src = AVATAR_FALLBACK;
              }}
              style={{ opacity: uploading ? 0.5 : 1 }}
            />
            <label title="Change photo">
              <PhotoCameraOutlined />
              <input type="file" accept="image/*" hidden onChange={uploadAvatar} aria-label="Change profile photo" />
            </label>
          </div>
          <h2>{me.fullName || me.username}</h2>
          <p>{me.email}</p>
          <div style={{ marginTop: 14, display: "flex", justifyContent: "center", gap: 8 }}>
            <span className="a-badge admin plain">Admin</span>
            {me.createdAt && <span className="a-badge plain">Since {fmtDate(me.createdAt)}</span>}
          </div>
        </section>

        <div className="a-stack">
          <form className="a-card" onSubmit={saveDetails}>
            <div className="a-card-head">
              <div className="a-card-title">Details</div>
            </div>
            <div className="a-card-body">
              <div className="a-form-grid">
                <label className="a-field full">
                  <span>Full name</span>
                  <input className="a-input" value={form.fullName} onChange={set("fullName")} maxLength={80} />
                </label>
                <label className="a-field">
                  <span>Username</span>
                  <input className="a-input" value={form.username} onChange={set("username")} maxLength={40} />
                  {errors.username && <small style={{ color: "var(--a-danger)" }}>{errors.username}</small>}
                </label>
                <label className="a-field">
                  <span>Phone</span>
                  <input className="a-input" value={form.phone} onChange={set("phone")} maxLength={20} />
                </label>
                <label className="a-field full">
                  <span>Email</span>
                  <input className="a-input" type="email" value={form.email} onChange={set("email")} maxLength={120} />
                  {errors.email && <small style={{ color: "var(--a-danger)" }}>{errors.email}</small>}
                </label>
              </div>
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
                <button className="a-btn a-btn-primary" type="submit" disabled={!dirty || saving}>
                  {saving ? "Saving…" : "Save details"}
                </button>
              </div>
            </div>
          </form>

          <form className="a-card" onSubmit={changePassword}>
            <div className="a-card-head">
              <div className="a-card-title">Password</div>
            </div>
            <div className="a-card-body">
              <div className="a-form-grid">
                <label className="a-field full">
                  <span>Current password</span>
                  <input className="a-input" type="password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
                </label>
                <label className="a-field">
                  <span>New password</span>
                  <input className="a-input" type="password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
                </label>
                <label className="a-field">
                  <span>Repeat new password</span>
                  <input className="a-input" type="password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} />
                </label>
                {pw.next && (
                  <div className="full">
                    <div className="a-strength">
                      <i style={{ width: st.w, background: st.c }} />
                    </div>
                    <small className="a-card-note">{st.t}</small>
                  </div>
                )}
              </div>
              {pwErr && (
                <div className="a-error" style={{ marginTop: 14, marginBottom: 0 }} role="alert">
                  {pwErr}
                </div>
              )}
              <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 18 }}>
                <button className="a-btn a-btn-primary" type="submit" disabled={pwSaving || !pw.current || !pw.next || !pw.confirm}>
                  {pwSaving ? "Changing…" : "Change password"}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </Page>
  );
}
