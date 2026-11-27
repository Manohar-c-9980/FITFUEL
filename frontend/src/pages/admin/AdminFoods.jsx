import React, { useEffect, useState, useCallback } from "react";
import api from "../../utils/api";
import LoadingSpinner from "../../components/ui/LoadingSpinner";
import toast from "react-hot-toast";

export default function AdminFoods() {
  const [foods, setFoods] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [search, setSearch] = useState("");

  const emptyForm = { name:"", categoryId:"", description:"", ingredients:"", servingSize:"", calories:"", protein:"", carbohydrates:"", fat:"", price:"", isVegetarian:false, isFeatured:false, isAvailable:true, imageUrl:"", imagePublicId:"" };
  const [form, setForm] = useState(emptyForm);

  const fetchFoods = useCallback(async () => {
    setLoading(true);
    const params = search ? `?search=${search}&available=false` : "?available=false";
    const { data } = await api.get(`/api/foods${params}`);
    setFoods(data.data.foods);
    setLoading(false);
  }, [search]);

  useEffect(() => {
    fetchFoods();
    api.get("/api/categories").then(({ data }) => setCategories(data.data.categories));
  }, [fetchFoods]);

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploading(true);
    const fd = new FormData();
    fd.append("image", file);
    try {
      const { data } = await api.post("/api/upload/food-image", fd, { headers: { "Content-Type": "multipart/form-data" } });
      setForm((f) => ({ ...f, imageUrl: data.data.url, imagePublicId: data.data.publicId }));
      toast.success("Image uploaded!");
    } catch { toast.error("Image upload failed. Check Cloudinary settings."); }
    finally { setUploading(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editing) {
        const { data } = await api.put(`/api/foods/${editing}`, form);
        setFoods((prev) => prev.map((f) => f.id === editing ? data.data.food : f));
        toast.success("Food updated!");
      } else {
        const { data } = await api.post("/api/foods", form);
        setFoods((prev) => [data.data.food, ...prev]);
        toast.success("Food created!");
      }
      setShowForm(false);
      setEditing(null);
      setForm(emptyForm);
    } catch (err) { toast.error(err.response?.data?.message || "Failed."); }
  };

  const toggleAvailability = async (food) => {
    await api.put(`/api/foods/${food.id}`, { isAvailable: !food.isAvailable });
    setFoods((prev) => prev.map((f) => f.id === food.id ? { ...f, isAvailable: !f.isAvailable } : f));
    toast.success(`${food.name} ${!food.isAvailable ? "enabled" : "disabled"}.`);
  };

  const startEdit = (food) => {
    setEditing(food.id);
    setForm({
      name: food.name, categoryId: food.categoryId, description: food.description, ingredients: food.ingredients,
      servingSize: food.servingSize, calories: food.calories, protein: food.protein, carbohydrates: food.carbohydrates,
      fat: food.fat, price: food.price, isVegetarian: food.isVegetarian, isFeatured: food.isFeatured, isAvailable: food.isAvailable,
      imageUrl: food.imageUrl || "", imagePublicId: food.imagePublicId || "",
    });
    setShowForm(true);
  };

  const set = (k) => (e) => {
    const val = e.target.type === "checkbox" ? e.target.checked : e.target.value;
    setForm((f) => ({ ...f, [k]: val }));
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-black">Food Management</h1>
        <button onClick={() => { setShowForm(true); setEditing(null); setForm(emptyForm); }} className="btn-primary py-2 px-4 text-sm">+ Add Food</button>
      </div>

      {/* Search */}
      <input placeholder="Search foods..." value={search} onChange={(e) => setSearch(e.target.value)} className="input max-w-sm" />

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 p-4" onClick={(e) => e.target === e.currentTarget && setShowForm(false)}>
          <div className="bg-brand-card border border-brand-border rounded-2xl p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-5">
              <h2 className="font-black text-xl">{editing ? "Edit Food" : "Add New Food"}</h2>
              <button onClick={() => setShowForm(false)} className="text-brand-muted hover:text-white">✕</button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="col-span-2">
                  <label className="label">Food Name *</label>
                  <input value={form.name} onChange={set("name")} className="input" required />
                </div>
                <div>
                  <label className="label">Category *</label>
                  <select value={form.categoryId} onChange={set("categoryId")} className="input" required>
                    <option value="">Select category</option>
                    {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Price (₹) *</label>
                  <input type="number" value={form.price} onChange={set("price")} className="input" required min="0" step="0.01" />
                </div>
                <div className="col-span-2">
                  <label className="label">Description *</label>
                  <textarea value={form.description} onChange={set("description")} rows={3} className="input resize-none" required />
                </div>
                <div className="col-span-2">
                  <label className="label">Ingredients *</label>
                  <textarea value={form.ingredients} onChange={set("ingredients")} rows={2} className="input resize-none" required />
                </div>
                <div>
                  <label className="label">Serving Size *</label>
                  <input value={form.servingSize} onChange={set("servingSize")} className="input" placeholder="e.g. 400g" required />
                </div>
                <div>
                  <label className="label">Calories (kcal) *</label>
                  <input type="number" value={form.calories} onChange={set("calories")} className="input" required min="0" />
                </div>
                <div>
                  <label className="label">Protein (g) *</label>
                  <input type="number" value={form.protein} onChange={set("protein")} className="input" required min="0" step="0.1" />
                </div>
                <div>
                  <label className="label">Carbohydrates (g) *</label>
                  <input type="number" value={form.carbohydrates} onChange={set("carbohydrates")} className="input" required min="0" step="0.1" />
                </div>
                <div>
                  <label className="label">Fat (g) *</label>
                  <input type="number" value={form.fat} onChange={set("fat")} className="input" required min="0" step="0.1" />
                </div>

                {/* Image */}
                <div className="col-span-2">
                  <label className="label">Food Image</label>
                  <div className="flex items-center gap-3">
                    {form.imageUrl && <img src={form.imageUrl} alt="preview" className="w-16 h-16 rounded-xl object-cover" />}
                    <div>
                      <label className="btn-outline py-2 px-3 text-sm cursor-pointer">
                        {uploading ? "Uploading..." : "Upload Image"}
                        <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                      </label>
                      {!process.env.CLOUDINARY_CLOUD_NAME && <p className="text-brand-muted text-xs mt-1">Configure Cloudinary to upload images.</p>}
                    </div>
                  </div>
                  <input value={form.imageUrl} onChange={set("imageUrl")} className="input mt-2" placeholder="Or paste image URL directly" />
                </div>

                {/* Toggles */}
                <div className="col-span-2 flex flex-wrap gap-5">
                  {[["isVegetarian","🌱 Vegetarian"],["isFeatured","⭐ Featured"],["isAvailable","✅ Available"]].map(([k,l]) => (
                    <label key={k} className="flex items-center gap-2 cursor-pointer">
                      <input type="checkbox" checked={form[k]} onChange={set(k)} className="accent-[#39ff14] w-4 h-4" />
                      <span className="text-sm">{l}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="submit" className="btn-primary">{editing ? "Save Changes" : "Create Food"}</button>
                <button type="button" onClick={() => setShowForm(false)} className="btn-outline">Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Table */}
      {loading ? <LoadingSpinner size="md" /> : (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-brand-border bg-brand-dark/50">
                <tr className="text-brand-muted text-left">
                  {["Food","Category","Price","Nutrition","Status","Actions"].map((h) => (
                    <th key={h} className="px-4 py-3 font-medium whitespace-nowrap">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-border">
                {foods.map((food) => (
                  <tr key={food.id} className="hover:bg-white/2">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-lg overflow-hidden shrink-0">
                          {food.imageUrl ? <img src={food.imageUrl} alt={food.name} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-brand-dark flex items-center justify-center">🥗</div>}
                        </div>
                        <div>
                          <p className="font-medium">{food.name}</p>
                          <p className="text-brand-muted text-xs">{food.isVegetarian ? "🌱 Veg" : "🍗 Non-veg"}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-brand-muted">{food.category?.name}</td>
                    <td className="px-4 py-3 font-bold text-brand-green">₹{Number(food.price).toFixed(0)}</td>
                    <td className="px-4 py-3 text-xs text-brand-muted">
                      {Math.round(food.calories)}kcal · {Math.round(food.protein)}g P
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => toggleAvailability(food)} className={`badge-${food.isAvailable ? "green" : "red"} cursor-pointer`}>
                        {food.isAvailable ? "Available" : "Unavailable"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button onClick={() => startEdit(food)} className="text-brand-green hover:underline text-xs font-medium mr-3">Edit</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
