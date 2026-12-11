import { API_BASE } from "../config";
import { optimizeImg } from "../utils/img";
// src/pages/ProductsPage.jsx
import React, { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useSearchParams, useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { FiSearch, FiX, FiMinus, FiPlus, FiShoppingCart, FiStar } from "react-icons/fi";
import "../styles/products.css";
import { EASE } from "../motion/motion";
import ProductRevealCard from "./ProductRevealCard";

const IMG_BASE = `${API_BASE}/uploads`;

const SORTS = [
  { value: "newest", label: "Newest" },
  { value: "name", label: "Name, A to Z" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
];

export default function ProductsPage({ darkMode }) {
  const [products, setProducts] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const reduce = useReducedMotion();

  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  // UI state
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [priceMax, setPriceMax] = useState("");
  const [selectedCatId, setSelectedCatId] = useState("all");

  // Modal
  const [active, setActive] = useState(null);
  const [qty, setQty] = useState(1);

  // Toast
  const [snack, setSnack] = useState({ open: false, text: "", variant: "success" });
  const showSnack = (text, variant = "success", ms = 2500) => {
    setSnack({ open: true, text, variant });
    window.clearTimeout(showSnack._t);
    showSnack._t = window.setTimeout(() => setSnack((s) => ({ ...s, open: false })), ms);
  };

  // Helpers
  const getImageUrl = (v) => {
    if (!v) return "https://via.placeholder.com/800x600?text=No+Image";
    return v.startsWith("http") ? optimizeImg(v, 800) : `${IMG_BASE}/${String(v).replace(/\\/g, "/")}`;
  };
  const sameId = (a, b) => String(a || "").toLowerCase() === String(b || "").toLowerCase();
  const catIdOf = (p) => {
    const pc = p.prodCategory;
    return typeof pc === "object" && pc !== null ? pc._id : pc;
  };
  const money = (n) => `JD ${Number(n || 0).toFixed(2)}`;

  const stockLevel = (n) => {
    const s = Number(n ?? 0);
    if (s <= 0) return "out";
    if (s <= 5) return "low";
    return "in";
  };
  const stockText = (n) => {
    const s = Number(n ?? 0);
    if (s <= 0) return "Out of stock";
    if (s === 1) return "Only 1 left";
    if (s <= 5) return `${s} left`;
    return `In stock (${s})`;
  };

  // Fetchers
  const fetchProducts = async () => {
    const res = await axios.get(`${API_BASE}/api/products/getall`);
    setProducts(res.data || []);
  };
  const fetchCategories = async () => {
    const res = await axios.get(`${API_BASE}/api/categories/getAll`);
    setCats(res.data || []);
  };

  // Effects
  useEffect(() => {
    const urlCat = searchParams.get("category");
    if (urlCat) setSelectedCatId(urlCat);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const run = async () => {
      setLoading(true);
      try {
        await Promise.all([fetchProducts(), fetchCategories()]);
        setLoadError("");
      } catch (err) {
        console.error(err);
        setLoadError("Couldn't load products. Check your connection and try again.");
      }
      setLoading(false);
    };
    run();
  }, []);

  // Links like /products?productId=... (from the home page) open that product
  useEffect(() => {
    const pid = searchParams.get("productId");
    if (!pid || !products.length) return;
    const p = products.find((x) => sameId(x._id, pid));
    if (p) openProduct(p);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products]);

  // Close the dialog with Escape
  useEffect(() => {
    if (!active) return;
    const onKey = (e) => e.key === "Escape" && setActive(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active]);

  const countByCat = useMemo(() => {
    const m = {};
    products.forEach((p) => {
      const id = String(catIdOf(p));
      m[id] = (m[id] || 0) + 1;
    });
    return m;
  }, [products]);

  // Filter + sort
  const shown = useMemo(() => {
    let list = [...products];

    if (selectedCatId !== "all") list = list.filter((p) => sameId(catIdOf(p), selectedCatId));

    if (query.trim()) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          String(p.prodName || "").toLowerCase().includes(q) ||
          String(p.prodDescription || "").toLowerCase().includes(q) ||
          String(p.prodBrand || "").toLowerCase().includes(q)
      );
    }

    if (priceMax !== "" && !Number.isNaN(Number(priceMax))) {
      const mx = Number(priceMax);
      list = list.filter((p) => Number(p.prodPrice || 0) <= mx);
    }

    if (sort === "price-asc") list.sort((a, b) => Number(a.prodPrice || 0) - Number(b.prodPrice || 0));
    else if (sort === "price-desc") list.sort((a, b) => Number(b.prodPrice || 0) - Number(a.prodPrice || 0));
    else if (sort === "name") list.sort((a, b) => String(a.prodName || "").localeCompare(String(b.prodName || "")));
    else list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));

    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [products, selectedCatId, query, priceMax, sort]);

  // Cart
  const addToCart = async (product, quantity = 1) => {
    try {
      const raw = localStorage.getItem("token") || "";
      const token = raw.startsWith("Bearer ") ? raw.slice(7) : raw;
      if (!token) {
        showSnack("Log in to add items to your cart.", "error", 2800);
        return;
      }
      const q = Math.max(1, Number(quantity) || 1);
      await axios.post(
        `${API_BASE}/api/cart/add-to-cart`,
        { productId: product._id, quantity: q },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      try {
        window.dispatchEvent(new CustomEvent("cart:delta", { detail: { delta: q } }));
        if (typeof window.onCartDelta === "function") window.onCartDelta(q);
        localStorage.setItem("__cart_delta_ping__", String(Date.now()));
      } catch {}
      showSnack(q > 1 ? `Added ${q} × ${product.prodName} to your cart.` : `Added ${product.prodName} to your cart.`, "success", 2400);
    } catch (e) {
      const msg = e?.response?.data?.message || e?.message || "Couldn't add this product.";
      console.error("AddToCart error:", e?.response?.data || e);
      showSnack(msg, "error", 3200);
    }
  };

  const selectCategory = (catValue) => {
    setSelectedCatId(catValue);
    const sp = new URLSearchParams(searchParams);
    if (catValue === "all") sp.delete("category");
    else sp.set("category", catValue);
    navigate({ search: `?${sp.toString()}` }, { replace: true });
  };

  const openProduct = (p) => {
    setQty(1);
    setActive(p);
  };

  const clearFilters = () => {
    setQuery("");
    setPriceMax("");
    selectCategory("all");
  };

  const activeCat = cats.find((c) => sameId(c._id || c.id, selectedCatId));
  const title = activeCat ? activeCat.name : "All products";
  const hasFilters = query.trim() || priceMax !== "" || selectedCatId !== "all";

  const chips = [
    activeCat && { key: "cat", label: activeCat.name, clear: () => selectCategory("all") },
    query.trim() && { key: "q", label: `“${query.trim()}”`, clear: () => setQuery("") },
    priceMax !== "" && { key: "max", label: `Up to JD ${priceMax}`, clear: () => setPriceMax("") },
  ].filter(Boolean);

  const activeStock = active ? Number(active.prodStock ?? 0) : 0;

  return (
    <div className={`shop ${darkMode ? "shop--dark" : "shop--light"}`}>
      <div className="shop-inner">
        {/* Title = the active category */}
        <header className="shop-head">
          <div className="shop-title-row">
            <AnimatePresence mode="wait" initial={false}>
              <motion.h1
                key={title}
                className="shop-title"
                initial={reduce ? false : { opacity: 0, y: 28, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                exit={reduce ? undefined : { opacity: 0, y: -18, filter: "blur(6px)" }}
                transition={{ duration: 0.45, ease: EASE }}
              >
                {title}
              </motion.h1>
            </AnimatePresence>
            <p className="shop-count" aria-live="polite">
              {loading ? "Loading products…" : `${shown.length} of ${products.length} products`}
            </p>
          </div>

          <nav className="shop-rail" aria-label="Categories">
            {[{ _id: "all", name: "All" }, ...cats].map((c) => {
              const id = String(c._id || c.id);
              const on = id === "all" ? selectedCatId === "all" : sameId(selectedCatId, id);
              const n = id === "all" ? products.length : countByCat[id] || 0;
              return (
                <button
                  key={id}
                  type="button"
                  className={`shop-cat ${on ? "is-on" : ""}`}
                  aria-pressed={on}
                  onClick={() => selectCategory(id)}
                >
                  {on && (
                    <motion.span
                      layoutId="shop-pill"
                      className="shop-pill"
                      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 34 }}
                    />
                  )}
                  <span className="shop-cat-label">{c.name || "Category"}</span>
                  <span className="shop-cat-n">{n}</span>
                </button>
              );
            })}
          </nav>
        </header>

        {/* Toolbar */}
        <div className="shop-toolbar">
          <label className="shop-search">
            <FiSearch aria-hidden />
            <input
              type="search"
              placeholder="Search by name, brand or description"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search products"
            />
            {query && (
              <button type="button" className="shop-icon-btn" onClick={() => setQuery("")} aria-label="Clear search">
                <FiX />
              </button>
            )}
          </label>

          <label className="shop-field">
            <span>Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value)}>
              {SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
          </label>

          <label className="shop-field shop-field--price">
            <span>Max price</span>
            <input
              type="number"
              min="0"
              step="1"
              inputMode="numeric"
              placeholder="Any"
              value={priceMax}
              onChange={(e) => setPriceMax(e.target.value)}
            />
            <em>JD</em>
          </label>
        </div>

        {/* Active filters */}
        <AnimatePresence initial={false}>
          {chips.length > 0 && (
            <motion.div
              className="shop-chips"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              transition={{ duration: 0.25, ease: EASE }}
            >
              <AnimatePresence initial={false}>
                {chips.map((c) => (
                  <motion.button
                    key={c.key}
                    type="button"
                    className="shop-chip"
                    onClick={c.clear}
                    layout
                    initial={{ opacity: 0, scale: 0.85 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.85 }}
                    aria-label={`Remove filter ${c.label}`}
                  >
                    {c.label} <FiX aria-hidden />
                  </motion.button>
                ))}
              </AnimatePresence>
              {chips.length > 1 && (
                <button type="button" className="shop-clear" onClick={clearFilters}>Clear all</button>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Grid */}
        {loading ? (
          <div className="shop-grid" aria-busy="true">
            {Array.from({ length: 8 }).map((_, i) => <div key={i} className="shop-skel" />)}
          </div>
        ) : loadError ? (
          <div className="shop-empty">
            <p className="shop-empty-title">{loadError}</p>
            <button type="button" className="shop-btn" onClick={() => window.location.reload()}>Reload page</button>
          </div>
        ) : shown.length === 0 ? (
          <div className="shop-empty">
            <p className="shop-empty-title">
              {products.length === 0 ? "No products yet." : "Nothing matches these filters."}
            </p>
            {hasFilters && products.length > 0 && (
              <button type="button" className="shop-btn" onClick={clearFilters}>Clear filters</button>
            )}
          </div>
        ) : (
          <motion.div className="shop-grid" layout>
            <AnimatePresence mode="popLayout">
              {shown.map((p, i) => (
                <motion.div
                  key={p._id}
                  className="prc-cell"
                  layout
                  initial={{ opacity: 0, scale: 0.94, y: 18 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9, transition: { duration: 0.2 } }}
                  transition={{ duration: 0.5, ease: EASE, delay: Math.min(i, 8) * 0.04 }}
                >
                  <ProductRevealCard
                    id={p._id}
                    name={p.prodName}
                    price={money(p.prodPrice)}
                    image={getImageUrl(p.prodImage)}
                    description={p.prodDescription}
                    rating={p.prodRating}
                    reviewCount={p.prodReviews}
                    stockBadge={{ className: stockLevel(p.prodStock), text: stockText(p.prodStock) }}
                    facts={[
                      { label: "Brand", value: p.prodBrand || "—" },
                      { label: "Category", value: p.prodCategory?.name || "—" },
                    ]}
                    onAdd={() => addToCart(p)}
                    onDetails={() => openProduct(p)}
                  />
                </motion.div>
              ))}
            </AnimatePresence>
          </motion.div>
        )}
      </div>

      {/* Product dialog */}
      <AnimatePresence>
        {active && (
          <motion.div
            className="shop-backdrop"
            onClick={() => setActive(null)}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          >
            <motion.div
              className="shop-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="shop-dialog-title"
              onClick={(e) => e.stopPropagation()}
              initial={{ opacity: 0, y: 40, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 24, scale: 0.97 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 320, damping: 30 }}
            >
              <button type="button" className="shop-icon-btn shop-dialog-x" onClick={() => setActive(null)} aria-label="Close" autoFocus>
                <FiX />
              </button>

              <div className="shop-dialog-media">
                <img src={getImageUrl(active.prodImage)} alt={active.prodName} />
              </div>

              <div className="shop-dialog-body">
                {active.prodCategory?.name && <p className="shop-dialog-cat">{active.prodCategory.name}</p>}
                <h2 id="shop-dialog-title" className="shop-dialog-title">{active.prodName}</h2>

                <div className="shop-dialog-meta">
                  <span className="shop-dialog-price">{money(active.prodPrice)}</span>
                  <span className={`prc-badge shop-dialog-stock ${stockLevel(active.prodStock)}`}>{stockText(active.prodStock)}</span>
                </div>

                {Number(active.prodReviews) > 0 && (
                  <p className="shop-dialog-rating">
                    <FiStar aria-hidden /> {Number(active.prodRating).toFixed(1)} from {active.prodReviews} reviews
                  </p>
                )}

                <p className="shop-dialog-desc">{active.prodDescription || "No description yet."}</p>

                {active.prodBrand && (
                  <dl className="shop-dialog-facts">
                    <div><dt>Brand</dt><dd>{active.prodBrand}</dd></div>
                    {active.prodCategory?.name && <div><dt>Category</dt><dd>{active.prodCategory.name}</dd></div>}
                  </dl>
                )}

                <div className="shop-dialog-actions">
                  <div className="shop-qty" aria-label="Quantity">
                    <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Decrease quantity"><FiMinus /></button>
                    <motion.span key={qty} initial={reduce ? false : { y: -6, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{qty}</motion.span>
                    <button type="button" onClick={() => setQty((q) => Math.min(Math.max(activeStock, 1), q + 1))} disabled={qty >= activeStock} aria-label="Increase quantity"><FiPlus /></button>
                  </div>
                  <button
                    type="button"
                    className="shop-btn shop-btn--cta"
                    disabled={activeStock <= 0}
                    onClick={() => addToCart(active, qty)}
                  >
                    <FiShoppingCart aria-hidden /> {activeStock <= 0 ? "Out of stock" : "Add to cart"}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Toast */}
      <AnimatePresence>
        {snack.open && (
          <motion.div
            className={`shop-toast ${snack.variant}`}
            role="status"
            initial={{ opacity: 0, y: 24, x: "-50%" }}
            animate={{ opacity: 1, y: 0, x: "-50%" }}
            exit={{ opacity: 0, y: 16, x: "-50%" }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
          >
            <span>{snack.text}</span>
            <button type="button" className="shop-icon-btn" onClick={() => setSnack((s) => ({ ...s, open: false }))} aria-label="Dismiss">
              <FiX />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
