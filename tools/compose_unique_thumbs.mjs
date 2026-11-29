// Turns the renders from render_unique_thumbs.py into the web images.
//   node tools/compose_unique_thumbs.mjs <render-dir>
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const src = path.resolve(process.argv[2] ?? ".");

for (const name of ["profiles", "hinge", "coating", "shades"]) {
  await sharp(path.join(src, `${name}.png`))
    .removeAlpha()
    .resize(480, 480)
    .webp({ quality: 92, effort: 6, smartSubsample: true })
    .toFile(path.join(root, `src/assets/home/unique-${name}.webp`));
}
console.log("wrote src/assets/home/unique-*.webp");
