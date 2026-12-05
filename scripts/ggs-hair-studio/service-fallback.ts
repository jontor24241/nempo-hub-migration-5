// An empty saved list is intentional; unavailable service/product data uses bundled content.
export function servicesForDisplay<T>(live: T[] | null | undefined, bundled: T[]): T[] {
  return live ?? bundled;
}