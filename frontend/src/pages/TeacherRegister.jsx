import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api } from "../api.js";

const FOOD_BG = "https://images.unsplash.com/photo-1567620905732-2d1ec7ab7445?auto=format&fit=crop&w=1200&q=80";

const initial = {
  full_name: "", employee_id: "", department: "", designation: "",
  block: "", floor: "", cabin_number: "", phone: "", email: "",
  password: "", confirm_password: "",
};

export default function TeacherRegister() {
  const [form, setForm] = useState(initial);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  function update(field) {
    return (e) => setForm({ ...form, [field]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    setSuccess("");
    setLoading(true);
    try {
      const data = await api.post("/auth/teacher/register", form);
      setSuccess(data.message);
      setTimeout(() => navigate("/teacher/login"), 2200);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="auth-shell">
      <div className="hero-bg-food" style={{ backgroundImage: `url(${FOOD_BG})` }} />
      <div className="hero-overlay" />
      <div className="auth-card wide fade-in">
        <Link to="/teacher/login" className="auth-back">← Back to login</Link>
        <h2 className="auth-title">Teacher Registration</h2>
        <p className="auth-subtitle">Your account will need admin approval before you can log in.</p>

        {error && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="field-row">
            <div className="field">
              <label>Full Name</label>
              <input required value={form.full_name} onChange={update("full_name")} />
            </div>
            <div className="field">
              <label>Employee ID</label>
              <input required value={form.employee_id} onChange={update("employee_id")} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Department</label>
              <input required value={form.department} onChange={update("department")} />
            </div>
            <div className="field">
              <label>Designation</label>
              <input required value={form.designation} onChange={update("designation")} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Block</label>
              <input required value={form.block} onChange={update("block")} />
            </div>
            <div className="field">
              <label>Floor</label>
              <input required value={form.floor} onChange={update("floor")} />
            </div>
          </div>

          <div className="field-row">
            <div className="field">
              <label>Cabin Number</label>
              <input required value={form.cabin_number} onChange={update("cabin_number")} />
            </div>
            <div className="field">
              <label>Phone Number</label>
              <input required value={form.phone} onChange={update("phone")} />
            </div>
          </div>

          <div className="field">
            <label>Email</label>
            <input type="email" required value={form.email} onChange={update("email")} />
          </div>

          <div className="field-row">
            <div className="field">
              <label>Password</label>
              <input type="password" required value={form.password} onChange={update("password")} />
            </div>
            <div className="field">
              <label>Confirm Password</label>
              <input type="password" required value={form.confirm_password} onChange={update("confirm_password")} />
            </div>
          </div>

          <button className="btn btn-primary btn-block" disabled={loading}>
            {loading ? <span className="spinner" /> : "Submit Registration"}
          </button>
        </form>

        <div className="form-footer-note">
          Already registered? <Link to="/teacher/login">Login</Link>
        </div>
      </div>
    </div>
  );
}
