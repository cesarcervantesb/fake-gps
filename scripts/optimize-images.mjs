import { readdir, stat } from "node:fs/promises";
import { resolve, dirname, basename, extname } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const imagesDir = resolve(root, "public/images");

const files = (await readdir(imagesDir)).filter((file) => /^Screenshot_\d+\.png$/.test(file));

for (const file of files) {
  const source = resolve(imagesDir, file);
  const target = resolve(imagesDir, `${basename(file, extname(file))}.webp`);

  await sharp(source).resize({ width: 900, withoutEnlargement: true }).webp({ quality: 80, effort: 5 }).toFile(target);

  const [before, after] = await Promise.all([stat(source), stat(target)]);
  console.log(`${file}  ${(before.size / 1024).toFixed(0)} kB -> ${basename(target)}  ${(after.size / 1024).toFixed(0)} kB`);
}
