import React, { useEffect, useMemo, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";
import OrderTracker from "../components/OrderTracker.jsx";

const CATEGORY_IMG = {
  Breakfast: "https://images.unsplash.com/photo-1533089860892-a7c6f0a88666?auto=format&fit=crop&w=500&q=80",
  Lunch: "https://images.unsplash.com/photo-1585937421612-70a008356fbe?auto=format&fit=crop&w=500&q=80",
  Snacks: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=500&q=80",
  Beverages: "https://images.unsplash.com/photo-1512568400610-62da28bc8a13?auto=format&fit=crop&w=500&q=80",
};

const TABS = ["menu", "orders", "payments", "profile"];

export default function TeacherDashboard() {
  const { user, logout } = useAuth();
  const [tab, setTab] = useState("menu");
  const [menu, setMenu] = useState([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");
  const [cart, setCart] = useState([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [profile, setProfile] = useState(null);
  const [canteenPhone, setCanteenPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("offline");
  const [placing, setPlacing] = useState(false);
  const [message, setMessage] = useState("");
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  async function loadMenu() {
    try { setMenu(await api.get("/teacher/menu")); } catch (e) { /* noop */ }
  }
  async function loadOrders() {
    try { setOrders(await api.get("/teacher/orders")); } catch (e) { /* noop */ }
  }
  async function loadProfile() {
    try { setProfile(await api.get("/teacher/profile")); } catch (e) { /* noop */ }
  }
  async function loadPhone() {
    try { setCanteenPhone((await api.get("/teacher/canteen-phone")).phone); } catch (e) { /* noop */ }
  }

  useEffect(() => {
    loadMenu(); loadOrders(); loadProfile(); loadPhone();
    const t = setInterval(() => { loadMenu(); loadOrders(); }, 15000);
    return () => clearInterval(t);
  }, []);

  const categories = useMemo(() => ["All", ...new Set(menu.map((m) => m.category))], [menu]);
  const filtered = menu.filter((m) =>
    (category === "All" || m.category === category) &&
    m.food_name.toLowerCase().includes(search.toLowerCase())
  );

  function addToCart(item) {
    setCart((prev) => {
      const existing = prev.find((c) => c.master_id === item.master_id);
      if (existing) {
        if (existing.quantity >= item.remaining) return prev;
        return prev.map((c) => c.master_id === item.master_id ? { ...c, quantity: c.quantity + 1 } : c);
      }
      return [...prev, { master_id: item.master_id, food_name: item.food_name, price: item.today_price, quantity: 1, remaining: item.remaining }];
    });
    setCartOpen(true);
  }

  function changeQty(master_id, delta) {
    setCart((prev) => prev
      .map((c) => c.master_id === master_id ? { ...c, quantity: Math.min(c.remaining, Math.max(1, c.quantity + delta)) } : c)
    );
  }
  function removeFromCart(master_id) {
    setCart((prev) => prev.filter((c) => c.master_id !== master_id));
  }
  const cartTotal = cart.reduce((sum, c) => sum + c.price * c.quantity, 0);

  async function checkout() {
    setPlacing(true);
    setMessage("");
    try {
      await api.post("/teacher/orders", {
        items: cart.map((c) => ({ master_id: c.master_id, quantity: c.quantity })),
        payment_method: paymentMethod,
      });
      setCart([]);
      setCartOpen(false);
      setMessage("Order placed! Track it under My Orders.");
      setTab("orders");
      loadMenu(); loadOrders();
    } catch (err) {
      setMessage(err.message);
    } finally {
      setPlacing(false);
    }
  }

  async function rateOrder(id, rating) {
    try {
      await api.post(`/teacher/orders/${id}/rate`, { rating });
      loadOrders();
    } catch (e) { /* noop */ }
  }

  return (
    <div className="app-shell">
      <div className="app-topbar">
        <div className="brand">
          <div className="brand-logo">SC</div>
          <div className="brand-name">Smart Canteen</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <span style={{ fontSize: "0.85rem" }}>👋 {user?.full_name}</span>
          <button className="btn btn-outline btn-sm" style={{ color: "#fff", borderColor: "#fff" }} onClick={() => setCartOpen(true)}>
            🛒 Cart ({cart.length})
          </button>
          <button className="btn btn-primary btn-sm" onClick={logout}>Logout</button>
        </div>
      </div>

      <div className="app-main">
        <h2 style={{ marginBottom: 4 }}>Welcome, {user?.full_name?.split(" ")[0]} 👋</h2>
        <p style={{ color: "#5b6b6a", marginBottom: 24 }}>
          {canteenPhone && <>Canteen desk: <strong>{canteenPhone}</strong></>}
        </p>

        {message && <div className="alert alert-success">{message}</div>}

        <div className="tabs">
          {TABS.map((t) => (
            <div key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)} style={{ cursor: "pointer" }}>
              {t === "menu" && "Today's Menu"}
              {t === "orders" && "My Orders"}
              {t === "payments" && "Payment History"}
              {t === "profile" && "Profile"}
            </div>
          ))}
        </div>

        {tab === "menu" && (
          <>
            <div style={{ display: "flex", gap: 14, marginBottom: 24, flexWrap: "wrap" }}>
              <input
                placeholder="Search food..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ flex: 1, minWidth: 220, padding: "12px 16px", borderRadius: 10, border: "1.5px solid var(--paper-line)" }}
              />
              <select value={category} onChange={(e) => setCategory(e.target.value)} style={{ padding: "12px 16px", borderRadius: 10, border: "1.5px solid var(--paper-line)" }}>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>

            {filtered.length === 0 ? (
              <div className="empty-state">
                <div className="glyph">🍽️</div>
                <h3>No menu published yet</h3>
                <p>Check back after the canteen publishes today's menu.</p>
              </div>
            ) : (
              <div className="grid grid-4">
                {filtered.map((item) => {
                  const soldOut = item.remaining <= 0;
                  return (
                    <div className="food-card" key={item.master_id}>
                      <div className="food-card-img" style={{ backgroundImage: `url(${item.image_url || CATEGORY_IMG[item.category]})` }}>
                        {soldOut && <div className="sold-out-tag">Sold Out</div>}
                      </div>
                      <div className="food-card-body">
                        <span className="food-card-cat">{item.category}</span>
                        <span className="food-card-name">{item.food_name}</span>
                        <p className="food-card-desc">{item.description}</p>
                        <div className="food-card-footer">
                          <span className="price">₹{Number(item.today_price).toFixed(0)}</span>
                          <span className="qty-left">{soldOut ? "" : `${item.remaining} left`}</span>
                        </div>
                        <button className="btn btn-dark btn-sm btn-block" disabled={soldOut} onClick={() => addToCart(item)}>
                          {soldOut ? "Sold Out" : "Add to Cart"}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </>
        )}

        {tab === "orders" && (
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            {orders.length === 0 && (
              <div className="empty-state"><div className="glyph">🧾</div><h3>No orders yet</h3><p>Your placed orders will show up here.</p></div>
            )}
            {orders.map((o) => (
              <div className="card" key={o.id}>
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14 }}>
                  <div>
                    <strong>Order #{o.id}</strong>
                    <div style={{ fontSize: "0.82rem", color: "#5b6b6a" }}>{new Date(o.created_at).toLocaleString()}</div>
                  </div>
                  <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                    <span className={`badge badge-${o.status}`}>{o.status.replace(/_/g, " ")}</span>
                    <span className="price">₹{Number(o.total_amount).toFixed(0)}</span>
                    <button className="btn btn-outline btn-sm" onClick={() => setInvoiceOrder(o)}>Invoice</button>
                  </div>
                </div>
                <OrderTracker status={o.status} />
                {o.status === "completed" && !o.rating && (
                  <div style={{ marginTop: 14, display: "flex", gap: 6, alignItems: "center" }}>
                    <span style={{ fontSize: "0.85rem", color: "#5b6b6a" }}>Rate this order:</span>
                    {[1,2,3,4,5].map((r) => (
                      <button key={r} className="btn btn-sm" style={{ background: "none", padding: 4 }} onClick={() => rateOrder(o.id, r)}>⭐</button>
                    ))}
                  </div>
                )}
                {o.rating && <div style={{ marginTop: 10, fontSize: "0.85rem" }}>Your rating: {"⭐".repeat(o.rating)}</div>}
              </div>
            ))}
          </div>
        )}

        {tab === "payments" && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Date</th><th>Method</th><th>Amount</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td>
                    <td>{new Date(o.created_at).toLocaleDateString()}</td>
                    <td style={{ textTransform: "capitalize" }}>{o.payment_method}</td>
                    <td>₹{Number(o.total_amount).toFixed(0)}</td>
                    <td><span className={`badge badge-${o.payment_status}`}>{o.payment_status}</span></td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={5} style={{ textAlign: "center", color: "#5b6b6a" }}>No payments yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === "profile" && profile && (
          <div className="card" style={{ maxWidth: 520 }}>
            <h3>{profile.full_name}</h3>
            <p><strong>Employee ID:</strong> {profile.employee_id}</p>
            <p><strong>Department:</strong> {profile.department}</p>
            <p><strong>Designation:</strong> {profile.designation}</p>
            <p><strong>Location:</strong> Block {profile.block}, Floor {profile.floor}, Cabin {profile.cabin_number}</p>
            <p><strong>Phone:</strong> {profile.phone}</p>
            <p><strong>Email:</strong> {profile.email}</p>
          </div>
        )}
      </div>

      {cartOpen && (
        <>
          <div className="modal-backdrop" style={{ background: "rgba(0,0,0,0.2)" }} onClick={() => setCartOpen(false)} />
          <div className="cart-drawer">
            <div style={{ padding: 20, borderBottom: "1px solid var(--paper-line)", display: "flex", justifyContent: "space-between" }}>
              <strong>Your Cart</strong>
              <span onClick={() => setCartOpen(false)} style={{ cursor: "pointer" }}>✕</span>
            </div>
            <div style={{ padding: 20, flex: 1, overflowY: "auto" }}>
              {cart.length === 0 && <p style={{ color: "#5b6b6a" }}>Your cart is empty.</p>}
              {cart.map((c) => (
                <div className="cart-item" key={c.master_id}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.food_name}</div>
                    <div style={{ fontSize: "0.8rem", color: "#5b6b6a" }}>₹{c.price} × {c.quantity}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <button className="qty-btn" onClick={() => changeQty(c.master_id, -1)}>−</button>
                    <span>{c.quantity}</span>
                    <button className="qty-btn" onClick={() => changeQty(c.master_id, 1)}>+</button>
                    <button onClick={() => removeFromCart(c.master_id)} style={{ background: "none", border: "none", color: "var(--chili)" }}>✕</button>
                  </div>
                </div>
              ))}
            </div>
            <div style={{ padding: 20, borderTop: "1px solid var(--paper-line)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <strong>Total</strong>
                <strong className="price">₹{cartTotal.toFixed(0)}</strong>
              </div>
              <div className="field">
                <label>Payment Method</label>
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="offline">Pay at Counter (Offline)</option>
                  <option value="online">Pay Online</option>
                </select>
              </div>
              <button className="btn btn-primary btn-block" disabled={cart.length === 0 || placing} onClick={checkout}>
                {placing ? <span className="spinner" /> : "Place Order"}
              </button>
            </div>
          </div>
        </>
      )}

      {invoiceOrder && (
        <div className="modal-backdrop" onClick={() => setInvoiceOrder(null)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3>Invoice — Order #{invoiceOrder.id}</h3>
            <p style={{ color: "#5b6b6a", fontSize: "0.85rem" }}>{new Date(invoiceOrder.created_at).toLocaleString()}</p>
            <hr style={{ margin: "14px 0", border: "none", borderTop: "1px solid var(--paper-line)" }} />
            <p><strong>Total Amount:</strong> ₹{Number(invoiceOrder.total_amount).toFixed(0)}</p>
            <p><strong>Payment Method:</strong> {invoiceOrder.payment_method}</p>
            <p><strong>Payment Status:</strong> {invoiceOrder.payment_status}</p>
            <p><strong>Order Status:</strong> {invoiceOrder.status}</p>
            <div style={{ display: "flex", gap: 10, marginTop: 20 }}>
              <button className="btn btn-outline btn-sm" onClick={() => window.print()}>Print / Save PDF</button>
              <button className="btn btn-dark btn-sm" onClick={() => setInvoiceOrder(null)}>Close</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
