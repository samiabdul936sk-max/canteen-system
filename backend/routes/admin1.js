const express = require("express");
const pool = require("../db");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken, requireRole("admin1"));

// ---------- Teachers ----------
router.get("/teachers", async (req, res) => {
  const { status } = req.query; // optional filter: pending/approved/rejected
  try {
    const result = status
      ? await pool.query("SELECT id, full_name, employee_id, department, designation, block, floor, cabin_number, phone, email, status, created_at FROM teachers WHERE status = $1 ORDER BY created_at DESC", [status])
      : await pool.query("SELECT id, full_name, employee_id, department, designation, block, floor, cabin_number, phone, email, status, created_at FROM teachers ORDER BY created_at DESC");
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load teachers" });
  }
});

router.put("/teachers/:id/approve", async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE teachers SET status = 'approved' WHERE id = $1 RETURNING id, full_name, email, status",
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Teacher not found" });
    await pool.query(
      "INSERT INTO notifications (recipient_type, recipient_id, message) VALUES ('teacher', $1, $2)",
      [req.params.id, "Your registration has been approved. You can now log in."]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not approve teacher" });
  }
});

router.put("/teachers/:id/reject", async (req, res) => {
  try {
    const result = await pool.query(
      "UPDATE teachers SET status = 'rejected' WHERE id = $1 RETURNING id, full_name, email, status",
      [req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Teacher not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not reject teacher" });
  }
});

// ---------- All orders / payments (read-only oversight) ----------
router.get("/orders", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT o.*, t.full_name AS teacher_name, t.department
      FROM orders o JOIN teachers t ON t.id = o.teacher_id
      ORDER BY o.created_at DESC LIMIT 200
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load orders" });
  }
});

router.get("/payments", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT p.*, o.teacher_id, t.full_name AS teacher_name
      FROM payments p
      JOIN orders o ON o.id = p.order_id
      JOIN teachers t ON t.id = o.teacher_id
      ORDER BY p.created_at DESC LIMIT 200
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load payments" });
  }
});

// ---------- Analytics dashboard ----------
router.get("/analytics", async (req, res) => {
  try {
    const [
      totalTeachers, pendingTeachers,
      todayOrders, weeklyOrders, monthlyOrders,
      todayRevenue, weeklyRevenue, monthlyRevenue,
      popularFood, deliveryPerf, teacherActivity, revenueTrend,
    ] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM teachers WHERE status = 'approved'"),
      pool.query("SELECT COUNT(*) FROM teachers WHERE status = 'pending'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE created_at::date = CURRENT_DATE"),
      pool.query("SELECT COUNT(*) FROM orders WHERE created_at >= NOW() - INTERVAL '7 days'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE created_at >= NOW() - INTERVAL '30 days'"),
      pool.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE created_at::date = CURRENT_DATE AND payment_status = 'paid'"),
      pool.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE created_at >= NOW() - INTERVAL '7 days' AND payment_status = 'paid'"),
      pool.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE created_at >= NOW() - INTERVAL '30 days' AND payment_status = 'paid'"),
      pool.query(`
        SELECT food_name, SUM(quantity) AS total_sold
        FROM order_items GROUP BY food_name ORDER BY total_sold DESC LIMIT 5
      `),
      pool.query(`
        SELECT ROUND(AVG(EXTRACT(EPOCH FROM (updated_at - created_at)) / 60)::numeric, 1) AS avg_minutes
        FROM orders WHERE status = 'completed'
      `),
      pool.query(`
        SELECT t.full_name, COUNT(o.id) AS order_count, COALESCE(SUM(o.total_amount),0) AS total_spent
        FROM teachers t LEFT JOIN orders o ON o.teacher_id = t.id
        WHERE t.status = 'approved'
        GROUP BY t.id ORDER BY order_count DESC LIMIT 10
      `),
      pool.query(`
        SELECT created_at::date AS day, COALESCE(SUM(total_amount),0) AS revenue
        FROM orders WHERE created_at >= NOW() - INTERVAL '7 days' AND payment_status = 'paid'
        GROUP BY day ORDER BY day
      `),
    ]);

    res.json({
      total_teachers: Number(totalTeachers.rows[0].count),
      pending_teachers: Number(pendingTeachers.rows[0].count),
      today_orders: Number(todayOrders.rows[0].count),
      weekly_orders: Number(weeklyOrders.rows[0].count),
      monthly_orders: Number(monthlyOrders.rows[0].count),
      today_revenue: Number(todayRevenue.rows[0].total),
      weekly_revenue: Number(weeklyRevenue.rows[0].total),
      monthly_revenue: Number(monthlyRevenue.rows[0].total),
      popular_food: popularFood.rows,
      avg_delivery_minutes: deliveryPerf.rows[0].avg_minutes ? Number(deliveryPerf.rows[0].avg_minutes) : null,
      teacher_activity: teacherActivity.rows,
      revenue_trend: revenueTrend.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load analytics" });
  }
});

module.exports = router;
