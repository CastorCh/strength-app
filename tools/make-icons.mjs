import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const outDir = 'C:/standfast/source/repos/strength-app/public/icons';
const publicDir = 'C:/standfast/source/repos/strength-app/public';
mkdirSync(outDir, { recursive: true });

// 512x512 canvas. Maskable safe zone is a centered circle of radius ~205,
// so the barbell stays well inside it. Lime green on solid black.
const LIME = '#32CD32';
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#000000"/>
  <g fill="${LIME}">
    <!-- bar with sleeve ends -->
    <rect x="84" y="244" width="344" height="24" rx="12"/>
    <!-- outer plates -->
    <rect x="112" y="192" width="28" height="128" rx="13"/>
    <rect x="372" y="192" width="28" height="128" rx="13"/>
    <!-- inner plates -->
    <rect x="150" y="164" width="34" height="184" rx="16"/>
    <rect x="328" y="164" width="34" height="184" rx="16"/>
  </g>
</svg>`;

const sizes = [72, 96, 128, 144, 152, 192, 384, 512];
const src = Buffer.from(svg);

for (const size of sizes) {
  await sharp(src, { density: 72 * (size / 512) * 8 })
    .resize(size, size)
    .png()
    .toFile(join(outDir, `icon-${size}x${size}.png`));
  console.log(`icon-${size}x${size}.png`);
}

await sharp(src).resize(64, 64).png().toFile(join(publicDir, 'favicon.png'));
console.log('favicon.png');

// sanity: corner should be black, a point on the bar should be lime
const { data, info } = await sharp(join(outDir, 'icon-512x512.png')).raw().toBuffer({ resolveWithObject: true });
const px = (x, y) => {
  const i = (y * info.width + x) * info.channels;
  return [data[i], data[i + 1], data[i + 2]];
};
console.log('corner(4,4):', px(4, 4), 'bar(256,256):', px(256, 256), 'plate(165,256):', px(165, 256));
