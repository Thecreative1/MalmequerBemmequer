#!/usr/bin/env node
// Gera os desenhos técnicos (frente) dos modelos maxi em img/contorno/.
// As medidas saem das fotos tratadas (catalogo/25/tratadas/), com a cintura a valer 300.
// Só se desenha o que se vê na foto: frente, cós, debruns, fundo e o motivo da malha.
// Uso: node tools/build-contornos.js   (sem dependências)

const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "img", "contorno");
const INK = "#3f1229";

const MODELS = {
  // Cós de elástico largo com jacquard; malha com textura às riscas.
  "mmq-04": { waist: 150, hip: 158, band: 14, band_style: "elastic", side: 112, total: 260, gusset: 57, seam: 188, motif: "stripes" },
  // Orla dobrada; malha com corações em relevo (pointelle).
  "mmq-08": { waist: 150, hip: 155, band: 11, band_style: "fold", side: 104, total: 236, gusset: 53, seam: 166, motif: "hearts" },
  // Elástico de picô, etiqueta à direita; pequeno estampado floral.
  "mmq-10": { waist: 150, hip: 160, band: 8, band_style: "picot", side: 102, total: 249, gusset: 60, seam: 196, motif: "flowers", label: { x: 82, y: 14 } }
};

const f = (n) => Math.round(n * 10) / 10;

function bezier(p0, p1, p2, p3, t) {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]
  ];
}

// Curva da perna esquerda, da lateral até ao fundo: sai quase na diagonal e desce suave
// (perna pouco cavada, como numa maxi).
function legCurve(m) {
  const p0 = [-m.hip, m.side];
  const p3 = [-m.gusset, m.total];
  const dx = p3[0] - p0[0];
  const dy = p3[1] - p0[1];
  return [p0, [p0[0] + 0.42 * dx, p0[1] + 0.14 * dy], [p3[0] - 0.08 * dx, p3[1] - 0.5 * dy], p3];
}

// Linha paralela à perna, para dentro da peça (debrum e pesponto).
function legOffset(curve, d, mirror) {
  const pts = [];
  for (let i = 0; i <= 40; i += 1) {
    const t = i / 40;
    const a = bezier(...curve, Math.max(0, t - 0.01));
    const b = bezier(...curve, Math.min(1, t + 0.01));
    const p = bezier(...curve, t);
    const tx = b[0] - a[0];
    const ty = b[1] - a[1];
    const len = Math.hypot(tx, ty);
    // normal para o interior (para cima e para o centro)
    const x = p[0] + (ty / len) * d;
    const y = p[1] - (tx / len) * d;
    pts.push([mirror ? -x : x, y]);
  }
  return "M" + pts.map((p) => `${f(p[0])} ${f(p[1])}`).join(" L");
}

function legXAt(curve, y) {
  let best = curve[0];
  for (let i = 0; i <= 200; i += 1) {
    const p = bezier(...curve, i / 200);
    if (Math.abs(p[1] - y) < Math.abs(best[1] - y)) best = p;
  }
  return best[0];
}

// Motivo da malha, em padrão repetido (ficheiro leve), recortado pelo corpo da peça.
function motif(m, clipId) {
  const id = `${clipId}-malha`;
  let tile;
  if (m.motif === "stripes") {
    tile = `<pattern id="${id}" width="20" height="5" patternUnits="userSpaceOnUse"><line x1="0" y1="2.5" x2="20" y2="2.5" stroke="${INK}" stroke-width="0.35" opacity="0.3"/></pattern>`;
  } else if (m.motif === "hearts") {
    // Coração feito de pontos, como os furos da malha pointelle.
    const heart = [[-2.2, 2.4], [-1, 2.8], [1, 2.8], [2.2, 2.4], [0, 1.8], [-2.6, 1.2], [2.6, 1.2], [-1.8, -0.2], [1.8, -0.2], [-0.9, -1.4], [0.9, -1.4], [0, -2.5]];
    const dots = (cx, cy) => heart.map(([dx, dy]) => `<circle cx="${f(cx + dx * 1.3)}" cy="${f(cy - dy * 1.3)}" r="0.55"/>`).join("");
    tile = `<pattern id="${id}" width="26" height="38" patternUnits="userSpaceOnUse"><g fill="${INK}" opacity="0.42">${dots(6.5, 9.5)}${dots(19.5, 28.5)}</g></pattern>`;
  } else {
    // Florzinha de seis pétalas.
    const flower = (cx, cy) => [0, 60, 120, 180, 240, 300].map((a) => {
      const r = (a * Math.PI) / 180;
      return `<circle cx="${f(cx + Math.cos(r) * 1.5)}" cy="${f(cy + Math.sin(r) * 1.5)}" r="0.75"/>`;
    }).join("");
    tile = `<pattern id="${id}" width="11" height="20" patternUnits="userSpaceOnUse"><g fill="${INK}" opacity="0.32">${flower(2.75, 5)}${flower(8.25, 15)}</g></pattern>`;
  }
  const body = `<rect x="${-m.hip - 10}" y="${m.band}" width="${2 * m.hip + 20}" height="${m.total}" fill="url(#${id})" clip-path="url(#${clipId})"/>`;
  return { tile, body };
}

