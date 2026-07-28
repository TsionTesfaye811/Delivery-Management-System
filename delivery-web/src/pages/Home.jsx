import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChefHat,
  Clock,
  Flame,
  HeartHandshake,
  ImageOff,
  LayoutGrid,
  MapPin,
  Quote,
  ShieldCheck,
  Sparkles,
  Star,
  Truck,
  Users,
  UtensilsCrossed,
  Zap,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useProducts } from "../context/ProductsContext";
import { mediaUrl } from "../lib/mediaUrl";

function formatPrice(value) {
  const n = Number(value);
  if (Number.isNaN(n)) return String(value);
  const whole = Math.round(n);
  return `ETB ${whole.toLocaleString("en-US")}`;
}

/** Singular label on venue cards */
const KIND_SINGULAR = {
  restaurant: "Restaurant",
  hotel: "Hotel",
  cafe: "Café",
  bakery: "Bakery",
  other: "Place",
};

const KIND_ORDER = ["restaurant", "hotel", "cafe", "bakery", "other"];

function Badge({ children, tone = "neutral" }) {
  const tones = {
    neutral:
      "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-200 border-gray-200/70 dark:border-gray-700",
    brand:
      "bg-brand-50 text-brand-700 dark:bg-brand-900/30 dark:text-brand-200 border-brand-200/60 dark:border-brand-800/60",
    hot: "bg-orange-50 text-orange-700 dark:bg-orange-900/20 dark:text-orange-200 border-orange-200/60 dark:border-orange-800/60",
    good: "bg-emerald-50 text-emerald-700 dark:bg-emerald-900/20 dark:text-emerald-200 border-emerald-200/60 dark:border-emerald-800/60",
    muted: "bg-white/70 text-gray-800 dark:bg-gray-900/80 dark:text-gray-100 border-white/40",
  };

  return (
    <span className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-bold ${tones[tone]}`}>
      {children}
    </span>
  );
}

function FoodCard({ p, showVenue = false }) {
  return (
    <Link
      to={`/products/${p.id}`}
      state={p.venue?.slug ? { fromPlace: p.venue.slug } : undefined}
      className="group relative overflow-hidden rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm hover:shadow-md transition-shadow"
    >
      <div className="absolute -top-24 -right-24 h-48 w-48 rounded-full bg-brand-500/10 blur-2xl" />
      <div className="absolute -bottom-24 -left-24 h-48 w-48 rounded-full bg-orange-500/10 blur-2xl" />

      <div className="relative">
        <div className="relative h-44 w-full overflow-hidden">
          <img
            src={mediaUrl(p.image_url)}
            alt={p.name}
            loading="lazy"
            className="relative z-10 h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
            onError={(e) => {
              e.currentTarget.style.display = "none";
            }}
          />
          <div className="absolute inset-0 z-0 flex items-center justify-center bg-gray-100/70 dark:bg-gray-800/60">
            <div className="flex items-center gap-2 text-sm font-bold text-gray-700 dark:text-gray-200">
              <ImageOff className="h-4 w-4" />
              Image unavailable
            </div>
          </div>
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-black/0 to-black/0" />

          <div className="absolute top-3 right-3 rounded-xl bg-white/90 dark:bg-gray-900/80 backdrop-blur text-gray-900 dark:text-white px-3 py-1 text-sm font-extrabold">
            {formatPrice(p.price)}
          </div>
        </div>

        <div className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold text-gray-900 dark:text-white group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors">
                {p.name}
              </h2>
              {showVenue && p.venue?.name && (
                <p className="mt-1 text-xs font-extrabold text-brand-600 dark:text-brand-400">{p.venue.name}</p>
              )}
              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400 line-clamp-2">{p.description}</p>
            </div>
          </div>

          <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between min-w-0">
            <div className="flex flex-wrap gap-2 min-w-0">
              <Badge tone="neutral">{p.category}</Badge>
              {p.tags?.includes("popular") && (
                <Badge tone="good">
                  <Star className="h-3.5 w-3.5" />
                  Popular
                </Badge>
              )}
              {p.tags?.includes("hot") && (
                <Badge tone="hot">
                  <Flame className="h-3.5 w-3.5" />
                  Hot
                </Badge>
              )}
            </div>

            <span className="inline-flex w-full sm:w-auto items-center justify-center rounded-full bg-brand-600 px-4 py-2.5 min-h-[44px] text-sm font-extrabold text-white shadow-sm transition-colors group-hover:bg-brand-500 touch-manipulation">
              Order
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function VenuePickCard({ venue, onSelect }) {
  const itemCount = (venue.categories || []).reduce((n, c) => n + (c.products?.length || 0), 0);
  const kindLabel = KIND_SINGULAR[venue.kind] || venue.kind;

  return (
    <button
      type="button"
      onClick={() => onSelect(venue.slug)}
      className="group relative flex h-full w-full flex-col overflow-hidden rounded-3xl border border-gray-200/90 bg-white text-left shadow-md ring-1 ring-black/5 transition-all duration-300 hover:-translate-y-1.5 hover:border-brand-200 hover:shadow-2xl hover:ring-brand-500/20 dark:border-gray-800 dark:bg-gray-900 dark:ring-white/10 dark:hover:border-brand-700/80 dark:hover:ring-brand-500/25"
    >
      <div className="relative h-52 w-full shrink-0 overflow-hidden sm:h-56 lg:h-64">
        <img
          src={mediaUrl(venue.image_url)}
          alt=""
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          loading="lazy"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/10" />
        <div className="absolute left-4 top-4 flex flex-wrap gap-2">
          <span className="inline-flex items-center rounded-full bg-white/95 px-3 py-1 text-xs font-extrabold uppercase tracking-wide text-gray-900 shadow-sm backdrop-blur-sm dark:bg-gray-900/90 dark:text-white">
            {kindLabel}
          </span>
        </div>
        <div className="absolute bottom-0 left-0 right-0 p-5">
          <h3 className="text-xl font-extrabold leading-tight text-white drop-shadow-md sm:text-2xl">
            {venue.name}
          </h3>
        </div>
      </div>

      <div className="flex flex-1 flex-col p-6 sm:p-7">
        {venue.description && (
          <p className="line-clamp-3 text-base leading-relaxed text-gray-600 dark:text-gray-400">{venue.description}</p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-5 dark:border-gray-800">
          <span className="inline-flex items-center gap-1.5 text-sm font-bold text-gray-700 dark:text-gray-200">
            <UtensilsCrossed className="h-4 w-4 text-brand-600 dark:text-brand-400" />
            {itemCount} {itemCount === 1 ? "dish" : "dishes"}
          </span>
          <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 dark:text-gray-500">
            <MapPin className="h-4 w-4" />
            Local delivery
          </span>
        </div>

        <div className="mt-6 flex items-center justify-between gap-3">
          <span className="text-sm font-extrabold text-brand-600 dark:text-brand-400">View full menu</span>
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-lg shadow-brand-600/25 transition-transform group-hover:translate-x-0.5 group-hover:bg-brand-500 dark:shadow-brand-500/20">
            <ArrowRight className="h-5 w-5" />
          </span>
        </div>
      </div>
    </button>
  );
}

const TESTIMONIALS = [
  {
    name: "Sara M.",
    role: "Regular customer",
    quote:
      "Ordering is smooth and my food arrives hot. SpeedyDelivery has become our go-to for weekend dinners.",
    rating: 5,
  },
  {
    name: "Daniel T.",
    role: "Office manager",
    quote:
      "We use it for team lunches — reliable ETB pricing, clear tracking, and great variety across partner restaurants.",
    rating: 5,
  },
  {
    name: "Hanna K.",
    role: "Food lover",
    quote:
      "Love browsing menus by place and dish. Checkout is quick and I always know what I’m getting.",
    rating: 5,
  },
];

function testimonialInitials(name) {
  const parts = String(name || "")
    .replace(/\./g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return String(name || "??")
    .slice(0, 2)
    .toUpperCase();
}

function PopularFoodSection({ products, loading }) {
  if (loading || !products?.length) return null;

  return (
    <section
      id="popular-food"
      className="scroll-mt-24 rounded-2xl border border-gray-200/90 bg-white p-6 shadow-sm dark:border-gray-800 dark:bg-gray-900 sm:p-8"
    >
      <div className="flex flex-col gap-2 border-b border-gray-100 pb-6 dark:border-gray-800 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-2xl">
            Our Popular Food
          </h2>
          <p className="mt-1 max-w-xl text-sm text-gray-600 dark:text-gray-400">
            Customer favorites from partner kitchens — tap a dish to view details and order.
          </p>
        </div>
        <a
          href="#browse-places"
          className="inline-flex items-center gap-1.5 text-sm font-bold text-brand-600 transition hover:text-brand-700 dark:text-brand-400 dark:hover:text-brand-300"
        >
          See all restaurants
          <ArrowRight className="h-4 w-4" />
        </a>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">
        {products.map((p) => (
          <FoodCard key={p.id} p={p} showVenue />
        ))}
      </div>
    </section>
  );
}

function AboutSection() {
  const stats = [
    { icon: Users, value: "10+", label: "Partner places", accent: "from-violet-500 to-purple-600" },
    { icon: Zap, value: "24/7", label: "Order anytime", accent: "from-amber-500 to-orange-600" },
    { icon: Award, value: "4.9★", label: "Happy eaters", accent: "from-emerald-500 to-teal-600" },
  ];

  const features = [
    {
      icon: Truck,
      title: "Fast delivery",
      desc: "Optimized handoffs and local courier partners.",
      ring: "ring-orange-500/20 bg-orange-500/10 text-orange-700 dark:text-orange-300",
    },
    {
      icon: ShieldCheck,
      title: "Trusted partners",
      desc: "Vetted restaurants with clear menus & pricing.",
      ring: "ring-emerald-500/20 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
    },
    {
      icon: ChefHat,
      title: "Fresh from the kitchen",
      desc: "Real dishes — not stock photos. Quality you can taste.",
      ring: "ring-rose-500/20 bg-rose-500/10 text-rose-800 dark:text-rose-200",
    },
    {
      icon: Clock,
      title: "Live order tracking",
      desc: "Know when your meal is on the way.",
      ring: "ring-sky-500/20 bg-sky-500/10 text-sky-800 dark:text-sky-200",
    },
  ];

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-gray-200/80 dark:border-gray-800/80">
      <div className="absolute inset-0 bg-gradient-to-br from-gray-50 via-white to-brand-50/40 dark:from-gray-950 dark:via-gray-900 dark:to-brand-950/25" />
      <div className="pointer-events-none absolute -left-32 top-1/2 h-96 w-96 -translate-y-1/2 rounded-full bg-brand-400/15 blur-3xl dark:bg-brand-500/10" />
      <div className="pointer-events-none absolute -right-24 top-0 h-72 w-72 rounded-full bg-orange-400/20 blur-3xl" />

      <div className="relative px-6 py-14 sm:px-10 sm:py-16 lg:px-14">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-brand-200/80 bg-brand-50/90 px-4 py-1.5 text-xs font-extrabold uppercase tracking-[0.2em] text-brand-700 shadow-sm dark:border-brand-800/60 dark:bg-brand-950/50 dark:text-brand-300">
            <Sparkles className="h-3.5 w-3.5" />
            Our story
          </span>
          <h2 className="mt-5 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl md:text-5xl">
            About <span className="text-brand-600 dark:text-brand-400">SpeedyDelivery</span>
          </h2>
          <p className="mt-4 text-base leading-relaxed text-gray-600 dark:text-gray-400 sm:text-lg">
            We connect you with trusted kitchens across the city — so every meal feels{" "}
            <span className="font-semibold text-gray-900 dark:text-white">effortless</span>, from tap to table.
          </p>
        </div>

        <div className="mx-auto mt-12 grid max-w-4xl grid-cols-1 gap-4 sm:grid-cols-3">
          {stats.map((s) => {
            const StatIcon = s.icon;
            return (
              <div
                key={s.label}
                className="group relative overflow-hidden rounded-2xl border border-gray-200/60 bg-white/80 p-6 text-center shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-gray-700/80 dark:bg-gray-900/60"
              >
                <div
                  className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${s.accent} text-white shadow-lg`}
                >
                  <StatIcon className="h-6 w-6" />
                </div>
                <p className="text-2xl font-extrabold tabular-nums text-gray-900 dark:text-white">{s.value}</p>
                <p className="mt-1 text-sm font-semibold text-gray-500 dark:text-gray-400">{s.label}</p>
              </div>
            );
          })}
        </div>

        <div className="mx-auto mt-14 grid max-w-6xl items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="relative lg:col-span-5">
            <div className="absolute -inset-1 rounded-[1.75rem] bg-gradient-to-br from-brand-500 via-orange-500 to-amber-400 opacity-90 blur-sm" />
            <div className="relative overflow-hidden rounded-[1.65rem] bg-gradient-to-br from-brand-600 via-brand-700 to-orange-900 p-1 shadow-2xl">
              <div className="rounded-[1.5rem] bg-gradient-to-b from-white/10 to-transparent p-8 sm:p-10">
                <div
                  className="absolute inset-0 opacity-[0.12]"
                  style={{
                    backgroundImage:
                      "url(\"data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E\")",
                  }}
                />
                <HeartHandshake className="relative h-14 w-14 text-white/95 drop-shadow-md" />
                <p className="relative mt-6 text-lg font-bold leading-snug text-white sm:text-xl">
                  Built for Addis & beyond — hungry people, trusted kitchens, one simple app.
                </p>
                <p className="relative mt-4 text-sm leading-relaxed text-brand-100/95">
                  From brunch to late-night bites, we’re here when you need us.
                </p>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <p className="text-base leading-relaxed text-gray-600 dark:text-gray-300 sm:text-lg">
              <span className="font-extrabold text-gray-900 dark:text-white">SpeedyDelivery</span> is your food ordering
              home: restaurants, cafés, hotels, and bakeries in one place. Browse full menus with real ETB prices, cart
              what you love, and follow your order from the kitchen to your door.
            </p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-2">
              {features.map((f) => {
                const Icon = f.icon;
                return (
                  <li
                    key={f.title}
                    className="flex gap-4 rounded-2xl border border-gray-200/60 bg-white/70 p-4 shadow-sm backdrop-blur-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-gray-700/60 dark:bg-gray-900/50"
                  >
                    <span
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ring-2 ${f.ring}`}
                    >
                      <Icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="font-bold text-gray-900 dark:text-white">{f.title}</p>
                      <p className="mt-0.5 text-sm text-gray-600 dark:text-gray-400">{f.desc}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function TestimonialsSection() {
  const [active, setActive] = useState(0);
  const n = TESTIMONIALS.length;

  useEffect(() => {
    const t = setInterval(() => setActive((i) => (i + 1) % n), 8000);
    return () => clearInterval(t);
  }, [n]);

  const cardGradients = [
    "from-violet-500 via-fuchsia-500 to-orange-400",
    "from-brand-500 via-orange-500 to-amber-400",
    "from-cyan-500 via-blue-500 to-indigo-500",
  ];

  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-gray-200/80 dark:border-gray-800">
      <div className="absolute inset-0 bg-gradient-to-b from-gray-50/80 via-white to-brand-50/30 dark:from-gray-950 dark:via-gray-900 dark:to-brand-950/20" />
      <div className="pointer-events-none absolute left-1/2 top-0 h-64 w-[120%] -translate-x-1/2 bg-gradient-to-r from-transparent via-brand-400/10 to-transparent blur-3xl dark:via-brand-500/5" />

      <div className="relative px-6 py-14 sm:px-10 sm:py-16 lg:px-14">
        <div className="mx-auto max-w-2xl text-center">
          <div className="mx-auto mb-4 h-1 w-12 rounded-full bg-gradient-to-r from-brand-500 to-orange-500" />
          <p className="text-xs font-extrabold uppercase tracking-[0.25em] text-brand-600 dark:text-brand-400">
            Loved by locals
          </p>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 dark:text-white sm:text-4xl">
            What our customers say
          </h2>
          <p className="mt-3 text-base text-gray-600 dark:text-gray-400">
            Honest words from people who order with us week after week.
          </p>
        </div>

        <div className="mt-12 lg:hidden">
          <div className="relative mx-auto max-w-lg overflow-hidden rounded-3xl p-[1px] shadow-xl shadow-brand-900/10 dark:shadow-black/40">
            <div
              className={`rounded-[calc(1.5rem-1px)] bg-gradient-to-br ${cardGradients[active]} p-[1px]`}
            >
              <div className="relative min-h-[240px] overflow-hidden rounded-[calc(1.5rem-2px)] bg-white px-8 pt-10 pb-8 dark:bg-gray-900">
                <Quote className="absolute right-5 top-5 h-10 w-10 text-brand-200/80 dark:text-brand-900/40" />
                {TESTIMONIALS.map((item, i) => (
                  <blockquote
                    key={item.name}
                    className={[
                      "transition-all duration-500",
                      i === active ? "relative translate-y-0 opacity-100" : "pointer-events-none absolute inset-x-8 inset-y-10 translate-y-2 opacity-0",
                    ].join(" ")}
                    aria-hidden={i !== active}
                  >
                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-orange-600 text-lg font-extrabold text-white shadow-lg">
                      {testimonialInitials(item.name)}
                    </div>
                    <div className="mt-4 flex justify-center gap-0.5">
                      {Array.from({ length: item.rating }).map((_, k) => (
                        <Star key={k} className="h-5 w-5 fill-amber-400 text-amber-400" />
                      ))}
                    </div>
                    <p className="mt-5 text-center text-base font-medium leading-relaxed text-gray-800 dark:text-gray-100">
                      “{item.quote}”
                    </p>
                    <footer className="mt-6 text-center">
                      <cite className="not-italic">
                        <span className="block font-extrabold text-gray-900 dark:text-white">{item.name}</span>
                        <span className="text-sm text-gray-500 dark:text-gray-400">{item.role}</span>
                      </cite>
                    </footer>
                  </blockquote>
                ))}
              </div>
            </div>
          </div>
          <div className="mt-6 flex justify-center gap-2">
            {TESTIMONIALS.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActive(i)}
                className={[
                  "h-2.5 rounded-full transition-all duration-300",
                  i === active ? "w-10 bg-gradient-to-r from-brand-600 to-orange-500" : "w-2.5 bg-gray-300 hover:bg-gray-400 dark:bg-gray-600",
                ].join(" ")}
                aria-label={`Show testimonial ${i + 1}`}
                aria-current={i === active}
              />
            ))}
          </div>
        </div>

        <div className="mt-12 hidden gap-8 lg:grid lg:grid-cols-3">
          {TESTIMONIALS.map((t, idx) => (
            <article
              key={t.name}
              className={`group relative flex h-full flex-col rounded-3xl bg-gradient-to-br p-[1px] shadow-lg transition hover:-translate-y-1 hover:shadow-2xl ${cardGradients[idx]}`}
            >
              <div className="flex h-full flex-col rounded-[calc(1.5rem-1px)] bg-white p-7 dark:bg-gray-900">
                <div className="flex items-start justify-between gap-3">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-sm font-extrabold text-white shadow-md ${cardGradients[idx]}`}
                  >
                    {testimonialInitials(t.name)}
                  </div>
                  <Quote className="h-8 w-8 shrink-0 text-gray-200/90 dark:text-gray-700" />
                </div>
                <div className="mt-4 flex gap-0.5">
                  {Array.from({ length: t.rating }).map((_, k) => (
                    <Star key={k} className="h-4 w-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="mt-4 flex-1 text-base leading-relaxed text-gray-700 dark:text-gray-300">“{t.quote}”</p>
                <div className="mt-6 border-t border-gray-100 pt-5 dark:border-gray-800">
                  <p className="font-extrabold text-gray-900 dark:text-white">{t.name}</p>
                  <p className="text-sm text-gray-500 dark:text-gray-400">{t.role}</p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function CategoryChip({ active, children, onClick, count }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={[
        "inline-flex shrink-0 items-center gap-2 rounded-full border px-4 py-2.5 text-sm font-bold transition-all min-h-[44px]",
        active
          ? "border-brand-500 bg-brand-600 text-white shadow-md shadow-brand-600/25"
          : "border-gray-200 bg-white text-gray-800 hover:border-brand-300 hover:bg-brand-50/80 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-100 dark:hover:border-brand-600 dark:hover:bg-gray-800",
      ].join(" ")}
    >
      {children}
      {count != null && (
        <span
          className={[
            "rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums",
            active ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600 dark:bg-gray-700 dark:text-gray-300",
          ].join(" ")}
        >
          {count}
        </span>
      )}
    </button>
  );
}

const Home = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const placeSlug = (searchParams.get("place") || "").trim();

  const [activeCategory, setActiveCategory] = useState("All");
  const { venuesMenu, products, loading, error, refreshMenu } = useProducts();

  const selectedVenue = useMemo(() => {
    if (!placeSlug) return null;
    return venuesMenu.find((v) => v.slug === placeSlug) ?? null;
  }, [venuesMenu, placeSlug]);

  useEffect(() => {
    setActiveCategory("All");
  }, [placeSlug]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [placeSlug]);

  const venuesBrowseOrder = useMemo(() => {
    const rank = (k) => {
      const i = KIND_ORDER.indexOf(k || "other");
      return i === -1 ? 99 : i;
    };
    return [...venuesMenu].sort((a, b) => {
      const d = rank(a.kind) - rank(b.kind);
      if (d !== 0) return d;
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
  }, [venuesMenu]);

  const popularProducts = useMemo(() => {
    const tagged = products.filter((p) => p.tags?.includes("popular"));
    const list = tagged.length ? tagged : [...products];
    return list.slice(0, 6);
  }, [products]);

  const categoriesForVenue = useMemo(() => {
    if (!selectedVenue) return ["All"];
    const set = new Set();
    for (const c of selectedVenue.categories || []) {
      set.add(c.category);
    }
    return ["All", ...Array.from(set).sort()];
  }, [selectedVenue]);

  /** All dishes for this venue in menu order, deduped by product id (single flat list for “Full menu”). */
  const venueAllProductsFlat = useMemo(() => {
    if (!selectedVenue) return [];
    const out = [];
    const seen = new Set();
    for (const cat of selectedVenue.categories || []) {
      for (const p of cat.products || []) {
        if (p?.id != null && !seen.has(p.id)) {
          seen.add(p.id);
          out.push(p);
        }
      }
    }
    return out;
  }, [selectedVenue]);

  /** Products to show: full flat list for “Full menu”, or only that category when filtered. */
  const venueDisplayedProducts = useMemo(() => {
    if (!selectedVenue) return [];
    if (activeCategory === "All") return venueAllProductsFlat;
    const cat = (selectedVenue.categories || []).find((c) => c.category === activeCategory);
    return cat?.products ?? [];
  }, [selectedVenue, activeCategory, venueAllProductsFlat]);

  const venueCategoryCounts = useMemo(() => {
    const m = new Map();
    if (!selectedVenue) return m;
    let total = 0;
    for (const c of selectedVenue.categories || []) {
      const n = c.products?.length ?? 0;
      total += n;
      m.set(c.category, n);
    }
    m.set("All", total);
    return m;
  }, [selectedVenue]);

  const selectPlace = (slug) => {
    if (!slug) {
      setSearchParams({});
      return;
    }
    setSearchParams({ place: slug });
  };

  const showBrowse = !placeSlug;
  const showInvalid = !loading && !error && placeSlug && !selectedVenue;

  return (
    <div className="space-y-8">
      {showBrowse ? (
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl shadow-xl shadow-brand-900/15 ring-1 ring-white/10">
          <div className="absolute inset-0 bg-gradient-to-br from-brand-700 via-brand-800 to-orange-950" />
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.12]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg width='64' height='64' viewBox='0 0 64 64' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='1'%3E%3Cpath d='M32 0l32 32-32 32L0 32 32 0zm0 8L8 32l24 24 24-24L32 8z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
              backgroundSize: "64px 64px",
            }}
          />
          <div className="pointer-events-none absolute -right-20 -top-28 h-72 w-72 rounded-full bg-orange-400/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 h-80 w-80 rounded-full bg-brand-500/20 blur-3xl" />

          <div className="relative px-6 py-12 sm:px-10 sm:py-14 md:px-12 md:py-16">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                  <Sparkles className="h-3.5 w-3.5 text-amber-200" />
                  <span className="text-[11px] font-extrabold uppercase tracking-[0.22em] text-white/95">
                    Fast • Fresh • Local
                  </span>
                </div>

                <h1 className="mt-6 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-5xl md:text-[3.25rem] md:leading-[1.08]">
                  Order your favorite food,{" "}
                  <span className="bg-gradient-to-r from-amber-200 via-white to-orange-100 bg-clip-text text-transparent">
                    delivered fast.
                  </span>
                </h1>
                <p className="mt-5 max-w-lg text-base leading-relaxed text-brand-100/95 sm:text-lg">
                  Discover partner restaurants and popular dishes below.
                </p>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <a
                    href="#browse-places"
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-extrabold text-brand-800 shadow-lg transition hover:bg-brand-50 active:scale-[0.98]"
                  >
                    Browse restaurants
                    <ArrowRight className="h-4 w-4" />
                  </a>
                  <a
                    href="#popular-food"
                    className="inline-flex items-center gap-2 text-sm font-bold text-white/90 underline-offset-4 transition hover:text-white hover:underline"
                  >
                    Jump to popular picks
                  </a>
                </div>
              </div>

              <div className="relative mx-auto flex h-36 w-full max-w-sm items-center justify-center sm:h-44 lg:mx-0 lg:max-w-none lg:flex-1">
                <div className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-white/10 to-transparent ring-1 ring-white/20" />
                <div className="relative flex flex-col items-center justify-center px-6 text-center">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/15 shadow-inner ring-1 ring-white/25 backdrop-blur-sm sm:h-20 sm:w-20">
                    <Truck className="h-8 w-8 text-white sm:h-10 sm:w-10" strokeWidth={1.75} />
                  </div>
                  <p className="mt-4 text-sm font-semibold text-white/90">Local delivery you can trust</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <section className="relative overflow-hidden rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-5 sm:p-8 md:p-10 shadow-sm">
          <div className="absolute -top-32 -right-32 h-72 w-72 rounded-full bg-brand-500/15 blur-3xl" />
          <div className="absolute -bottom-32 -left-32 h-72 w-72 rounded-full bg-orange-500/15 blur-3xl" />

          <div className="relative flex flex-col gap-6">
            <div className="space-y-6">
              <div className="flex items-center gap-2">
                <Badge tone="brand">
                  <Sparkles className="h-3.5 w-3.5" />
                  Fast • Fresh • Local
                </Badge>
              </div>

              <div>
                <h1 className="text-2xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-gray-900 dark:text-white break-words">
                  Order your favorite food,
                  <span className="text-brand-600 dark:text-brand-400"> delivered fast.</span>
                </h1>
                <p className="mt-4 max-w-2xl text-gray-600 dark:text-gray-400">
                  Explore the menu below and add your favorites to the cart.
                </p>
              </div>
            </div>

            {selectedVenue && (
              <div className="flex flex-wrap items-center gap-3 pt-0">
                <button
                  type="button"
                  onClick={() => selectPlace("")}
                  className="inline-flex items-center gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-800/80 px-4 py-2 text-sm font-bold text-gray-900 dark:text-white hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
                >
                  <ArrowLeft className="h-4 w-4" />
                  All places
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {!loading && !error && showBrowse && venuesBrowseOrder.length > 0 && (
        <>
          <PopularFoodSection products={popularProducts} loading={loading} />

          <div id="browse-places" className="scroll-mt-24 space-y-4">
            <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Partner places
                </p>
                <h2 className="text-xl font-extrabold text-gray-900 dark:text-white sm:text-2xl">
                  Choose a restaurant
                </h2>
              </div>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {venuesBrowseOrder.length} {venuesBrowseOrder.length === 1 ? "place" : "places"} near you
              </p>
            </div>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
              {venuesBrowseOrder.map((v) => (
                <VenuePickCard key={v.id} venue={v} onSelect={selectPlace} />
              ))}
            </div>
          </div>

          <AboutSection />
          <TestimonialsSection />
        </>
      )}

      {loading && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 text-gray-600 dark:text-gray-300">
          Loading menu...
        </div>
      )}

      {!loading && error && (
        <div className="rounded-2xl border border-red-200 dark:border-red-900/40 bg-red-50 dark:bg-red-900/20 p-6 space-y-4">
          <p className="text-red-700 dark:text-red-200 font-semibold">{error}</p>
          <button
            type="button"
            onClick={() => refreshMenu()}
            className="inline-flex items-center justify-center rounded-xl bg-brand-600 hover:bg-brand-700 text-white px-5 py-2.5 text-sm font-extrabold shadow-sm transition-colors"
          >
            Try again
          </button>
        </div>
      )}

      {showInvalid && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/40 bg-amber-50 dark:bg-amber-900/20 p-6 space-y-3">
          <p className="text-amber-900 dark:text-amber-100 font-semibold">We couldn&apos;t find that place.</p>
          <button
            type="button"
            onClick={() => selectPlace("")}
            className="text-sm font-bold text-brand-700 dark:text-brand-300 hover:underline"
          >
            ← Back to all places
          </button>
        </div>
      )}

      {!loading && !error && showBrowse && venuesBrowseOrder.length === 0 && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 text-gray-600 dark:text-gray-300">
          No places available yet.
        </div>
      )}

      {!loading && !error && selectedVenue && (
        <article id={`venue-${selectedVenue.slug}`} className="space-y-6">
          <div className="overflow-hidden rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 shadow-sm">
            <div className="relative h-44 w-full overflow-hidden sm:h-52">
              <img src={mediaUrl(selectedVenue.image_url)} alt="" className="h-full w-full object-cover" loading="lazy" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
              <div className="absolute bottom-0 left-0 right-0 z-10 p-5 sm:p-8">
                <Badge tone="muted">{KIND_SINGULAR[selectedVenue.kind] || selectedVenue.kind}</Badge>
                <h2 className="mt-2 text-2xl font-extrabold text-white drop-shadow-sm sm:text-3xl">
                  {selectedVenue.name}
                </h2>
                {selectedVenue.description && (
                  <p className="mt-2 max-w-2xl text-sm text-white/90">{selectedVenue.description}</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200/90 bg-white/90 p-4 shadow-sm ring-1 ring-black/5 dark:border-gray-800 dark:bg-gray-900/90 dark:ring-white/10 sm:p-5">
            <p className="mb-3 text-xs font-extrabold uppercase tracking-wider text-gray-500 dark:text-gray-400">
              Food type
            </p>
            <div className="flex gap-2 overflow-x-auto pb-1 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {categoriesForVenue.map((c) => {
                const isActive = c === activeCategory;
                const count = venueCategoryCounts.get(c === "All" ? "All" : c) ?? 0;
                const label = c === "All" ? "Full menu" : c;
                return (
                  <CategoryChip
                    key={c}
                    active={isActive}
                    count={count}
                    onClick={() => setActiveCategory(c)}
                  >
                    <span className="inline-flex items-center gap-1.5">
                      {c === "All" ? <LayoutGrid className="h-4 w-4 shrink-0" /> : null}
                      {isActive && c !== "All" ? <Check className="h-4 w-4 shrink-0" /> : null}
                      {label}
                    </span>
                  </CategoryChip>
                );
              })}
            </div>
          </div>

          <div className="w-full rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-6 sm:p-8">
            {venueDisplayedProducts.length === 0 ? (
              <p className="text-center text-gray-600 dark:text-gray-400">
                No dishes in this category. Pick another food type above.
              </p>
            ) : activeCategory === "All" ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {venueDisplayedProducts.map((p) => (
                  <FoodCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <div className="space-y-5">
                <div className="border-b border-gray-200 pb-3 dark:border-gray-800">
                  <h3 className="text-lg font-extrabold text-gray-900 dark:text-white">{activeCategory}</h3>
                  <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
                    {venueDisplayedProducts.length}{" "}
                    {venueDisplayedProducts.length === 1 ? "item" : "items"}
                  </p>
                </div>
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {venueDisplayedProducts.map((p) => (
                    <FoodCard key={p.id} p={p} />
                  ))}
                </div>
              </div>
            )}
          </div>
        </article>
      )}
    </div>
  );
};

export default Home;
