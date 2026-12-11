/**
 * Regenerates every app icon from the two brand SVGs in assets/brand/.
 *
 *   node scripts/generate-icons.mjs
 *
 * Sizes follow Expo + Android adaptive-icon rules:
 *   icon.png                  1024×1024  full-bleed store icon
 *   android-icon-background   512×512    adaptive background layer
 *   android-icon-foreground   512×512    adaptive foreground (mark inside the 66% safe zone)
 *   android-icon-monochrome   432×432    themed-icon silhouette, white on transparent
 *   splash-icon.png           1024×1024  transparent mark for expo-splash-screen
 *   notification-icon.png     96×96      white on transparent, Android tints it
 *   favicon.png               64×64      web favicon
 */
import { readFileSync } from 'node:fs';
import sharp from 'sharp';

const mark = readFileSync('assets/brand/mark.svg');
const tile = readFileSync('assets/brand/tile.svg');

const render = (svg, size) =>
  sharp(svg, { density: 1200 })
    .resize(size, size, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

const markPng = (size) => render(mark, size);

/** Full-bleed gradient tile with the mark centred. */
async function appIcon(size, markRatio) {
  const inner = Math.round(size * markRatio);
  return sharp(await render(tile, size))
    .composite([{ input: await markPng(inner), gravity: 'centre' }])
    .png({ compressionLevel: 9 })
    .toFile('assets/icon.png');
}

await appIcon(1024, 0.46);

await sharp(await render(tile, 1024)).png().toFile('assets/android-icon-background.png');
// Adaptive foreground: mark kept inside the centre 66% safe zone of a 1024 canvas.
await sharp(await markPng(560))
  .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile('assets/android-icon-foreground.png');
await sharp(await markPng(260))
  .resize(432, 432, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile('assets/android-icon-monochrome.png');
await sharp(await markPng(720))
  .resize(1024, 1024, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png()
  .toFile('assets/splash-icon.png');
await sharp(await markPng(96)).png().toFile('assets/notification-icon.png');
await sharp(await render(tile, 64))
  .composite([{ input: await markPng(Math.round(64 * 0.5)), gravity: 'centre' }])
  .png()
  .toFile('assets/favicon.png');

const report = [
  ['icon.png', 1024],
  ['android-icon-background.png', 1024],
  ['android-icon-foreground.png', 1024],
  ['android-icon-monochrome.png', 432],
  ['splash-icon.png', 1024],
  ['notification-icon.png', 96],
  ['favicon.png', 64],
];
for (const [file, size] of report) {
  const meta = await sharp(`assets/${file}`).metadata();
  console.log(`${file.padEnd(28)} ${meta.width}×${meta.height}${meta.width === size ? '' : '  (unexpected size)'}`);
}
