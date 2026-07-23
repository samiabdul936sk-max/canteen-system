import React, { useState, useRef } from "react";
import { Link } from "react-router-dom";

const FOOD_BG =
  "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=1600&q=80";

const FEATURES = [
  { icon: "🎟️", title: "Live Token Tracking", text: "Every order gets a live status ticket — placed, accepted, preparing, out for delivery, delivered." },
  { icon: "🍽️", title: "Daily Fresh Menu", text: "Admins publish what's available, at what price, and how much stock is left — updated every single day." },
  { icon: "💳", title: "Online & Offline Pay", text: "Pay digitally or at the counter. Every order gets a clean, downloadable invoice automatically." },
  { icon: "🔔", title: "Instant Notifications", text: "Teachers are notified the moment their order is accepted, prepared, and out for delivery." },
  { icon: "📊", title: "Real Analytics", text: "Admins see revenue, popular items, delivery performance and teacher activity in one dashboard." },
  { icon: "✅", title: "Verified Access", text: "Every teacher account is reviewed and approved by the admin before it can place an order." },
];

export default function Landing() {
  const [showPortals, setShowPortals] = useState(false);
  const portalRef = useRef(null);

  function handleStartHere() {
    setShowPortals(true);
    setTimeout(() => portalRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }

  return (
    <div>
      <nav className="navbar">
        <div className="container navbar-inner">
          <div className="brand">
            <div className="brand-logo">SC</div>
            <div>
              <div className="brand-name">Smart Canteen</div>
              <div className="brand-sub">College Ordering System</div>
            </div>
          </div>
          <a href="#contact" className="btn btn-outline btn-sm">Contact</a>
        </div>
      </nav>

      <header className="hero">
        <div className="hero-bg-food" style={{ backgroundImage: `url(${FOOD_BG})` }} />
        <div className="hero-overlay" />
        <div className="hero-content fade-in">
          <span className="hero-eyebrow">College Logo · Canteen Services</span>
          <h1>Smart College Canteen<br />Ordering &amp; Management System</h1>
          <p className="lead">
            Faculty can browse the day's menu, order food from the staff room, and skip the
            lunch-hour queue entirely — while the canteen team manages stock, orders and
            payments from one dashboard.
          </p>
          <button className="btn btn-primary" onClick={handleStartHere} style={{ padding: "18px 44px", fontSize: "1.05rem" }}>
            Start Here →
          </button>
        </div>
      </header>

      {showPortals && (
        <section className="section" ref={portalRef}>
          <div className="container">
            <h2 className="section-title">Choose how you'd like to sign in</h2>
            <p className="section-subtitle">Pick your role to continue to the right dashboard.</p>
            <div className="grid grid-3">
              <Link to="/teacher/login" className="portal-card fade-in">
                <div className="portal-icon">👩‍🏫</div>
                <h3>Teacher Login</h3>
                <p>Browse today's menu, order food and track delivery to your cabin.</p>
                <span className="btn btn-dark btn-sm">Continue</span>
              </Link>
              <Link to="/admin1/login" className="portal-card fade-in">
                <div className="portal-icon">🛡️</div>
                <h3>Admin 1 Login</h3>
                <p>Approve teachers, oversee orders, payments and full analytics.</p>
                <span className="btn btn-dark btn-sm">Continue</span>
              </Link>
              <Link to="/admin2/login" className="portal-card fade-in">
                <div className="portal-icon">🍲</div>
                <h3>Admin 2 Login</h3>
                <p>Manage the menu, today's stock and prices, and fulfil orders.</p>
                <span className="btn btn-dark btn-sm">Continue</span>
              </Link>
            </div>
          </div>
        </section>
      )}

      <section className="section" style={{ background: "var(--ivory-dim)" }}>
        <div className="container">
          <h2 className="section-title">Built for a real canteen counter</h2>
          <p className="section-subtitle">
            Every feature below runs on live data — no placeholder screens, no dead buttons.
          </p>
          <div className="grid grid-3">
            {FEATURES.map((f) => (
              <div className="card card-hover" key={f.title}>
                <div className="card-icon">{f.icon}</div>
                <h3>{f.title}</h3>
                <p>{f.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container grid grid-2" style={{ alignItems: "center" }}>
          <div>
            <span className="hero-eyebrow" style={{ color: "var(--saffron-dark)", borderColor: "rgba(214,135,26,0.4)" }}>About the system</span>
            <h2 style={{ fontSize: "2rem", margin: "16px 0" }}>No more standing in the lunch queue</h2>
            <p style={{ color: "#5b6b6a", lineHeight: 1.7, marginBottom: 14 }}>
              The canteen publishes a fresh menu every morning with today's price and stock.
              Teachers order straight from their desk, the canteen team accepts and prepares it,
              and delivery is tracked step by step until it reaches you.
            </p>
            <p style={{ color: "#5b6b6a", lineHeight: 1.7 }}>
              Two admin roles keep things accountable: one approves staff accounts and watches
              the numbers, the other runs the kitchen counter — menu, stock and order status.
            </p>
          </div>
          <div className="token-ticket" style={{ margin: "0 auto" }}>
            <div className="token-label">Order Token</div>
            <div className="token-number">#0042</div>
            <div style={{ marginTop: 10, fontSize: "0.85rem", color: "var(--teal-700)" }}>Status: Out for Delivery</div>
          </div>
        </div>
      </section>

      <section id="contact" className="section" style={{ background: "var(--teal-900)", color: "var(--ivory)" }}>
        <div className="container" style={{ textAlign: "center" }}>
          <h2 style={{ color: "#fff" }}>Need help getting started?</h2>
          <p style={{ color: "rgba(251,246,236,0.8)", maxWidth: 520, margin: "12px auto 28px" }}>
            Reach the canteen desk directly, or ask your department office for your login approval status.
          </p>
          <div className="glass-card" style={{ display: "inline-block" }}>
            <div style={{ fontFamily: "var(--font-mono)", fontSize: "1.2rem", color: "var(--saffron)" }}>
              📞 Canteen Desk — see today's number on your dashboard
            </div>
          </div>
        </div>
      </section>

      <footer className="footer">
        <div className="container">
          <div>
            <h4>Smart Canteen</h4>
            <p style={{ maxWidth: 260, fontSize: "0.9rem" }}>Ordering and management system for the college canteen.</p>
          </div>
          <div>
            <h4>Access</h4>
            <p style={{ fontSize: "0.9rem" }}>Teacher Login<br />Admin 1 Login<br />Admin 2 Login</p>
          </div>
          <div>
            <h4>Contact</h4>
            <p style={{ fontSize: "0.9rem" }}>Canteen Block, Ground Floor<br />Available during college hours</p>
          </div>
        </div>
        <div className="footer-bottom">© {new Date().getFullYear()} Smart College Canteen Ordering and Management System</div>
      </footer>
    </div>
  );
}
