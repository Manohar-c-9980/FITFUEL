import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import toast from "react-hot-toast";

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", confirm: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password !== form.confirm) return toast.error("Passwords do not match.");
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password };
      if (form.phone.trim()) payload.phone = form.phone.trim();
      const user = await register(payload);
      toast.success(`Welcome to FitFuel, ${user.name}! 🎉`);
      navigate("/");
    } catch (err) {
      const firstErr = err.response?.data?.errors?.[0]?.message;
      toast.error(firstErr || err.response?.data?.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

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
          <h1 className="text-3xl font-black mb-2">Join FitFuel 🚀</h1>
          <p className="text-brand-muted">Start your clean eating journey today.</p>
        </div>

        <div className="card p-8">
          <form onSubmit={handleSubmit} className="space-y-4">
            {[["name","Full Name","text","Your full name",true],["email","Email","email","you@example.com",true],["phone","Phone (optional)","tel","+91 XXXXX XXXXX",false]].map(([k,l,t,p,r]) => (
              <div key={k}>
                <label className="label">{l}</label>
                <input type={t} value={form[k]} onChange={set(k)} className="input" placeholder={p} required={r} />
              </div>
            ))}
            {[["password","Password","Choose a strong password"],["confirm","Confirm Password","Repeat your password"]].map(([k,l,p]) => (
              <div key={k}>
                <label className="label">{l}</label>
                <input type="password" value={form[k]} onChange={set(k)} className="input" placeholder={p} required minLength={8} />
              </div>
            ))}
            <p className="text-brand-muted text-xs">Password must be at least 8 characters with uppercase, lowercase and a number.</p>

            <button type="submit" disabled={loading} className="btn-primary w-full text-center disabled:opacity-50 mt-2">
              {loading ? "Creating account..." : "Create Account 💪"}
            </button>
          </form>

          <p className="text-center text-brand-muted text-sm mt-6">
            Already have an account?{" "}
            <Link to="/login" className="text-brand-green font-bold hover:underline">Login</Link>
          </p>
        </div>
      </div>
    </div>
  );
}