function drawModel(name, m) {
  const clipId = `${name}-corpo`;
  const left = legCurve(m);
  const right = left.map(([x, y]) => [-x, y]);
  const curveTo = (c) => `C${f(c[1][0])} ${f(c[1][1])} ${f(c[2][0])} ${f(c[2][1])} ${f(c[3][0])} ${f(c[3][1])}`;
  const back = (c) => `C${f(c[2][0])} ${f(c[2][1])} ${f(c[1][0])} ${f(c[1][1])} ${f(c[0][0])} ${f(c[0][1])}`;

  const outline = `M${-m.waist} 0 L${-m.hip} ${m.side} ${curveTo(left)} Q0 ${m.total + 4} ${m.gusset} ${m.total} ${back(right)} L${m.waist} 0 Q0 3 ${-m.waist} 0 Z`;

  const waistAt = (y) => m.waist + ((m.hip - m.waist) * y) / m.side;
  const bandB = m.band;
  const band = `M${-m.waist} 0 Q0 3 ${m.waist} 0 L${f(waistAt(bandB))} ${bandB} Q0 ${bandB + 3} ${f(-waistAt(bandB))} ${bandB} Z`;

  const line = `fill="none" stroke="${INK}" vector-effect="non-scaling-stroke"`;
  const parts = [];
  parts.push(`<path d="${outline}" fill="#fff"/>`);
  const malha = motif(m, clipId);
  parts.push(malha.body);

  // Cós
  parts.push(`<path d="${band}" fill="#fff" ${line.replace('fill="none" ', "")} stroke-width="1.1"/>`);
  if (m.band_style === "elastic") {
    const ribs = [];
    for (let x = -m.waist + 4; x < m.waist - 2; x += 3.2) {
      ribs.push(`M${f(x)} ${3.6} L${f(x)} ${bandB - 2.4}`);
    }
    parts.push(`<path d="${ribs.join(" ")}" ${line} stroke-width="0.5" opacity="0.45"/>`);
    parts.push(`<path d="M${-m.waist + 1} 2.4 Q0 5.4 ${m.waist - 1} 2.4" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
    parts.push(`<path d="M${f(-waistAt(bandB)) + 1} ${bandB - 1.6} Q0 ${bandB + 1.4} ${f(waistAt(bandB)) - 1} ${bandB - 1.6}" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
  } else if (m.band_style === "fold") {
    parts.push(`<path d="M${f(-waistAt(bandB)) + 1} ${bandB - 2.4} Q0 ${bandB + 0.6} ${f(waistAt(bandB)) - 1} ${bandB - 2.4}" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
  } else if (m.band_style === "picot") {
    parts.push(`<path d="M${f(-waistAt(bandB)) + 1} ${bandB - 2.4} Q0 ${bandB + 0.6} ${f(waistAt(bandB)) - 1} ${bandB - 2.4}" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
    // Picô: pequenas laçadas na orla de cima do elástico.
    const loops = [];
    const n = 58;
    for (let i = 0; i < n; i += 1) {
      const x0 = -m.waist + (2 * m.waist * i) / n;
      const x1 = -m.waist + (2 * m.waist * (i + 1)) / n;
      const y = 3 * (1 - ((x0 + x1) / 2 / m.waist) ** 2) * 0.5;
      loops.push(`M${f(x0)} ${f(y)} Q${f((x0 + x1) / 2)} ${f(y - 4.2)} ${f(x1)} ${f(y)}`);
    }
    parts.push(`<path d="${loops.join(" ")}" ${line} stroke-width="0.7"/>`);
  }

  // Debrum das pernas: orla do debrum (fina) e pesponto (tracejado).
  for (const mirror of [false, true]) {
    parts.push(`<path d="${legOffset(left, 6.5, mirror)}" ${line} stroke-width="0.8"/>`);
    parts.push(`<path d="${legOffset(left, 3.2, mirror)}" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);
  }

  // Costura do fundo, com pesponto por baixo.
  const sx = legXAt(left, m.seam) + 6.5;
  parts.push(`<path d="M${f(sx)} ${m.seam} Q0 ${m.seam - 4} ${f(-sx)} ${m.seam}" ${line} stroke-width="1"/>`);
  parts.push(`<path d="M${f(sx + 1.5)} ${m.seam + 3.2} Q0 ${m.seam - 0.8} ${f(-sx - 1.5)} ${m.seam + 3.2}" ${line} stroke-width="0.8" stroke-dasharray="3 2.4"/>`);

  if (m.label) {
    const { x, y } = m.label;
    parts.push(`<rect x="${x}" y="${y}" width="12" height="15" fill="#fff" ${line.replace('fill="none" ', "")} stroke-width="0.9"/>`);
    parts.push(`<circle cx="${x + 6}" cy="${y + 7.5}" r="3" ${line} stroke-width="0.7"/>`);
    parts.push(`<circle cx="${x + 6}" cy="${y + 7.5}" r="1" fill="${INK}"/>`);
  }

  // Contorno por cima de tudo.
  parts.push(`<path d="${outline}" ${line} stroke-width="1.6" stroke-linejoin="round"/>`);

  const pad = 8;
  const minX = -m.hip - pad;
  const minY = -6 - pad;
  const width = 2 * (m.hip + pad);
  const height = m.total + 4 + pad + 6 + pad;
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${f(minX)} ${f(minY)} ${f(width)} ${f(height)}" width="${Math.round(width * 2)}" height="${Math.round(height * 2)}">`,
    `  <defs><clipPath id="${clipId}"><path d="${outline}"/></clipPath>${malha.tile}</defs>`,
    ...parts.map((p) => `  ${p}`),
    "</svg>",
    ""
  ].join("\n");
}

fs.mkdirSync(OUT, { recursive: true });
for (const [name, m] of Object.entries(MODELS)) {
  fs.writeFileSync(path.join(OUT, `${name}.svg`), drawModel(name, m));
  console.log(`  img/contorno/${name}.svg`);
}
