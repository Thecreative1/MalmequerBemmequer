# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## O que é este projeto

Site-portfólio da **"Malmequer bem me quer"** (marca portuguesa de moda íntima feminina — "senhora íntimo"), feito para um cliente. A marca é de um fabricante **de Guimarães, com confeção própria e fabrico em Portugal** (confirmado pelo dono do projeto). A empresa foi fundada recentemente por **Jorge Mendes**, depois de muitos anos a trabalhar no setor; a mãe e a irmã trabalham lá também (confirmado pelo dono do projeto, sem datas nem número de anos: não os inventar). Não está confirmado que a confeção seja em Guimarães: escrever "empresa de Guimarães" e "fabricado em Portugal". O objetivo é mostrar a **lojas e revendedores**, com Espanha como mercado prioritário, o que a marca faz e encaminhar pedidos de revenda para o WhatsApp. Envios: Portugal e Espanha; outros países sob consulta. **Não é uma loja online** — não há preços nem checkout; o canal de venda é exclusivamente o WhatsApp (+351 935 521 564). A "lista de pedido" junta referências numa só mensagem de WhatsApp: é um pedido de condições, não um carrinho.

Site estático (HTML + CSS + JS vanilla), sem dependências nem framework. As páginas de cada idioma são geradas por um pequeno script Node. Publicado em GitHub Pages com domínio próprio, `https://malmequerintimo.pt/` (ficheiro `CNAME`); o endereço antigo `thecreative1.github.io/MalmequerBemmequer/`, o `http` e o `www` redirecionam para lá.

## Regras invioláveis (não alterar sem autorização do dono do projeto)

1. **O nome da marca nunca se traduz.** Em espanhol e inglês fica igualmente "Malmequer bem me quer" — nunca "Malmequer bien me Quiere" (erro antigo já corrigido). O mesmo vale para nomes de modelos (ex.: "Malmequer Básica").
2. **O logotipo (`mmqbmq.png`) mantém-se sempre** — é a margarida sobre fundo rosa. Não substituir, recriar nem "melhorar".
3. **Não inventar factos comerciais.** Não existem (ainda) dados confirmados sobre: quantidades mínimas, preços, prazos concretos, morada, e-mail, redes sociais. Onde falta informação, o texto diz "sob consulta" e aponta para o WhatsApp. Se uma alteração precisar destes dados, perguntar ao utilizador — nunca preencher com valores plausíveis.
4. **O tom é B2B** — o texto fala com lojistas ("a sua loja", "condições de revenda"), não com consumidoras finais. Manter em qualquer texto novo, nos três idiomas.
5. **Todo o conteúdo visível existe em PT, ES e EN.** Qualquer texto novo tem de ser adicionado nas três línguas em `SITE_TEXT` (ver arquitetura abaixo). Nunca deixar um idioma desatualizado.
6. **O dono do projeto quer ser consultado antes de mudanças de direção** (visual, estrutura, público-alvo). Ajustes pontuais dentro da direção atual não precisam de pergunta; redesenhos e novas secções sim.

## Comandos

Não há lint nem testes. **Depois de alterar `_templates/` ou `site.js`, gerar as páginas:**

```
node tools/build-pages.js
```

Para pré-visualizar localmente:

```
python -m http.server 8123
```

(ou usar a configuração `static-site` em `.claude/launch.json`). Abrir `http://localhost:8123`. Atenção: o browser faz cache agressiva de `styles.css`/`site.js` com este servidor — usar hard-reload ao verificar alterações.

Deploy = gerar as páginas, commit e push para `main` (GitHub Pages serve a raiz do repositório). `_config.yml` deixa de fora do site publicado o `CLAUDE.md`, `tools/` e as fotos originais.

## Arquitetura

Cada idioma tem o seu endereço, por causa do Google: `/` (PT), `/es/` e `/en/`, cada um com página inicial e catálogo. **Nunca editar os HTML gerados** (`index.html`, `catalogo.html`, `es/`, `en/`, `sitemap.xml`, `robots.txt`): editar a fonte e voltar a gerar.

