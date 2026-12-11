import React, { useCallback, useRef, useState } from "react";
import { optimizeImg } from "../utils/img";
import { motion, AnimatePresence } from "framer-motion";
import { FiX, FiCheck, FiAlertCircle } from "react-icons/fi";
import { API_BASE } from "../config";
import axios from "axios";

/* Small toast used across the site: const { toast, Toast } = useToast(); toast("Saved", "success") */
export function useToast() {
  const [state, setState] = useState({ open: false, text: "", variant: "success" });
  const timer = useRef(0);

  const toast = useCallback((text, variant = "success", ms = 2600) => {
    window.clearTimeout(timer.current);
    setState({ open: true, text, variant });
    timer.current = window.setTimeout(() => setState((s) => ({ ...s, open: false })), ms);
  }, []);

  const close = () => setState((s) => ({ ...s, open: false }));

  const Toast = () => (
    <AnimatePresence>
      {state.open && (
        <motion.div
          className={`q-toast q-toast--${state.variant}`}
          role="status"
          initial={{ opacity: 0, y: 24, x: "-50%" }}
          animate={{ opacity: 1, y: 0, x: "-50%" }}
          exit={{ opacity: 0, y: 16, x: "-50%" }}
          transition={{ type: "spring", stiffness: 380, damping: 30 }}
        >
          <span className="q-toast-icon" aria-hidden>{state.variant === "error" ? <FiAlertCircle /> : <FiCheck />}</span>
          <span>{state.text}</span>
          <button type="button" onClick={close} aria-label="Dismiss"><FiX /></button>
        </motion.div>
      )}
    </AnimatePresence>
  );

  return { toast, Toast };
}

/* Adds a product to the signed-in user's cart and tells the navbar badge. */
export async function addToCart(product, qty = 1) {
  const raw = localStorage.getItem("token") || "";
  const token = raw.startsWith("Bearer ") ? raw.slice(7) : raw;
  if (!token) return { ok: false, message: "Log in to add items to your cart." };
  const quantity = Math.max(1, Number(qty) || 1);
  try {
    await axios.post(
      `${API_BASE}/api/cart/add-to-cart`,
      { productId: product._id || product.id, quantity },
      { headers: { Authorization: `Bearer ${token}` } }
    );
    window.dispatchEvent(new CustomEvent("cart:delta", { detail: { delta: quantity } }));
    return { ok: true, message: `Added ${product.prodName || product.name} to your cart.` };
  } catch (e) {
    return { ok: false, message: e?.response?.data?.message || "Couldn't add this product. Try again." };
  }
}

/* Image URL from a full URL or an old /uploads filename */
export function imageUrl(v, width = 800) {
  if (!v) return "https://via.placeholder.com/800x600?text=No+Image";
  return String(v).startsWith("http") ? optimizeImg(v, width) : `${API_BASE}/uploads/${String(v).replace(/\\/g, "/").replace(/^\/+/, "")}`;
}

export const jd = (n) => `JD ${Number(n || 0).toFixed(2)}`;
