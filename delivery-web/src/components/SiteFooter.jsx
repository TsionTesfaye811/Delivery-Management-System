import { Link } from "react-router-dom";
import { Mail, MapPin, Phone, Truck } from "lucide-react";

const footerLink =
  "text-sm text-gray-600 transition-colors hover:text-brand-600 dark:text-gray-400 dark:hover:text-brand-400";

export default function SiteFooter() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-auto border-t border-gray-200 bg-white text-gray-700 dark:border-gray-800 dark:bg-gray-900 dark:text-gray-300">
      <div
        className="pointer-events-none absolute inset-0 opacity-40 dark:opacity-30"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 80% 50% at 50% -20%, rgba(249, 115, 22, 0.12), transparent)",
        }}
      />
      <div className="relative mx-auto max-w-7xl px-3 sm:px-6">
        <div className="grid gap-12 py-14 sm:grid-cols-2 lg:grid-cols-4 lg:gap-10 lg:py-16">
          <div className="lg:col-span-1">
            <Link to="/" className="inline-flex items-center gap-2.5 text-gray-900 dark:text-white">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-600 shadow-lg shadow-brand-600/25">
                <Truck className="h-5 w-5 text-white" />
              </span>
              <span className="text-lg font-extrabold tracking-tight">SpeedyDelivery</span>
            </Link>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-gray-500 dark:text-gray-400">
              Fast, fresh food from partner restaurants — order in seconds and track delivery to your door.
            </p>
            <div className="mt-6 flex gap-3">
              <a
                href="mailto:hello@speedydelivery.et"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-500 transition-colors hover:border-brand-500/50 hover:bg-brand-50 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
                aria-label="Email us"
              >
                <Mail className="h-4 w-4" />
              </a>
              <a
                href="tel:+251911000000"
                className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-500 transition-colors hover:border-brand-500/50 hover:bg-brand-50 hover:text-brand-600 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:border-brand-500/50 dark:hover:bg-brand-500/10 dark:hover:text-brand-300"
                aria-label="Call us"
              >
                <Phone className="h-4 w-4" />
              </a>
            </div>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Explore
            </h3>
            <ul className="mt-5 space-y-3">
              <li>
                <Link to="/" className={footerLink}>
                  Browse menu
                </Link>
              </li>
              <li>
                <Link to="/orders" className={footerLink}>
                  Your orders
                </Link>
              </li>
              <li>
                <Link to="/cart" className={footerLink}>
                  Cart
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Account
            </h3>
            <ul className="mt-5 space-y-3">
              <li>
                <Link to="/login" className={footerLink}>
                  Sign in
                </Link>
              </li>
              <li>
                <Link to="/register" className={footerLink}>
                  Create account
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-extrabold uppercase tracking-widest text-gray-400 dark:text-gray-500">
              Contact
            </h3>
            <ul className="mt-5 space-y-4 text-sm text-gray-600 dark:text-gray-400">
              <li className="flex gap-3">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <span>Addis Ababa, Ethiopia</span>
              </li>
              <li className="flex gap-3">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <a
                  href="mailto:hello@speedydelivery.et"
                  className="transition-colors hover:text-brand-600 dark:hover:text-brand-400"
                >
                  hello@speedydelivery.et
                </a>
              </li>
              <li className="flex gap-3">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-500" />
                <a
                  href="tel:+251911000000"
                  className="transition-colors hover:text-brand-600 dark:hover:text-brand-400"
                >
                  +251 911 000 000
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 border-t border-gray-200 py-8 sm:flex-row dark:border-gray-800">
          <p className="text-center text-xs text-gray-500 sm:text-left">
            © {year} SpeedyDelivery. All rights reserved.
          </p>
          <p className="text-xs text-gray-400 dark:text-gray-600">Made with care for food lovers everywhere.</p>
        </div>
      </div>
    </footer>
  );
}