- **`_templates/index.html`** (`data-page="home"`) — página de apresentação: topo rosa com o logótipo, ficha da empresa, peças vestidas, vantagens B2B, linhas de produto, destaques, processo de encomenda, "A empresa", FAQ, contactos.
- **`_templates/catalogo.html`** (`data-page="catalog"`) — catálogo completo com pesquisa e filtros por linha (estado refletido nos parâmetros de URL `categoria` e `busca`).
- **`tools/build-pages.js`** — preenche os modelos com os textos de cada idioma, escreve o catálogo no HTML, os metadados, o `canonical`, o `hreflang`, o `sitemap.xml` e o `robots.txt`. O endereço do site está numa só constante, `SITE_URL`.
- **`site.js`** — todos os dados e a lógica do browser:
  - `SITE_TEXT` — **todas as strings do site**, em `pt`, `es` e `en`. Os modelos marcam onde vão com `data-i18n="chave"` (e variantes `data-i18n-placeholder`, `data-i18n-aria`, `data-i18n-alt`); uma chave em falta faz o gerador falhar. **Ao editar um texto, mudar `SITE_TEXT` nos 3 idiomas e voltar a gerar.**
  - O idioma vem da página (`<html data-lang>`), nunca do browser: o site não muda de idioma sozinho, porque o Google tem de encontrar cada versão. Se o browser preferir outro idioma, `setupLanguageHint()` só mostra um link. Links antigos com `?lang=es` são redirecionados.
  - `CATEGORY_META` — as 4 linhas (`essentials`, `lace`, `maxi`, `prints`) com nome/descrição por idioma e imagem.
  - `PRODUCTS` — os modelos do catálogo. Cada produto tem `id` (formato `MMQ-NN`), `category` (chave de `CATEGORY_META`), `featured` (aparece nos destaques da home), `image` e traduções `pt`/`es`/`en` (`name`, `desc`). A descrição diz só o que se vê na foto: nada de composição ou qualidades por confirmar. **Para adicionar um produto**: colocar a foto tratada em `catalogo/25/tratadas/`, acrescentar uma entrada aqui — as grelhas, filtros e contagens atualizam-se sozinhas.
  - Links de WhatsApp: gerados por `buildWhatsappUrl()`. Nos modelos, os genéricos levam a classe `js-whatsapp-generic` + `data-whatsapp-context` e o gerador escreve a mensagem de `SITE_TEXT`; a lista de pedido usa `buildListMessage()` (guardada em `localStorage` como `mbmq-list`, só com códigos) — todas as mensagens são de **pedido de condições de revenda**, manter esse enquadramento.
- **`styles.css`** — design system completo em variáveis CSS no `:root`.

## Design system

O visual é o de um fabricante: **o rosa vem do logotipo e funde-se com ele; o resto é branco, tinta e grelha**. Direção aprovada pelo dono do projeto em novembro de 2026 (substituiu a "margarida groovy"). Não introduzir cores fora da paleta nem tipografias novas:

- Cores: rosa `--pink #f4bdda` (cor exata do fundo de `mmqbmq.png`, para o logótipo não mostrar recorte), tinta `--ink #3f1229`, papel `--paper #fdfbfc`, fundo das fotos `--photo #f3f2f4`. O amarelo fica só no logótipo. Botão WhatsApp flutuante é verde (`#1eaa53`) por convenção da plataforma.
- Letra: **Schibsted Grotesk** em tudo, servida pelo próprio site (`fonts/`, ficheiro variável de 400 a 600, licença OFL), não pelo Google Fonts, para o visitante não enviar o IP a terceiros. Não voltar a ligar ao Google Fonts.
- Assinatura ("o cós", aprovada em novembro de 2026): vem da própria peça. Recorte em picô do elástico nas orlas rosa, faixa `.waistband` com "malmequer / bem me quer" como no cós real (só o nome da marca, por isso não se traduz), referências `MMQ-NN` como etiqueta cosida e costura tracejada (`--stitch`) a abrir as secções.
- Convenções: filetes em vez de cartões, sem rotações, margaridas decorativas, emojis ou animações de entrada. Movimento só ao passar o rato. Sem travessões (—) nos textos.
- Fotos: uma foto de catálogo é a peça real, recortada e endireitada em fundo uniforme. As peças vestidas são fotos com mulher (`img/modelo-*.jpg`), sem etiquetas grandes nem marcas de água: o dono do projeto prefere-as a manequim. Não usar simulações de tecido sobre o corpo: testadas, notava-se que eram falsas. Exceção aprovada pelo dono do projeto (novembro de 2026): `img/modelo-estampada.jpg`, na secção "A empresa", é uma imagem gerada de modelo com a foto real da MMQ-07 deformada por cima (tecido, cós e etiqueta verdadeiros). Novas composições deste tipo só com aprovação dele.
- Linha maxi (aprovado pelo dono do projeto em dezembro de 2026): em vez de foto com modelo, cada produto maxi mostra o desenho técnico da frente (`img/contorno/mmq-NN.svg`) e um círculo com a foto real da malha (`catalogo/25/malha/mmq-NN.jpg`, recorte de 240 px da foto tratada, com o contraste puxado para a textura se ler). No produto, os campos `flat` e `swatch` ativam esta vista em `buildProductMedia()`. Os desenhos são gerados por `node tools/build-contornos.js`, com as medidas tiradas das fotos da peça deitada: só a frente e só o que se vê (sem costas, porque não há fotos). Se a confeção der medidas reais, mudar `MODELS` nesse script e voltar a gerar. A miniatura da linha na página inicial usa o desenho do MMQ-04.
- Acessibilidade já implementada e a preservar: skip-link, `aria-expanded`/`aria-pressed`, `prefers-reduced-motion` desativa as transições, fallbacks para JS desligado (`<noscript>`, FAQ em `<details>` nativo).

