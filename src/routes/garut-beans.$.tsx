import { createFileRoute } from "@tanstack/react-router";
import { garutBeansPage } from "@/lib/garut-beans-page";

// Deep links like /garut-beans/catalog load the same page so a refresh never 404s.
export const Route = createFileRoute("/garut-beans/$")({
  head: ({ params }) => {
    const page = (params._splat ?? 'Katalog').replace(/[-/]/g, ' ');
    const title = `${page} — Garut Beans`;
    const description = 'Pilihan kopi, produk, dan informasi Garut Beans dalam satu tempat.';
    return { meta: [
      { title }, { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { name: 'twitter:card', content: 'summary_large_image' },
    ] };
  },
  server: { handlers: { GET: async ({ request }) => garutBeansPage(request) } },
});
