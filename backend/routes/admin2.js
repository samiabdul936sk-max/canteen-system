const express = require("express");
const pool = require("../db");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken, requireRole("admin2"));

// ============ MASTER MENU ============

router.get("/master-menu", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.*,
             d.is_available, d.today_price, d.today_quantity, d.sold_quantity, d.is_published
      FROM master_menu m
      LEFT JOIN daily_menu d ON d.master_id = m.id
      ORDER BY m.category, m.food_name
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load master menu" });
  }
});

// Add a brand new food item to the permanent master menu
router.post("/master-menu", async (req, res) => {
  const { food_name, image_url, description, category, initial_price } = req.body;
  if (!food_name || !category || !initial_price) {
    return res.status(400).json({ error: "Food name, category and price are required" });
  }
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const master = await client.query(
      `INSERT INTO master_menu (food_name, image_url, description, category, initial_price)
       VALUES ($1,$2,$3,$4,$5) RETURNING *`,
      [food_name, image_url || null, description || "", category, initial_price]
    );
    // Automatically create its "today" row (not available until admin ticks it)
    await client.query(
      `INSERT INTO daily_menu (master_id, is_available, today_price, today_quantity, is_published)
       VALUES ($1, false, $2, 0, false)`,
      [master.rows[0].id, initial_price]
    );
    await client.query("COMMIT");
    res.status(201).json(master.rows[0]);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(500).json({ error: "Could not add food item" });
  } finally {
    client.release();
  }
});

router.put("/master-menu/:id", async (req, res) => {
  const { food_name, image_url, description, category, initial_price } = req.body;
  try {
    const result = await pool.query(
      `UPDATE master_menu SET food_name = $1, image_url = $2, description = $3, category = $4, initial_price = $5
       WHERE id = $6 RETURNING *`,
      [food_name, image_url, description, category, initial_price, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Food item not found" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not update food item" });
  }
});

router.delete("/master-menu/:id", async (req, res) => {
  try {
    await pool.query("DELETE FROM master_menu WHERE id = $1", [req.params.id]);
    res.json({ message: "Food item deleted" });
  } catch (err) {
    res.status(500).json({ error: "Could not delete food item" });
  }
});

// ============ DAILY MENU (today's availability, price, quantity) ============

router.put("/daily-menu/:master_id", async (req, res) => {
  const { is_available, today_price, today_quantity } = req.body;
  try {
    const result = await pool.query(
      `UPDATE daily_menu SET
         is_available = COALESCE($1, is_available),
         today_price = COALESCE($2, today_price),
         today_quantity = COALESCE($3, today_quantity),
         updated_at = NOW()
       WHERE master_id = $4 RETURNING *`,
      [is_available, today_price, today_quantity, req.params.master_id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: "Menu item not found" });
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not update today's menu" });
  }
});

// Publish today's menu — resets sold counters for a fresh day and flips is_published on
router.post("/publish", async (req, res) => {
  try {
    await pool.query(`
      UPDATE daily_menu
      SET is_published = true,
          sold_quantity = CASE WHEN menu_date < CURRENT_DATE THEN 0 ELSE sold_quantity END,
          menu_date = CURRENT_DATE
    `);
    res.json({ message: "Today's menu has been published to teachers" });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not publish menu" });
  }
});

// ============ ORDERS ============

router.get("/orders", async (req, res) => {
  const { status } = req.query;
  try {
    const result = status
      ? await pool.query(`
          SELECT o.*, t.full_name AS teacher_name, t.department, t.block, t.floor, t.cabin_number, t.phone
          FROM orders o JOIN teachers t ON t.id = o.teacher_id
          WHERE o.status = $1 ORDER BY o.created_at DESC`, [status])
      : await pool.query(`
          SELECT o.*, t.full_name AS teacher_name, t.department, t.block, t.floor, t.cabin_number, t.phone
          FROM orders o JOIN teachers t ON t.id = o.teacher_id
          ORDER BY o.created_at DESC LIMIT 200`);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load orders" });
  }
});

router.get("/orders/:id", async (req, res) => {
  try {
    const order = await pool.query(`
      SELECT o.*, t.full_name AS teacher_name, t.department, t.block, t.floor, t.cabin_number, t.phone
      FROM orders o JOIN teachers t ON t.id = o.teacher_id WHERE o.id = $1`, [req.params.id]);
    if (!order.rows[0]) return res.status(404).json({ error: "Order not found" });
    const items = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [req.params.id]);
    res.json({ order: order.rows[0], items: items.rows });
  } catch (err) {
    res.status(500).json({ error: "Could not load order" });
  }
});

