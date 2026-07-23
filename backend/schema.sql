-- Smart College Canteen Ordering and Management System
-- Applied automatically by "npm run migrate" — no manual SQL Editor step needed.

CREATE TABLE IF NOT EXISTS admins (
  id SERIAL PRIMARY KEY,
  username VARCHAR(50) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role VARCHAR(10) NOT NULL CHECK (role IN ('admin1', 'admin2')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS teachers (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  employee_id VARCHAR(50) UNIQUE NOT NULL,
  department VARCHAR(100) NOT NULL,
  designation VARCHAR(100) NOT NULL,
  block VARCHAR(50) NOT NULL,
  floor VARCHAR(50) NOT NULL,
  cabin_number VARCHAR(50) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  email VARCHAR(150) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS master_menu (
  id SERIAL PRIMARY KEY,
  food_name VARCHAR(120) NOT NULL,
  image_url TEXT,
  description TEXT,
  category VARCHAR(50) NOT NULL CHECK (category IN ('Breakfast','Lunch','Snacks','Beverages')),
  initial_price NUMERIC(10,2) NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

-- One live row per master item describing "today". Admin 2 edits these values
-- every day instead of recreating food items.
CREATE TABLE IF NOT EXISTS daily_menu (
  id SERIAL PRIMARY KEY,
  master_id INTEGER UNIQUE NOT NULL REFERENCES master_menu(id) ON DELETE CASCADE,
  menu_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_available BOOLEAN NOT NULL DEFAULT false,
  today_price NUMERIC(10,2) NOT NULL,
  today_quantity INTEGER NOT NULL DEFAULT 0,
  sold_quantity INTEGER NOT NULL DEFAULT 0,
  is_published BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES teachers(id) ON DELETE CASCADE,
  status VARCHAR(30) NOT NULL DEFAULT 'placed'
    CHECK (status IN ('placed','accepted','rejected','preparing','ready','out_for_delivery','delivered','completed')),
  total_amount NUMERIC(10,2) NOT NULL,
  payment_method VARCHAR(20) NOT NULL CHECK (payment_method IN ('online','offline')),
  payment_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (payment_status IN ('pending','paid','failed')),
  rating SMALLINT CHECK (rating BETWEEN 1 AND 5),
  review TEXT,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  master_id INTEGER REFERENCES master_menu(id) ON DELETE SET NULL,
  food_name VARCHAR(120) NOT NULL,
  price NUMERIC(10,2) NOT NULL,
  quantity INTEGER NOT NULL,
  subtotal NUMERIC(10,2) NOT NULL
);

CREATE TABLE IF NOT EXISTS payments (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL,
  method VARCHAR(20) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  transaction_id VARCHAR(100),
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  recipient_type VARCHAR(10) NOT NULL CHECK (recipient_type IN ('teacher','admin2','admin1')),
  recipient_id INTEGER,
  message TEXT NOT NULL,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Simple key/value settings table, used for the editable canteen contact phone number
CREATE TABLE IF NOT EXISTS settings (
  key VARCHAR(50) PRIMARY KEY,
  value TEXT
);

INSERT INTO settings (key, value)
VALUES ('canteen_phone', '9876543210')
ON CONFLICT (key) DO NOTHING;

CREATE INDEX IF NOT EXISTS idx_orders_teacher ON orders(teacher_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_teachers_status ON teachers(status);
