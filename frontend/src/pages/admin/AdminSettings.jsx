import React, { useEffect, useState } from "react";
import api from "../../utils/api";
import toast from "react-hot-toast";

export default function AdminSettings() {
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api.get("/api/admin/settings").then(({ data }) => setSettings(data.data.settings)).finally(() => setLoading(false));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put("/api/admin/settings", settings);
      toast.success("Settings saved!");
    } catch { toast.error("Save failed."); }
    finally { setSaving(false); }
  };

  const set = (k) => (e) => setSettings((s) => ({ ...s, [k]: e.target.value }));

  if (loading) return <div className="text-brand-muted">Loading settings...</div>;

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <h1 className="text-2xl font-black">Settings</h1>

      <form onSubmit={save} className="space-y-6">
        {/* Restaurant Info */}
        <div className="card p-6 space-y-4">
          <h2 className="font-bold">Restaurant Info</h2>
          {[["restaurant_name","Restaurant Name"],["restaurant_address","Address"],["owner_phone","Owner Phone"],["opening_hours","Opening Hours"]].map(([k,l]) => (
            <div key={k}>
              <label className="label">{l}</label>
              <input value={settings[k] || ""} onChange={set(k)} className="input" />
            </div>
          ))}
        </div>

        {/* Delivery */}
        <div className="card p-6 space-y-4">
          <h2 className="font-bold">Delivery Settings</h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="label">Delivery Charge (₹)</label>
              <input type="number" value={settings.delivery_charge || ""} onChange={set("delivery_charge")} className="input" />
            </div>
            <div>
              <label className="label">Free Delivery Above (₹)</label>
              <input type="number" value={settings.free_delivery_above || ""} onChange={set("free_delivery_above")} className="input" />
            </div>
          </div>
          <div>
            <label className="label">Pickup Enabled</label>
            <select value={settings.pickup_enabled || "false"} onChange={set("pickup_enabled")} className="input">
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>
        </div>

        {/* WhatsApp */}
        <div className="card p-6 space-y-4">
          <h2 className="font-bold">WhatsApp (Optional)</h2>
          <div>
            <label className="label">WhatsApp Number</label>
            <input value={settings.whatsapp_number || ""} onChange={set("whatsapp_number")} className="input" placeholder="+91XXXXXXXXXX" />
          </div>
          <p className="text-brand-muted text-xs">WhatsApp Business API integration point. Configure via Meta Developer Portal.</p>
        </div>

        <button type="submit" disabled={saving} className="btn-primary disabled:opacity-50">
          {saving ? "Saving..." : "Save Settings"}
        </button>
      </form>
    </div>
  );
}
