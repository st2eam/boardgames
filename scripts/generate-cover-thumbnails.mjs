import { createHash } from "node:crypto";
import { mkdir, readFile, readdir, rename, unlink, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const widths = [480, 720];

export async function generateCoverThumbnails(slugs, covers, imageDir, dataDir) {
  const output = join(imageDir, "..", "game-thumbnails");
  await mkdir(output, { recursive: true });
  const existing = new Set(await readdir(output));
  const published = new Set();
  const manifest = {};

  for (const slug of slugs) {
    const extension = covers[slug];
    if (!extension) continue;
    const original = await readFile(join(imageDir, `${slug}.${extension}`));
    const image = sharp(original);
    const metadata = await image.metadata();
    // Keep animated covers in their original format.
    if (metadata.pages > 1) continue;
    const variants = [];
    const sourceWidth = metadata.autoOrient.width;
    for (const width of new Set(widths.map((target) => Math.min(target, sourceWidth)))) {
      const data = await image.clone().autoOrient().resize({ width }).webp({ quality: 80 }).toBuffer();
      if (data.length >= original.length) continue;
      const hash = createHash("sha256").update(data).digest("hex").slice(0, 16);
      const file = `${slug}-${width}-${hash}.webp`;
      if (!existing.has(file)) {
        const destination = join(output, file);
        const temp = `${destination}.${process.pid}.tmp`;
        await writeFile(temp, data);
        await rename(temp, destination);
      }
      published.add(file);
      variants.push({ file, width });
    }
    if (variants.length) manifest[slug] = variants;
  }

  const destination = join(dataDir, "cover-thumbnails.json");
  const temp = `${destination}.${process.pid}.tmp`;
  await writeFile(temp, JSON.stringify(manifest));
  await rename(temp, destination);

  for (const file of existing) {
    if (/-\d+-[a-f0-9]{16}\.webp$/.test(file) && !published.has(file)) {
      await unlink(join(output, file));
    }
  }
  console.log(`Generated ${published.size} catalog thumbnails for ${Object.keys(manifest).length} covers`);
}
