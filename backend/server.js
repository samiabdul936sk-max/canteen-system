require("dotenv").config();
const express = require("express");
const cors = require("cors");
const pool = require("./db");

const authRoutes = require("./routes/auth");
const teacherRoutes = require("./routes/teacher");
const admin1Routes = require("./routes/admin1");
const admin2Routes = require("./routes/admin2");

const app = express();

app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ status: "ok", time: new Date().toISOString() }));

// Quick way to confirm the backend can actually reach your Neon database,
// and whether the required tables exist. Visit http://localhost:5000/api/health/db
app.get("/api/health/db", async (req, res) => {
  try {
    await pool.query("SELECT 1");
    const tables = await pool.query(`
      SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' ORDER BY table_name
    `);
    const admins = await pool.query("SELECT username, role FROM admins ORDER BY role").catch(() => ({ rows: [] }));
    res.json({
      database_connected: true,
      tables: tables.rows.map((r) => r.table_name),
      admin_accounts: admins.rows,
    });
  } catch (err) {
    res.status(500).json({ database_connected: false, error: err.message });
  }
});

app.use("/api/auth", authRoutes);
app.use("/api/teacher", teacherRoutes);
app.use("/api/admin1", admin1Routes);
app.use("/api/admin2", admin2Routes);

app.use((req, res) => res.status(404).json({ error: "Route not found" }));

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({ error: "Something went wrong on the server" });
});

const PORT = process.env.PORT || 5000;

async function start() {
  if (!process.env.DATABASE_URL) {
    console.error("\n❌ DATABASE_URL is missing from backend/.env — the server will not start.");
    console.error("   Copy backend/.env.example to backend/.env and paste in your Neon connection string.\n");
    process.exit(1);
  }

  try {
    await pool.query("SELECT 1");
    console.log("✅ Connected to the Neon database.");
  } catch (err) {
    console.error("\n❌ Could not connect to the database:", err.message);
    console.error("   Check that DATABASE_URL in backend/.env is correct and that your Neon project is active.\n");
    process.exit(1);
  }

  app.listen(PORT, () => {
    console.log(`✅ Canteen API server running on http://localhost:${PORT}`);
    console.log(`   Check DB + tables anytime at http://localhost:${PORT}/api/health/db`);
  });
}

start();
