import { readFile, stat } from "node:fs/promises";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const dist = resolve(root, "dist");

const required = [
  "index.html",
  "404.html",
  "aviso_privacidad.html",
  "es/index.html",
  "en/index.html",
  "es/aviso_privacidad.html",
  "en/privacy-policy.html",
  "app-ads.txt",
  "sellers.json",
  ".well-known/assetlinks.json",
  "robots.txt",
  "sitemap.xml",
  "images/favicon.png",
  "images/googleplay-button.png",
  "images/Screenshot_1.webp",
];

const failures = [];

for (const file of required) {
  try {
    const info = await stat(resolve(dist, file));
    if (!info.isFile() || info.size === 0) failures.push(`${file} (vacío o no es archivo)`);
  } catch {
    failures.push(`${file} (no existe)`);
  }
}

const htmlChecks = [
  { file: "es/index.html", lang: "es", mustInclude: ["/es/", "hreflang=\"en\""] },
  { file: "en/index.html", lang: "en", mustInclude: ["/en/", "hreflang=\"es\""] },
  { file: "es/aviso_privacidad.html", lang: "es", mustInclude: ["/es/aviso_privacidad.html"] },
  { file: "en/privacy-policy.html", lang: "en", mustInclude: ["/en/privacy-policy.html"] },
  { file: "aviso_privacidad.html", lang: "es", mustInclude: ["/es/aviso_privacidad.html"] },
  { file: "404.html", lang: "es", mustInclude: ["noindex"] },
];

for (const check of htmlChecks) {
  try {
    const html = await readFile(resolve(dist, check.file), "utf8");
    if (!html.includes(`<html lang="${check.lang}"`)) {
      failures.push(`${check.file} no declara <html lang="${check.lang}">`);
    }
    for (const needle of check.mustInclude) {
      if (!html.includes(needle)) failures.push(`${check.file} no contiene "${needle}"`);
    }
    if (/gtranslate/i.test(html)) failures.push(`${check.file} todavía referencia GTranslate`);
  } catch {
    // ya reportado arriba
  }
}

try {
  const ads = await readFile(resolve(dist, "app-ads.txt"), "utf8");
  const lines = ads.split("\n").filter((line) => line.trim().length > 0);
  if (lines.length < 500) {
    failures.push(`app-ads.txt parece desactualizado (${lines.length} líneas, se esperaban 503)`);
  }
} catch {
  // ya reportado arriba
}

if (failures.length > 0) {
  console.error("\nBuild inválido:\n");
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}

console.log("\nBuild verificado: rutas, idiomas y archivos críticos en su lugar.");
