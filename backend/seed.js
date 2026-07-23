// Creates the two admin accounts required to log in to the system.
// Run once after migrating:   npm run seed
require("dotenv").config();
const bcrypt = require("bcryptjs");
const pool = require("./db");

async function seed() {
  if (!process.env.DATABASE_URL) {
    console.error("DATABASE_URL is not set. Copy backend/.env.example to backend/.env and fill it in first.");
    process.exit(1);
  }

  console.log("Connecting to database...");
  await pool.query("SELECT 1");

  const tableCheck = await pool.query(`
    SELECT EXISTS (
      SELECT FROM information_schema.tables WHERE table_name = 'admins'
    )
  `);
  if (!tableCheck.rows[0].exists) {
    console.error("\nThe 'admins' table does not exist yet in this database.");
    console.error("Run 'npm run migrate' first, then run 'npm run seed' again.");
    process.exit(1);
  }

  const admins = [
    { username: "musharaf", password: "admin@1", role: "admin1" },
    { username: "canteen", password: "admin@2", role: "admin2" },
  ];

  for (const admin of admins) {
    const hash = await bcrypt.hash(admin.password, 10);
    await pool.query(
      `INSERT INTO admins (username, password_hash, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [admin.username, hash, admin.role]
    );
  }

  const check = await pool.query("SELECT username, role FROM admins ORDER BY role");
  console.log("Admin accounts now in the database:");
  check.rows.forEach((r) => console.log(`  - ${r.username} (${r.role})`));

  console.log("\nSeeding complete. You can now log in with:");
  console.log("  Admin 1 -> username: musharaf   password: admin@1");
  console.log("  Admin 2 -> username: canteen    password: admin@2");
  await pool.end();
}

seed().catch((err) => {
  console.error("\nSeeding failed:", err.message);
  process.exit(1);
});
