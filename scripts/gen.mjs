import ejs from "ejs";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const templatesDir = resolve(root, "templates");

const config = JSON.parse(await readFile(resolve(root, "locales/config.json"), "utf8"));
const locales = config.locales;

const dicts = Object.fromEntries(
  await Promise.all(
    locales.map(async (locale) => [
      locale,
      JSON.parse(await readFile(resolve(root, `locales/${locale}.json`), "utf8")),
    ]),
  ),
);

const missing = new Set();

function lookup(dict, path) {
  return path
    .split(".")
    .reduce((value, key) => (value !== null && typeof value === "object" ? value[key] : undefined), dict);
}

function translator(locale) {
  const dict = dicts[locale];
  const fallback = dicts[config.defaultLocale];

  return (path) => {
    let value = lookup(dict, path);
    if (value === undefined) {
      missing.add(`${locale}:${path}`);
      value = lookup(fallback, path);
    }
    if (value === undefined) {
      throw new Error(`No existe la clave de traducción "${path}"`);
    }
    return value;
  };
}

const absolute = (path) => new URL(path, config.siteUrl).href;
const ogLocale = (locale) => (locale === "es" ? "es_MX" : "en_US");
const privacyPath = (locale) => (locale === "es" ? "/es/aviso_privacidad.html" : "/en/privacy-policy.html");

const landingAlternates = [
  { hreflang: "es", href: absolute("/es/") },
  { hreflang: "en", href: absolute("/en/") },
  { hreflang: "x-default", href: absolute("/") },
];

const privacyAlternates = [
  { hreflang: "es", href: absolute("/es/aviso_privacidad.html") },
  { hreflang: "en", href: absolute("/en/privacy-policy.html") },
  { hreflang: "x-default", href: absolute("/es/aviso_privacidad.html") },
];

const shared = {
  switchEs: "/es/",
  switchEn: "/en/",
};

function landingPage(locale) {
  const t = translator(locale);
  return {
    out: `${locale}/index.html`,
    template: "landing.ejs",
    locale,
    locals: {
      ...shared,
      title: t("meta.title"),
      description: t("meta.description"),
      canonical: absolute(`/${locale}/`),
      alternates: landingAlternates,
      noindex: false,
      ogLocale: ogLocale(locale),
      entry: "landing",
      homeHref: `/${locale}/`,
      privacyHref: privacyPath(locale),
    },
  };
}

function privacyPage(locale, out, canonicalPath) {
  const t = translator(locale);
  return {
    out,
    template: "privacy.ejs",
    locale,
    locals: {
      title: t("privacy_page.title"),
      description: t("privacy.description"),
      canonical: absolute(canonicalPath),
      alternates: privacyAlternates,
      noindex: false,
      ogLocale: ogLocale(locale),
      entry: "privacy",
      homeHref: `/${locale}/`,
      switchEs: privacyPath("es"),
      switchEn: privacyPath("en"),
      privacyHref: privacyPath(locale),
    },
  };
}

const pages = [
  landingPage("es"),
  landingPage("en"),
  privacyPage("es", "es/aviso_privacidad.html", privacyPath("es")),
  privacyPage("en", "en/privacy-policy.html", privacyPath("en")),
  privacyPage("es", "aviso_privacidad.html", privacyPath("es")),
  {
    out: "index.html",
    template: "redirect.ejs",
    locale: config.defaultLocale,
    locals: {},
  },
  {
    out: "404.html",
    template: "404.ejs",
    locale: config.defaultLocale,
    locals: {
      ...shared,
      title: `${translator(config.defaultLocale)("not_found.title")} · Fake GPS`,
      description: translator(config.defaultLocale)("not_found.text"),
      canonical: null,
      alternates: [],
      noindex: true,
      ogLocale: null,
      entry: "privacy",
      homeHref: `/${config.defaultLocale}/`,
      privacyHref: privacyPath(config.defaultLocale),
    },
  },
];

const generated = [resolve(root, "index.html"), resolve(root, "404.html"), resolve(root, "aviso_privacidad.html")];
for (const target of generated) {
  await rm(target, { force: true });
}
for (const locale of locales) {
  await rm(resolve(root, locale), { recursive: true, force: true });
}

for (const page of pages) {
  const templatePath = resolve(templatesDir, page.template);
  const source = await readFile(templatePath, "utf8");
  const html = ejs.render(
    source,
    {
      siteUrl: config.siteUrl,
      playStoreUrl: config.playStoreUrl,
      locale: page.locale,
      t: translator(page.locale),
      ...page.locals,
    },
    { filename: templatePath },
  );

  const outPath = resolve(root, page.out);
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, html, "utf8");
  console.log(`  ${page.out.padEnd(30)} ${(Buffer.byteLength(html) / 1024).toFixed(1)} kB`);
}

const sitemapEntries = [
  { path: "/es/", alternates: landingAlternates },
  { path: "/en/", alternates: landingAlternates },
  { path: privacyPath("es"), alternates: privacyAlternates },
  { path: privacyPath("en"), alternates: privacyAlternates },
];

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">
${sitemapEntries
  .map(
    (entry) => `  <url>
    <loc>${absolute(entry.path)}</loc>
${entry.alternates
  .map((alt) => `    <xhtml:link rel="alternate" hreflang="${alt.hreflang}" href="${alt.href}" />`)
  .join("\n")}
  </url>`,
  )
  .join("\n")}
</urlset>
`;

const robots = `User-agent: *
Allow: /

Sitemap: ${absolute("/sitemap.xml")}
`;

await mkdir(resolve(root, "public"), { recursive: true });
await writeFile(resolve(root, "public/sitemap.xml"), sitemap, "utf8");
await writeFile(resolve(root, "public/robots.txt"), robots, "utf8");
console.log("  public/sitemap.xml\n  public/robots.txt");

if (missing.size > 0) {
  throw new Error(`Traducciones ausentes:\n  ${[...missing].sort().join("\n  ")}`);
}
