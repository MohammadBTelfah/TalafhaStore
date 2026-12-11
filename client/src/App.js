import React, { useMemo, useState, useEffect, lazy, Suspense } from "react";
import "./App.css";
import { BrowserRouter, Route, Routes, useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { PageFade, SiteMotion } from "./motion/motion";
import { SmoothScroll } from "./motion/smooth";
import "./theme/tokens.css";
import { makeQandeelTheme } from "./theme/muiTheme";
import { ThemeProvider, CssBaseline } from "@mui/material";

import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import Home from "./component/Home";

/* Every page except Home loads on demand, so the first visit only downloads
   what it shows. Each page gets its own boundary so the navbar never blinks. */
const loaders = {
  products: () => import("./component/proudcts"),
  checkout: () => import("./component/checkout"),
};
function page(load) {
  const C = lazy(load);
  return function LazyPage(props) {
    return (
      <Suspense fallback={<div style={{ minHeight: "70vh" }} aria-busy="true" />}>
        <C {...props} />
      </Suspense>
    );
  };
}
const RegistrationForm = page(() => import("./component/Register"));
const LoginForm = page(() => import("./component/Login"));
const Success = page(() => import("./EmailCompoent/GoogleSuccess"));
const AdminApp = page(() => import("./admin/AdminApp"));
const ForgotPassword = page(() => import("./EmailCompoent/ForgotPassword"));
const ResetPassword = page(() => import("./EmailCompoent/ResetPassword"));
const VerifyEmail = page(() => import("./EmailCompoent/VerifyEmail"));
const ContactUs = page(() => import("./component/contactus"));
const AboutUs = page(() => import("./component/aboutus"));
const ProfilePage = page(() => import("./component/ProfilePage"));
const ProductsPage = page(loaders.products);
const Checkout = page(loaders.checkout);
const OrderHistory = page(() => import("./component/orderHistory"));

// Once the first page is idle, fetch the pages people open next so they open instantly
function usePrefetchLikelyPages() {
  useEffect(() => {
    const go = () => Object.values(loaders).forEach((l) => l().catch(() => {}));
    if ("requestIdleCallback" in window) {
      const id = window.requestIdleCallback(go, { timeout: 4000 });
      return () => window.cancelIdleCallback(id);
    }
    const t = setTimeout(go, 2500);
    return () => clearTimeout(t);
  }, []);
}
/* Colors live in theme/tokens.css; this only flips light/dark on <html> */
function ThemeSync({ darkMode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = darkMode ? "dark" : "light";
  }, [darkMode]);
  return null;
}

/* Navbar + footer stay put; only the page content cross-fades */
function AnimatedOutlet() {
  const location = useLocation();
  const outlet = useOutlet();
  return (
    <AnimatePresence mode="wait" initial={false}>
      <PageFade key={location.pathname}>{outlet}</PageFade>
    </AnimatePresence>
  );
}

// Declared outside App so toggling dark mode doesn't remount every page
function LayoutWithChrome({ darkMode, toggleDarkMode }) {
  return (
    <>
      <Navbar darkMode={darkMode} toggleDarkMode={toggleDarkMode} />
      <AnimatedOutlet />
      <Footer darkMode={darkMode} />
    </>
  );
}

function App() {
  // light is the default; the choice is remembered
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("q-theme") === "dark");
  const toggleDarkMode = () => setDarkMode((v) => !v);

  useEffect(() => {
    localStorage.setItem("q-theme", darkMode ? "dark" : "light");
  }, [darkMode]);

  const theme = useMemo(() => makeQandeelTheme(darkMode), [darkMode]);
  usePrefetchLikelyPages();

  return (
    <BrowserRouter>
        <ThemeSync darkMode={darkMode} />
        <SmoothScroll />
        <SiteMotion />

        <MotionConfig reducedMotion="user">
        <ThemeProvider theme={theme}>
          <CssBaseline />
          <Routes>
            <Route element={<LayoutWithChrome darkMode={darkMode} toggleDarkMode={toggleDarkMode} />}>
              <Route path="/" element={<Home darkMode={darkMode} />} />
              <Route path="/about" element={<AboutUs darkMode={darkMode} />} />
              <Route path="/contact" element={<ContactUs darkMode={darkMode} />} />
              <Route path="/profile" element={<ProfilePage darkMode={darkMode} />} /> 
               <Route path="/products" element={<ProductsPage darkMode={darkMode} />} />
               <Route path="/checkout" element={<Checkout darkMode={darkMode} />} />
               <Route path="/order-history" element={<OrderHistory darkMode={darkMode} />} />





            </Route>

            <Route path="/register" element={<PageFade><RegistrationForm /></PageFade>} />
            <Route path="/login" element={<PageFade><LoginForm /></PageFade>} />

            <Route path="/dashboard/*" element={<AdminApp darkMode={darkMode} toggleDarkMode={toggleDarkMode} />} />

            <Route path="/oauth-success" element={<Success />} />
            <Route path="/forgot-password" element={<PageFade><ForgotPassword /></PageFade>} />
            <Route path="/reset-password" element={<PageFade><ResetPassword /></PageFade>} />
            <Route path="/verify-email" element={<PageFade><VerifyEmail /></PageFade>} />
          </Routes>
        </ThemeProvider>
        </MotionConfig>
      </BrowserRouter>
  );
}

export default App;
