// Product card with a hover "reveal" panel (details + actions).
// Adapted from the 21st.dev ProductRevealCard to this project's stack (JS + plain CSS, same colors).
import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { FiShoppingCart, FiHeart, FiStar } from "react-icons/fi";
import "../styles/ProductRevealCard.css";

const FAV_KEY = "favorites";
const readFavs = () => {
  try { return new Set(JSON.parse(localStorage.getItem(FAV_KEY) || "[]")); } catch { return new Set(); }
};

const isTouch = () => typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

export default function ProductRevealCard({
  id,
  name,
  price,
  image,
  description,
  rating = 0,
  reviewCount = 0,
  stockBadge,      // { className, text }
  facts = [],      // [{ label, value }] shown in the reveal panel
  onAdd,
  onDetails,
}) {
  const reduce = useReducedMotion();
  const [open, setOpen] = useState(false); // used on touch screens / keyboard, where hover doesn't exist
  const [fav, setFav] = useState(() => readFavs().has(String(id)));

  useEffect(() => {
    const favs = readFavs();
    fav ? favs.add(String(id)) : favs.delete(String(id));
    localStorage.setItem(FAV_KEY, JSON.stringify([...favs]));
  }, [fav, id]);

  const spring = (stiffness, damping, mass = 1) => (reduce ? { duration: 0 } : { type: "spring", stiffness, damping, mass });

  const card = {
    rest: { y: 0, scale: 1 },
    hover: reduce ? {} : { y: -8, scale: 1.02, transition: spring(300, 30, 0.8) },
  };
  const img = { rest: { scale: 1 }, hover: { scale: reduce ? 1 : 1.1 } };
  const overlay = {
    rest: { y: "100%", opacity: 0, filter: "blur(4px)", transition: spring(400, 32, 0.6) },
    hover: {
      y: "0%", opacity: 1, filter: "blur(0px)",
      transition: { ...spring(400, 28, 0.6), staggerChildren: reduce ? 0 : 0.08, delayChildren: reduce ? 0 : 0.08 },
    },
  };
  const item = {
    rest: { opacity: 0, y: 20, scale: 0.95 },
    hover: { opacity: 1, y: 0, scale: 1, transition: spring(400, 25, 0.5) },
  };
  // own variant names so the card's "hover" doesn't propagate into the buttons
  const btn = {
    idle: { scale: 1, y: 0 },
    lift: reduce ? {} : { scale: 1.04, y: -2, transition: spring(400, 25) },
    press: reduce ? {} : { scale: 0.95 },
  };
  const btnProps = { variants: btn, initial: "idle", animate: "idle", whileHover: "lift", whileTap: "press" };

  const stop = (fn) => (e) => { e.stopPropagation(); fn?.(); };
  const stars = Math.round(Number(rating) || 0);

  return (
    <motion.article
      className="prc"
      initial="rest"
      animate={open ? "hover" : "rest"}
      whileHover="hover"
      variants={card}
      onClick={() => isTouch() && setOpen((v) => !v)}
      onFocus={(e) => e.target.matches(":focus-visible") && setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      {/* Image */}
      <div className="prc-media">
        <motion.img src={image} alt={name} variants={img} transition={spring(300, 30)} loading="lazy" />
        <div className="prc-shade" />

        {stockBadge && <div className={`prc-badge ${stockBadge.className}`}>{stockBadge.text}</div>}

        <motion.button
          type="button"
          className={`prc-fav ${fav ? "on" : ""}`}
          aria-label={fav ? "Remove from favorites" : "Add to favorites"}
          aria-pressed={fav}
          onClick={stop(() => setFav((v) => !v))}
          animate={fav && !reduce ? { scale: [1, 1.3, 1], rotate: [0, 10, -10, 0] } : { scale: 1, rotate: 0 }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
        >
          <FiHeart />
        </motion.button>
      </div>

      {/* Content */}
      <div className="prc-body">
        <div className="prc-rating">
          <span className="prc-stars" aria-hidden>
            {[0, 1, 2, 3, 4].map((i) => <FiStar key={i} className={i < stars ? "on" : ""} />)}
          </span>
          <span className="prc-muted">
            {reviewCount > 0 ? `${Number(rating).toFixed(1)} (${reviewCount} reviews)` : "No reviews yet"}
          </span>
        </div>
        <h3 className="prc-name">{name}</h3>
        <div className="prc-price">{price}</div>
      </div>

      {/* Reveal panel */}
      <motion.div className="prc-overlay" variants={overlay}>
        <div className="prc-overlay-inner">
          <motion.div variants={item}>
            <h4 className="prc-h4">Product Details</h4>
            <p className="prc-desc">{description || "No description provided."}</p>
          </motion.div>

          {facts.length > 0 && (
            <motion.div variants={item} className="prc-facts">
              {facts.map((f) => (
                <div key={f.label} className="prc-fact">
                  <div className="prc-fact-val">{f.value}</div>
                  <div className="prc-muted">{f.label}</div>
                </div>
              ))}
            </motion.div>
          )}

          <motion.div variants={item} className="prc-actions">
            <motion.button type="button" className="prc-btn cta" {...btnProps} onClick={stop(onAdd)}>
              <FiShoppingCart /> Add to Cart
            </motion.button>
            <motion.button type="button" className="prc-btn" {...btnProps} onClick={stop(onDetails)}>
              View Details
            </motion.button>
          </motion.div>
        </div>
      </motion.div>
    </motion.article>
  );
}
