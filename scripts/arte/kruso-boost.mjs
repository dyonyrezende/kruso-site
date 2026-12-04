// Gera o ícone "Kruso Points Boost" (desenho original do projeto), em SVG: a moeda rosa com K (a mesma de
// moeda-k.mjs) com um raio dourado na frente e o selo "2x", que é o que o boost faz (Kruso Points em dobro).
//   node scripts/arte/kruso-boost.mjs public/assets/kruso-boost.svg
import fs from "node:fs";

const OUTLINE = "#43092a";
const f = (n) => +n.toFixed(2);

const defs = `
  <linearGradient id="edge" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#b5135f"/><stop offset="1" stop-color="#5e0a34"/>
  </linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffd0e6"/><stop offset=".25" stop-color="#ff6fb1"/><stop offset=".55" stop-color="#db1a78"/>
    <stop offset=".8" stop-color="#9c0f55"/><stop offset="1" stop-color="#6b0b3c"/>
  </linearGradient>
  <radialGradient id="face" cx=".36" cy=".3" r=".85">
    <stop offset="0" stop-color="#ffb3d7"/><stop offset=".5" stop-color="#ee3a8c"/><stop offset="1" stop-color="#b5135f"/>
  </radialGradient>
  <linearGradient id="gold" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#fff6c2"/><stop offset=".35" stop-color="#ffd54a"/><stop offset=".7" stop-color="#f0a81c"/><stop offset="1" stop-color="#c77700"/>
  </linearGradient>
  <linearGradient id="bolt" x1="0" y1="0" x2=".6" y2="1">
    <stop offset="0" stop-color="#fffbe0"/><stop offset=".3" stop-color="#ffe066"/><stop offset=".7" stop-color="#ffb51c"/><stop offset="1" stop-color="#e07b00"/>
  </linearGradient>
  <radialGradient id="ground" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#1a0010" stop-opacity=".55"/><stop offset="1" stop-color="#1a0010" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".35" stop-color="#ffe9a8" stop-opacity=".6"/><stop offset="1" stop-color="#ffb51c" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="aura" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#ffd54a" stop-opacity=".45"/><stop offset="1" stop-color="#ffd54a" stop-opacity="0"/>
  </radialGradient>`;

/* ------------------------------- moeda (igual à de moeda-k.mjs) ------------------------------- */

const R = 27.5;
const EDGE = { dx: 4.5, dy: 1.5 };
const SCALE = 1.4;
const CENTER = { x: 54, y: 70 };

function beads(r, n, size) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out += `<circle cx="${f(r * Math.cos(a))}" cy="${f(r * Math.sin(a))}" r="${size}"/>`;
  }
  return `<g fill="#ffd6e9" opacity=".75">${out}</g>`;
}

function coin() {
  const k = 1.12;
  const K = "M0,0 H6.4 V8.6 L12.6,0 H20 L11.6,11.4 L20.4,24 H13 L6.4,14.2 V24 H0 Z";
  const at = (dx, dy) => `translate(${f(-10 * k + dx)},${f(-12 * k + dy)}) scale(${k})`;
  return `
  <g transform="translate(${CENTER.x},${CENTER.y}) scale(${SCALE})">
    <ellipse cx="${EDGE.dx}" cy="${f(R + 2.5)}" rx="${f(R * 0.95)}" ry="3.6" fill="url(#ground)"/>
    <circle cx="${EDGE.dx}" cy="${EDGE.dy}" r="${R}" fill="url(#edge)" stroke="${OUTLINE}" stroke-width="3"/>
    <circle cx="${EDGE.dx}" cy="${EDGE.dy}" r="${f(R - 1.6)}" fill="none" stroke="${OUTLINE}" stroke-opacity=".35" stroke-width="3.2" stroke-dasharray=".8 1.6"/>
    <circle r="${R}" fill="url(#rim)" stroke="${OUTLINE}" stroke-width="3"/>
    <circle r="${f(R - 1.6)}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
    <circle r="${f(R - 5)}" fill="url(#face)"/>
    ${beads(R - 7.6, 30, 0.6)}
    <path transform="${at(1.2, 1.5)}" d="${K}" fill="#4a0b2c" opacity=".55"/>
    <path transform="${at(0, 0)}" d="${K}" fill="url(#gold)" stroke="#5a3200" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>
    <path transform="${at(0, 0)}" d="M1.4,1.4 H5 V9.5 M13.2,1.4 H17.4" fill="none" stroke="#fffbe0" stroke-opacity=".9" stroke-width="1.2" stroke-linecap="round"/>
    <ellipse cx="${f(-R * 0.6)}" cy="${f(-R * 0.56)}" rx="3.4" ry="1.4" transform="rotate(-42 ${f(-R * 0.6)} ${f(-R * 0.56)})" fill="#fff" opacity=".75"/>
  </g>`;
}

