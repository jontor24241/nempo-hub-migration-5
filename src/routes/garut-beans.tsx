import { createFileRoute } from "@tanstack/react-router";
import { garutBeansPage } from "@/lib/garut-beans-page";

// Garut Beans (G-Beans) is a separate static web app built into public/garut-beans/.
export const Route = createFileRoute("/garut-beans")({
  head: () => ({ meta: [
    { title: 'Garut Beans — Kopi dan Cerita Garut' },
    { name: 'description', content: 'Jelajahi Garut Beans, pilihan kopi dan cerita dari Garut.' },
    { property: 'og:title', content: 'Garut Beans — Kopi dan Cerita Garut' },
    { property: 'og:description', content: 'Jelajahi Garut Beans, pilihan kopi dan cerita dari Garut.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ] }),
  server: { handlers: { GET: async ({ request }) => garutBeansPage(request) } },
});
