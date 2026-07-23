const { Pool } = require("pg");
require("dotenv").config();

// Neon requires SSL. This pool is shared by the whole backend.
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

pool.on("error", (err) => {
  console.error("Unexpected database error:", err.message);
});

module.exports = pool;
