import React, { useCallback, useEffect, useMemo, useState } from "react";
import SearchRounded from "@mui/icons-material/SearchRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import PeopleAltOutlined from "@mui/icons-material/PeopleAltOutlined";
import { api, errMsg, imgUrl, fmtDate, AVATAR_FALLBACK } from "../api";
import { Page, PageHeader, Loading, Empty, ErrorBar, Drawer, Confirm, useToast } from "../ui";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Users({ me }) {
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [role, setRole] = useState("all");
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const myId = me?._id || me?.id;

  const load = useCallback(async () => {
    setError("");
    try {
      const { data } = await api.get("/api/users/get-all-user");
      setUsers(Array.isArray(data) ? data : data?.users || []);
    } catch (e) {
      setError(errMsg(e, "Couldn't load customers."));
      setUsers((u) => u || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (users || [])
      .filter((u) => role === "all" || (u.role || "user") === role)
      .filter((u) => !term || [u.fullName, u.username, u.email, u.phone].some((x) => String(x || "").toLowerCase().includes(term)))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  }, [users, q, role]);

  const openEdit = (u) => {
    setEditing(u);
    setForm({ fullName: u.fullName || "", username: u.username || "", email: u.email || "", phone: u.phone || "", role: u.role || "user" });
    setErrors({});
  };

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const save = async () => {
    const errs = {};
    if (!form.username.trim()) errs.username = "Username is required.";
    if (!EMAIL_RE.test(form.email.trim())) errs.email = "Enter a valid email.";
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSaving(true);
    try {
      const body = {
        fullName: form.fullName.trim(),
        username: form.username.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        role: editing._id === myId ? "admin" : form.role,
      };
      const { data } = await api.put(`/api/users/update/${editing._id}`, body);
      const updated = data?.user || { ...editing, ...body };
      setUsers((l) => l.map((u) => (u._id === editing._id ? { ...u, ...updated } : u)));
      toast("Customer saved");
      setEditing(null);
    } catch (e) {
      toast(errMsg(e, "Couldn't save changes."), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/users/delete/${toDelete._id}`);
      setUsers((l) => l.filter((u) => u._id !== toDelete._id));
      toast("Account deleted");
      setToDelete(null);
    } catch (e) {
      toast(errMsg(e, "Couldn't delete the account."), "error");
    } finally {
      setDeleting(false);
    }
  };

  if (!users) return <Loading />;
  const admins = users.filter((u) => u.role === "admin").length;

  return (
    <Page>
      <PageHeader title="Customers" sub={`${users.length} accounts · ${admins} ${admins === 1 ? "admin" : "admins"}`} />

      <ErrorBar message={error} onRetry={load} />

      <section className="a-card">
        <div className="a-toolbar">
          <label className="a-search">
            <SearchRounded />
            <input
              className="a-input"
              placeholder="Search name, username, email or phone"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search customers"
            />
          </label>
          <div className="a-seg" role="tablist" aria-label="Role">
            {[
              ["all", "Everyone", users.length],
              ["user", "Customers", users.length - admins],
              ["admin", "Admins", admins],
            ].map(([k, label, n]) => (
              <button key={k} role="tab" aria-selected={role === k} className={role === k ? "on" : ""} onClick={() => setRole(k)}>
                {label}
                <em>{n}</em>
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <Empty title="No one matches" icon={<PeopleAltOutlined />}>
            Try another search.
          </Empty>
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th className="a-hide-sm">Email</th>
                  <th className="a-hide-sm">Phone</th>
                  <th>Role</th>
                  <th className="a-hide-sm">Joined</th>
                  <th className="actions">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((u) => {
                  const isMe = u._id === myId;
                  return (
                    <tr key={u._id}>
                      <td>
                        <div className="a-cell-main">
                          <img
                            className="a-avatar"
                            src={imgUrl(u.profileImage) || AVATAR_FALLBACK}
                            alt=""
                            loading="lazy"
                            onError={(e) => {
                              e.currentTarget.src = AVATAR_FALLBACK;
                            }}
                          />
                          <div style={{ minWidth: 0 }}>
                            <b>
                              {u.fullName || u.username}
                              {isMe && <span className="a-card-note"> (you)</span>}
                            </b>
                            <small>@{u.username}</small>
                          </div>
                        </div>
                      </td>
                      <td className="a-hide-sm">{u.email}</td>
                      <td className="a-hide-sm">{u.phone || "—"}</td>
                      <td>
                        {u.role === "admin" ? <span className="a-badge admin plain">Admin</span> : <span className="a-badge plain">Customer</span>}
                      </td>
                      <td className="a-hide-sm">{fmtDate(u.createdAt)}</td>
                      <td className="actions">
                        <button className="a-icon-btn" onClick={() => openEdit(u)} aria-label={`Edit ${u.username}`} title="Edit">
                          <EditOutlined />
                        </button>
                        {!isMe && (
                          <button className="a-icon-btn danger" onClick={() => setToDelete(u)} aria-label={`Delete ${u.username}`} title="Delete">
                            <DeleteOutlineRounded />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer
        open={!!editing}
        title="Edit account"
        onClose={() => setEditing(null)}
        footer={
          <>
            <button className="a-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="a-btn a-btn-primary" onClick={save} disabled={saving}>
              {saving ? "Saving…" : "Save changes"}
            </button>
          </>
        }
      >
        {editing && (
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
            <label className="a-field full">
              <span>Role</span>
              <select className="a-select" value={form.role} onChange={set("role")} disabled={editing._id === myId}>
                <option value="user">Customer</option>
                <option value="admin">Admin — full access to this dashboard</option>
              </select>
              {editing._id === myId && <small>You can't change your own role.</small>}
            </label>
          </div>
        )}
      </Drawer>

      <Confirm
        open={!!toDelete}
        title={`Delete ${toDelete?.fullName || toDelete?.username || "this account"}?`}
        body="They won't be able to log in, and this can't be undone."
        busy={deleting}
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      />
    </Page>
  );
}
