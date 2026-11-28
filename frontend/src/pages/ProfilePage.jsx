import React, { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import api from "../utils/api";
import toast from "react-hot-toast";

export default function ProfilePage() {
  const { user, updateUser, logout } = useAuth();
  const [tab, setTab] = useState("profile");
  const [form, setForm] = useState({ name: user?.name || "", phone: user?.phone || "" });
  const [pwdForm, setPwdForm] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [addresses, setAddresses] = useState([]);
  const [addrForm, setAddrForm] = useState({ label: "Home", fullName: "", phone: "", addressLine1: "", city: "", state: "", pincode: "", isDefault: false });
  const [loading, setLoading] = useState(false);
  const [showAddrForm, setShowAddrForm] = useState(false);
  const [myReviews, setMyReviews] = useState([]);

  useEffect(() => {
    api.get("/api/orders/addresses").then(({ data }) => setAddresses(data.data.addresses)).catch(() => {});
    api.get("/api/feedback/my-feedback").then(({ data }) => setMyReviews(data.data.reviews || [])).catch(() => {});
  }, []);

  const updateProfile = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const { data } = await api.put("/api/auth/profile", form);
      updateUser(data.data.user);
      toast.success("Profile updated!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed.");
    } finally {
      setLoading(false);
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pwdForm.newPassword !== pwdForm.confirm) return toast.error("Passwords do not match.");
    setLoading(true);
    try {
      await api.put("/api/auth/change-password", { currentPassword: pwdForm.currentPassword, newPassword: pwdForm.newPassword });
      toast.success("Password changed successfully.");
      setPwdForm({ currentPassword: "", newPassword: "", confirm: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Change failed.");
    } finally {
      setLoading(false);
    }
  };

  const saveAddress = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post("/api/orders/addresses", addrForm);
      setAddresses((prev) => [...prev, data.data.address]);
      setShowAddrForm(false);
      setAddrForm({ label: "Home", fullName: "", phone: "", addressLine1: "", city: "", state: "", pincode: "", isDefault: false });
      toast.success("Address saved!");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save address.");
    }
  };

  const deleteAddress = async (id) => {
    await api.delete(`/api/orders/addresses/${id}`);
    setAddresses((prev) => prev.filter((a) => a.id !== id));
    toast.success("Address deleted.");
  };

  const TABS = [["profile","👤 Profile"],["password","🔒 Password"],["addresses","📍 Addresses"],["reviews","⭐ My Feedback"]];

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <h1 className="text-3xl font-black mb-8">My <span className="gradient-text">Account</span></h1>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-brand-border">
        {TABS.map(([t, l]) => (
          <button key={t} onClick={() => setTab(t)} className={`px-4 py-3 font-medium text-sm border-b-2 transition-colors ${tab === t ? "border-brand-green text-brand-green" : "border-transparent text-brand-muted hover:text-white"}`}>{l}</button>
        ))}
      </div>

      {tab === "profile" && (
        <div className="card p-6">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 bg-brand-green/20 rounded-full flex items-center justify-center">
              <span className="text-brand-green text-2xl font-black">{user?.name?.[0]}</span>
            </div>
            <div>
              <h2 className="font-black text-xl">{user?.name}</h2>
              <p className="text-brand-muted">{user?.email}</p>
            </div>
          </div>
          <form onSubmit={updateProfile} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <input value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} className="input" required />
            </div>
            <div>
              <label className="label">Phone</label>
              <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className="input" placeholder="+91 XXXXX XXXXX" />
            </div>
            <div>
              <label className="label">Email</label>
              <input value={user?.email} disabled className="input opacity-50 cursor-not-allowed" />
              <p className="text-brand-muted text-xs mt-1">Email cannot be changed.</p>
            </div>
            <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">{loading ? "Saving..." : "Save Changes"}</button>
          </form>
        </div>
      )}

      {tab === "password" && (
        <div className="card p-6">
          <form onSubmit={changePassword} className="space-y-4">
            {[["currentPassword","Current Password"],["newPassword","New Password"],["confirm","Confirm New Password"]].map(([k,l]) => (
              <div key={k}>
                <label className="label">{l}</label>
                <input type="password" value={pwdForm[k]} onChange={(e) => setPwdForm((f) => ({ ...f, [k]: e.target.value }))} className="input" required minLength={k !== "currentPassword" ? 8 : 1} />
              </div>
            ))}
            <button type="submit" disabled={loading} className="btn-primary disabled:opacity-50">{loading ? "Changing..." : "Change Password"}</button>
          </form>
        </div>
      )}

      {tab === "addresses" && (
        <div className="space-y-4">
          {addresses.map((addr) => (
            <div key={addr.id} className="card p-5 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="badge-green">{addr.label}</span>
                  {addr.isDefault && <span className="text-xs text-brand-muted">Default</span>}
                </div>
                <p className="font-medium">{addr.fullName}</p>
                <p className="text-brand-muted text-sm">{addr.addressLine1}{addr.addressLine2 && `, ${addr.addressLine2}`}, {addr.city}, {addr.pincode}</p>
                <p className="text-brand-muted text-sm">{addr.phone}</p>
              </div>
              <button onClick={() => deleteAddress(addr.id)} className="text-red-400 hover:text-red-300 text-sm shrink-0">Delete</button>
            </div>
          ))}

          {showAddrForm ? (
            <div className="card p-6">
              <h3 className="font-bold mb-4">New Address</h3>
              <form onSubmit={saveAddress} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label">Label</label>
                    <select value={addrForm.label} onChange={(e) => setAddrForm((f) => ({ ...f, label: e.target.value }))} className="input">
                      {["Home","Work","Gym","Other"].map((l) => <option key={l}>{l}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="label">Full Name</label>
                    <input value={addrForm.fullName} onChange={(e) => setAddrForm((f) => ({ ...f, fullName: e.target.value }))} className="input" required />
                  </div>
                </div>
                {[["phone","Phone",true],["addressLine1","Address Line 1",true],["city","City",true],["state","State",false],["pincode","Pincode",true]].map(([k,l,r]) => (
                  <div key={k}>
                    <label className="label">{l}</label>
                    <input value={addrForm[k]} onChange={(e) => setAddrForm((f) => ({ ...f, [k]: e.target.value }))} className="input" required={r} />
                  </div>
                ))}
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={addrForm.isDefault} onChange={(e) => setAddrForm((f) => ({ ...f, isDefault: e.target.checked }))} className="accent-[#39ff14]" />
                  <span className="text-sm">Set as default address</span>
                </label>
                <div className="flex gap-3">
                  <button type="submit" className="btn-primary">Save Address</button>
                  <button type="button" onClick={() => setShowAddrForm(false)} className="btn-outline">Cancel</button>
                </div>
              </form>
            </div>
          ) : (
            <button onClick={() => setShowAddrForm(true)} className="btn-outline w-full">+ Add New Address</button>
          )}
        </div>
      )}

      {tab === "reviews" && (
        <div className="space-y-4">
          {myReviews.length === 0 ? (
            <div className="card p-10 text-center text-brand-muted">
              You haven't submitted any feedback yet. Once an order is delivered, you can rate & review your meals!
            </div>
          ) : (
            myReviews.map((r) => (
              <div key={r.id} className="card p-5">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm">{r.food?.name}</span>
                    <span className={r.isPublished ? "badge-green" : "badge-yellow"}>
                      {r.isPublished ? "Displayed" : "Pending Admin Review"}
                    </span>
                  </div>
                  <span className="text-yellow-400 text-sm">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                </div>
                {r.comment && <p className="text-brand-muted text-sm mb-2">{r.comment}</p>}
                {r.adminReply && (
                  <div className="mt-2 pl-3 border-l-2 border-brand-green">
                    <p className="text-brand-green text-xs font-bold">FitFuel Reply:</p>
                    <p className="text-brand-muted text-xs">{r.adminReply}</p>
                  </div>
                )}
                <p className="text-[11px] text-brand-muted mt-2">
                  Order #{r.order?.orderNumber} · {new Date(r.createdAt).toLocaleDateString("en-IN")}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
