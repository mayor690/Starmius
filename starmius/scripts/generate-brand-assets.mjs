/**
 * Draws the Starmius share image and browser icons with the same renderer Next.js uses for social images.
 * Run it again after changing the design:   node scripts/generate-brand-assets.mjs
 * It needs internet access once, to fetch the two brand fonts (Cormorant Garamond and Jost) from Google Fonts.
 */
import { createRequire } from "node:module";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import React from "react";

const require = createRequire(import.meta.url);
const { ImageResponse } = require("next/og");
const h = React.createElement;

const ROOT = path.resolve(import.meta.dirname, "..");
const GOLD = "#ecd3a8";
const GOLD_MID = "#d8b98c";
const GOLD_DEEP = "#c9a574";

async function font(family, weight) {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?family=${family.replace(/ /g, "+")}:wght@${weight}`, { headers: { "User-Agent": "curl/7.0" } })).text();
  const url = /src: url\((https:[^)]+)\)/.exec(css)?.[1];
  if (!url) throw new Error(`Could not find the ${family} ${weight} font file`);
  return { name: family, data: await (await fetch(url)).arrayBuffer(), weight, style: "normal" };
}

const fonts = await Promise.all([font("Cormorant Garamond", 600), font("Jost", 400), font("Jost", 500)]);

const sparkle = (size, fill) =>
  h("svg", { width: size, height: size, viewBox: "0 0 24 24" }, h("path", { d: "M12 1c.8 6.200 4.800 10.200 11 11-6.200.8-10.200 4.800-11 11-.8-6.200-4.800-10.200-11-11C7.200 11.200 11.200 7.200 12 1z", fill }));
const diamond = (size, fill) => h("svg", { width: size, height: size, viewBox: "0 0 10 10" }, h("path", { d: "M5 0 10 5 5 10 0 5z", fill }));

async function render(element, width, height) {
  const res = new ImageResponse(element, { width, height, fonts });
  return Buffer.from(await res.arrayBuffer());
}

// ---- Share card (Facebook, WhatsApp, X, LinkedIn, Telegram, iMessage, Google) ----------------------------------

const abs = (extra) => ({ position: "absolute", display: "flex", ...extra });
const line = (w) => h("div", { style: { display: "flex", width: w, height: 1, backgroundImage: `linear-gradient(90deg, rgba(201,165,116,0), ${GOLD_DEEP})` } });
const lineR = (w) => h("div", { style: { display: "flex", width: w, height: 1, backgroundImage: `linear-gradient(90deg, ${GOLD_DEEP}, rgba(201,165,116,0))` } });

const card = h("div", { style: { width: 1200, height: 630, display: "flex", position: "relative", background: "#0d0c0b", fontFamily: "Jost" } },
  h("div", { style: abs({ left: 0, top: 0, width: 1200, height: 630, backgroundImage: "radial-gradient(circle at 82% 8%, rgba(216,185,140,0.26), rgba(13,12,11,0) 46%)" }) }),
  h("div", { style: abs({ left: 0, top: 0, width: 1200, height: 630, backgroundImage: "radial-gradient(circle at 10% 100%, rgba(138,107,64,0.30), rgba(13,12,11,0) 48%)" }) }),
  h("div", { style: abs({ left: 28, top: 28, right: 28, bottom: 28, border: "1px solid rgba(201,165,116,0.6)" }) }),
  h("div", { style: abs({ left: 42, top: 42, right: 42, bottom: 42, border: "1px solid rgba(201,165,116,0.24)" }) }),
  h("div", { style: abs({ left: 21, top: 21 }) }, diamond(14, GOLD_DEEP)),
  h("div", { style: abs({ right: 21, top: 21 }) }, diamond(14, GOLD_DEEP)),
  h("div", { style: abs({ left: 21, bottom: 21 }) }, diamond(14, GOLD_DEEP)),
  h("div", { style: abs({ right: 21, bottom: 21 }) }, diamond(14, GOLD_DEEP)),
  h("div", { style: { display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", width: 1200, height: 630 } },
    h("div", { style: { display: "flex", fontSize: 22, fontWeight: 500, letterSpacing: 11, paddingLeft: 11, color: GOLD_MID } }, "BEAUTY & ENHANCEMENT PRODUCTS"),
    h("div", { style: { display: "flex", marginTop: 26, fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: 164, lineHeight: 1, letterSpacing: 32, paddingLeft: 32, color: GOLD, textShadow: "0 8px 40px rgba(216,185,140,0.35)" } }, "STARMIUS"),
    h("div", { style: { display: "flex", alignItems: "center", gap: 22, marginTop: 30 } }, line(220), sparkle(30, GOLD_MID), lineR(220)),
    h("div", { style: { display: "flex", marginTop: 30, fontSize: 36, fontWeight: 400, letterSpacing: 24, paddingLeft: 24, color: GOLD_DEEP } }, "SKINCARE"),
    h("div", { style: { display: "flex", marginTop: 54, fontSize: 22, fontWeight: 400, letterSpacing: 3, color: "rgba(239,230,216,0.72)" } }, "Face creams   \u00b7   Body creams   \u00b7   Enhancements   \u00b7   Enlargements"),
  ),
);

// ---- Browser and app icons -------------------------------------------------------------------------------------

/** A gold S on charcoal. `pad` keeps the mark inside the safe area for round and masked app icons. */
const mark = (size, { ring = true, scale = 0.64 } = {}) =>
  h("div", { style: { width: size, height: size, display: "flex", alignItems: "center", justifyContent: "center", position: "relative", background: "#0d0c0b", backgroundImage: "radial-gradient(circle at 70% 18%, rgba(216,185,140,0.34), rgba(13,12,11,0) 62%)" } },
    ring ? h("div", { style: abs({ left: size * 0.12, top: size * 0.12, width: size * 0.76, height: size * 0.76, borderRadius: size, border: `${Math.max(1, size * 0.011)}px solid rgba(216,185,140,0.55)` }) }) : null,
    h("div", { style: { display: "flex", fontFamily: "Cormorant Garamond", fontWeight: 600, fontSize: size * scale, lineHeight: 1, color: GOLD, marginTop: -size * 0.02 } }, "S"),
  );

/** Wraps PNG files into a .ico, which every browser understands. */
function ico(entries) {
  const head = Buffer.alloc(6);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(entries.length, 4);
  let offset = 6 + entries.length * 16;
  const dirs = entries.map(({ size, png }) => {
    const d = Buffer.alloc(16);
    d[0] = size >= 256 ? 0 : size; d[1] = size >= 256 ? 0 : size;
    d.writeUInt16LE(1, 4); d.writeUInt16LE(32, 6);
    d.writeUInt32LE(png.length, 8); d.writeUInt32LE(offset, 12);
    offset += png.length;
    return d;
  });
  return Buffer.concat([head, ...dirs, ...entries.map((e) => e.png)]);
}

const out = async (rel, buf) => {
  const file = path.join(ROOT, rel);
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, buf);
  console.log(`${rel}  ${(buf.length / 1024).toFixed(1)} KB`);
};

const shareCard = await render(card, 1200, 630);
await out("src/app/opengraph-image.png", shareCard);
await out("src/app/twitter-image.png", shareCard);
await out("src/app/icon.png", await render(mark(512), 512, 512));
await out("src/app/apple-icon.png", await render(mark(180, { ring: true }), 180, 180));
await out("public/icon-192.png", await render(mark(192), 192, 192));
await out("public/icon-512.png", await render(mark(512), 512, 512));
await out("public/icon-maskable-512.png", await render(mark(512, { ring: false, scale: 0.5 }), 512, 512));
await out("src/app/favicon.ico", ico([
  { size: 48, png: await render(mark(48, { ring: false, scale: 0.78 }), 48, 48) },
  { size: 32, png: await render(mark(32, { ring: false, scale: 0.8 }), 32, 32) },
  { size: 16, png: await render(mark(16, { ring: false, scale: 0.86 }), 16, 16) },
]));
