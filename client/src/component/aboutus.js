import React, { useRef } from "react";
import { Link } from "react-router-dom";
import { FiShield, FiTruck, FiRotateCcw, FiMessageCircle } from "react-icons/fi";
import { gsap, SplitText, useGSAP } from "../motion/smooth";
import { LanternMark } from "../theme/Logo";
import "../styles/AboutUs.css";

const reduceMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const PROMISES = [
  { icon: <FiShield />, title: "Secure checkout", desc: "Your account and order details stay private, and every order is tied to your profile." },
  { icon: <FiTruck />, title: "Delivery across Jordan", desc: "Most orders arrive in 2 to 5 business days, wherever you are." },
  { icon: <FiRotateCcw />, title: "30-day returns", desc: "Changed your mind? Return the item in its original condition for a full refund." },
  { icon: <FiMessageCircle />, title: "Answers from people", desc: "Write to us from the contact page and someone from the team replies." },
];

const STEPS = [
  { t: "Pick what you need", d: "Browse by category, search, or filter by price." },
  { t: "Check out your way", d: "Pay cash on delivery or by card. Your cart is saved to your account." },
  { t: "We pack and ship", d: "Your order is checked, packed with care and sent to your address." },
  { t: "Follow it to your door", d: "See every order and its status under My orders." },
];

export default function AboutUs() {
  const root = useRef(null);

  useGSAP((ctx, contextSafe) => {
    if (reduceMotion()) return;
    let splits = [];
    const run = contextSafe(() => {
      // hero: lines rise out of a mask, the lantern lights up
      const title = SplitText.create(".au-title", { type: "lines", mask: "lines" });
      splits.push(title);
      gsap.timeline({ defaults: { ease: "power4.out" } })
        .from(title.lines, { yPercent: 110, duration: 1, stagger: 0.09 })
        .from(".au-hero-mark", { y: -30, rotate: -10, opacity: 0, duration: 1, ease: "elastic.out(1, 0.6)", transformOrigin: "50% 0%" }, "-=0.8")
        .from(".au-hero-mark .q-lantern-window", { opacity: 0, duration: 0.6 }, "-=0.4");

      // the story reads itself: each word warms from muted to full ink as you scroll
      const story = SplitText.create(".au-story-text", { type: "words" });
      splits.push(story);
      gsap.fromTo(story.words, { opacity: 0.18 }, {
        opacity: 1, stagger: 0.05, ease: "none",
        scrollTrigger: { trigger: ".au-story", start: "top 70%", end: "bottom 55%", scrub: true },
      });

      // the step line draws as you scroll through the steps
      gsap.fromTo(".au-steps-line", { scaleY: 0 }, {
        scaleY: 1, ease: "none", transformOrigin: "top",
        scrollTrigger: { trigger: ".au-steps-list", start: "top 70%", end: "bottom 60%", scrub: true },
      });
      gsap.utils.toArray(".au-step").forEach((el) => {
        gsap.from(el, { x: 30, opacity: 0, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 82%" } });
      });
      gsap.from(".au-promise", { y: 40, opacity: 0, stagger: 0.08, duration: 0.8, ease: "power3.out", scrollTrigger: { trigger: ".au-promises", start: "top 78%" } });
    });
    document.fonts.ready.then(run);
    return () => splits.forEach((s) => s.revert());
  }, { scope: root });

  return (
    <main className="au" ref={root}>
      {/* Hero */}
      <section className="q-container au-hero">
        <div>
          <h1 className="q-display au-title">A small shop that keeps the light on for you.</h1>
          <p className="q-lead au-hero-lead">
            Qandeel means lantern. We named the store after the thing that hangs by the door and tells you someone is home.
          </p>
        </div>
        <LanternMark size={120} className="au-hero-mark" />
      </section>

      {/* Story */}
      <section className="au-story">
        <div className="q-container">
          <p className="au-story-text">
            We started Qandeel to make buying tech in Jordan feel simple. Clear photos, honest specs, prices in dinars,
            and a person on the other end when you have a question. We would rather list fewer products we trust than
            a thousand we don't.
          </p>
        </div>
      </section>

      {/* Promises */}
      <section className="q-container au-section">
        <h2 className="q-h2">What you can count on</h2>
        <ul className="au-promises">
          {PROMISES.map((p) => (
            <li key={p.title} className="au-promise">
              <span className="au-promise-icon" aria-hidden>{p.icon}</span>
              <h3>{p.title}</h3>
              <p>{p.desc}</p>
            </li>
          ))}
        </ul>
      </section>

      {/* How an order works: a real sequence, so it gets numbers */}
      <section className="au-section au-steps">
        <div className="q-container au-steps-grid">
          <div className="au-steps-head">
            <h2 className="q-h2">How an order works</h2>
            <p className="q-lead">From the first click to the knock on your door.</p>
          </div>
          <div className="au-steps-list">
          <span className="au-steps-line" aria-hidden />
          <ol>
            {STEPS.map((s, i) => (
              <li key={s.t} className="au-step">
                <span className="au-step-n" aria-hidden>{i + 1}</span>
                <div>
                  <h3>{s.t}</h3>
                  <p>{s.d}</p>
                </div>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </section>

      {/* Owner */}
      <section className="q-container au-section au-owner">
        <div className="au-owner-avatar" aria-hidden>MT</div>
        <div>
          <blockquote className="au-owner-quote">
            Thank you for shopping with us. If there's something you want us to stock, or anything we can do better, tell me.
          </blockquote>
          <p className="au-owner-name">Mohammed Telfah, founder</p>
        </div>
      </section>

      <section className="q-container au-cta">
        <Link to="/products" className="q-btn q-btn--primary">Browse the shop</Link>
        <Link to="/contact" className="q-btn q-btn--ghost">Contact us</Link>
      </section>
    </main>
  );
}
