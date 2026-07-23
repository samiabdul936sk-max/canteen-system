// Applies schema.sql to whatever database is in your .env — this guarantees
// the tables are created in the SAME database the app actually talks to.
// Run:  npm run migrate
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const pool = require("./db");

async function migrate() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env and fill it in first.");
    process.exit(1);
  }

  const sqlPath = path.join(__dirname, "schema.sql");
  const sql = fs.readFileSync(sqlPath, "utf8");

  console.log("Connecting to database...");
  await pool.query("SELECT 1"); // fails fast with a clear error if the connection string is wrong
  console.log("Connected. Applying schema.sql...");

  await pool.query(sql);
  console.log("Schema applied successfully. Tables are ready.");
  await pool.end();
}

migrate().catch((err) => {
  console.error("\nMigration failed:", err.message);
  console.error("Check that DATABASE_URL in backend/.env is your real Neon connection string.");
  process.exit(1);
});
