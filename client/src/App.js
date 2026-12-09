import React, { useMemo, useState, useEffect } from "react";
import "./App.css";
import { BrowserRouter, Route, Routes, useLocation, useOutlet } from "react-router-dom";
import { AnimatePresence, MotionConfig } from "framer-motion";
import { PageFade, SiteMotion } from "./motion/motion";
import { SmoothScroll } from "./motion/smooth";
import "./theme/tokens.css";
import { makeQandeelTheme } from "./theme/muiTheme";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ThemeProvider, CssBaseline } from "@mui/material";

import RegistrationForm from "./component/Register";
import LoginForm from "./component/Login";
import Success from "./EmailCompoent/GoogleSuccess";
import AdminApp from "./admin/AdminApp";
import ForgotPassword from "./EmailCompoent/ForgotPassword";
import ResetPassword from "./EmailCompoent/ResetPassword";
import VerifyEmail from "./EmailCompoent/VerifyEmail";
import Navbar from "./component/Navbar";
import Footer from "./component/Footer";
import ContactUs from "./component/contactus";
import AboutUs from "./component/aboutus";
import Home from "./component/Home";
import ProfilePage from "./component/ProfilePage";
import ProductsPage from "./component/proudcts";
import Checkout from "./component/checkout";
import OrderHistory from "./component/orderHistory";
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

  return (
    <GoogleOAuthProvider clientId="1084671829453-fa427391f1jfk5fmr07mv57eclobfhfc.apps.googleusercontent.com">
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
    </GoogleOAuthProvider>
  );
}

export default App;
