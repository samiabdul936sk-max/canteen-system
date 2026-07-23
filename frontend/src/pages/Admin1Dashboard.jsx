import React, { useEffect, useState } from "react";
import { api } from "../api.js";
import { useAuth } from "../AuthContext.jsx";

const TABS = ["overview", "teachers", "orders", "payments"];

export default function Admin1Dashboard() {
  const { logout } = useAuth();
  const [tab, setTab] = useState("overview");
  const [analytics, setAnalytics] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [teacherFilter, setTeacherFilter] = useState("pending");
  const [orders, setOrders] = useState([]);
  const [payments, setPayments] = useState([]);

  async function loadAnalytics() { try { setAnalytics(await api.get("/admin1/analytics")); } catch {} }
  async function loadTeachers(status) { try { setTeachers(await api.get(`/admin1/teachers${status ? `?status=${status}` : ""}`)); } catch {} }
  async function loadOrders() { try { setOrders(await api.get("/admin1/orders")); } catch {} }
  async function loadPayments() { try { setPayments(await api.get("/admin1/payments")); } catch {} }

  useEffect(() => { loadAnalytics(); }, []);
  useEffect(() => { if (tab === "teachers") loadTeachers(teacherFilter); }, [tab, teacherFilter]);
  useEffect(() => { if (tab === "orders") loadOrders(); }, [tab]);
  useEffect(() => { if (tab === "payments") loadPayments(); }, [tab]);

  async function approve(id) { await api.put(`/admin1/teachers/${id}/approve`); loadTeachers(teacherFilter); loadAnalytics(); }
  async function reject(id) { await api.put(`/admin1/teachers/${id}/reject`); loadTeachers(teacherFilter); }

  const maxRevenue = analytics ? Math.max(1, ...analytics.revenue_trend.map((r) => Number(r.revenue))) : 1;
  const maxPopular = analytics ? Math.max(1, ...analytics.popular_food.map((f) => Number(f.total_sold))) : 1;

  return (
    <div className="app-shell">
      <div className="app-topbar">
        <div className="brand"><div className="brand-logo">SC</div><div className="brand-name">Admin 1 — Oversight</div></div>
        <button className="btn btn-primary btn-sm" onClick={logout}>Logout</button>
      </div>

      <div className="app-main">
        <div className="tabs">
          {TABS.map((t) => (
            <div key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)} style={{ cursor: "pointer", textTransform: "capitalize" }}>{t}</div>
          ))}
        </div>

        {tab === "overview" && analytics && (
          <>
            <div className="grid grid-4" style={{ marginBottom: 30 }}>
              <div className="stat-card"><div className="label">Total Teachers</div><div className="value">{analytics.total_teachers}</div></div>
              <div className="stat-card"><div className="label">Pending Approvals</div><div className="value chili">{analytics.pending_teachers}</div></div>
              <div className="stat-card"><div className="label">Today's Orders</div><div className="value">{analytics.today_orders}</div></div>
              <div className="stat-card"><div className="label">Avg. Delivery Time</div><div className="value leaf">{analytics.avg_delivery_minutes ?? "—"} min</div></div>
            </div>
            <div className="grid grid-3" style={{ marginBottom: 30 }}>
              <div className="stat-card"><div className="label">Today's Revenue</div><div className="value">₹{analytics.today_revenue.toFixed(0)}</div></div>
              <div className="stat-card"><div className="label">Weekly Revenue</div><div className="value">₹{analytics.weekly_revenue.toFixed(0)}</div></div>
              <div className="stat-card"><div className="label">Monthly Revenue</div><div className="value">₹{analytics.monthly_revenue.toFixed(0)}</div></div>
            </div>

            <div className="grid grid-2">
              <div className="card">
                <h3 style={{ marginBottom: 18 }}>Revenue — Last 7 Days</h3>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 10, height: 160 }}>
                  {analytics.revenue_trend.map((r) => (
                    <div key={r.day} style={{ flex: 1, textAlign: "center" }}>
                      <div style={{ height: `${(Number(r.revenue) / maxRevenue) * 120 || 2}px`, background: "var(--saffron)", borderRadius: "6px 6px 0 0" }} />
                      <div style={{ fontSize: "0.68rem", marginTop: 6, color: "#5b6b6a" }}>{new Date(r.day).toLocaleDateString(undefined, { weekday: "short" })}</div>
                    </div>
                  ))}
                  {analytics.revenue_trend.length === 0 && <p style={{ color: "#5b6b6a" }}>No revenue yet.</p>}
                </div>
              </div>
              <div className="card">
                <h3 style={{ marginBottom: 18 }}>Most Ordered Food</h3>
                {analytics.popular_food.length === 0 && <p style={{ color: "#5b6b6a" }}>No orders yet.</p>}
                {analytics.popular_food.map((f) => (
                  <div key={f.food_name} style={{ marginBottom: 12 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.85rem", marginBottom: 4 }}>
                      <span>{f.food_name}</span><span>{f.total_sold}</span>
                    </div>
                    <div style={{ background: "var(--ivory-dim)", borderRadius: 6, height: 8 }}>
                      <div style={{ width: `${(Number(f.total_sold) / maxPopular) * 100}%`, background: "var(--teal-500)", height: 8, borderRadius: 6 }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="card" style={{ marginTop: 26 }}>
              <h3 style={{ marginBottom: 16 }}>Teacher Activity</h3>
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Teacher</th><th>Orders</th><th>Total Spent</th></tr></thead>
                  <tbody>
                    {analytics.teacher_activity.map((t) => (
                      <tr key={t.full_name}><td>{t.full_name}</td><td>{t.order_count}</td><td>₹{Number(t.total_spent).toFixed(0)}</td></tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}

        {tab === "teachers" && (
          <>
            <div className="tabs" style={{ borderBottom: "none", marginBottom: 16 }}>
              {["pending", "approved", "rejected"].map((s) => (
                <div key={s} className={`tab ${teacherFilter === s ? "active" : ""}`} onClick={() => setTeacherFilter(s)} style={{ cursor: "pointer", textTransform: "capitalize" }}>{s}</div>
              ))}
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>Name</th><th>Employee ID</th><th>Department</th><th>Location</th><th>Contact</th>{teacherFilter === "pending" && <th>Action</th>}</tr></thead>
                <tbody>
                  {teachers.map((t) => (
                    <tr key={t.id}>
                      <td>{t.full_name}</td>
                      <td>{t.employee_id}</td>
                      <td>{t.department}</td>
                      <td>Block {t.block}, Floor {t.floor}, Cabin {t.cabin_number}</td>
                      <td>{t.phone}<br /><span style={{ color: "#5b6b6a", fontSize: "0.8rem" }}>{t.email}</span></td>
                      {teacherFilter === "pending" && (
                        <td style={{ display: "flex", gap: 8 }}>
                          <button className="btn btn-success btn-sm" onClick={() => approve(t.id)}>Approve</button>
                          <button className="btn btn-danger btn-sm" onClick={() => reject(t.id)}>Reject</button>
                        </td>
                      )}
                    </tr>
                  ))}
                  {teachers.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "#5b6b6a" }}>No {teacherFilter} teachers</td></tr>}
                </tbody>
              </table>
            </div>
          </>
        )}

        {tab === "orders" && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>ID</th><th>Teacher</th><th>Department</th><th>Amount</th><th>Status</th><th>Payment</th><th>Date</th></tr></thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o.id}>
                    <td>#{o.id}</td><td>{o.teacher_name}</td><td>{o.department}</td>
                    <td>₹{Number(o.total_amount).toFixed(0)}</td>
                    <td><span className={`badge badge-${o.status}`}>{o.status.replace(/_/g," ")}</span></td>
                    <td><span className={`badge badge-${o.payment_status}`}>{o.payment_status}</span></td>
                    <td>{new Date(o.created_at).toLocaleString()}</td>
                  </tr>
                ))}
                {orders.length === 0 && <tr><td colSpan={7} style={{ textAlign: "center", color: "#5b6b6a" }}>No orders yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}

        {tab === "payments" && (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Order</th><th>Teacher</th><th>Amount</th><th>Method</th><th>Status</th><th>Date</th></tr></thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>#{p.order_id}</td><td>{p.teacher_name}</td><td>₹{Number(p.amount).toFixed(0)}</td>
                    <td style={{ textTransform: "capitalize" }}>{p.method}</td>
                    <td><span className={`badge badge-${p.status}`}>{p.status}</span></td>
                    <td>{new Date(p.created_at).toLocaleString()}</td>
                  </tr>
                ))}
                {payments.length === 0 && <tr><td colSpan={6} style={{ textAlign: "center", color: "#5b6b6a" }}>No payments yet</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
