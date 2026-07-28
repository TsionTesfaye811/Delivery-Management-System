import {
  Building2,
  Flame,
  ImageOff,
  Package,
  Pencil,
  Plus,
  Star,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { api } from "../../lib/api";
import { mediaUrl } from "../../lib/mediaUrl";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductsContext";

function formatEtb(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

function parseTags(raw) {
  if (raw == null || raw === "") return [];
  if (Array.isArray(raw)) return raw;
  try {
    const p = JSON.parse(typeof raw === "string" ? raw : String(raw));
    return Array.isArray(p) ? p : [];
  } catch {
    return [];
  }
}

function splitTagsForForm(raw) {
  const arr = parseTags(raw).map((t) => String(t).toLowerCase().trim());
  const popular = arr.includes("popular");
  const hot = arr.includes("hot");
  const extra = arr.filter((t) => t !== "popular" && t !== "hot");
  return { popular, hot, extra: extra.join(", ") };
}

function buildTagsPayload(popular, hot, extraCsv) {
  const tags = [];
  if (popular) tags.push("popular");
  if (hot) tags.push("hot");
  const extra = String(extraCsv || "")
    .split(",")
    .map((t) => t.trim().toLowerCase())
    .filter(Boolean)
    .filter((t) => t !== "popular" && t !== "hot");
  tags.push(...extra);
  return [...new Set(tags)];
}

const DEFAULT_CATEGORY_SUGGESTIONS = [
  "Appetizers",
  "Mains",
  "Desserts",
  "Beverages",
  "Breakfast",
  "Sides",
  "Snacks",
  "Other",
];

function emptyForm() {
  return {
    name: "",
    category: "Mains",
    price: "",
    description: "",
    image_url: "",
    venue_id: "",
    tagPopular: false,
    tagHot: false,
    tagExtra: "",
  };
}

export default function AdminProducts() {
  const { token } = useAuth();
  const { refreshMenu, venuesMenu } = useProducts();
  const [venues, setVenues] = useState([]);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);

  const loadProducts = useCallback(async () => {
    const data = await api.adminGetProducts(token);
    setProducts(Array.isArray(data.products) ? data.products : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    api
      .getVenues()
      .then((d) => {
        if (!alive) return;
        setVenues(Array.isArray(d.venues) ? d.venues : []);
      })
      .catch(() => {
        if (!alive) return;
        setVenues([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (!modalOpen) return;
    let alive = true;
    api
      .getVenues()
      .then((d) => {
        if (!alive) return;
        setVenues(Array.isArray(d.venues) ? d.venues : []);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [modalOpen]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    loadProducts()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load products");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [loadProducts]);

  const selectedVenueMenu = useMemo(() => {
    if (!form.venue_id) return null;
    return venuesMenu.find((v) => String(v.id) === String(form.venue_id)) ?? null;
  }, [venuesMenu, form.venue_id]);

  const categoryDatalist = useMemo(() => {
    const set = new Set(DEFAULT_CATEGORY_SUGGESTIONS);
    if (selectedVenueMenu) {
      for (const c of selectedVenueMenu.categories || []) {
        if (c.category) set.add(c.category);
      }
    }
    if (form.category) set.add(form.category.trim());
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [selectedVenueMenu, form.category]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setModalOpen(true);
  }

  function openEdit(p) {
    setEditing(p);
    const { popular, hot, extra } = splitTagsForForm(p.tags);
    setForm({
      name: p.name || "",
      category: p.category || "Other",
      price: String(p.price ?? ""),
      description: p.description || "",
      image_url: p.image_url || "",
      venue_id: p.venue_id != null ? String(p.venue_id) : "",
      tagPopular: popular,
      tagHot: hot,
      tagExtra: extra,
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm());
  }

  async function handleProductImageFile(e) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingImage(true);
    setError("");
    try {
      const { image_url } = await api.adminUploadImage(file, token);
      setForm((f) => ({ ...f, image_url: image_url || "" }));
    } catch (err) {
      setError(err?.message || "Image upload failed");
    } finally {
      setUploadingImage(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const price = Number(form.price);
    if (!Number.isFinite(price) || price < 0) {
      setError("Enter a valid price (ETB, same as the customer menu).");
      setSaving(false);
      return;
    }
    const venueId = form.venue_id ? Number(form.venue_id) : null;
    if (!venueId || venueId <= 0) {
      setError("Choose a venue — items only appear on the menu when linked to a place.");
      setSaving(false);
      return;
    }
    const category = String(form.category || "").trim() || "Other";
    const tags = buildTagsPayload(form.tagPopular, form.tagHot, form.tagExtra);
    try {
      if (editing) {
        await api.adminUpdateProduct(
          editing.id,
          {
            name: form.name.trim(),
            category,
            price,
            description: form.description,
            image_url: form.image_url || null,
            venue_id: venueId,
            tags,
          },
          token
        );
      } else {
        await api.adminCreateProduct(
          {
            name: form.name.trim(),
            category,
            price,
            description: form.description || null,
            image_url: form.image_url || null,
            venue_id: venueId,
            tags,
          },
          token
        );
      }
      await loadProducts();
      await refreshMenu();
      closeModal();
    } catch (err) {
      setError(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(p) {
    if (!window.confirm(`Delete “${p.name}”?`)) return;
    setError("");
    try {
      await api.adminDeleteProduct(p.id, token);
      await loadProducts();
      await refreshMenu();
    } catch (e) {
      setError(e?.message || "Delete failed");
    }
  }

  const previewVenue = venues.find((v) => String(v.id) === String(form.venue_id));

  return (
    <div className="w-full min-w-0 space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Products</h1>
          <p className="mt-1 text-sm text-gray-600 dark:text-slate-400">
            Same fields customers see: venue, category, ETB price, image, description, and Popular / Hot tags.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-brand-500"
        >
          <Plus className="h-4 w-4" />
          Add product
        </button>
      </header>

      {error && !modalOpen ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">{error}</div>
      ) : null}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/50 dark:shadow-xl">
        {loading ? (
          <div className="p-10 text-center text-gray-500 dark:text-slate-400">Loading…</div>
        ) : (
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs font-bold uppercase tracking-wide text-gray-500 dark:border-slate-800 dark:text-slate-500">
                <th className="px-4 py-3">ID</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Venue</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Price</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-slate-800/80">
              {products.map((p) => {
                const t = parseTags(p.tags);
                return (
                  <tr key={p.id} className="text-gray-800 dark:text-slate-200">
                    <td className="px-4 py-3 font-mono text-gray-500 dark:text-slate-500">{p.id}</td>
                    <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">{p.name}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{p.venue?.name || "—"}</td>
                    <td className="px-4 py-3 text-gray-600 dark:text-slate-400">{p.category}</td>
                    <td className="px-4 py-3 tabular-nums font-semibold text-emerald-700 dark:text-emerald-300/90">{formatEtb(p.price)}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap justify-end gap-2">
                        {t.includes("popular") ? (
                          <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300">
                            Popular
                          </span>
                        ) : null}
                        {t.includes("hot") ? (
                          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-[10px] font-extrabold text-orange-800 dark:bg-orange-500/15 dark:text-orange-300">
                            Hot
                          </span>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-300 px-3 py-1.5 text-xs font-bold text-gray-800 hover:bg-gray-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(p)}
                          className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-50 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
        {!loading && products.length === 0 ? (
          <div className="flex flex-col items-center gap-3 p-12 text-gray-500 dark:text-slate-500">
            <Package className="h-10 w-10 opacity-40" />
            <p>No products yet. Add your first item.</p>
          </div>
        ) : null}
      </div>

      {modalOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-4 sm:px-4 sm:py-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-product-modal-title"
            >
              <button
                type="button"
                className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
                aria-label="Close dialog"
                onClick={closeModal}
              />
              <div
                className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(92dvh,920px)] dark:border-slate-600 dark:bg-slate-900"
              >
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6 dark:border-slate-800">
                  <div className="min-w-0 pr-2">
                    <h2 id="admin-product-modal-title" className="text-lg font-extrabold text-gray-900 dark:text-white">
                      {editing ? "Edit product" : "Add product"}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">
                      Matches the customer menu &amp; product page (ETB pricing, venue, category chips, Popular / Hot).
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="shrink-0 rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                  <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5 touch-pan-y">
                    {error ? (
                      <div className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-200">
                        {error}
                      </div>
                    ) : null}

                    <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
                <div className="space-y-4 min-w-0">
                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Dish name</label>
                    <input
                      required
                      value={form.name}
                      onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. Grilled chicken platter"
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                    />
                  </div>

                  <div>
                    <label className="mb-1 flex items-center gap-2 text-xs font-bold uppercase text-gray-500 dark:text-slate-500">
                      <Building2 className="h-3.5 w-3.5" />
                      Venue (required)
                    </label>
                    <select
                      required
                      value={form.venue_id}
                      onChange={(e) => setForm((f) => ({ ...f, venue_id: e.target.value }))}
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    >
                      <option value="">Select a place…</option>
                      {venues.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.kind})
                        </option>
                      ))}
                    </select>
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-500">
                      Only products linked to a venue appear under that place on the home page.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Menu category</label>
                    <input
                      required
                      list="admin-product-category-suggestions"
                      value={form.category}
                      onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
                      placeholder="e.g. Mains"
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                    />
                    <datalist id="admin-product-category-suggestions">
                      {categoryDatalist.map((c) => (
                        <option key={c} value={c} />
                      ))}
                    </datalist>
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-500">
                      Used for the category chip on cards and on the product page hero.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Price (ETB)</label>
                    <input
                      required
                      type="number"
                      min="0"
                      step="1"
                      value={form.price}
                      onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                    />
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-500">
                      Shown as whole ETB on the customer site (same rounding as the menu).
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Dish image</label>
                    <div className="flex flex-wrap items-center gap-2">
                      <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800">
                        <Upload className="h-4 w-4 shrink-0" />
                        {uploadingImage ? "Uploading…" : "Choose image"}
                        <input
                          type="file"
                          accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                          className="sr-only"
                          disabled={uploadingImage || saving}
                          onChange={handleProductImageFile}
                        />
                      </label>
                      {form.image_url ? (
                        <button
                          type="button"
                          onClick={() => setForm((f) => ({ ...f, image_url: "" }))}
                          className="rounded-lg px-2 py-1 text-xs font-bold text-gray-500 hover:text-red-600 dark:text-slate-500 dark:hover:text-red-300"
                        >
                          Remove
                        </button>
                      ) : null}
                    </div>
                    <p className="mt-1.5 text-[11px] text-gray-500 dark:text-slate-500">
                      JPEG, PNG, GIF, WebP, or AVIF — up to 5&nbsp;MB. Saved on the server and shown on the menu.
                    </p>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Description</label>
                    <textarea
                      rows={4}
                      value={form.description}
                      onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                      placeholder="Short line shown on cards and full text on the product page."
                      className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                    />
                  </div>

                  <div className="rounded-xl border border-gray-200 bg-gray-50 p-4 dark:border-slate-800 dark:bg-slate-950/50">
                    <div className="text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Tags (customer UI)</div>
                    <div className="mt-3 flex flex-col gap-3">
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={form.tagPopular}
                          onChange={(e) => setForm((f) => ({ ...f, tagPopular: e.target.checked }))}
                          className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600"
                        />
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-800 dark:text-emerald-200">
                          <Star className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                          Popular (star badge on menu cards)
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-3">
                        <input
                          type="checkbox"
                          checked={form.tagHot}
                          onChange={(e) => setForm((f) => ({ ...f, tagHot: e.target.checked }))}
                          className="h-4 w-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500 dark:border-slate-600"
                        />
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-800 dark:text-orange-200">
                          <Flame className="h-4 w-4 text-orange-600 dark:text-orange-400" />
                          Hot (spicy / trending badge)
                        </span>
                      </label>
                      <div>
                        <label className="mb-1 block text-[11px] font-bold uppercase text-gray-500 dark:text-slate-500">
                          Extra tags (optional, comma-separated)
                        </label>
                        <input
                          value={form.tagExtra}
                          onChange={(e) => setForm((f) => ({ ...f, tagExtra: e.target.value }))}
                          placeholder="e.g. vegetarian, chef-special"
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="min-w-0">
                  <div className="text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Live preview (customer card)</div>
                  <div className="mt-3 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-lg dark:border-slate-800 dark:bg-slate-950">
                    <div className="relative h-40 w-full overflow-hidden bg-gray-100 dark:bg-slate-800">
                      {form.image_url ? (
                        <>
                          <img
                            src={mediaUrl(form.image_url)}
                            alt=""
                            className="relative z-10 h-full w-full object-cover"
                            onError={(e) => {
                              e.currentTarget.style.display = "none";
                            }}
                          />
                          <div className="absolute inset-0 z-[5] bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                        </>
                      ) : (
                        <div className="absolute inset-0 z-10 flex items-center justify-center bg-gray-100 dark:bg-slate-800">
                          <div className="flex items-center gap-2 text-xs font-bold text-gray-500 dark:text-slate-400">
                            <ImageOff className="h-4 w-4" />
                            Upload a dish image
                          </div>
                        </div>
                      )}
                      <div className="absolute top-2 right-2 z-20 rounded-lg bg-white/95 px-2.5 py-1 text-xs font-extrabold text-gray-900 shadow-sm">
                        {form.price !== "" && !Number.isNaN(Number(form.price)) ? formatEtb(form.price) : "ETB —"}
                      </div>
                    </div>
                    <div className="space-y-3 p-4">
                      <div>
                        <h3 className="text-lg font-extrabold text-gray-900 line-clamp-2 dark:text-white">
                          {form.name || "Product name"}
                        </h3>
                        {previewVenue ? (
                          <p className="mt-1 text-xs font-extrabold text-brand-600 dark:text-brand-400">{previewVenue.name}</p>
                        ) : (
                          <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">Pick a venue</p>
                        )}
                        <p className="mt-2 line-clamp-3 text-sm text-gray-600 dark:text-slate-400">
                          {form.description || "Description appears here and on the product page."}
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <span className="inline-flex rounded-full border border-gray-200 bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-700 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-200">
                          {form.category || "Category"}
                        </span>
                        {form.tagPopular ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200">
                            <Star className="h-3 w-3" />
                            Popular
                          </span>
                        ) : null}
                        {form.tagHot ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-orange-200 bg-orange-50 px-2.5 py-1 text-xs font-bold text-orange-800 dark:border-orange-800/60 dark:bg-orange-950/40 dark:text-orange-200">
                            <Flame className="h-3 w-3" />
                            Hot
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </div>
                </div>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t border-gray-200 bg-gray-50 px-4 py-4 sm:px-6 dark:border-slate-800 dark:bg-slate-900/95">
                    <button
                      type="button"
                      onClick={closeModal}
                      className="rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-bold text-gray-700 hover:bg-white dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={saving}
                      className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-brand-500 disabled:opacity-50"
                    >
                      {saving ? "Saving…" : editing ? "Save changes" : "Create product"}
                    </button>
                  </div>
                </form>
              </div>
            </div>,
            document.body
          )
        : null}
    </div>
  );
}
