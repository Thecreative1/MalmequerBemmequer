#!/usr/bin/env node
// Gera o catálogo em PDF (A4), em PT, ES e EN, com os mesmos dados de site.js:
// capa, uma página por linha e uma página final com o processo de encomenda e o contacto.
// É o catálogo que se envia a lojas e revendedores pelo WhatsApp.
// Uso: node tools/build-catalogo-pdf.js   (precisa do Microsoft Edge, que já vem com o Windows)

const fs = require("fs");
const os = require("os");
const path = require("path");
const vm = require("vm");
const { execFileSync } = require("child_process");
const { pathToFileURL } = require("url");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(__dirname, "catalogo-pdf");
const SITE = "malmequerintimo.pt";
const PHONE = "+351 935 521 564";

const EDGE = [
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Microsoft/Edge/Application/msedge.exe"
].find((file) => fs.existsSync(file));

// Textos só do PDF. Os restantes vêm de SITE_TEXT, para não haver duas versões.
const PDF_TEXT = {
  pt: {
    file: "Malmequer-bem-me-quer-catalogo-PT.pdf",
    coverTitle: "Catálogo",
    coverSub: "Cuecas de senhora por grosso, para lojas e revendedores.",
    lineLabel: "Linha",
    flatNote: "Desenho técnico da frente. No círculo, a malha real de cada modelo.",
    contactLabel: "Contacto"
  },
  es: {
    file: "Malmequer-bem-me-quer-catalogo-ES.pdf",
    coverTitle: "Catálogo",
    coverSub: "Bragas de mujer al por mayor, para tiendas y revendedores.",
    lineLabel: "Línea",
    flatNote: "Dibujo técnico de la parte delantera. En el círculo, el tejido real de cada modelo.",
    contactLabel: "Contacto"
  },
  en: {
    file: "Malmequer-bem-me-quer-catalogue-EN.pdf",
    coverTitle: "Catalogue",
    coverSub: "Women's briefs wholesale, for shops and resellers.",
    lineLabel: "Line",
    flatNote: "Technical drawing of the front. In the circle, the actual fabric of each style.",
    contactLabel: "Contact"
  }
};

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function loadSite() {
  const context = vm.createContext({
    window: {},
    navigator: { languages: [] },
    document: { addEventListener() {}, documentElement: { dataset: { lang: "pt" } }, body: { dataset: { base: "" } } }
  });
  vm.runInContext(fs.readFileSync(path.join(ROOT, "site.js"), "utf8"), context);
  return vm.runInContext("({ SITE_TEXT, CATEGORY_META, PRODUCTS })", context);
}

const asset = (file) => pathToFileURL(path.join(ROOT, file)).href;

function waistband() {
  const flower = '<span class="flower"></span>';
  return `<div class="waistband">${Array.from({ length: 4 }, () => `<span>malmequer</span>${flower}<span>bem me quer</span>${flower}`).join("")}</div>`;
}

function footer(text, page) {
  return `<footer class="foot"><span>${escapeHtml(SITE)} · WhatsApp ${escapeHtml(PHONE)}</span><span>${page}</span></footer>`;
}

function productCell(product, lang, text) {
  const t = product[lang];
  const media = product.flat
    ? `<div class="media is-flat"><img class="flat" src="${asset(product.flat)}" alt=""><img class="swatch" src="${asset(product.swatch)}" alt=""></div>`
    : `<div class="media"><img src="${asset(product.image)}" alt=""></div>`;
  return `
    <article class="cell">
      ${media}
      <div class="cell-text">
        <span class="code">${escapeHtml(product.id)}</span>
        <h3>${escapeHtml(t.name)}</h3>
        <p>${escapeHtml(t.desc)}</p>
      </div>
    </article>`;
}

