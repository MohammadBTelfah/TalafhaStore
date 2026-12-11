import { API_BASE } from "../config";
import { optimizeImg } from "../utils/img";
import React, { useState, useEffect, useMemo } from "react";
import { Menu, MenuItem, Drawer, Divider, ListItemIcon } from "@mui/material";
import {
  FiShoppingCart, FiSun, FiMoon, FiMenu, FiX, FiMinus, FiPlus, FiTrash2,
  FiUser, FiClock, FiLogOut, FiLogIn, FiUserPlus, FiGrid,
} from "react-icons/fi";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import axios from "axios";
import Logo from "../theme/Logo";
import "../styles/Navbar.css";

const IMG_BASE = `${API_BASE}/uploads`;

// Builds an image URL from a full URL or an old filename
const getImageUrl = (v, width = 160) => {
  if (!v) return "https://via.placeholder.com/800x600?text=No+Image";
  return String(v).startsWith("http") ? optimizeImg(v, width) : `${IMG_BASE}/${String(v).replace(/\\/g, "/")}`;
};

const cleanToken = (raw) => {
  if (!raw) return "";
  return raw.startsWith("Bearer ") ? raw.slice(7) : raw;
};

const PAGES = [
  { name: "Home", path: "/" },
  { name: "Shop", path: "/products" },
  { name: "About", path: "/about" },
  { name: "Contact", path: "/contact" },
];

