import React, { useCallback, useEffect, useMemo, useState } from "react";
import AddRounded from "@mui/icons-material/AddRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import { api, errMsg } from "../api";
import { Page, PageHeader, Loading, Empty, ErrorBar, Confirm, useToast } from "../ui";

export default function Categories() {
  const toast = useToast();
  const [rows, setRows] = useState(null);
  const [products, setProducts] = useState([]);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [adding, setAdding] = useState(false);
  const [editId, setEditId] = useState(null);
  const [editName, setEditName] = useState("");
  const [toDelete, setToDelete] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [c, p] = await Promise.all([api.get("/api/categories/getAll"), api.get("/api/products/getall")]);
      setRows(Array.isArray(c.data) ? c.data : []);
      setProducts(Array.isArray(p.data) ? p.data : []);
    } catch (e) {
      setError(errMsg(e, "Couldn't load categories."));
      setRows((r) => r || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const counts = useMemo(() => {
    const m = {};
    products.forEach((p) => {
      const id = p.prodCategory?._id || p.prodCategory;
      if (id) m[id] = (m[id] || 0) + 1;
    });
    return m;
  }, [products]);

  const exists = (n, exceptId) =>
    (rows || []).some((r) => r._id !== exceptId && r.name.trim().toLowerCase() === n.trim().toLowerCase());

  const add = async (e) => {
    e.preventDefault();
    const n = name.trim();
    if (!n) return;
    if (exists(n)) return toast("That category already exists.", "error");
    setAdding(true);
    try {
      await api.post("/api/categories/create", { name: n });
      setName("");
      toast(`“${n}” added`);
      load();
    } catch (err) {
      toast(errMsg(err, "Couldn't add the category."), "error");
    } finally {
      setAdding(false);
    }
  };

  const saveEdit = async (id) => {
    const n = editName.trim();
    if (!n) return;
    if (exists(n, id)) return toast("That category already exists.", "error");
    try {
      await api.put(`/api/categories/update/${id}`, { name: n });
      setRows((l) => l.map((r) => (r._id === id ? { ...r, name: n } : r)));
      setEditId(null);
      toast("Category renamed");
    } catch (err) {
      toast(errMsg(err, "Couldn't rename the category."), "error");
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await api.delete(`/api/categories/delete/${toDelete._id}`);
      setRows((l) => l.filter((r) => r._id !== toDelete._id));
      toast("Category deleted");
      setToDelete(null);
    } catch (err) {
      toast(errMsg(err, "Couldn't delete the category."), "error");
    } finally {
      setBusy(false);
    }
  };

  if (!rows) return <Loading />;
  const inUse = toDelete ? counts[toDelete._id] || 0 : 0;

  return (
    <Page>
      <PageHeader title="Categories" sub={`${rows.length} categories group your ${products.length} products.`} />

      <ErrorBar message={error} onRetry={load} />

      <section className="a-card" style={{ maxWidth: 760 }}>
        <form className="a-toolbar a-inline-form" onSubmit={add}>
          <input
            className="a-input"
            placeholder="New category name, e.g. Lighting"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={50}
            aria-label="New category name"
          />
          <button className="a-btn a-btn-primary" type="submit" disabled={adding || !name.trim()}>
            <AddRounded /> {adding ? "Adding…" : "Add"}
          </button>
        </form>

        {rows.length === 0 ? (
          <Empty title="No categories yet" icon={<CategoryOutlined />}>
            Add one above, then pick it when you create products.
          </Empty>
        ) : (
          <ul className="a-list">
            {rows.map((r) =>
              editId === r._id ? (
                <li key={r._id}>
                  <input
                    className="a-input"
                    autoFocus
                    value={editName}
                    maxLength={50}
                    onChange={(e) => setEditName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") saveEdit(r._id);
                      if (e.key === "Escape") setEditId(null);
                    }}
                    aria-label="Category name"
                  />
                  <button className="a-btn a-btn-primary a-btn-sm" onClick={() => saveEdit(r._id)}>
                    Save
                  </button>
                  <button className="a-btn a-btn-sm" onClick={() => setEditId(null)}>
                    Cancel
                  </button>
                </li>
              ) : (
                <li key={r._id}>
                  <span className="name">{r.name}</span>
                  <span className="count">
                    {counts[r._id] || 0} {(counts[r._id] || 0) === 1 ? "product" : "products"}
                  </span>
                  <button
                    className="a-icon-btn"
                    onClick={() => {
                      setEditId(r._id);
                      setEditName(r.name);
                    }}
                    aria-label={`Rename ${r.name}`}
                    title="Rename"
                  >
                    <EditOutlined />
                  </button>
                  <button className="a-icon-btn danger" onClick={() => setToDelete(r)} aria-label={`Delete ${r.name}`} title="Delete">
                    <DeleteOutlineRounded />
                  </button>
                </li>
              )
            )}
          </ul>
        )}
      </section>

      <Confirm
        open={!!toDelete}
        title={`Delete “${toDelete?.name || ""}”?`}
        body={
          inUse
            ? `${inUse} ${inUse === 1 ? "product uses" : "products use"} this category and will be left without one. This can't be undone.`
            : "This can't be undone."
        }
        busy={busy}
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      />
    </Page>
  );
}
