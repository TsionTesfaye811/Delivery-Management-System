import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "../lib/api";

const ProductsContext = createContext(null);

function flattenMenuToProducts(venues) {
  const flat = [];
  for (const v of venues || []) {
    for (const cat of v.categories || []) {
      for (const p of cat.products || []) {
        flat.push({
          ...p,
          venue: {
            id: v.id,
            slug: v.slug,
            name: v.name,
            kind: v.kind,
            image_url: v.image_url,
          },
        });
      }
    }
  }
  return flat;
}

export function ProductsProvider({ children }) {
  const [products, setProducts] = useState([]);
  const [venuesMenu, setVenuesMenu] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadMenu = useCallback(() => {
    setLoading(true);
    setError("");
    return api
      .getMenu()
      .then((data) => {
        const venues = data.venues || [];
        setVenuesMenu(venues);
        setProducts(flattenMenuToProducts(venues));
      })
      .catch((err) => {
        setError(err?.message || "Failed to load menu");
        setVenuesMenu([]);
        setProducts([]);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  useEffect(() => {
    let alive = true;
    loadMenu().then(() => {
      if (!alive) return;
    });
    return () => {
      alive = false;
    };
  }, [loadMenu]);

  const value = useMemo(
    () => ({ products, venuesMenu, loading, error, setProducts, refreshMenu: loadMenu }),
    [products, venuesMenu, loading, error, loadMenu]
  );

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>;
}

export function useProducts() {
  const ctx = useContext(ProductsContext);
  if (!ctx) throw new Error("useProducts must be used within ProductsProvider");
  return ctx;
}
