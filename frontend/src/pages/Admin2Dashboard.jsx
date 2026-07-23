import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

const TABS = ["overview", "menu", "orders", "settings"];
const CATEGORIES = ["Breakfast", "Lunch", "Snacks", "Beverages"];
const NEXT_STATUS = {
  placed: [["accepted", "Accept", "btn-success"], ["rejected", "Reject", "btn-danger"]],
  accepted: [["preparing", "Start Preparing", "btn-dark"]],
  preparing: [["ready", "Mark Ready", "btn-dark"]],
  ready: [["out_for_delivery", "Out for Delivery", "btn-dark"]],
  out_for_delivery: [["delivered", "Mark Delivered", "btn-success"]],
  delivered: [["completed", "Mark Completed", "btn-success"]],
};

const emptyFood = { food_name: "", image_url: "", description: "", category: "Breakfast", initial_price: "" };

export default function Admin2Dashboard() {
  const { logout } = useAuth();
  const [tab, setTab] = useState("overview");
  const [dashboard, setDashboard] = useState(null);
  const [masterMenu, setMasterMenu] = useState([]);
  const [orders, setOrders] = useState([]);
  const [orderFilter, setOrderFilter] = useState("");
  const [phone, setPhone] = useState("");
  const [phoneSaved, setPhoneSaved] = useState(false);
  const [showAddFood, setShowAddFood] = useState(false);
  const [foodForm, setFoodForm] = useState(emptyFood);
  const [editingId, setEditingId] = useState(null);

  async function loadDashboard() { try { setDashboard(await api.get("/admin2/dashboard")); } catch {} }
  async function loadMasterMenu() { try { setMasterMenu(await api.get("/admin2/master-menu")); } catch {} }
  async function loadOrders(status) { try { setOrders(await api.get(`/admin2/orders${status ? `?status=${status}` : ""}`)); } catch {} }
  async function loadPhone() { try { setPhone((await api.get("/admin2/settings/phone")).phone); } catch {} }

  useEffect(() => { loadDashboard(); loadMasterMenu(); loadPhone(); }, []);
  useEffect(() => { if (tab === "orders") loadOrders(orderFilter); }, [tab, orderFilter]);
  useEffect(() => {
    const t = setInterval(() => { if (tab === "overview") loadDashboard(); if (tab === "orders") loadOrders(orderFilter); }, 12000);
    return () => clearInterval(t);
  }, [tab, orderFilter]);

  async function saveFood(e) {
    e.preventDefault();
    try {
      if (editingId) {
        await api.put(`/admin2/master-menu/${editingId}`, foodForm);
      } else {
        await api.post("/admin2/master-menu", foodForm);
      }
      setShowAddFood(false);
      setFoodForm(emptyFood);
      setEditingId(null);
      loadMasterMenu();
    } catch (err) { alert(err.message); }
  }

  function startEdit(item) {
    setFoodForm({ food_name: item.food_name, image_url: item.image_url || "", description: item.description || "", category: item.category, initial_price: item.initial_price });
    setEditingId(item.id);
    setShowAddFood(true);
  }

  async function deleteFood(id) {
    if (!confirm("Delete this food item permanently?")) return;
    await api.del(`/admin2/master-menu/${id}`);
    loadMasterMenu();
  }

  async function updateDaily(masterId, patch) {
    await api.put(`/admin2/daily-menu/${masterId}`, patch);
    loadMasterMenu();
  }

  async function publish() {
    await api.post("/admin2/publish", {});
    loadMasterMenu();
    alert("Today's menu has been published to teachers.");
  }

  async function updateOrderStatus(id, status) {
    await api.put(`/admin2/orders/${id}/status`, { status });
    loadOrders(orderFilter);
    loadDashboard();
  }

  async function savePhone() {
    await api.put("/admin2/settings/phone", { phone });
    setPhoneSaved(true);
    setTimeout(() => setPhoneSaved(false), 2000);
  }

  return (
    <div className="app-shell">
      <div className="app-topbar">
        <div className="brand"><div className="brand-logo">SC</div><div className="brand-name">Admin 2 — Canteen Counter</div></div>
        <button className="btn btn-primary btn-sm" onClick={logout}>Logout</button>
      </div>

      <div className="app-main">
        <div className="tabs">
          {TABS.map((t) => (
            <div key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)} style={{ cursor: "pointer", textTransform: "capitalize" }}>{t}</div>
          ))}
        </div>

        {tab === "overview" && dashboard && (
          <>
            <div className="grid grid-4" style={{ marginBottom: 30 }}>
              <div className="stat-card"><div className="label">Today's Orders</div><div className="value">{dashboard.today_orders}</div></div>
              <div className="stat-card"><div className="label">Pending</div><div className="value chili">{dashboard.pending_orders}</div></div>
              <div className="stat-card"><div className="label">Accepted</div><div className="value">{dashboard.accepted_orders}</div></div>
              <div className="stat-card"><div className="label">Revenue Today</div><div className="value leaf">₹{dashboard.revenue_today.toFixed(0)}</div></div>
            </div>
            <div className="grid grid-2">
              <div className="card">
                <h3 style={{ marginBottom: 14 }}>Low Stock</h3>
                {dashboard.low_stock.length === 0 && <p style={{ color: "#5b6b6a" }}>Nothing running low.</p>}
                {dashboard.low_stock.map((i, idx) => (
                  <div key={idx} style={{ display: "flex", justifyContent: "space-between", padding: "8px 0", borderBottom: "1px solid var(--paper-line)" }}>
                    <span>{i.food_name}</span><span className="badge badge-pending">{i.remaining} left</span>
                  </div>
                ))}
              </div>
              <div className="card">
                <h3 style={{ marginBottom: 14 }}>Sold Out</h3>
                {dashboard.sold_out.length === 0 && <p style={{ color: "#5b6b6a" }}>Nothing sold out yet.</p>}
                {dashboard.sold_out.map((i, idx) => (
                  <div key={idx} style={{ padding: "8px 0", borderBottom: "1px solid var(--paper-line)" }}>{i.food_name}</div>
                ))}
              </div>
            </div>
            <div className="card" style={{ marginTop: 26 }}>
              <h3 style={{ marginBottom: 16 }}>Recent Orders</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>ID</th><th>Teacher</th><th>Amount</th><th>Status</th><th>Time</th></tr></thead>
                  <tbody>
                    {dashboard.recent_orders.map((o) => (
                      <tr key={o.id}>
                        <td>#{o.id}</td><td>{o.teacher_name}</td><td>₹{Number(o.total_amount).toFixed(0)}</td>
                        <td><span className={`badge badge-${o.status}`}>{o.status.replace(/_/g," ")}</span></td>
                        <td>{new Date(o.created_at).toLocaleTimeString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === "menu" && (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
              <p style={{ color: "#5b6b6a", maxWidth: 480 }}>
                Tick items available today, set today's price and quantity, then publish. Add a new item only if the canteen starts selling something new.
              </p>
              <div style={{ display: "flex", gap: 10 }}>
                <button className="btn btn-outline btn-sm" onClick={() => { setFoodForm(emptyFood); setEditingId(null); setShowAddFood(true); }}>+ Add Food Item</button>
                <button className="btn btn-primary btn-sm" onClick={publish}>Publish Today's Menu</button>
              </div>
            </div>

            {masterMenu.length === 0 ? (
              <div className="empty-state"><div className="glyph">🍛</div><h3>No food items yet</h3><p>Add your first food item to build the master menu.</p></div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Food</th><th>Category</th><th>Available Today</th><th>Today's Price (₹)</th><th>Today's Qty</th><th>Sold</th><th>Actions</th></tr></thead>
                  <tbody>
                    {masterMenu.map((item) => (
                      <tr key={item.id}>
                        <td>{item.food_name}</td>
                        <td>{item.category}</td>
                        <td>
                          <input type="checkbox" checked={item.is_available} onChange={(e) => updateDaily(item.id, { is_available: e.target.checked })} />
                        </td>
                        <td>
                          <input type="number" defaultValue={item.today_price} style={{ width: 90, padding: 6, borderRadius: 6, border: "1px solid var(--paper-line)" }}
                            onBlur={(e) => updateDaily(item.id, { today_price: Number(e.target.value) })} />
                        </td>
                        <td>
                          <input type="number" defaultValue={item.today_quantity} style={{ width: 80, padding: 6, borderRadius: 6, border: "1px solid var(--paper-line)" }}
                            onBlur={(e) => updateDaily(item.id, { today_quantity: Number(e.target.value) })} />
                        </td>
                        <td>{item.sold_quantity || 0}</td>
                        <td style={{ display: "flex", gap: 8 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => startEdit(item)}>Edit</button>
                          <button className="btn btn-danger btn-sm" onClick={() => deleteFood(item.id)}>Delete</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}

        {tab === "orders" && (
          <>
            <div className="tabs" style={{ borderBottom: "none", marginBottom: 16 }}>
              {["", "placed", "accepted", "preparing", "ready", "out_for_delivery", "delivered", "completed"].map((s) => (
                <div key={s} className={`tab ${orderFilter === s ? "active" : ""}`} onClick={() => setOrderFilter(s)} style={{ cursor: "pointer", textTransform: "capitalize" }}>
                  {s === "" ? "All" : s.replace(/_/g, " ")}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {orders.map((o) => (
                <div className="card" key={o.id}>
                  <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
                    <div>
                      <strong>Order #{o.id}</strong> — {o.teacher_name} ({o.department})
                      <div style={{ fontSize: "0.8rem", color: "#5b6b6a" }}>
                        Block {o.block}, Floor {o.floor}, Cabin {o.cabin_number} · {o.phone}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "#5b6b6a" }}>{new Date(o.created_at).toLocaleString()}</div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <div className="price">₹{Number(o.total_amount).toFixed(0)}</div>
                      <span className={`badge badge-${o.status}`}>{o.status.replace(/_/g," ")}</span>
                    </div>
                  </div>
                  <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
                    {(NEXT_STATUS[o.status] || []).map(([status, label, cls]) => (
                      <button key={status} className={`btn btn-sm ${cls}`} onClick={() => updateOrderStatus(o.id, status)}>{label}</button>
                    ))}
                  </div>
                </div>
              ))}
              {orders.length === 0 && <div className="empty-state"><div className="glyph">📭</div><h3>No orders here</h3></div>}
            </div>
          </>
        )}

        {tab === "settings" && (
          <div className="card" style={{ maxWidth: 420 }}>
            <h3 style={{ marginBottom: 16 }}>Canteen Contact Number</h3>
            <p style={{ color: "#5b6b6a", fontSize: "0.9rem", marginBottom: 16 }}>Teachers see this number on their dashboard.</p>
            <div className="field">
              <label>Phone Number</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <button className="btn btn-primary" onClick={savePhone}>Save Number</button>
            {phoneSaved && <div className="alert alert-success" style={{ marginTop: 14 }}>Phone number updated.</div>}
          </div>
        )}
      </div>

      {showAddFood && (
        <div className="modal-backdrop" onClick={() => setShowAddFood(false)}>
          <div className="modal-box" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ marginBottom: 16 }}>{editingId ? "Edit Food Item" : "Add Food Item"}</h3>
            <form onSubmit={saveFood}>
              <div className="field"><label>Food Name</label><input required value={foodForm.food_name} onChange={(e) => setFoodForm({ ...foodForm, food_name: e.target.value })} /></div>
              <div className="field"><label>Food Image URL</label><input value={foodForm.image_url} onChange={(e) => setFoodForm({ ...foodForm, image_url: e.target.value })} placeholder="https://..." /></div>
              <div className="field"><label>Description</label><textarea rows={2} value={foodForm.description} onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })} /></div>
              <div className="field-row">
                <div className="field">
                  <label>Category</label>
                  <select value={foodForm.category} onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}>
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div className="field"><label>Initial Price (₹)</label><input type="number" required value={foodForm.initial_price} onChange={(e) => setFoodForm({ ...foodForm, initial_price: e.target.value })} /></div>
              </div>
              <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
                <button type="button" className="btn btn-outline" onClick={() => setShowAddFood(false)}>Cancel</button>
                <button className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
