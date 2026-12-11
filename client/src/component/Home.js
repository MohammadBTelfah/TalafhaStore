import { API_BASE } from "../config";
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import axios from "axios";
import { FiArrowUpRight, FiTruck, FiCreditCard, FiShield, FiMessageCircle, FiPlus } from "react-icons/fi";
import { gsap, ScrollTrigger, SplitText, useGSAP } from "../motion/smooth";
import { getLenis } from "../motion/smooth";
import { LanternMark } from "../theme/Logo";
import { useToast, addToCart, imageUrl, jd } from "../theme/toast";
import ProductRevealCard from "./ProductRevealCard";
import "../styles/Home.css";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const scrollToId = (id) => {
  const el = document.getElementById(id);
  if (!el) return;
  const lenis = getLenis();
  if (lenis) lenis.scrollTo(el, { offset: -80 });
  else el.scrollIntoView({ behavior: "smooth", block: "start" });
};

/* ============================== Hero ============================== */
function Hero({ products, ready }) {
  const root = useRef(null);
  const picks = products.slice(0, 3);

  useGSAP((ctx, contextSafe) => {
    if (!ready || reduceMotion()) return;
    let split;
    const run = contextSafe(() => {
      split = SplitText.create(".q-hero-title", { type: "lines", mask: "lines", linesClass: "q-line" });
      const tl = gsap.timeline({ defaults: { ease: "power4.out" } });
      tl.from(".q-hero-lantern", { y: -60, rotate: -14, opacity: 0, duration: 1.1, ease: "elastic.out(1, 0.55)", transformOrigin: "50% 0%" })
        .from(".q-hero-glow", { scale: 0.2, opacity: 0, duration: 1.2, ease: "power2.out" }, "-=0.7")
        .from(".q-hero-lantern .q-lantern-window", { opacity: 0, duration: 0.5 }, "<0.1")
        .from(split.lines, { yPercent: 110, duration: 1, stagger: 0.1 }, "-=1.1")
        .from(".q-hero-lead, .q-hero-ctas", { y: 24, opacity: 0, duration: 0.8, stagger: 0.08 }, "-=0.6")
        .from(".q-hero-pick", { y: 60, opacity: 0, rotate: (i) => [-10, 4, 12][i] || 0, duration: 1, stagger: 0.1 }, "-=0.8");

      // gentle swing that keeps the lantern alive, plus a subtle scroll parallax
      gsap.to(".q-hero-lantern", { rotate: 3, duration: 2.6, ease: "sine.inOut", yoyo: true, repeat: -1, transformOrigin: "50% 0%", delay: 1.4 });
      gsap.to(".q-hero-art", { yPercent: 12, ease: "none", scrollTrigger: { trigger: root.current, start: "top top", end: "bottom top", scrub: true } });
    });
    // wait for the display font so the line split is measured correctly
    document.fonts.ready.then(run);
    return () => split && split.revert();
  }, { scope: root, dependencies: [ready] });

  return (
    <section className={`q-hero ${ready ? "is-ready" : ""}`} ref={root}>
      <div className="q-container q-hero-grid">
        <div className="q-hero-copy">
          <h1 className="q-hero-title q-display">Good things for your desk, bag and home.</h1>
          <p className="q-hero-lead q-lead">
            Headphones, keyboards, laptops and the small things that make them better. Picked with care, priced in JD, delivered across Jordan.
          </p>
          <div className="q-hero-ctas">
            <Link to="/products" className="q-btn q-btn--primary">Shop all products</Link>
            <button type="button" className="q-btn q-btn--ghost" onClick={() => scrollToId("categories")}>Browse categories</button>
          </div>
        </div>

        <div className="q-hero-art" aria-hidden="true">
          <div className="q-hero-glow" />
          <LanternMark size={150} className="q-hero-lantern" />
          <div className="q-hero-picks">
            {picks.map((p, i) => (
              <div key={p._id} className={`q-hero-pick q-hero-pick--${i}`}>
                <img src={imageUrl(p.prodImage, 600)} alt="" fetchPriority={i === 0 ? "high" : "auto"} decoding="async" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ============================ Perks ============================ */
const PERKS = [
  { icon: <FiTruck />, title: "Delivery across Jordan", text: "Order online and we bring it to your door." },
  { icon: <FiCreditCard />, title: "Cash or card", text: "Pay on delivery or by card at checkout." },
  { icon: <FiShield />, title: "Secure account", text: "Track every order from your profile." },
  { icon: <FiMessageCircle />, title: "Real people", text: "Questions? Our team answers from the contact page.", to: "/contact" },
];

function Perks() {
  return (
    <section className="q-perks" aria-label="Why shop with us">
      <ul className="q-container q-perks-list">
        {PERKS.map((p) => (
          <li key={p.title} className="q-perk">
            <span className="q-perk-icon" aria-hidden>{p.icon}</span>
            <div>
              <h3>{p.title}</h3>
              <p>{p.to ? <Link to={p.to}>{p.text}</Link> : p.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ================ Categories: an index with a cursor-following preview ================ */
function Categories({ products, cats }) {
  const root = useRef(null);
  const preview = useRef(null);
  const [hover, setHover] = useState(null);
  const navigate = useNavigate();

  const rows = useMemo(() => cats.map((c) => {
    const items = products.filter((p) => String(p.prodCategory?._id || p.prodCategory) === String(c._id));
    return { id: c._id, name: c.name, count: items.length, img: items[0] ? imageUrl(items[0].prodImage, 600) : null };
  }), [cats, products]);

  const { contextSafe } = useGSAP(() => {
    if (reduceMotion()) return;
    gsap.from(".q-cat-row", {
      y: 40, opacity: 0, stagger: 0.07, duration: 0.8, ease: "power3.out",
      scrollTrigger: { trigger: ".q-cat-list", start: "top 80%" },
    });
  }, { scope: root, dependencies: [rows.length], revertOnUpdate: true });

  const move = useRef(null);
  useGSAP(() => {
    if (!preview.current) return;
    move.current = {
      x: gsap.quickTo(preview.current, "x", { duration: 0.5, ease: "power3" }),
      y: gsap.quickTo(preview.current, "y", { duration: 0.5, ease: "power3" }),
    };
  }, { scope: root });

  const onMove = contextSafe((e) => {
    if (!move.current) return;
    const r = root.current.getBoundingClientRect();
    move.current.x(e.clientX - r.left);
    move.current.y(e.clientY - r.top);
  });

  return (
    <section id="categories" className="q-section q-cats" ref={root} onMouseMove={onMove}>
      <div className="q-container">
        <div className="q-section-head">
          <h2 className="q-h2">Shop by category</h2>
          <p className="q-lead">Start where you need something. Every category shows how many products are in stock today.</p>
        </div>

        <ul className="q-cat-list" onMouseLeave={() => setHover(null)}>
          {rows.map((c) => (
            <li key={c.id} className="q-cat-row">
              <button
                type="button"
                onMouseEnter={() => setHover(c)}
                onFocus={() => setHover(c)}
                onClick={() => navigate(`/products?category=${encodeURIComponent(c.id)}`)}
              >
                <span className="q-cat-name">{c.name}</span>
                <span className="q-cat-count">{c.count} {c.count === 1 ? "product" : "products"}</span>
                <FiArrowUpRight className="q-cat-arrow" aria-hidden />
              </button>
            </li>
          ))}
          {rows.length === 0 && <li className="q-cat-empty">Categories will show up here once they're added.</li>}
        </ul>
      </div>

      <div ref={preview} className={`q-cat-preview ${hover?.img ? "is-on" : ""}`} aria-hidden="true">
        {rows.map((c) => c.img && (
          <img key={c.id} src={c.img} alt="" className={hover?.id === c.id ? "is-on" : ""} />
        ))}
      </div>
    </section>
  );
}

/* ====== Featured: pinned horizontal scroll on large screens, a grid on small ones ====== */
function Featured({ products, loading, onAdd, onDetails }) {
  const root = useRef(null);
  const track = useRef(null);

  useGSAP(() => {
    if (reduceMotion() || !products.length) return;
    const mm = gsap.matchMedia();
    mm.add("(min-width: 900px)", () => {
      const distance = () => Math.max(0, track.current.scrollWidth - track.current.parentElement.clientWidth);
      gsap.to(track.current, {
        x: () => -distance(),
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top+=72",
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 0.8,
          invalidateOnRefresh: true,
        },
      });
    });
    return () => mm.revert();
  }, { scope: root, dependencies: [products.length], revertOnUpdate: true });

  return (
    <section id="featured" className="q-section q-featured" ref={root}>
      <div className="q-container q-featured-head">
        <div className="q-section-head">
          <h2 className="q-h2">Featured this week</h2>
          <p className="q-lead">Hover a product to see details, or add it straight to your cart.</p>
        </div>
        <Link to="/products" className="q-btn q-btn--ghost q-btn--sm">See all products</Link>
      </div>

      <div className="q-featured-viewport">
        <div className="q-featured-track" ref={track}>
          {loading
            ? Array.from({ length: 4 }).map((_, i) => <div key={i} className="q-skel q-featured-item" />)
            : products.map((p) => (
                <div key={p._id} className="q-featured-item">
                  <ProductRevealCard
                    id={p._id}
                    name={p.prodName}
                    price={jd(p.prodPrice)}
                    image={imageUrl(p.prodImage)}
                    description={p.prodDescription}
                    rating={p.prodRating}
                    reviewCount={p.prodReviews}
                    stockBadge={stockBadge(p.prodStock)}
                    facts={[
                      { label: "Brand", value: p.prodBrand || "—" },
                      { label: "Category", value: p.prodCategory?.name || "—" },
                    ]}
                    onAdd={() => onAdd(p)}
                    onDetails={() => onDetails(p)}
                  />
                </div>
              ))}
          {!loading && products.length === 0 && <p className="q-cat-empty">Featured products will appear here.</p>}
        </div>
      </div>
    </section>
  );
}

const stockBadge = (n) => {
  const s = Number(n ?? 0);
  if (s <= 0) return { className: "out", text: "Out of stock" };
  if (s <= 5) return { className: "low", text: s === 1 ? "Only 1 left" : `${s} left` };
  return { className: "in", text: "In stock" };
};

/* ============================ Testimonials ============================ */
const QUOTES = [
  { name: "Nadia S.", text: "Great prices and quick delivery. Qandeel became my first stop." },
  { name: "Omar T.", text: "Got a laptop and a keyboard in one order, both exactly as described." },
  { name: "Laila R.", text: "Support was helpful and checkout was smooth." },
  { name: "Noor H.", text: "The item matched the photos perfectly. Quality was better than I expected." },
];

function Testimonials() {
  const root = useRef(null);
  useGSAP(() => {
    if (reduceMotion()) return;
    gsap.from(".q-quote", {
      y: 50, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out",
      scrollTrigger: { trigger: root.current, start: "top 75%" },
    });
  }, { scope: root });

  return (
    <section className="q-section q-quotes" ref={root}>
      <div className="q-container">
        <h2 className="q-h2">What customers say</h2>
        <div className="q-quotes-grid">
          {QUOTES.map((q) => (
            <figure key={q.name} className="q-quote">
              <blockquote>{q.text}</blockquote>
              <figcaption>{q.name}</figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ================================ FAQ ================================ */
const FAQS = [
  { q: "How long does delivery take?", a: "Usually 2 to 5 business days, depending on where you are in Jordan." },
  { q: "What's the return policy?", a: "You can return an item within 30 days in its original condition for a full refund." },
  { q: "How can I pay?", a: "Cash on delivery, or by card at checkout." },
  { q: "Where can I see my orders?", a: "Log in and open My orders from the account menu." },
];

function FAQ() {
  const [open, setOpen] = useState(0);
  return (
    <section className="q-section q-faq">
      <div className="q-container q-faq-grid">
        <div className="q-section-head">
          <h2 className="q-h2">Questions, answered</h2>
          <p className="q-lead">Can't find what you need? <Link to="/contact">Send us a message.</Link></p>
        </div>
        <div className="q-faq-list">
          {FAQS.map((f, i) => {
            const on = open === i;
            return (
              <div key={f.q} className={`q-faq-item ${on ? "is-open" : ""}`}>
                <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)}>
                  <span>{f.q}</span>
                  <FiPlus className="q-faq-icon" aria-hidden />
                </button>
                <div className="q-faq-panel" role="region">
                  <p>{f.a}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ============================ Closing CTA ============================ */
function Closing() {
  return (
    <section className="q-closing">
      <div className="q-container q-closing-inner">
        <LanternMark size={56} className="q-closing-mark" />
        <h2 className="q-display q-closing-title">Found something you like?</h2>
        <div className="q-hero-ctas">
          <Link to="/products" className="q-btn q-btn--primary">Start shopping</Link>
          <Link to="/register" className="q-btn q-btn--ghost">Create an account</Link>
        </div>
      </div>
    </section>
  );
}

/* ================================ Home ================================ */
export default function Home() {
  const [products, setProducts] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [cats, setCats] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();
  const { toast, Toast } = useToast();

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        // featured is a subset of all products: one request instead of two
        const [all, cat] = await Promise.all([
          axios.get(`${API_BASE}/api/products/getall`),
          axios.get(`${API_BASE}/api/categories/getAll`),
        ]);
        if (!alive) return;
        const featList = (all.data || []).filter((p) => p.isFeatured).slice(0, 6);
        const catList = Array.isArray(cat.data) ? cat.data : cat.data?.categories || [];
        setProducts(all.data || []);
        setFeatured(featList.length ? featList : (all.data || []).slice(0, 6));
        setCats(catList);
      } catch (e) {
        console.error(e);
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => { alive = false; };
  }, []);

  // sections mount after data arrives; re-measure pinned/scroll-linked parts
  useEffect(() => {
    if (!loading) requestAnimationFrame(() => ScrollTrigger.refresh());
  }, [loading]);

  const onAdd = async (p) => {
    const r = await addToCart(p);
    toast(r.message, r.ok ? "success" : "error");
  };
  const onDetails = (p) => navigate(`/products?productId=${encodeURIComponent(p._id)}`);

  return (
    <div className="q-home">
      <Hero products={featured.length ? featured : products} ready={!loading} />
      <Perks />
      <Featured products={featured} loading={loading} onAdd={onAdd} onDetails={onDetails} />
      <Categories products={products} cats={cats} />
      <Testimonials />
      <FAQ />
      <Closing />
      <Toast />
    </div>
  );
}
