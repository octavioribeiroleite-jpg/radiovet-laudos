import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    { ASSETS: { fetch: async () => new Response("Not found", { status: 404 }) } },
    { waitUntil() {}, passThroughOnException() {} },
  );
}

test("server-renders the AtlasRad library", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>AtlasRad \| Biblioteca de radiologia veterinária<\/title>/i);
  assert.match(html, /Biblioteca de radiologia veterinária/);
  assert.match(html, /class="brand atlasrad-brand"/);
  assert.match(html, /O que você quer estudar\?/);
  assert.match(html, /class="hero-search"/);
  assert.match(html, /class="region-card-row"/);
  assert.match(html, /Filtrar por Tórax: 60 fichas/);
  assert.match(html, /Comece por aqui/);
  assert.match(html, /Materiais/);
  assert.doesNotMatch(html, /class="portal-sidebar"/);
  assert.match(html, /Filtrar por região anatômica/);
  assert.match(html, /class="reference-grid continue-grid"/);
  assert.match(html, /class="continue-circle-card"/);
  assert.doesNotMatch(html, /Buscar modelo no cabeçalho/);
  assert.doesNotMatch(html, /Abrir conteúdo/);
  assert.doesNotMatch(html, /CÃO ·|GATO ·|CONTEXTO THRALL/);
  assert.match(html, /Pré-laudo Crânio/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site/);
});

test("keeps the report model unified and the study context available", async () => {
  const [page, context, styles] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/thrall-context.ts", import.meta.url), "utf8"),
    readFile(new URL("../app/globals.css", import.meta.url), "utf8"),
  ]);

  assert.match(page, /className="full-model-editor"/);
  assert.match(page, /function formatReportText/);
  assert.match(page, /\.join\("\\n\\n"\)/);
  assert.match(page, /navigator\.clipboard\.writeText\(formatReportText\(output\)\)/);
  assert.match(page, /function scrollToTop\(\)/);
  assert.match(page, /setFullText\(existing \? formatReportText\(existing\.fullText\) : fullModelText\(item\)\);\s*pushHistory\(\{ view: "reference", id: item\.id \}\);\s*scrollToTop\(\);/);
  assert.match(page, /window\.history\.pushState\(historyState\(state\), "", window\.location\.href\)/);
  assert.match(page, /window\.addEventListener\("popstate", onPopState\)/);
  assert.match(page, /window\.history\.back\(\)/);
  assert.match(page, /window\.setTimeout\(\(\) => setSaved\(false\), 2600\)/);
  assert.match(page, /className="search-empty" role="status"/);
  assert.match(page, /onClick=\{copy\} disabled=\{!drafts\.length\}/);
  assert.match(page, /title\.localeCompare\(second\.title, "pt-BR", \{ sensitivity: "base" \}\)/);
  assert.match(page, /Relatório, impressões e comentários/);
  assert.doesNotMatch(page, /value=\{description\}|value=\{impression\}|value=\{comment\}/);
  assert.match(page, /getThrallContext/);
  assert.match(page, /thrallStudyGuides/);
  assert.match(page, /SÍNTESE APLICADA ATLASRAD/);
  assert.match(page, /className="disclosure-button"/);
  assert.match(page, /aria-expanded=\{/);
  assert.match(page, /role="button" tabIndex=\{0\}/);
  assert.doesNotMatch(page, /aria-label="Avançar regiões"/);
  assert.doesNotMatch(page, /regionCarousel\.current/);
  assert.doesNotMatch(page, /row\.scrollBy/);
  assert.match(page, /atlasrad-recent/);
  assert.doesNotMatch(page, /compactSearch|portal-search-compact/);
  assert.match(page, /setRecentIds\(\(current\) => \[item\.id,/);
  assert.match(page, /\.slice\(0, 8\)/);
  assert.match(page, /catalog: true/);
  assert.match(page, /className=\{`region-card\$\{selected \? " active" : ""\}`\}/);
  assert.match(page, /aria-pressed=\{selected\}/);
  assert.match(page, /className="portal-library filtered-library"/);
  assert.doesNotMatch(page, /<p>\{item\.model\}<\/p>/);
  assert.match(page, /event\.key === "Enter" \|\| event\.key === " "/);
  assert.match(page, /aria-label="Livros de consulta"/);
  assert.match(page, /https:\/\/drive\.google\.com\/file\/d\/122caod-x9mungOKW22H1EuQtHo9N50Ws/);
  assert.match(page, /https:\/\/drive\.google\.com\/file\/d\/1S1TdlfXlJa1QRKYf1JjDkS2Lgd1txFUt/);
  assert.match(page, /target="_blank" rel="noopener noreferrer"/);
  assert.match(page, /Tórax dentro da normalidade/);
  assert.match(page, /Hérnia diafragmática traumática e pneumomediastino/);
  assert.match(page, /complete: true/);
  assert.doesNotMatch(page, /case-examples\//);
  assert.match(context, /Método de interpretação/);
  assert.match(context, /Técnica, posicionamento e projeções/);
  assert.match(context, /Raciocínio e diagnósticos diferenciais/);
  assert.match(context, /Lesões ósseas e agressividade/);
  assert.match(context, /Padrões pulmonares/);
  assert.match(context, /Leitura sistemática do abdômen/);
  assert.match(styles, /\.ready-block>p:last-child\{[^}]*font-family:inherit;font-size:13\.5px;font-weight:400/);
  assert.match(styles, /\.clinical-editor \.full-model-editor,[^{]+\{[^}]*font-family:inherit;font-size:13\.5px;font-weight:400/);
  assert.match(styles, /\.ready-block>p:last-child\{font-size:14px;line-height:1\.55\}/);
  assert.match(styles, /\.full-model-editor\{min-height:450px;max-height:none;font-size:14px;line-height:1\.55\}/);
  assert.match(styles, /@media\(max-width:1100px\) and \(min-width:821px\)/);
  assert.match(styles, /grid-template-columns:minmax\(0,1\.15fr\) minmax\(300px,\.85fr\)/);
  assert.match(styles, /font-size:12\.5px;font-weight:400;line-height:1\.55/);
  assert.match(styles, /\.region-card img\{[^}]*width:54px;height:54px/);
  assert.match(styles, /\.continue-circle-cover\{width:clamp\(80px,6\.9vw,104px\)/);
  assert.match(styles, /\.continue-circle-card strong\{[^}]*font-size:11px/);
  assert.match(styles, /\.course-style-card \.course-card-cover,[^{]+\{height:150px\}/);
});
