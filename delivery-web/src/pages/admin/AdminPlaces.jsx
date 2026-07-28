import {
  ArrowRight,
  ExternalLink,
  ImageOff,
  MapPin,
  Pencil,
  Plus,
  Store,
  Trash2,
  Upload,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Link } from "react-router-dom";
import { api } from "../../lib/api";
import { mediaUrl } from "../../lib/mediaUrl";
import { useAuth } from "../../context/AuthContext";
import { useProducts } from "../../context/ProductsContext";

const KIND_OPTIONS = [
  { value: "restaurant", label: "Restaurant" },
  { value: "hotel", label: "Hotel" },
  { value: "cafe", label: "Café" },
  { value: "bakery", label: "Bakery" },
  { value: "other", label: "Other" },
];

const KIND_SINGULAR = {
  restaurant: "Restaurant",
  hotel: "Hotel",
  cafe: "Café",
  bakery: "Bakery",
  other: "Place",
};

function slugify(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

function emptyForm() {
  return {
    name: "",
    slug: "",
    kind: "restaurant",
    description: "",
    image_url: "",
  };
}

export default function AdminPlaces() {
  const { token } = useAuth();
  const { refreshMenu } = useProducts();
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);

  const load = useCallback(async () => {
    const data = await api.adminGetVenuesAdmin(token);
    setVenues(Array.isArray(data.venues) ? data.venues : []);
  }, [token]);

  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    load()
      .catch((e) => {
        if (!alive) return;
        setError(e?.message || "Failed to load places");
      })
      .finally(() => {
        if (!alive) return;
        setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [load]);

  const previewKindLabel = useMemo(() => KIND_SINGULAR[form.kind] || form.kind, [form.kind]);

  function openCreate() {
    setEditing(null);
    setForm(emptyForm());
    setModalOpen(true);
  }

  function openEdit(v) {
    setEditing(v);
    setForm({
      name: v.name || "",
      slug: v.slug || "",
      kind: v.kind || "restaurant",
      description: v.description || "",
      image_url: v.image_url || "",
    });
    setModalOpen(true);
  }

  function closeModal() {
    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm());
  }

  async function handlePlaceHeroFile(e) {
    const file = e.target.files?.[0];
    if (!file || !token) return;
    setUploadingHero(true);
    setError("");
    try {
      const { image_url } = await api.adminUploadImage(file, token);
      setForm((f) => ({ ...f, image_url: image_url || "" }));
    } catch (err) {
      setError(err?.message || "Image upload failed");
    } finally {
      setUploadingHero(false);
      e.target.value = "";
    }
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setError("");
    const name = form.name.trim();
    if (!name) {
      setError("Name is required");
      setSaving(false);
      return;
    }
    const slugInput = form.slug.trim().toLowerCase();
    const slug = slugInput || slugify(name);
    if (!slug) {
      setError("Enter a URL slug or a name we can turn into a slug");
      setSaving(false);
      return;
    }
    try {
      if (editing) {
        await api.adminUpdateVenue(
          editing.id,
          {
            name,
            slug,
            kind: form.kind,
            description: form.description,
            image_url: form.image_url || null,
          },
          token
        );
      } else {
        await api.adminCreateVenue(
          {
            name,
            slug: slugInput || undefined,
            kind: form.kind,
            description: form.description || null,
            image_url: form.image_url || null,
          },
          token
        );
      }
      await load();
      await refreshMenu();
      closeModal();
    } catch (err) {
      setError(err?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(v) {
    if (
      !window.confirm(
        `Delete “${v.name}”? You can only delete places with no dishes. Products must be removed or moved first.`
      )
    ) {
      return;
    }
    setError("");
    try {
      await api.adminDeleteVenue(v.id, token);
      await load();
      await refreshMenu();
    } catch (e) {
      setError(e?.message || "Delete failed");
    }
  }

  return (
    <div className="w-full min-w-0 space-y-6">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-3xl">Places</h1>
          <p className="mt-1 max-w-2xl text-sm text-gray-600 dark:text-slate-400">
            Add restaurants, hotels, cafés, and other locations first — they appear on the customer home like your
            existing cards. Then add dishes under{" "}
            <Link to="/admin/products" className="font-bold text-brand-600 hover:text-brand-500 dark:text-brand-400 dark:hover:text-brand-300">
              Products
            </Link>
            .
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/admin/products"
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-sm font-bold text-gray-900 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-800 dark:text-white dark:hover:bg-slate-700"
          >
            <UtensilsCrossed className="h-4 w-4" />
            Add dishes
          </Link>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg hover:bg-brand-500"
          >
            <Plus className="h-4 w-4" />
            Add place
          </button>
        </div>
      </header>

      {error && !modalOpen ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-200">{error}</div>
      ) : null}

      {loading ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center text-gray-500 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
          Loading places…
        </div>
      ) : venues.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center dark:border-slate-700 dark:bg-slate-900/30">
          <Store className="mx-auto h-12 w-12 text-gray-400 dark:text-slate-600" />
          <p className="mt-4 text-gray-600 dark:text-slate-400">No places yet. Create one to show it on the home page once it has dishes.</p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white"
          >
            <Plus className="h-4 w-4" />
            Add your first place
          </button>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {venues.map((v) => (
            <article
              key={v.id}
              className="flex flex-col overflow-hidden rounded-3xl border border-gray-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900/80 dark:shadow-lg"
            >
              <div className="relative h-44 w-full shrink-0 overflow-hidden sm:h-52">
                {v.image_url ? (
                  <img src={mediaUrl(v.image_url)} alt="" className="h-full w-full object-cover" loading="lazy" />
                ) : (
                  <div className="flex h-full items-center justify-center bg-gray-100 text-gray-400 dark:bg-slate-800 dark:text-slate-500">
                    <ImageOff className="h-8 w-8" />
                  </div>
                )}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
                <div className="absolute left-3 top-3">
                  <span className="inline-flex rounded-full bg-white/95 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-gray-900">
                    {KIND_SINGULAR[v.kind] || v.kind}
                  </span>
                </div>
                <div className="absolute bottom-0 left-0 right-0 p-4">
                  <h2 className="text-lg font-extrabold text-white drop-shadow sm:text-xl">{v.name}</h2>
                  <p className="mt-0.5 font-mono text-[11px] text-white/70">/{v.slug}</p>
                </div>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <p className="line-clamp-2 text-sm text-gray-600 dark:text-slate-400">{v.description || "No description"}</p>
                <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-gray-200 pt-4 text-sm text-gray-500 dark:border-slate-800 dark:text-slate-500">
                  <span className="inline-flex items-center gap-1.5 font-bold text-gray-800 dark:text-slate-300">
                    <UtensilsCrossed className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                    {v.product_count ?? 0} {v.product_count === 1 ? "dish" : "dishes"}
                  </span>
                  <a
                    href={`/?place=${encodeURIComponent(v.slug)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-bold text-brand-600 hover:text-brand-500 dark:text-brand-400 dark:hover:text-brand-300"
                  >
                    Preview home <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(v)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-300 py-2 text-xs font-bold text-gray-900 hover:bg-gray-50 sm:flex-none sm:px-3 dark:border-slate-700 dark:text-white dark:hover:bg-slate-800"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(v)}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-red-200 py-2 text-xs font-bold text-red-700 hover:bg-red-50 sm:flex-none sm:px-3 dark:border-red-900/50 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {modalOpen && typeof document !== "undefined"
        ? createPortal(
            <div
              className="fixed inset-0 z-[9999] flex items-start justify-center overflow-y-auto overflow-x-hidden overscroll-y-contain px-3 py-4 sm:px-4 sm:py-6"
              role="dialog"
              aria-modal="true"
              aria-labelledby="admin-place-modal-title"
            >
              <button
                type="button"
                className="fixed inset-0 bg-black/75 backdrop-blur-[2px]"
                aria-label="Close dialog"
                onClick={closeModal}
              />
              <div className="relative z-10 flex w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl max-h-[calc(100dvh-1.5rem)] sm:max-h-[min(92dvh,900px)] dark:border-slate-600 dark:bg-slate-900">
                <div className="flex shrink-0 items-start justify-between gap-3 border-b border-gray-200 px-4 py-4 sm:px-6 dark:border-slate-800">
                  <div className="min-w-0 pr-2">
                    <h2 id="admin-place-modal-title" className="text-lg font-extrabold text-gray-900 dark:text-white">
                      {editing ? "Edit place" : "Add place"}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500 dark:text-slate-500">
                      Same layout as the customer home: hero image, type badge, name, description, dish count.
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
                      <div className="min-w-0 space-y-4">
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Place name</label>
                          <input
                            required
                            value={form.name}
                            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                            placeholder="e.g. Sunset Bistro"
                            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">
                            URL slug{" "}
                            <span className="font-normal normal-case text-gray-500 dark:text-slate-600">(optional — auto from name)</span>
                          </label>
                          <input
                            value={form.slug}
                            onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
                            placeholder={slugify(form.name) || "sunset-bistro"}
                            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 font-mono text-sm text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                          />
                          <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-500">
                            Used in links: <span className="font-mono text-gray-600 dark:text-slate-400">/?place={slugify(form.slug || form.name) || "…"}</span>
                          </p>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Place type</label>
                          <select
                            value={form.kind}
                            onChange={(e) => setForm((f) => ({ ...f, kind: e.target.value }))}
                            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                          >
                            {KIND_OPTIONS.map((o) => (
                              <option key={o.value} value={o.value}>
                                {o.label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Hero image</label>
                          <div className="flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200 dark:hover:bg-slate-800">
                              <Upload className="h-4 w-4 shrink-0" />
                              {uploadingHero ? "Uploading…" : "Choose image"}
                              <input
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/webp,image/avif"
                                className="sr-only"
                                disabled={uploadingHero || saving}
                                onChange={handlePlaceHeroFile}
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
                          <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-500">
                            JPEG, PNG, GIF, WebP, or AVIF — up to 5&nbsp;MB. Shown on venue cards on the home page.
                          </p>
                        </div>
                        <div>
                          <label className="mb-1 block text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Description</label>
                          <textarea
                            rows={4}
                            value={form.description}
                            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                            placeholder="Short blurb on the venue card (line-clamped on the home page)."
                            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:border-brand-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-600"
                          />
                        </div>
                      </div>

                      <div className="min-w-0">
                        <div className="text-xs font-bold uppercase text-gray-500 dark:text-slate-500">Customer home preview</div>
                        <p className="mt-1 text-[11px] text-gray-500 dark:text-slate-500">Light theme sample — matches the browse cards.</p>
                        <div className="mt-3 overflow-hidden rounded-3xl border border-gray-200/90 bg-white text-left shadow-md ring-1 ring-black/5 dark:border-gray-800 dark:bg-gray-900 dark:ring-white/10">
                          <div className="relative h-48 w-full shrink-0 overflow-hidden sm:h-56">
                            {form.image_url ? (
                              <img src={mediaUrl(form.image_url)} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center bg-gray-100 dark:bg-gray-800">
                                <span className="text-sm font-bold text-gray-500 dark:text-gray-400">Upload a hero image</span>
                              </div>
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
                            <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                              <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-gray-900 shadow-sm backdrop-blur-sm dark:bg-gray-900/90 dark:text-white">
                                {previewKindLabel}
                              </span>
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 p-5">
                              <h3 className="text-xl font-extrabold leading-tight text-white drop-shadow-md sm:text-2xl">
                                {form.name || "Place name"}
                              </h3>
                            </div>
                          </div>
                          <div className="flex flex-1 flex-col p-6 sm:p-7">
                            {form.description ? (
                              <p className="line-clamp-3 text-base leading-relaxed text-gray-600 dark:text-gray-400">
                                {form.description}
                              </p>
                            ) : (
                              <p className="text-sm italic text-gray-400">Description appears here.</p>
                            )}
                            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-5 dark:border-gray-800">
                              <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-700 dark:text-gray-200">
                                <UtensilsCrossed className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                                {(() => {
                                  const n = editing ? Number(editing.product_count ?? 0) : 0;
                                  return (
                                    <>
                                      {n} {n === 1 ? "dish" : "dishes"}
                                    </>
                                  );
                                })()}
                              </span>
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500">
                                <MapPin className="h-4 w-4" />
                                Local delivery
                              </span>
                            </div>
                            <div className="mt-6 flex items-center justify-between gap-3">
                              <span className="text-sm font-extrabold text-brand-600 dark:text-brand-400">View full menu</span>
                              <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg">
                                <ArrowRight className="h-5 w-5" />
                              </span>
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
                      {saving ? "Saving…" : editing ? "Save place" : "Create place"}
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