/* ------------------------------- raio, selo 2x e brilhos ------------------------------- */

const BOLT = "M99,24 L77,66 H92 L74,114 L118,56 H102 L116,24 Z";

function bolt() {
  return `
  <circle cx="96" cy="68" r="34" fill="url(#aura)"/>
  <path d="${BOLT}" transform="translate(2.2,2.6)" fill="#43092a" opacity=".45"/>
  <path d="${BOLT}" fill="url(#bolt)" stroke="#5a2a00" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke"/>
  <path d="M101.5,27.5 L84,61.5" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="2" stroke-linecap="round"/>
  <path d="M93,70 L84,92" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="1.6" stroke-linecap="round"/>`;
}

function badge() {
  // Selo "2x" desenhado com traços (sem fonte), para aparecer igual em qualquer lugar.
  const glyphs = "M14.5,14.8 C14.5,10.6 23.6,10.6 23.6,15.2 C23.6,19.2 14.6,21.6 14.6,26.2 H24.2 M29.2,15.2 L38.6,26.2 M38.6,15.2 L29.2,26.2";
  return `
  <g transform="rotate(-8 27 20)">
    <rect x="6.5" y="7.5" width="42" height="26" rx="13" fill="#43092a"/>
    <rect x="5" y="6" width="42" height="26" rx="13" fill="#db1a78" stroke="${OUTLINE}" stroke-width="3"/>
    <path d="M12,11 H28" stroke="#ff8cc2" stroke-width="2" stroke-linecap="round" opacity=".9"/>
    <path d="${glyphs}" fill="none" stroke="#43092a" stroke-width="6.4" stroke-linecap="round" stroke-linejoin="round" transform="translate(.6,.8)"/>
    <path d="${glyphs}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
  </g>`;
}

function streaks() {
  return `<g stroke="#ffd6e9" stroke-linecap="round" fill="none">
    <path d="M4,60 H14" stroke-width="3" opacity=".8"/>
    <path d="M2,72 H12" stroke-width="3" opacity=".6"/>
    <path d="M6,84 H14" stroke-width="2.6" opacity=".45"/>
  </g>`;
}

function sparkle(x, y, s) {
  const star = `M${f(x)},${f(y - s)} Q${f(x + s * 0.16)},${f(y - s * 0.16)} ${f(x + s)},${f(y)} Q${f(x + s * 0.16)},${f(y + s * 0.16)} ${f(x)},${f(y + s)} Q${f(x - s * 0.16)},${f(y + s * 0.16)} ${f(x - s)},${f(y)} Q${f(x - s * 0.16)},${f(y - s * 0.16)} ${f(x)},${f(y - s)} Z`;
  return `<g><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 1.15)}" fill="url(#glow)"/><path d="${star}" fill="#fff" stroke="#ffc94a" stroke-width="${f(Math.max(0.8, s * 0.09))}" stroke-linejoin="round"/></g>`;
}

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <title>Kruso Points Boost</title>
  <defs>${defs}</defs>
  ${streaks()}
  ${coin()}
  ${bolt()}
  ${badge()}
  ${sparkle(118, 16, 7)}${sparkle(66, 18, 4.5)}${sparkle(116, 108, 5)}
</svg>
`;

const out = process.argv.find((a, i) => i >= 2 && !a.startsWith("--"));
fs.writeFileSync(out, svg);
console.log("ok", out, svg.length, "bytes");
