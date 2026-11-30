// Gera o ícone "moeda rosa com K" (desenho original do projeto), em SVG.
//   node scripts/arte/moeda-k.mjs public/assets/moeda-k.svg --animado   (brilhos animados, usado no site)
//   node scripts/arte/moeda-k.mjs saida.svg                           (estático, base do moeda-k.png)
//
// Uma moeda de frente, centralizada: espessura serrilhada à direita, aro chanfrado, campo rebaixado com
// anel de pontinhos e o K dourado em relevo. Na versão animada, brilhos acendem um de cada vez em volta
// e por cima da moeda, e um reflexo de luz passa pela face.
import fs from "node:fs";

const OUTLINE = "#43092a";
const f = (n) => +n.toFixed(2);

const defs = `
  <linearGradient id="edge" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#b5135f"/>
    <stop offset="1" stop-color="#5e0a34"/>
  </linearGradient>
  <linearGradient id="rim" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#ffd0e6"/>
    <stop offset=".25" stop-color="#ff6fb1"/>
    <stop offset=".55" stop-color="#db1a78"/>
    <stop offset=".8" stop-color="#9c0f55"/>
    <stop offset="1" stop-color="#6b0b3c"/>
  </linearGradient>
  <radialGradient id="face" cx=".36" cy=".3" r=".85">
    <stop offset="0" stop-color="#ffb3d7"/>
    <stop offset=".5" stop-color="#ee3a8c"/>
    <stop offset="1" stop-color="#b5135f"/>
  </radialGradient>
  <linearGradient id="recess" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#5e0a34" stop-opacity=".85"/>
    <stop offset=".5" stop-color="#c0156a" stop-opacity=".2"/>
    <stop offset="1" stop-color="#ffd0e6" stop-opacity=".8"/>
  </linearGradient>
  <linearGradient id="gold" x1="0" x2="0" y1="0" y2="1">
    <stop offset="0" stop-color="#fff6c2"/>
    <stop offset=".35" stop-color="#ffd54a"/>
    <stop offset=".7" stop-color="#f0a81c"/>
    <stop offset="1" stop-color="#c77700"/>
  </linearGradient>
  <radialGradient id="ground" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#1a0010" stop-opacity=".55"/>
    <stop offset="1" stop-color="#1a0010" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="glow" cx=".5" cy=".5" r=".5">
    <stop offset="0" stop-color="#fff" stop-opacity=".95"/>
    <stop offset=".35" stop-color="#ffd6e9" stop-opacity=".55"/>
    <stop offset="1" stop-color="#ff6fb1" stop-opacity="0"/>
  </radialGradient>`;

/* ------------------------------- moeda ------------------------------- */

// A moeda é desenhada com raio R em volta de (0, 0) e depois ampliada e centralizada no ícone.
const R = 27.5;
const EDGE = { dx: 4.5, dy: 1.5 }; // quanto a espessura aparece (para a direita e para baixo)
const CANVAS = 128;
// Centro do conjunto (face + espessura + contorno) fica no meio do ícone, um pouco acima para caber a sombra.
const SCALE = 1.66;
const CENTER = { x: CANVAS / 2 - (EDGE.dx / 2) * SCALE, y: CANVAS / 2 - 2 - (EDGE.dy / 2) * SCALE };

function beads(r, n, size) {
  let out = "";
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    out += `<circle cx="${f(r * Math.cos(a))}" cy="${f(r * Math.sin(a))}" r="${size}"/>`;
  }
  return `<g fill="#ffd6e9" opacity=".75">${out}</g>`;
}

function coin(animated) {
  const k = 1.12; // escala do K (caixa de 20 x 24)
  const K = "M0,0 H6.4 V8.6 L12.6,0 H20 L11.6,11.4 L20.4,24 H13 L6.4,14.2 V24 H0 Z";
  const at = (dx, dy) => `translate(${f(-10 * k + dx)},${f(-12 * k + dy)}) scale(${k})`;
  const glint = animated
    ? `
    <g clip-path="url(#coinFace)">
      <g transform="rotate(24)">
        <g class="glint">
          <rect x="-11" y="${f(-R - 6)}" width="14" height="${f(2 * R + 12)}" fill="#fff" opacity=".3"/>
          <rect x="-6" y="${f(-R - 6)}" width="5" height="${f(2 * R + 12)}" fill="#fff" opacity=".75"/>
        </g>
      </g>
    </g>`
    : "";
  return `
  <g transform="translate(${f(CENTER.x)},${f(CENTER.y)}) scale(${SCALE})">
    <ellipse cx="${f(EDGE.dx)}" cy="${f(R + 2.5)}" rx="${f(R * 0.95)}" ry="3.6" fill="url(#ground)"/>
    <circle cx="${EDGE.dx}" cy="${EDGE.dy}" r="${R}" fill="url(#edge)" stroke="${OUTLINE}" stroke-width="3"/>
    <circle cx="${EDGE.dx}" cy="${EDGE.dy}" r="${f(R - 1.6)}" fill="none" stroke="${OUTLINE}" stroke-opacity=".35" stroke-width="3.2" stroke-dasharray=".8 1.6"/>
    <circle r="${R}" fill="url(#rim)" stroke="${OUTLINE}" stroke-width="3"/>
    <circle r="${f(R - 1.6)}" fill="none" stroke="#fff" stroke-opacity=".25" stroke-width="1"/>
    <circle r="${f(R - 5)}" fill="url(#face)"/>
    <circle r="${f(R - 5.6)}" fill="none" stroke="url(#recess)" stroke-width="1.8"/>
    ${beads(R - 7.6, 30, 0.6)}
    <path transform="${at(1.2, 1.5)}" d="${K}" fill="#4a0b2c" opacity=".55"/>
    <path transform="${at(0, 0)}" d="${K}" fill="url(#gold)" stroke="#5a3200" stroke-width="2.6" stroke-linejoin="round" paint-order="stroke"/>
    <path transform="${at(0, 0)}" d="M1.4,1.4 H5 V9.5 M13.2,1.4 H17.4" fill="none" stroke="#fffbe0" stroke-opacity=".9" stroke-width="1.2" stroke-linecap="round"/>
    <path transform="${at(0, 0)}" d="M5.2,22.6 V15.2 M18,22.6 L12.8,15.4" fill="none" stroke="#9a5a00" stroke-opacity=".55" stroke-width="1" stroke-linecap="round"/>
    <ellipse cx="${f(-R * 0.6)}" cy="${f(-R * 0.56)}" rx="3.4" ry="1.4" transform="rotate(-42 ${f(-R * 0.6)} ${f(-R * 0.56)})" fill="#fff" opacity=".75"/>
    <circle cx="${f(-R * 0.38)}" cy="${f(-R * 0.76)}" r=".9" fill="#fff" opacity=".7"/>
    ${glint}
  </g>`;
}

