// ────────────────────────────────────────────────────────────
// scripts/gen-icons.mjs
// Gera ícones PWA (192/512) e favicons (16/32/180) renderizando
// o "Giro Ring" do logo Bigu em SVG → PNG via sharp.
// ────────────────────────────────────────────────────────────

import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const publicDir = path.join(root, "public");

await mkdir(publicDir, { recursive: true });

function svg({ size, rounded }) {
  // O viewBox interno é 40x40 (igual ao componente Logo).
  // Escalamos pra `size`.
  const radius = rounded ? size * 0.22 : 0; // iOS arredonda sozinho com maskable
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
  <defs>
    <linearGradient id="ring" x1="0" y1="0" x2="${size}" y2="${size}" gradientUnits="userSpaceOnUse">
      <stop offset="0%" stop-color="#00E0C7"/>
      <stop offset="100%" stop-color="#7C5CFF"/>
    </linearGradient>
  </defs>
  <rect x="0" y="0" width="${size}" height="${size}" rx="${radius}" ry="${radius}" fill="#0B1020"/>
  <g transform="translate(${size / 2}, ${size / 2}) scale(${size / 40})">
    <g transform="translate(-20, -20)">
      <circle cx="20" cy="20" r="14"
        stroke="url(#ring)" stroke-width="3.5" fill="none"
        stroke-linecap="round" stroke-dasharray="70 20"
        transform="rotate(-25 20 20)"/>
      <path d="M30.2 11.5 L34 8 L34 14 Z" fill="#00E0C7"/>
      <circle cx="20" cy="20" r="3.5" fill="#FF2D78"/>
    </g>
  </g>
</svg>`;
}

const outputs = [
  { name: "icon-192.png", size: 192, rounded: true },
  { name: "icon-512.png", size: 512, rounded: true },
  { name: "apple-touch-icon.png", size: 180, rounded: true },
  { name: "favicon-32.png", size: 32, rounded: false },
  { name: "favicon-16.png", size: 16, rounded: false },
];

for (const o of outputs) {
  const buf = Buffer.from(svg({ size: o.size, rounded: o.rounded }));
  const out = path.join(publicDir, o.name);
  await sharp(buf, { density: 384 }).png({ compressionLevel: 9 }).toFile(out);
  console.log(`✓ ${o.name} (${o.size}x${o.size})`);
}

// favicon.ico (sharp não exporta .ico nativamente; salvamos como PNG renomeado
// funciona em browsers modernos. Para .ico verdadeiro, usaria pngjs+png2ico.)
console.log("\n✅ Ícones gerados em /public");