function buildHtml(lang, data) {
  const { SITE_TEXT, CATEGORY_META, PRODUCTS } = data;
  const text = SITE_TEXT[lang];
  const pdf = PDF_TEXT[lang];
  let page = 1;

  const cover = `
  <section class="page cover">
    <div class="cover-top">
      <img class="logo" src="${asset("mmqbmq.png")}" alt="">
    </div>
    <div class="cover-body">
      <p class="kicker">${escapeHtml(text.heroKicker)}</p>
      <h1>${escapeHtml(pdf.coverTitle)}</h1>
      <p class="lead">${escapeHtml(pdf.coverSub)}</p>
      <dl class="facts">
        <div><dt>${escapeHtml(text.fact1Label)}</dt><dd>${escapeHtml(text.fact1Value)}</dd></div>
        <div><dt>${escapeHtml(text.fact2Label)}</dt><dd>${escapeHtml(text.fact2Value)}</dd></div>
        <div><dt>${escapeHtml(text.fact3Label)}</dt><dd>${escapeHtml(text.fact3Value)}</dd></div>
      </dl>
    </div>
    ${waistband()}
  </section>`;

  const lines = Object.entries(CATEGORY_META)
    .filter(([key]) => PRODUCTS.some((product) => product.category === key))
    .map(([key, meta]) => {
      const products = PRODUCTS.filter((product) => product.category === key);
      const hasFlat = products.some((product) => product.flat);
      page += 1;
      return `
  <section class="page line">
    <header class="line-head">
      <p class="kicker">${escapeHtml(pdf.lineLabel)}</p>
      <h2>${escapeHtml(meta[lang].name)}</h2>
      <p class="lead">${escapeHtml(meta[lang].description)}</p>
      <p class="note">${escapeHtml(hasFlat ? `${pdf.flatNote} ${text.catalogAvailability}.` : `${text.catalogAvailability}.`)}</p>
    </header>
    <div class="grid">${products.map((product) => productCell(product, lang, text)).join("")}</div>
    ${footer(text, page)}
  </section>`;
    })
    .join("");

  page += 1;
  const steps = [1, 2, 3]
    .map((n) => `<li><span class="step">0${n}</span><h3>${escapeHtml(text[`process${n}Title`])}</h3><p>${escapeHtml(text[`process${n}Desc`])}</p></li>`)
    .join("");
  const closing = `
  <section class="page closing">
    <header class="line-head">
      <h2>${escapeHtml(text.processTitle)}</h2>
    </header>
    <ol class="steps">${steps}</ol>
    <div class="contact">
      <p class="kicker">${escapeHtml(pdf.contactLabel)}</p>
      <h2>${escapeHtml(text.contactTitle)}</h2>
      <p class="lead">${escapeHtml(text.contactDesc)}</p>
      <p class="phone">WhatsApp ${escapeHtml(PHONE)}</p>
      <p class="site">${escapeHtml(SITE)}</p>
      <p class="small">${escapeHtml(text.contactShipping)}. ${escapeHtml(text.catalogAvailability)}.</p>
    </div>
    <p class="note">${escapeHtml(text.footerNote)}</p>
    ${waistband()}
  </section>`;

  return `<!DOCTYPE html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<title>Malmequer bem me quer · ${escapeHtml(pdf.coverTitle)}</title>
<style>
@font-face { font-family: "Schibsted Grotesk"; font-weight: 400 600; src: url("${asset("fonts/schibsted-grotesk-latin.woff2")}") format("woff2"); unicode-range: U+0000-00FF, U+2000-206F; }
@font-face { font-family: "Schibsted Grotesk"; font-weight: 400 600; src: url("${asset("fonts/schibsted-grotesk-latin-ext.woff2")}") format("woff2"); unicode-range: U+0100-02BA, U+1E00-1EFF; }
@page { size: A4; margin: 0; }
:root { --pink: #f4bdda; --pink-soft: #fbe6f0; --paper: #fdfbfc; --photo: #f3f2f4; --ink: #3f1229; --muted: #6f4a5c; --line: #e6dbe0; }
* { box-sizing: border-box; margin: 0; padding: 0; }
html { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
body { font-family: "Schibsted Grotesk", Arial, sans-serif; color: var(--ink); background: var(--paper); }
.page { position: relative; width: 210mm; height: 297mm; overflow: hidden; page-break-after: always; background: var(--paper); }
.page:last-child { page-break-after: auto; }
.kicker { font-size: 9.5pt; font-weight: 600; letter-spacing: 0.04em; color: var(--muted); }
h1 { font-size: 64pt; font-weight: 600; letter-spacing: -0.035em; line-height: 1; margin-top: 4mm; }
h2 { font-size: 34pt; font-weight: 600; letter-spacing: -0.03em; line-height: 1.05; margin-top: 2mm; }
h3 { font-size: 13pt; font-weight: 600; letter-spacing: -0.01em; line-height: 1.2; }
.lead { font-size: 12pt; line-height: 1.45; color: var(--muted); margin-top: 4mm; max-width: 150mm; }

/* Capa */
.cover-top { height: 150mm; background: var(--pink); display: grid; place-items: center; position: relative; }
.cover-top::after { content: ""; position: absolute; left: 0; right: 0; bottom: -4mm; height: 4mm;
  background: radial-gradient(circle at 3mm 0, var(--pink) 2.9mm, transparent 3mm) 0 0 / 6mm 4mm repeat-x; }
.logo { width: 108mm; height: auto; }
.cover-body { padding: 18mm 18mm 0; }
.facts { display: grid; grid-template-columns: repeat(3, 1fr); margin-top: 12mm; border-top: 0.6mm dashed var(--ink); }
.facts div { padding: 4mm 4mm 0 0; }
.facts dt { font-size: 9pt; color: var(--muted); }
.facts dd { font-size: 11pt; font-weight: 600; margin-top: 1mm; line-height: 1.3; }
.waistband { position: absolute; left: 0; right: 0; bottom: 0; height: 13mm; background: var(--ink); color: var(--pink);
  display: flex; align-items: center; justify-content: center; gap: 6mm; white-space: nowrap; overflow: hidden;
  font-size: 10.5pt; font-weight: 500; letter-spacing: 0.14em; }
.flower { flex: none; width: 4mm; height: 4mm; background: currentColor;
  -webkit-mask: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24'%3E%3Ccircle cx='12' cy='5.5' r='4'/%3E%3Ccircle cx='18.2' cy='10' r='4'/%3E%3Ccircle cx='15.8' cy='17.3' r='4'/%3E%3Ccircle cx='8.2' cy='17.3' r='4'/%3E%3Ccircle cx='5.8' cy='10' r='4'/%3E%3C/svg%3E") center / contain no-repeat; }

/* Páginas das linhas */
.line, .closing { padding: 16mm 16mm 0; }
.line-head { padding-bottom: 6mm; border-bottom: 0.6mm dashed var(--ink); }
.grid { display: grid; grid-template-columns: 1fr 1fr; border-left: 0.3mm solid var(--line); }
.cell { border-right: 0.3mm solid var(--line); border-bottom: 0.3mm solid var(--line); padding: 4mm; }
.media { position: relative; height: 68mm; background: var(--photo); overflow: hidden; }
.media img { width: 100%; height: 100%; object-fit: cover; display: block; }
.media.is-flat .flat { position: absolute; left: 7%; top: 8%; width: 70%; height: auto; object-fit: contain; }
.media.is-flat .swatch { position: absolute; right: 5mm; bottom: 5mm; width: 27mm; height: 27mm; border-radius: 50%;
  box-shadow: 0 0 0 1.2mm var(--pink), 0 0 0 1.5mm var(--ink); }
.cell-text { padding-top: 3.5mm; }
.code { display: inline-block; padding: 0.4mm 2mm; border: 0.3mm dashed var(--ink); background: var(--pink-soft);
  box-shadow: 0 0 0 0.8mm var(--pink-soft); font-size: 8.5pt; font-weight: 600; margin: 0.8mm 0 2.5mm 0.8mm; }
.cell-text p { font-size: 10pt; line-height: 1.4; color: var(--muted); margin-top: 1mm; }
.note { font-size: 9pt; color: var(--muted); margin-top: 3mm; }
.foot { position: absolute; left: 16mm; right: 16mm; bottom: 10mm; display: flex; justify-content: space-between;
  font-size: 8.5pt; color: var(--muted); padding-top: 3mm; border-top: 0.3mm solid var(--line); }

/* Página final */
.steps { list-style: none; display: grid; grid-template-columns: repeat(3, 1fr); gap: 7mm; margin-top: 8mm; }
.step { display: inline-block; padding: 0.4mm 2mm; border: 0.3mm dashed var(--ink); background: var(--pink-soft); box-shadow: 0 0 0 0.8mm var(--pink-soft); font-size: 9pt; font-weight: 600; margin: 0.8mm 0 4mm 0.8mm; }
.steps p { font-size: 10pt; line-height: 1.45; color: var(--muted); margin-top: 2mm; }
.contact { margin-top: 14mm; padding: 12mm; background: var(--pink); }
.contact .lead { color: var(--ink); }
.phone { font-size: 24pt; font-weight: 600; letter-spacing: -0.02em; margin-top: 8mm; }
.site { font-size: 14pt; font-weight: 500; margin-top: 1mm; }
.small { font-size: 9.5pt; margin-top: 6mm; }
</style>
</head>
<body>
${cover}
${lines}
${closing}
</body>
</html>
`;
}

