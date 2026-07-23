const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const pool = require("../db");

const router = express.Router();

function signToken(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, { expiresIn: "7d" });
}

// ---------- Teacher Registration ----------
router.post("/teacher/register", async (req, res) => {
  const {
    full_name, employee_id, department, designation,
    block, floor, cabin_number, phone, email, password, confirm_password,
  } = req.body;

  if (!full_name || !employee_id || !department || !designation || !block ||
      !floor || !cabin_number || !phone || !email || !password) {
    return res.status(400).json({ error: "All fields are required" });
  }
  if (password !== confirm_password) {
    return res.status(400).json({ error: "Passwords do not match" });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: "Password must be at least 6 characters" });
  }

  try {
    const existing = await pool.query(
      "SELECT id FROM teachers WHERE email = $1 OR employee_id = $2",
      [email, employee_id]
    );
    if (existing.rows.length > 0) {
      return res.status(409).json({ error: "An account with this email or employee ID already exists" });
    }

    const password_hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      `INSERT INTO teachers
        (full_name, employee_id, department, designation, block, floor, cabin_number, phone, email, password_hash)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING id, full_name, email, status`,
      [full_name, employee_id, department, designation, block, floor, cabin_number, phone, email, password_hash]
    );

    await pool.query(
      `INSERT INTO notifications (recipient_type, message) VALUES ('admin1', $1)`,
      [`New teacher registration from ${full_name} (${employee_id}) awaiting approval.`]
    );

    res.status(201).json({
      message: "Registration submitted. Your account is pending approval by the admin.",
      teacher: result.rows[0],
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Registration failed. Please try again." });
  }
});

// ---------- Teacher Login ----------
router.post("/teacher/login", async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: "Email and password are required" });

  try {
    const result = await pool.query("SELECT * FROM teachers WHERE LOWER(email) = LOWER($1)", [email.trim()]);
    const teacher = result.rows[0];
    if (!teacher) return res.status(401).json({ error: "Invalid email or password" });

    const match = await bcrypt.compare(password, teacher.password_hash);
    if (!match) return res.status(401).json({ error: "Invalid email or password" });

    if (teacher.status === "pending") {
      return res.status(403).json({ error: "Your account is still pending admin approval." });
    }
    if (teacher.status === "rejected") {
      return res.status(403).json({ error: "Your registration was rejected. Please contact the office." });
    }

    const token = signToken({ id: teacher.id, role: "teacher" });
    delete teacher.password_hash;
    res.json({ token, user: teacher });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

// ---------- Admin Login (Admin 1 / Admin 2 share the same endpoint) ----------
router.post("/admin/login", async (req, res) => {
  const { username, password, role } = req.body; // role: 'admin1' | 'admin2'
  if (!username || !password || !role) {
    return res.status(400).json({ error: "Username, password and role are required" });
  }

  try {
    const result = await pool.query(
      "SELECT * FROM admins WHERE LOWER(username) = LOWER($1) AND role = $2",
      [username.trim(), role]
    );
    const admin = result.rows[0];
    if (!admin) {
      console.log(`Admin login failed: no ${role} account found for username "${username}". Did you run 'npm run seed'?`);
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const match = await bcrypt.compare(password, admin.password_hash);
    if (!match) {
      console.log(`Admin login failed: password did not match for username "${username}".`);
      return res.status(401).json({ error: "Invalid username or password" });
    }

    const token = signToken({ id: admin.id, role: admin.role });
    res.json({ token, user: { id: admin.id, username: admin.username, role: admin.role } });
  } catch (err) {
    console.error("Admin login error:", err.message);
    res.status(500).json({ error: "Login failed. Please try again." });
  }
});

module.exports = router;
