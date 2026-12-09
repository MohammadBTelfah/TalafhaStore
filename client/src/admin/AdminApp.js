import React, { useCallback, useEffect, useState } from "react";
import { NavLink, Link, Routes, Route, Navigate, useLocation, useNavigate } from "react-router-dom";
import SpaceDashboardOutlined from "@mui/icons-material/SpaceDashboardOutlined";
import ReceiptLongOutlined from "@mui/icons-material/ReceiptLongOutlined";
import Inventory2Outlined from "@mui/icons-material/Inventory2Outlined";
import CategoryOutlined from "@mui/icons-material/CategoryOutlined";
import PeopleAltOutlined from "@mui/icons-material/PeopleAltOutlined";
import PersonOutlineRounded from "@mui/icons-material/PersonOutlineRounded";
import StorefrontOutlined from "@mui/icons-material/StorefrontOutlined";
import LogoutRounded from "@mui/icons-material/LogoutRounded";
import LightModeOutlined from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlined from "@mui/icons-material/DarkModeOutlined";
import MenuRounded from "@mui/icons-material/MenuRounded";
import { LanternMark } from "../theme/Logo";
import { api, imgUrl, AVATAR_FALLBACK } from "./api";
import { Loading, ToastProvider } from "./ui";
import Overview from "./pages/Overview";
import Orders from "./pages/Orders";
import Products from "./pages/Products";
import Categories from "./pages/Categories";
import Users from "./pages/Users";
import Profile from "./pages/Profile";
import "./admin.css";

const NAV = [
  { to: "/dashboard", label: "Overview", icon: <SpaceDashboardOutlined />, end: true },
  { to: "/dashboard/orders", label: "Orders", icon: <ReceiptLongOutlined /> },
  { to: "/dashboard/products", label: "Products", icon: <Inventory2Outlined /> },
  { to: "/dashboard/categories", label: "Categories", icon: <CategoryOutlined /> },
  { to: "/dashboard/users", label: "Customers", icon: <PeopleAltOutlined /> },
];

const TITLES = {
  "": "Overview",
  orders: "Orders",
  products: "Products",
  categories: "Categories",
  users: "Customers",
  profile: "Your profile",
};

export default function AdminApp({ darkMode, toggleDarkMode }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [me, setMe] = useState(null);
  const [navOpen, setNavOpen] = useState(false);

  // Admins only: anyone else goes back to the store or to log in
  useEffect(() => {
    if (!localStorage.getItem("token")) {
      navigate("/login", { replace: true });
      return;
    }
    api
      .get("/api/users/profile")
      .then(({ data }) => {
        const user = data?.user || data;
        if (user?.role !== "admin") navigate("/", { replace: true });
        else setMe(user);
      })
      .catch(() => navigate("/login", { replace: true }));
  }, [navigate]);

  useEffect(() => setNavOpen(false), [pathname]);

  const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
    navigate("/login");
  };

  const onProfileChange = useCallback((u) => setMe((prev) => ({ ...prev, ...u })), []);

  const section = pathname.replace(/^\/dashboard\/?/, "").split("/")[0];

  return (
    <div className={`adm${navOpen ? " nav-open" : ""}`}>
      <aside className="adm-side" aria-label="Admin navigation">
        <Link to="/dashboard" className="adm-brand">
          <LanternMark size={26} />
          <span>
            <span className="adm-brand-name">Qandeel</span>
            <span className="adm-brand-tag">Store admin</span>
          </span>
        </Link>

        <nav className="adm-nav">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>
              {n.icon}
              {n.label}
            </NavLink>
          ))}
          <div className="adm-nav-label">Account</div>
          <NavLink to="/dashboard/profile">
            <PersonOutlineRounded />
            Profile
          </NavLink>
          <Link to="/">
            <StorefrontOutlined />
            View store
          </Link>
        </nav>

        {me && (
          <div className="adm-side-foot">
            <img
              src={imgUrl(me.profileImage) || AVATAR_FALLBACK}
              alt=""
              onError={(e) => {
                e.currentTarget.src = AVATAR_FALLBACK;
              }}
            />
            <div className="who">
              <b>{me.fullName || me.username}</b>
              <span>Admin</span>
            </div>
          </div>
        )}
      </aside>

      {navOpen && <div className="adm-scrim" onClick={() => setNavOpen(false)} />}

      <div className="adm-main">
        <header className="adm-top">
          <button className="a-icon-btn adm-burger" onClick={() => setNavOpen(true)} aria-label="Open menu">
            <MenuRounded />
          </button>
          <div className="adm-crumb">
            Admin / <b>{TITLES[section] ?? "Overview"}</b>
          </div>
          <div className="adm-top-actions">
            <button
              className="a-icon-btn"
              onClick={toggleDarkMode}
              aria-label={darkMode ? "Switch to light mode" : "Switch to dark mode"}
              title={darkMode ? "Light mode" : "Dark mode"}
            >
              {darkMode ? <LightModeOutlined /> : <DarkModeOutlined />}
            </button>
            <button className="a-icon-btn" onClick={logout} aria-label="Log out" title="Log out">
              <LogoutRounded />
            </button>
          </div>
        </header>

        <main className="adm-content">
          <ToastProvider>
            {!me ? (
              <Loading />
            ) : (
              <Routes>
                <Route index element={<Overview />} />
                <Route path="orders" element={<Orders />} />
                <Route path="products" element={<Products />} />
                <Route path="categories" element={<Categories />} />
                <Route path="users" element={<Users me={me} />} />
                <Route path="profile" element={<Profile me={me} onChange={onProfileChange} />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            )}
          </ToastProvider>
        </main>
      </div>
    </div>
  );
}
