import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function LoginPage() {
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const [loginType, setLoginType] = useState("CUSTOMER"); // "CUSTOMER" | "ADMIN"
  const [form, setForm] = useState({ email: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [showPass, setShowPass] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const user = await login(form.email, form.password);
      if (loginType === "ADMIN" && user.role !== "ADMIN") {
        await logout();
        toast.error("Access denied. This account is not an Admin.");
        return;
      }
      toast.success(`Welcome back, ${user.name}! 💪`);
      navigate(user.role === "ADMIN" ? "/admin" : "/");
    } catch (err) {
      toast.error(err.response?.data?.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 mb-4">
            <div className="w-10 h-10 bg-brand-green rounded-xl flex items-center justify-center">
              <span className="text-brand-dark font-black">FF</span>
            </div>
            <span className="text-2xl font-black">Fit<span className="text-brand-green">Fuel</span></span>
          </div>
          <h1 className="text-3xl font-black mb-2">
            {loginType === "ADMIN" ? "Admin Portal 🔐" : "Welcome Back 💪"}
          </h1>
          <p className="text-brand-muted">
            {loginType === "ADMIN"
              ? "Authorized personnel only. Sign in to manage FitFuel."
              : "Login to order meals and track your fitness goals."}
          </p>
        </div>

        <div className="card p-8">
          {/* 2-Login Switcher: Customer vs Admin */}
          <div className="grid grid-cols-2 gap-2 p-1 bg-brand-dark rounded-xl border border-brand-border mb-6">
            <button
              type="button"
              onClick={() => setLoginType("CUSTOMER")}
              className={`py-2.5 rounded-lg text-sm font-bold transition-colors ${
                loginType === "CUSTOMER"
                  ? "bg-brand-green text-brand-dark"
                  : "text-brand-muted hover:text-white"
              }`}
            >
              👤 Customer Login
            </button>
            <button
              type="button"
              onClick={() => setLoginType("ADMIN")}
              className={`py-2.5 rounded-lg text-sm font-bold transition-colors ${
                loginType === "ADMIN"
                  ? "bg-brand-green text-brand-dark"
                  : "text-brand-muted hover:text-white"
              }`}
            >
              🛡️ Admin Login
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="label">Email Address</label>
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                className="input"
                placeholder={loginType === "ADMIN" ? "admin@gmail.com" : "you@example.com"}
                required
              />
            </div>
            <div>
              <label className="label">Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  value={form.password}
                  onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))}
                  className="input pr-12"
                  placeholder="Your password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-brand-muted hover:text-white"
                >
                  {showPass ? "👁️" : "🙈"}
                </button>
              </div>
            </div>

            <button type="submit" disabled={loading} className="btn-primary w-full text-center disabled:opacity-50">
              {loading ? "Logging in..." : loginType === "ADMIN" ? "Login to Admin Panel 🛡️" : "Login 🚀"}
            </button>
          </form>

          {/* Customer has Sign Up; Admin has NO Sign Up */}
          {loginType === "CUSTOMER" ? (
            <p className="text-center text-brand-muted text-sm mt-6">
              Don't have an account?{" "}
              <Link to="/register" className="text-brand-green font-bold hover:underline">Sign Up</Link>
            </p>
          ) : (
            <div className="mt-6 p-3 bg-brand-green/5 border border-brand-green/20 rounded-xl text-xs text-brand-muted">
              <p className="font-bold text-brand-green mb-1">🛡️ Admin Login Only (No Signup)</p>
              <p>Admin accounts cannot be self-registered. Use your administrator credentials.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