/** Brilho em estrela de 4 pontas, com halo. Animado: acende e apaga (classe "tw") com o atraso dado. */
function sparkle(x, y, s, { delay = null, base = false } = {}) {
  const star = `M${f(x)},${f(y - s)} Q${f(x + s * 0.16)},${f(y - s * 0.16)} ${f(x + s)},${f(y)} Q${f(x + s * 0.16)},${f(y + s * 0.16)} ${f(x)},${f(y + s)} Q${f(x - s * 0.16)},${f(y + s * 0.16)} ${f(x - s)},${f(y)} Q${f(x - s * 0.16)},${f(y - s * 0.16)} ${f(x)},${f(y - s)} Z`;
  const attrs = delay === null ? "" : ` class="tw${base ? " base" : ""}" style="animation-delay:${delay}s"`;
  return `
  <g${attrs}>
    <circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 1.15)}" fill="url(#glow)"/>
    <path d="${star}" fill="#fff" stroke="#ff8cc2" stroke-width="${f(Math.max(0.8, s * 0.09))}" stroke-linejoin="round"/>
  </g>`;
}

/* ------------------------------ montagem ------------------------------ */

// Ciclo de 3,2 s: os brilhos acendem um de cada vez, em volta e por cima da moeda.
const CYCLE = 3.2;
const STYLE = `
  <style>
    .tw { transform-box: fill-box; transform-origin: center; opacity: 0; animation: tw ${CYCLE}s ease-in-out infinite both; }
    @keyframes tw {
      0% { opacity: 0; transform: scale(.1) rotate(0deg); }
      8% { opacity: 1; transform: scale(1.2) rotate(30deg); }
      14% { opacity: 1; transform: scale(.9) rotate(45deg); }
      19% { opacity: 1; transform: scale(1.05) rotate(55deg); }
      26%, 100% { opacity: 0; transform: scale(.1) rotate(80deg); }
    }
    .glint { animation: glint ${CYCLE}s ease-in-out infinite; transform: translateX(-60px); }
    @keyframes glint {
      0%, 52% { transform: translateX(-60px); }
      78%, 100% { transform: translateX(60px); }
    }
    @media (prefers-reduced-motion: reduce) {
      .tw, .glint { animation: none; }
      .tw.base { opacity: 1; transform: none; }
    }
  </style>`;

const animated = process.argv.includes("--animado");

const sparkles = animated
  ? [
      sparkle(99, 22, 12, { delay: 0, base: true }), // em cima, à direita (fora do aro)
      sparkle(30, 34, 7.5, { delay: 0.4 }), // aro, em cima à esquerda
      sparkle(86, 46, 7, { delay: 0.8 }), // face, perto do K
      sparkle(110, 74, 7.5, { delay: 1.2 }), // aro, à direita
      sparkle(40, 92, 7, { delay: 1.6 }), // face, embaixo à esquerda
      sparkle(16, 66, 6.5, { delay: 2.0, base: true }), // fora, à esquerda
      sparkle(88, 102, 7.5, { delay: 2.4 }), // aro, embaixo à direita
      sparkle(62, 16, 6, { delay: 2.8, base: true }), // fora, em cima
    ].join("")
  : [sparkle(99, 22, 11), sparkle(16, 66, 5), sparkle(110, 96, 4.5)].join("");

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${CANVAS} ${CANVAS}" width="${CANVAS}" height="${CANVAS}">
  <title>Moeda rosa com K</title>
  <defs>${defs}
    <clipPath id="coinFace"><circle r="${f(R - 5)}"/></clipPath>
  </defs>${animated ? STYLE : ""}
  ${coin(animated)}
  ${sparkles}
</svg>
`;

const out = process.argv.find((a, i) => i >= 2 && !a.startsWith("--"));
fs.writeFileSync(out, svg);
console.log("ok", out, svg.length, "bytes", animated ? "(animado)" : "(estático)");