export default function Navbar({ darkMode, toggleDarkMode }) {
  const [anchorElUser, setAnchorElUser] = useState(null);
  const [user, setUser] = useState(null);

  const [token, setToken] = useState(() => cleanToken(localStorage.getItem("token")));
  const [cartCount, setCartCount] = useState(0);
  const [cartItems, setCartItems] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [navOpen, setNavOpen] = useState(false);
  const [bump, setBump] = useState(0);

  const navigate = useNavigate();
  const location = useLocation();

  const openUserMenu = (e) => setAnchorElUser(e.currentTarget);
  const closeUserMenu = () => setAnchorElUser(null);

  const authHeader = token ? { Authorization: `Bearer ${token}` } : {};

  const resetAuthState = () => {
    setUser(null);
    setCartItems([]);
    setCartCount(0);
  };

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    setToken("");
    resetAuthState();
    navigate("/");
  };

  const fetchCart = async () => {
    if (!token) { setCartItems([]); setCartCount(0); return; }
    try {
      const res = await axios.get(`${API_BASE}/api/cart/get-cart`, { headers: authHeader });
      const data = res.data || {};
      const items = Array.isArray(data.items)
        ? data.items
        : (Array.isArray(data?.cart?.items) ? data.cart.items : []);
      setCartItems(items);
      setCartCount(items.reduce((s, it) => s + Number(it.quantity || 0), 0));
    } catch {
      setCartItems([]); setCartCount(0);
    }
  };

  const changeQty = async (productId, change) => {
    if (!token) return;
    const current = cartItems.find((it) => it.product._id === productId)?.quantity || 0;
    const nextQty = current + change;
    try {
      if (change > 0) {
        await axios.post(`${API_BASE}/api/cart/add-to-cart`, { productId, quantity: 1 }, { headers: authHeader });
        setCartItems((prev) => prev.map((it) => (it.product._id === productId ? { ...it, quantity: it.quantity + 1 } : it)));
        setCartCount((c) => c + 1);
      } else if (nextQty <= 0) {
        await axios.delete(`${API_BASE}/api/cart/remove-from-cart`, { headers: authHeader, data: { productId } });
        setCartItems((prev) => prev.filter((it) => it.product._id !== productId));
        setCartCount((c) => Math.max(0, c - current));
      } else {
        await axios.delete(`${API_BASE}/api/cart/remove-from-cart`, { headers: authHeader, data: { productId } });
        await axios.post(`${API_BASE}/api/cart/add-to-cart`, { productId, quantity: nextQty }, { headers: authHeader });
        setCartItems((prev) => prev.map((it) => (it.product._id === productId ? { ...it, quantity: nextQty } : it)));
        setCartCount((c) => c + change);
      }
    } catch (e) {
      console.error(e?.response?.data || e);
      fetchCart();
    }
  };

  const removeItem = async (item) => {
    if (!token) return;
    try {
      await axios.delete(`${API_BASE}/api/cart/remove-from-cart`, { headers: authHeader, data: { productId: item.product._id } });
      setCartItems((prev) => prev.filter((it) => it.product._id !== item.product._id));
      setCartCount((c) => Math.max(0, c - Number(item.quantity || 0)));
    } catch (e) {
      console.error(e?.response?.data || e);
      fetchCart();
    }
  };

  const total = useMemo(() => {
    if (!Array.isArray(cartItems)) return 0;
    return cartItems.reduce((sum, it) => sum + Number(it?.product?.prodPrice || 0) * Number(it?.quantity || 0), 0);
  }, [cartItems]);

  useEffect(() => {
    const onCartDelta = (e) => {
      const delta = Number(e?.detail?.delta || 0);
      if (!delta) return;
      setCartCount((c) => Math.max(0, c + delta));
      setBump((b) => b + 1);
      if (cartOpen) fetchCart();
    };
    window.addEventListener("cart:delta", onCartDelta);
    return () => window.removeEventListener("cart:delta", onCartDelta);
  }, [cartOpen]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const run = async () => {
      if (!token) { resetAuthState(); return; }
      try {
        const res = await axios.get(`${API_BASE}/api/users/profile`, { headers: authHeader });
        setUser(res.data);
        fetchCart();
      } catch {
        resetAuthState();
      }
    };
    run();
  }, [token]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setToken(cleanToken(localStorage.getItem("token")));
    setNavOpen(false);
  }, [location.key]);

  useEffect(() => {
    const onStorage = (e) => {
      if (e.key === "token") setToken(cleanToken(e.newValue));
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const initials = (user?.fullName || "Guest")
    .split(" ").slice(0, 2).map((s) => s[0]?.toUpperCase()).join("");

  const isActive = (path) => (path === "/" ? location.pathname === "/" : location.pathname.startsWith(path));
  const go = (path) => { closeUserMenu(); navigate(path); };

  const menuItems = !user
    ? [
        <MenuItem key="login" onClick={() => go("/login")}><ListItemIcon><FiLogIn /></ListItemIcon>Log in</MenuItem>,
        <MenuItem key="register" onClick={() => go("/register")}><ListItemIcon><FiUserPlus /></ListItemIcon>Create account</MenuItem>,
      ]
    : [
        <div key="who" className="q-menu-who">
          <strong>{user.fullName}</strong>
          <span>{user.email}</span>
        </div>,
        <Divider key="d1" />,
        user.role === "admin" && (
          <MenuItem key="dash" onClick={() => go("/dashboard")}><ListItemIcon><FiGrid /></ListItemIcon>Admin dashboard</MenuItem>
        ),
        <MenuItem key="profile" onClick={() => go("/profile")}><ListItemIcon><FiUser /></ListItemIcon>My profile</MenuItem>,
        <MenuItem key="orders" onClick={() => go("/order-history")}><ListItemIcon><FiClock /></ListItemIcon>My orders</MenuItem>,
        <Divider key="d2" />,
        <MenuItem key="out" onClick={() => { closeUserMenu(); logout(); }} className="q-menu-danger">
          <ListItemIcon><FiLogOut /></ListItemIcon>Log out
        </MenuItem>,
      ].filter(Boolean);

  return (
    <>
      <header className="q-nav">
        <div className="q-nav-inner">
          <button type="button" className="q-iconbtn q-nav-burger" aria-label="Open menu" onClick={() => setNavOpen(true)}>
            <FiMenu />
          </button>

          <Link to="/" className="q-nav-brand" aria-label="Qandeel home">
            <Logo size={26} />
          </Link>

          <nav className="q-nav-links" aria-label="Main">
            {PAGES.map((p) => {
              const on = isActive(p.path);
              return (
                <Link key={p.path} to={p.path} className={`q-nav-link ${on ? "is-on" : ""}`} aria-current={on ? "page" : undefined}>
                  {p.name}
                  {on && <motion.span layoutId="q-nav-flame" className="q-nav-flame" transition={{ type: "spring", stiffness: 500, damping: 36 }} />}
                </Link>
              );
            })}
          </nav>

          <div className="q-nav-actions">
            <button type="button" className="q-iconbtn" aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"} onClick={toggleDarkMode}>
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={darkMode ? "sun" : "moon"}
                  className="q-iconbtn-glyph"
                  initial={{ rotate: -90, opacity: 0, scale: 0.6 }}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  exit={{ rotate: 90, opacity: 0, scale: 0.6 }}
                  transition={{ duration: 0.25 }}
                >
                  {darkMode ? <FiSun /> : <FiMoon />}
                </motion.span>
              </AnimatePresence>
            </button>

            <button type="button" className="q-iconbtn q-cartbtn" aria-label={`Cart, ${cartCount} items`} onClick={() => { fetchCart(); setCartOpen(true); }}>
              <FiShoppingCart />
              {cartCount > 0 && (
                <motion.span key={bump} className="q-cart-count" initial={{ scale: 0.4 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 600, damping: 18 }}>
                  {cartCount}
                </motion.span>
              )}
            </button>

            <button type="button" className="q-avatar" onClick={openUserMenu} aria-label="Account menu" aria-haspopup="menu">
              {user?.profileImage ? <img src={getImageUrl(user.profileImage)} alt="" /> : <span>{user ? initials : <FiUser />}</span>}
            </button>

            <Menu
              anchorEl={anchorElUser}
              open={Boolean(anchorElUser)}
              onClose={closeUserMenu}
              anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
              transformOrigin={{ vertical: "top", horizontal: "right" }}
              slotProps={{ paper: { className: "q-menu" } }}
            >
              {menuItems}
            </Menu>
          </div>
        </div>
      </header>

      {/* Mobile menu: full-screen sheet */}
      <AnimatePresence>
        {navOpen && (
          <motion.div
            className="q-sheet"
            initial={{ clipPath: "circle(0% at 32px 36px)" }}
            animate={{ clipPath: "circle(150% at 32px 36px)" }}
            exit={{ clipPath: "circle(0% at 32px 36px)" }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            data-lenis-prevent
          >
            <div className="q-sheet-top">
              <Logo size={26} />
              <button type="button" className="q-iconbtn" aria-label="Close menu" onClick={() => setNavOpen(false)}><FiX /></button>
            </div>
            <nav className="q-sheet-links">
              {PAGES.map((p, i) => (
                <motion.div key={p.path} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.12 + i * 0.06, duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
                  <Link to={p.path} className={`q-sheet-link ${isActive(p.path) ? "is-on" : ""}`}>{p.name}</Link>
                </motion.div>
              ))}
            </nav>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cart drawer */}
      <Drawer anchor="right" open={cartOpen} onClose={() => setCartOpen(false)} PaperProps={{ className: "q-cart" }}>
        <div className="q-cart-head">
          <h2>Your cart</h2>
          <button type="button" className="q-iconbtn" aria-label="Close cart" onClick={() => setCartOpen(false)}><FiX /></button>
        </div>

        <div className="q-cart-body" data-lenis-prevent>
          {!token ? (
            <div className="q-cart-empty">
              <p>Log in to see your cart.</p>
              <button type="button" className="q-btn q-btn--primary q-btn--sm" onClick={() => { setCartOpen(false); navigate("/login"); }}>Log in</button>
            </div>
          ) : cartItems.length === 0 ? (
            <div className="q-cart-empty">
              <p>Your cart is empty.</p>
              <button type="button" className="q-btn q-btn--ghost q-btn--sm" onClick={() => { setCartOpen(false); navigate("/products"); }}>Browse the shop</button>
            </div>
          ) : (
            <ul className="q-cart-list">
              <AnimatePresence initial={false}>
                {cartItems.map((item) => (
                  <motion.li
                    key={item.product._id}
                    className="q-cart-item"
                    layout
                    exit={{ opacity: 0, x: 40, transition: { duration: 0.2 } }}
                  >
                    <img src={getImageUrl(item.product.prodImage)} alt="" loading="lazy" decoding="async" />
                    <div className="q-cart-info">
                      <p className="q-cart-name">{item.product.prodName}</p>
                      <p className="q-cart-price">JD {Number(item.product.prodPrice || 0).toFixed(2)}</p>
                      <div className="q-cart-row">
                        <div className="q-qty">
                          <button type="button" onClick={() => changeQty(item.product._id, -1)} disabled={item.quantity <= 1} aria-label="Decrease quantity"><FiMinus /></button>
                          <span>{item.quantity}</span>
                          <button type="button" onClick={() => changeQty(item.product._id, 1)} aria-label="Increase quantity"><FiPlus /></button>
                        </div>
                        <button type="button" className="q-iconbtn q-iconbtn--danger" onClick={() => removeItem(item)} aria-label={`Remove ${item.product.prodName}`}><FiTrash2 /></button>
                      </div>
                    </div>
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          )}
        </div>

        {token && cartItems.length > 0 && (
          <div className="q-cart-foot">
            <div className="q-cart-total"><span>Total</span><strong>JD {Number(total || 0).toFixed(2)}</strong></div>
            <button type="button" className="q-btn q-btn--primary" onClick={() => { setCartOpen(false); navigate("/checkout"); }}>
              Go to checkout
            </button>
          </div>
        )}
      </Drawer>
    </>
  );
}
