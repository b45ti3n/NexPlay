import { useEffect } from "react";
import { useStore } from "../../../realtime";
import { CatalogClient } from "./catalogClient";

/** `VITE_API_URL` is the server (empty: same origin), as for the socket. */
function catalogUrl(): string {
  const base = import.meta.env.VITE_API_URL || window.location.origin;
  return new URL("/catalog", base).href;
}

const catalogClient = new CatalogClient(
  (url) => window.fetch(url),
  catalogUrl(),
);

/** The catalog, loaded on first use, with a way to retry after a failure. */
export function useCatalog() {
  const state = useStore(catalogClient.store);
  useEffect(() => {
    void catalogClient.load();
  }, []);
  return {
    state,
    retry: () => void catalogClient.load(),
    find: (id: string | null | undefined) => catalogClient.find(id),
  };
}