## Armadilhas conhecidas

- As fotos vestidas (`img/modelo-*.jpg`) têm versões WebP (`.webp` com 1000 px e `-600.webp`), servidas por `<picture>` em `_templates/index.html`. Ao trocar uma foto, gerar também as duas WebP com o mesmo nome.
- A imagem de partilha (`og:image`) é `img/partilha.jpg`, 1200 × 630, feita a partir de `tools/imagem-partilha.html`: logótipo ao centro (para sobreviver ao recorte quadrado das pré-visualizações), duas fotos vestidas dos lados e a faixa do cós, sem texto a traduzir. Ao trocar essas fotos, voltar a gerá-la: capturar a página com o Edge sem janela (`msedge --headless=new --hide-scrollbars --force-device-scale-factor=1 --window-size=1200,630 --screenshot=partilha.png <caminho do html>`) e gravar como JPG com menos de 160 KB.
- `_templates/404.html` gera uma só página 404 para os três idiomas (o GitHub Pages serve-a em qualquer endereço em falta): caminhos absolutos e `noindex`.
- **Catálogo em construção**: enquanto `CATALOG_READY` em `site.js` for `false`, o site não mostra modelos, filtros nem lista de pedido; mostra o aviso e encaminha para o WhatsApp. Os modelos têm blocos `<!--ready-->` e `<!--building-->`, e o gerador fica só com os do modo ativo. Para publicar o catálogo: passar a `true` e voltar a gerar. Publicado em dezembro de 2026 para mostrar a clientes, ainda com o aviso "Em atualização" no topo do catálogo (`.wip-note`, textos `wipLabel` e `wipNote`): tirar esse parágrafo de `_templates/catalogo.html` quando o dono do projeto der o catálogo por fechado. Por decisão do dono do projeto (dezembro de 2026), o catálogo online tem só os 3 modelos maxi, todos em desenho técnico; os outros 7 (MMQ-01 a 03, 05 a 07 e 09) saíram de `PRODUCTS` e voltam pelo histórico do git quando tiverem desenho. As linhas sem modelos continuam na página inicial com "Sob consulta" (`lineOnRequest`); com uma só linha, o filtro esconde-se sozinho. Clicar na imagem de um modelo abre-o em grande num `<dialog>` (`setupZoom()`).
- **Catálogo em PDF** (o que se envia pelo WhatsApp a quem pede o catálogo): `node tools/build-catalogo-pdf.js` gera `tools/catalogo-pdf/` em PT, ES e EN, com os mesmos dados de `site.js` (capa, uma página por linha, como encomendar e contacto). Os textos só do PDF estão em `PDF_TEXT`, nesse script, nos três idiomas. Imprime com o Edge sem janela. Voltar a gerar sempre que mudarem produtos, textos ou desenhos.
- `googlee5f53c7884dc1364.html` e `BingSiteAuth.xml` são as verificações do Google Search Console e do Bing Webmaster Tools: não apagar nem editar.

- `catalogo/25/cueca*.jpeg` e `img/01.jpeg`, `02.jpeg`, `03.jpeg`, `ref-150.jpg` são os originais, já não usados pelas páginas. As imagens publicadas são `catalogo/25/tratadas/` e `img/modelo-*.jpg`, com menos de 160 KB cada; não adicionar imagens sem otimizar.
- Os metadados (Open Graph, `canonical`, `hreflang`, JSON-LD, sitemap) usam URLs absolutos: se o domínio mudar, mudar `SITE_URL` em `tools/build-pages.js` (e o `CNAME`) e voltar a gerar. A página inicial leva JSON-LD `Organization`, `WebSite` (o nome do site nos resultados do Google) e `FAQPage`.
- O `<lastmod>` do sitemap é a data da última alteração real de cada página: o gerador compara o HTML novo com o que já está no disco e só põe a data de hoje nas páginas que mudaram. Por isso, gerar sempre a partir das páginas já commitadas e não apagar o `sitemap.xml` à mão (perdiam-se as datas).
- SEO: os textos usam de propósito as palavras dos compradores ("cuecas", "por grosso"; "bragas", "al por mayor"; "briefs", "wholesale"). Manter ao rever textos, sem as forçar.
- Telemóvel: alvos de toque com pelo menos 44 px, efeitos de `:hover` só dentro de `@media (hover: hover)` (no toque ficam presos) e o WhatsApp flutuante recolhe quando `.hero-actions` ou `.contact-actions` estão à vista. Testar de 320 px a desktop, com o telemóvel deitado, nos três idiomas (o espanhol tem os textos mais longos).
- O menu móvel (`.nav-panel`) é `position: absolute` dentro de uma grid — precisa do `justify-self: stretch` no breakpoint ≤860px para não encolher (bug já corrigido; não remover).