const VALID_STATUSES = ["accepted", "rejected", "preparing", "ready", "out_for_delivery", "delivered", "completed"];
const NOTIFY_TEXT = {
  accepted: "Your order has been accepted by the canteen.",
  rejected: "Your order was rejected by the canteen.",
  preparing: "Your order is being prepared.",
  ready: "Your order is ready for delivery.",
  out_for_delivery: "Your order is out for delivery.",
  delivered: "Your order has been delivered. Enjoy your meal!",
  completed: "Your order is now complete.",
};

router.put("/orders/:id/status", async (req, res) => {
  const { status } = req.body;
  if (!VALID_STATUSES.includes(status)) return res.status(400).json({ error: "Invalid status" });

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await client.query(
      "UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *",
      [status, req.params.id]
    );
    const order = result.rows[0];
    if (!order) throw new Error("Order not found");

    // If rejected, restock the items that were reserved
    if (status === "rejected") {
      const items = await client.query("SELECT * FROM order_items WHERE order_id = $1", [order.id]);
      for (const it of items.rows) {
        if (it.master_id) {
          await client.query(
            "UPDATE daily_menu SET sold_quantity = GREATEST(sold_quantity - $1, 0) WHERE master_id = $2",
            [it.quantity, it.master_id]
          );
        }
      }
    }

    await client.query(
      "INSERT INTO notifications (recipient_type, recipient_id, message) VALUES ('teacher', $1, $2)",
      [order.teacher_id, NOTIFY_TEXT[status] || `Order status updated to ${status}`]
    );

    await client.query("COMMIT");
    res.json(order);
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(400).json({ error: err.message || "Could not update order status" });
  } finally {
    client.release();
  }
});

// ============ DASHBOARD SUMMARY ============

router.get("/dashboard", async (req, res) => {
  try {
    const [today, pending, accepted, preparing, delivered, revenue, lowStock, soldOut, recent] = await Promise.all([
      pool.query("SELECT COUNT(*) FROM orders WHERE created_at::date = CURRENT_DATE"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status = 'placed'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status = 'accepted'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status = 'preparing'"),
      pool.query("SELECT COUNT(*) FROM orders WHERE status IN ('delivered','completed') AND created_at::date = CURRENT_DATE"),
      pool.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE created_at::date = CURRENT_DATE AND payment_status = 'paid'"),
      pool.query(`
        SELECT m.food_name, (d.today_quantity - d.sold_quantity) AS remaining
        FROM daily_menu d JOIN master_menu m ON m.id = d.master_id
        WHERE d.is_available = true AND (d.today_quantity - d.sold_quantity) BETWEEN 1 AND 5
      `),
      pool.query(`
        SELECT m.food_name FROM daily_menu d JOIN master_menu m ON m.id = d.master_id
        WHERE d.is_available = true AND (d.today_quantity - d.sold_quantity) <= 0
      `),
      pool.query(`
        SELECT o.*, t.full_name AS teacher_name FROM orders o JOIN teachers t ON t.id = o.teacher_id
        ORDER BY o.created_at DESC LIMIT 10
      `),
    ]);

    res.json({
      today_orders: Number(today.rows[0].count),
      pending_orders: Number(pending.rows[0].count),
      accepted_orders: Number(accepted.rows[0].count),
      preparing_orders: Number(preparing.rows[0].count),
      delivered_orders: Number(delivered.rows[0].count),
      revenue_today: Number(revenue.rows[0].total),
      low_stock: lowStock.rows,
      sold_out: soldOut.rows,
      recent_orders: recent.rows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load dashboard" });
  }
});

// ============ CANTEEN CONTACT NUMBER ============

router.get("/settings/phone", async (req, res) => {
  try {
    const result = await pool.query("SELECT value FROM settings WHERE key = 'canteen_phone'");
    res.json({ phone: result.rows[0]?.value || "" });
  } catch (err) {
    res.status(500).json({ error: "Could not load canteen contact" });
  }
});

router.put("/settings/phone", async (req, res) => {
  const { phone } = req.body;
  if (!phone) return res.status(400).json({ error: "Phone number is required" });
  try {
    await pool.query(
      "INSERT INTO settings (key, value) VALUES ('canteen_phone', $1) ON CONFLICT (key) DO UPDATE SET value = $1",
      [phone]
    );
    res.json({ phone });
  } catch (err) {
    res.status(500).json({ error: "Could not update phone number" });
  }
});

module.exports = router;
