import { useSearchParams } from "react-router";

/**
 * Developer mode of protocol §10: `?dev` in the console URL (any value, e.g.
 * `?dev` or `?dev=1`) shows the developer overlay.
 */
export function useDevMode(): boolean {
  const [searchParams] = useSearchParams();
  return searchParams.has("dev");
}

/** Keeps developer mode on when the console moves to another page. */
export function withDevMode(path: string, devMode: boolean): string {
  return devMode ? `${path}?dev` : path;
}
