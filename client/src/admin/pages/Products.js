import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import AddRounded from "@mui/icons-material/AddRounded";
import SearchRounded from "@mui/icons-material/SearchRounded";
import EditOutlined from "@mui/icons-material/EditOutlined";
import DeleteOutlineRounded from "@mui/icons-material/DeleteOutlineRounded";
import AddPhotoAlternateOutlined from "@mui/icons-material/AddPhotoAlternateOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import { api, errMsg, imgUrl, money } from "../api";
import { Page, PageHeader, Loading, Empty, ErrorBar, Drawer, Confirm, useToast } from "../ui";

const LOW = 5;
const EMPTY = {
  prodName: "",
  prodDescription: "",
  prodPrice: "",
  discount: 0,
  prodStock: "",
  prodBrand: "",
  prodCategory: "",
  isFeatured: false,
};

const finalPrice = (p) => Number(p.prodPrice || 0) * (1 - Number(p.discount || 0) / 100);

function StockBadge({ n }) {
  const v = Number(n || 0);
  if (v <= 0) return <span className="a-badge low">Out of stock</span>;
  if (v <= LOW) return <span className="a-badge pending">{v} left</span>;
  return <span className="a-badge ok">{v} in stock</span>;
}

function validate(f, isNew, file) {
  const e = {};
  if (!f.prodName.trim()) e.prodName = "Add a product name.";
  if (!f.prodDescription.trim()) e.prodDescription = "Add a short description.";
  if (!(Number(f.prodPrice) > 0)) e.prodPrice = "Price must be more than 0.";
  const d = Number(f.discount);
  if (!(d >= 0 && d <= 90)) e.discount = "Use 0–90%.";
  const s = Number(f.prodStock);
  if (!(Number.isInteger(s) && s >= 0)) e.prodStock = "Use a whole number, 0 or more.";
  if (isNew && !file) e.image = "Add a product photo.";
  return e;
}

