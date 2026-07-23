const express = require("express");
const pool = require("../db");
const { verifyToken, requireRole } = require("../middleware/auth");

const router = express.Router();
router.use(verifyToken, requireRole("teacher"));

// ---------- Today's published menu ----------
router.get("/menu", async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT m.id AS master_id, m.food_name, m.image_url, m.description, m.category,
             d.today_price, d.today_quantity, d.sold_quantity,
             (d.today_quantity - d.sold_quantity) AS remaining
      FROM daily_menu d
      JOIN master_menu m ON m.id = d.master_id
      WHERE d.is_available = true AND d.is_published = true
      ORDER BY m.category, m.food_name
    `);
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Could not load today's menu" });
  }
});

// ---------- Canteen contact number ----------
router.get("/canteen-phone", async (req, res) => {
  try {
    const result = await pool.query("SELECT value FROM settings WHERE key = 'canteen_phone'");
    res.json({ phone: result.rows[0]?.value || "" });
  } catch (err) {
    res.status(500).json({ error: "Could not load canteen contact" });
  }
});

// ---------- Profile ----------
router.get("/profile", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT id, full_name, employee_id, department, designation, block, floor, cabin_number, phone, email, status, created_at FROM teachers WHERE id = $1",
      [req.user.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not load profile" });
  }
});

// ---------- Place an order (checkout) ----------
// body: { items: [{ master_id, quantity }], payment_method: 'online'|'offline' }
router.post("/orders", async (req, res) => {
  const { items, payment_method } = req.body;
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: "Cart is empty" });
  }
  if (!["online", "offline"].includes(payment_method)) {
    return res.status(400).json({ error: "Invalid payment method" });
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    let total = 0;
    const lineItems = [];

    for (const item of items) {
      const dm = await client.query(
        `SELECT d.*, m.food_name FROM daily_menu d JOIN master_menu m ON m.id = d.master_id
         WHERE d.master_id = $1 AND d.is_available = true AND d.is_published = true
         FOR UPDATE`,
        [item.master_id]
      );
      const row = dm.rows[0];
      if (!row) throw new Error(`Item not available: ${item.master_id}`);

      const remaining = row.today_quantity - row.sold_quantity;
      if (item.quantity < 1 || item.quantity > remaining) {
        throw new Error(`${row.food_name} only has ${remaining} left`);
      }

      const subtotal = Number(row.today_price) * item.quantity;
      total += subtotal;
      lineItems.push({
        master_id: row.master_id,
        food_name: row.food_name,
        price: row.today_price,
        quantity: item.quantity,
        subtotal,
      });

      await client.query(
        "UPDATE daily_menu SET sold_quantity = sold_quantity + $1 WHERE master_id = $2",
        [item.quantity, item.master_id]
      );
    }

    const orderResult = await client.query(
      `INSERT INTO orders (teacher_id, total_amount, payment_method, payment_status, status)
       VALUES ($1, $2, $3, $4, 'placed') RETURNING *`,
      [req.user.id, total, payment_method, payment_method === "online" ? "paid" : "pending"]
    );
    const order = orderResult.rows[0];

    for (const li of lineItems) {
      await client.query(
        `INSERT INTO order_items (order_id, master_id, food_name, price, quantity, subtotal)
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [order.id, li.master_id, li.food_name, li.price, li.quantity, li.subtotal]
      );
    }

    await client.query(
      `INSERT INTO payments (order_id, amount, method, status, transaction_id)
       VALUES ($1,$2,$3,$4,$5)`,
      [order.id, total, payment_method, payment_method === "online" ? "paid" : "pending",
       payment_method === "online" ? `TXN${Date.now()}` : null]
    );

    await client.query(
      `INSERT INTO notifications (recipient_type, message) VALUES ('admin2', $1)`,
      [`New order #${order.id} placed - ₹${total.toFixed(2)}`]
    );

    await client.query("COMMIT");
    res.status(201).json({ message: "Order placed successfully", order, items: lineItems });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.status(400).json({ error: err.message || "Could not place order" });
  } finally {
    client.release();
  }
});

// ---------- My orders ----------
router.get("/orders", async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT * FROM orders WHERE teacher_id = $1 ORDER BY created_at DESC",
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: "Could not load orders" });
  }
});

// ---------- Single order with items (used for tracking + invoice) ----------
router.get("/orders/:id", async (req, res) => {
  try {
    const order = await pool.query(
      "SELECT * FROM orders WHERE id = $1 AND teacher_id = $2",
      [req.params.id, req.user.id]
    );
    if (!order.rows[0]) return res.status(404).json({ error: "Order not found" });

    const items = await pool.query("SELECT * FROM order_items WHERE order_id = $1", [req.params.id]);
    res.json({ order: order.rows[0], items: items.rows });
  } catch (err) {
    res.status(500).json({ error: "Could not load order" });
  }
});

// ---------- Rate a completed order ----------
router.post("/orders/:id/rate", async (req, res) => {
  const { rating, review } = req.body;
  if (!rating || rating < 1 || rating > 5) return res.status(400).json({ error: "Rating must be 1-5" });
  try {
    const result = await pool.query(
      `UPDATE orders SET rating = $1, review = $2 WHERE id = $3 AND teacher_id = $4 AND status = 'completed' RETURNING *`,
      [rating, review || null, req.params.id, req.user.id]
    );
    if (!result.rows[0]) return res.status(400).json({ error: "Only completed orders can be rated" });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: "Could not save rating" });
  }
});

module.exports = router;