if (!EDGE) {
  console.error("Não encontrei o Microsoft Edge para imprimir o PDF.");
  process.exit(1);
}

const data = loadSite();
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mmq-catalogo-"));
fs.mkdirSync(OUT, { recursive: true });

for (const lang of Object.keys(PDF_TEXT)) {
  const htmlFile = path.join(tmp, `catalogo-${lang}.html`);
  fs.writeFileSync(htmlFile, buildHtml(lang, data));
  // Para rever as páginas como imagem: MMQ_HTML_DIR=pasta node tools/build-catalogo-pdf.js
  if (process.env.MMQ_HTML_DIR) fs.copyFileSync(htmlFile, path.join(process.env.MMQ_HTML_DIR, `catalogo-${lang}.html`));
  const pdfFile = path.join(OUT, PDF_TEXT[lang].file);
  execFileSync(EDGE, [
    "--headless=new",
    "--disable-gpu",
    "--allow-file-access-from-files",
    "--no-pdf-header-footer",
    `--print-to-pdf=${pdfFile}`,
    pathToFileURL(htmlFile).href
  ], { stdio: "ignore" });
  console.log(`  tools/catalogo-pdf/${PDF_TEXT[lang].file}`);
}
fs.rmSync(tmp, { recursive: true, force: true });