export default function Products() {
  const toast = useToast();
  const [products, setProducts] = useState(null);
  const [categories, setCategories] = useState([]);
  const [error, setError] = useState("");
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [view, setView] = useState("all");

  const [editing, setEditing] = useState(null); // null | "new" | product
  const [form, setForm] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState("");
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      const [p, c] = await Promise.all([api.get("/api/products/getall"), api.get("/api/categories/getAll")]);
      setProducts(Array.isArray(p.data) ? p.data : []);
      setCategories(Array.isArray(c.data) ? c.data : []);
    } catch (e) {
      setError(errMsg(e, "Couldn't load products."));
      setProducts((x) => x || []);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // free the local preview URL when it changes
  useEffect(() => () => preview.startsWith("blob:") && URL.revokeObjectURL(preview), [preview]);

  const onDrop = useCallback((accepted) => {
    const f = accepted[0];
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setErrors((e) => ({ ...e, image: undefined }));
  }, []);
  const { getRootProps, getInputProps, isDragActive, fileRejections } = useDropzone({
    onDrop,
    multiple: false,
    maxSize: 5 * 1024 * 1024,
    accept: { "image/*": [".jpg", ".jpeg", ".png", ".webp", ".gif"] },
  });

  const openNew = () => {
    setEditing("new");
    setForm(EMPTY);
    setFile(null);
    setPreview("");
    setErrors({});
  };

  const openEdit = (p) => {
    setEditing(p);
    setForm({
      prodName: p.prodName || "",
      prodDescription: p.prodDescription || "",
      prodPrice: p.prodPrice ?? "",
      discount: p.discount || 0,
      prodStock: p.prodStock ?? "",
      prodBrand: p.prodBrand || "",
      prodCategory: p.prodCategory?._id || p.prodCategory || "",
      isFeatured: !!p.isFeatured,
    });
    setFile(null);
    setPreview(imgUrl(p.prodImage));
    setErrors({});
  };

  const set = (k) => (e) => {
    const v = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((x) => ({ ...x, [k]: undefined }));
  };

  const save = async () => {
    const isNew = editing === "new";
    const errs = validate(form, isNew, file);
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = new FormData();
    body.append("prodName", form.prodName.trim());
    body.append("prodDescription", form.prodDescription.trim());
    body.append("prodPrice", String(Number(form.prodPrice)));
    body.append("discount", String(Number(form.discount)));
    body.append("prodStock", String(Number(form.prodStock)));
    body.append("prodBrand", form.prodBrand.trim());
    if (form.prodCategory) body.append("prodCategory", form.prodCategory);
    body.append("isFeatured", String(form.isFeatured));
    if (file) body.append("prodImage", file);

    setSaving(true);
    try {
      if (isNew) await api.post("/api/products/create", body);
      else await api.put(`/api/products/update/${editing._id}`, body);
      toast(isNew ? "Product added" : "Product saved");
      setEditing(null);
      load();
    } catch (e) {
      toast(errMsg(e, "Couldn't save the product."), "error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    setDeleting(true);
    try {
      await api.delete(`/api/products/delete/${toDelete._id}`);
      setProducts((l) => l.filter((p) => p._id !== toDelete._id));
      toast("Product deleted");
      setToDelete(null);
    } catch (e) {
      toast(errMsg(e, "Couldn't delete the product."), "error");
    } finally {
      setDeleting(false);
    }
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (products || []).filter((p) => {
      if (cat !== "all" && (p.prodCategory?._id || p.prodCategory) !== cat) return false;
      if (view === "featured" && !p.isFeatured) return false;
      if (view === "low" && Number(p.prodStock || 0) > LOW) return false;
      if (!term) return true;
      return [p.prodName, p.prodBrand, p.prodCategory?.name].some((x) => String(x || "").toLowerCase().includes(term));
    });
  }, [products, q, cat, view]);

  if (!products) return <Loading />;
  const lowCount = products.filter((p) => Number(p.prodStock || 0) <= LOW).length;
  const featuredCount = products.filter((p) => p.isFeatured).length;

  return (
    <Page>
      <PageHeader
        title="Products"
        sub={`${products.length} products${lowCount ? ` · ${lowCount} low on stock` : ""}`}
      >
        <button className="a-btn a-btn-primary" onClick={openNew}>
          <AddRounded /> New product
        </button>
      </PageHeader>

      <ErrorBar message={error} onRetry={load} />

      <section className="a-card">
        <div className="a-toolbar">
          <label className="a-search">
            <SearchRounded />
            <input
              className="a-input"
              placeholder="Search name, brand or category"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              aria-label="Search products"
            />
          </label>
          <select className="a-select" style={{ width: 190 }} value={cat} onChange={(e) => setCat(e.target.value)} aria-label="Category">
            <option value="all">All categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
          <div className="a-seg" role="tablist" aria-label="View">
            {[
              ["all", "All", products.length],
              ["featured", "Featured", featuredCount],
              ["low", "Low stock", lowCount],
            ].map(([k, label, n]) => (
              <button key={k} role="tab" aria-selected={view === k} className={view === k ? "on" : ""} onClick={() => setView(k)}>
                {label}
                <em>{n}</em>
              </button>
            ))}
          </div>
        </div>

        {list.length === 0 ? (
          <Empty title={products.length ? "No products match" : "No products yet"} icon={<Inventory2Outlined />}>
            {products.length ? (
              "Try another search or filter."
            ) : (
              <button className="a-btn a-btn-primary" style={{ marginTop: 12 }} onClick={openNew}>
                <AddRounded /> Add your first product
              </button>
            )}
          </Empty>
        ) : (
          <div className="a-table-wrap">
            <table className="a-table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="a-hide-sm">Category</th>
                  <th className="num">Price</th>
                  <th>Stock</th>
                  <th className="a-hide-sm">Featured</th>
                  <th className="actions">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {list.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="a-cell-main">
                        <img className="a-thumb" src={imgUrl(p.prodImage)} alt="" loading="lazy" />
                        <div style={{ minWidth: 0 }}>
                          <b>{p.prodName}</b>
                          <small>{p.prodBrand || "No brand"}</small>
                        </div>
                      </div>
                    </td>
                    <td className="a-hide-sm">{p.prodCategory?.name || "—"}</td>
                    <td className="num">
                      {Number(p.discount) > 0 && <span className="a-strike">{money(p.prodPrice)}</span>}
                      <b>{money(finalPrice(p))}</b>
                      {Number(p.discount) > 0 && (
                        <div className="a-card-note" style={{ color: "var(--a-primary)" }}>
                          {p.discount}% off
                        </div>
                      )}
                    </td>
                    <td>
                      <StockBadge n={p.prodStock} />
                    </td>
                    <td className="a-hide-sm">{p.isFeatured ? <span className="a-badge gold plain">Featured</span> : <span className="a-card-note">—</span>}</td>
                    <td className="actions">
                      <button className="a-icon-btn" onClick={() => openEdit(p)} aria-label={`Edit ${p.prodName}`} title="Edit">
                        <EditOutlined />
                      </button>
                      <button className="a-icon-btn danger" onClick={() => setToDelete(p)} aria-label={`Delete ${p.prodName}`} title="Delete">
                        <DeleteOutlineRounded />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <Drawer
        open={!!editing}
        title={editing === "new" ? "New product" : "Edit product"}
        onClose={() => setEditing(null)}
        footer={
          <>
            <button className="a-btn" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="a-btn a-btn-primary" onClick={save} disabled={saving}>
              {saving ? "Saving…" : editing === "new" ? "Add product" : "Save changes"}
            </button>
          </>
        }
      >
        <div className="a-form-grid">
          <div className="full">
            <div {...getRootProps({ className: `a-drop${isDragActive ? " active" : ""}` })}>
              <input {...getInputProps()} aria-label="Product photo" />
              {preview ? <img src={preview} alt="" /> : <div className="ph"><AddPhotoAlternateOutlined /></div>}
              <div>
                <b>{preview ? "Replace photo" : "Add a photo"}</b>
                <small>Drop an image here or click to choose. JPG, PNG or WebP, up to 5 MB.</small>
              </div>
            </div>
            {(errors.image || fileRejections.length > 0) && (
              <small style={{ color: "var(--a-danger)" }}>{errors.image || "That file is too big or not an image."}</small>
            )}
          </div>

          <label className="a-field full">
            <span>Name</span>
            <input className="a-input" value={form.prodName} onChange={set("prodName")} maxLength={120} />
            {errors.prodName && <small style={{ color: "var(--a-danger)" }}>{errors.prodName}</small>}
          </label>

          <label className="a-field full">
            <span>Description</span>
            <textarea className="a-textarea" value={form.prodDescription} onChange={set("prodDescription")} maxLength={2000} />
            {errors.prodDescription && <small style={{ color: "var(--a-danger)" }}>{errors.prodDescription}</small>}
          </label>

          <label className="a-field">
            <span>Price (USD)</span>
            <input className="a-input" type="number" min="0" step="0.01" inputMode="decimal" value={form.prodPrice} onChange={set("prodPrice")} />
            {errors.prodPrice && <small style={{ color: "var(--a-danger)" }}>{errors.prodPrice}</small>}
          </label>

          <label className="a-field">
            <span>Discount (%)</span>
            <input className="a-input" type="number" min="0" max="90" step="1" value={form.discount} onChange={set("discount")} />
            {errors.discount ? (
              <small style={{ color: "var(--a-danger)" }}>{errors.discount}</small>
            ) : (
              Number(form.prodPrice) > 0 && <small>Customers pay {money(finalPrice(form))}</small>
            )}
          </label>

          <label className="a-field">
            <span>Stock</span>
            <input className="a-input" type="number" min="0" step="1" value={form.prodStock} onChange={set("prodStock")} />
            {errors.prodStock && <small style={{ color: "var(--a-danger)" }}>{errors.prodStock}</small>}
          </label>

          <label className="a-field">
            <span>Brand</span>
            <input className="a-input" value={form.prodBrand} onChange={set("prodBrand")} maxLength={60} />
          </label>

          <label className="a-field full">
            <span>Category</span>
            <select className="a-select" value={form.prodCategory} onChange={set("prodCategory")}>
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <label className="a-switch full">
            <input type="checkbox" checked={form.isFeatured} onChange={set("isFeatured")} />
            Show on the home page as featured
          </label>
        </div>
      </Drawer>

      <Confirm
        open={!!toDelete}
        title={`Delete “${toDelete?.prodName || ""}”?`}
        body="It will be removed from the store right away. This can't be undone."
        busy={deleting}
        onConfirm={remove}
        onClose={() => setToDelete(null)}
      />
    </Page>
  );
}
