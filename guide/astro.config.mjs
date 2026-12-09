// @ts-check
import { defineConfig } from "astro/config";
import starlight from "@astrojs/starlight";
import mermaid from "astro-mermaid";
import starlightLinksValidator from "starlight-links-validator";
import { readdirSync } from "node:fs";

/**
 * The code guide of the Kingdom 1241 website: a Starlight site published to
 * GitHub Pages by .github/workflows/guide.yml. Chapters live in
 * src/content/docs (one folder per part); README.md describes the chapter
 * template. Links inside the guide start with the base path (/kingdom-1241/),
 * because the link check refuses relative links.
 *
 * Languages: one folder each, English under /en/ (src/content/docs/en) and
 * Turkish under /tr/ (src/content/docs/tr, the same folders and file names).
 * A chapter without a Turkish file shows the English one with Starlight's
 * "not translated yet" notice. English sat at the root until Dec 2026: its
 * old addresses, shared before the move, lead to the new ones (`redirects`).
 */
const REPO = "https://github.com/rajdeepiitkgp/kingdom-1241";

/** Every English chapter's address before the move to /en/ (`start-here/the-project`), read from the folder. */
function englishChapters() {
  const dir = new URL("./src/content/docs/en/", import.meta.url);
  return readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((file) => file.endsWith(".mdx") && file !== "index.mdx")
    .map((file) => file.replace(/\.mdx$/, ""));
}

/** The old English addresses (the root and every chapter) lead to their place under /en/. */
const redirects = Object.fromEntries([
  ["/", "/kingdom-1241/en/"],
  ...englishChapters().map((chapter) => [`/${chapter}/`, `/kingdom-1241/en/${chapter}/`]),
]);

export default defineConfig({
  site: "https://rajdeepiitkgp.github.io",
  base: "/kingdom-1241",
  trailingSlash: "always",
  redirects,
  integrations: [
    // Must come before Starlight (astro-mermaid's README): it turns ```mermaid blocks into diagrams.
    mermaid({
      theme: "default",
      autoTheme: true,
      enableLog: false,
      // Natural size: a diagram never shrinks its text to fit a phone; its box scrolls sideways instead.
      mermaidConfig: {
        flowchart: { useMaxWidth: false, wrappingWidth: 300 },
        sequence: { useMaxWidth: false, actorMargin: 24, width: 110, diagramMarginX: 8, mirrorActors: false },
      },
    }),
    starlight({
      title: { en: "Kingdom 1241 guide", tr: "Kingdom 1241 rehberi" },
      description: "How the Kingdom 1241 website is built, explained from the ground up.",
      defaultLocale: "en",
      locales: {
        en: { label: "English", lang: "en" },
        tr: { label: "Türkçe", lang: "tr" },
      },
      logo: { src: "./src/assets/book.svg", alt: "" },
      favicon: "/favicon.svg",
      social: [{ icon: "github", label: "The code on GitHub", href: REPO }],
      editLink: { baseUrl: `${REPO}/edit/main/guide/` },
      // A study guide, not a page for search engines (the kingdom's own site is hidden from them too).
      head: [{ tag: "meta", attrs: { name: "robots", content: "noindex, nofollow" } }],
      customCss: [
        "@fontsource-variable/nunito",
        "@fontsource-variable/fraunces",
        "@fontsource-variable/jetbrains-mono",
        "./src/styles/guide.css",
      ],
      components: { Footer: "./src/components/Footer.astro" },
      // Fails the build on a broken link between chapters (links to the code are checked by
      // tests/architecture/guide-code-links.test.ts in the site's own test run).
      // A Turkish chapter may link to one that isn't translated yet: it opens the English text under the Turkish address.
      plugins: [starlightLinksValidator({ errorOnFallbackPages: false })],
      sidebar: [
        { label: "1 · Start here", translations: { tr: "1 · Buradan başla" }, items: [{ autogenerate: { directory: "start-here" } }] },
        { label: "2 · The big picture", translations: { tr: "2 · Büyük resim" }, items: [{ autogenerate: { directory: "big-picture" } }] },
        { label: "3 · The tools", translations: { tr: "3 · Araçlar" }, collapsed: true, items: [{ autogenerate: { directory: "the-tools" } }] },
        { label: "4 · The folders", translations: { tr: "4 · Klasörler" }, collapsed: true, items: [{ autogenerate: { directory: "folders" } }] },
        { label: "5 · One request", translations: { tr: "5 · Tek bir istek" }, collapsed: true, items: [{ autogenerate: { directory: "one-request" } }] },
        { label: "6 · Languages", translations: { tr: "6 · Diller" }, collapsed: true, items: [{ autogenerate: { directory: "languages" } }] },
        { label: "7 · Caching", translations: { tr: "7 · Önbellek" }, collapsed: true, items: [{ autogenerate: { directory: "caching" } }] },
        { label: "8 · Data and security", translations: { tr: "8 · Veri ve güvenlik" }, collapsed: true, items: [{ autogenerate: { directory: "data-and-security" } }] },
        { label: "9 · The admin area", translations: { tr: "9 · Yönetim alanı" }, collapsed: true, items: [{ autogenerate: { directory: "admin" } }] },
        { label: "10 · The features", translations: { tr: "10 · Özellikler" }, collapsed: true, items: [{ autogenerate: { directory: "features" } }] },
        { label: "11 · Jobs", translations: { tr: "11 · İşler" }, collapsed: true, items: [{ autogenerate: { directory: "jobs" } }] },
        { label: "12 · Testing", translations: { tr: "12 · Testler" }, collapsed: true, items: [{ autogenerate: { directory: "testing" } }] },
        { label: "13 · Shipping", translations: { tr: "13 · Yayına alma" }, collapsed: true, items: [{ autogenerate: { directory: "shipping" } }] },
        { label: "14 · Costs", translations: { tr: "14 · Maliyetler" }, collapsed: true, items: [{ autogenerate: { directory: "costs" } }] },
      ],
    }),
  ],
});
