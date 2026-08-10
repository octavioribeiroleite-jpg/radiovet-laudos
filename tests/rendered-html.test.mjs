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
  assert.match(html, /223(?:<!-- -->)? FICHAS \+ GUIA DE INTERPRETAÇÃO/);
  assert.match(html, /Abrir guia de interpretação/);
  assert.match(html, /class="portal-sidebar"/);
  assert.match(html, /Estude por região/);
  assert.match(html, /class="course-card-row"/);
  assert.match(html, /Abrir conteúdo/);
  assert.doesNotMatch(html, /CÃO ·|GATO ·|CONTEXTO THRALL/);
  assert.match(html, /Abscesso Periapical/);
  assert.doesNotMatch(html, /Your site is taking shape|Building your site/);
});

test("keeps the report model unified and the study context available", async () => {
  const [page, context] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/thrall-context.ts", import.meta.url), "utf8"),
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
assert.match(page, /aria-label=\{`Avançar cards de \$\{item\}`\}/);
assert.match(page, /row\.scrollBy/);
const moduleItemsLine = page
  .split("\n")
  .find((line) => line.includes("const moduleItems ="));
assert.ok(moduleItemsLine);
assert.doesNotMatch(moduleItemsLine, /\.slice\(/);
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
});
