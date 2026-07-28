import { useLayoutEffect } from "react";
import { useLocation } from "react-router-dom";

/** Reset window scroll on every client-side route change. */
export default function ScrollToTop() {
  const { pathname, search } = useLocation();

  useLayoutEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);

  return null;
}
