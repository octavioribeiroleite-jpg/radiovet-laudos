"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ebookFindings from "./findings.json";
import { getThrallContext, thrallStudyGuides } from "./thrall-context";

type VisualReference = { src: string; alt: string; caption: string; source: string };
type Reference = {
  id: string;
  title: string;
  region: string;
  model: string;
  impression: string;
  appearance: string[];
  readingGuide: string[];
  differentials: string[];
  source: string;
  suggestedComment?: string;
  visual?: VisualReference;
  kind?: "pre-laudo" | "alteração";
  complete?: boolean;
};
type Draft = { id: string; title: string; region: string; fullText: string };
type AtlasRadHistoryState =
  | { view: "library"; region: string; search: string; catalog?: boolean }
  | { view: "guide" }
  | { view: "reference"; id: string };

function historyState(state: AtlasRadHistoryState) {
  return { atlasrad: state };
}

function scrollToTop() {
  requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({ top: 0, behavior: "auto" })));
}

function BookLinks() {
  return <nav className="book-links" aria-label="Livros de consulta"><a href="https://drive.google.com/file/d/122caod-x9mungOKW22H1EuQtHo9N50Ws" target="_blank" rel="noopener noreferrer">Livro de radiologia <span>↗</span></a><a href="https://drive.google.com/file/d/1S1TdlfXlJa1QRKYf1JjDkS2Lgd1txFUt" target="_blank" rel="noopener noreferrer">Essencial <span>↗</span></a></nav>;
}

function AtlasRadBrand({ compact = false }: { compact?: boolean }) {
  return <span className={`brand atlasrad-brand${compact ? " compact" : ""}`} aria-label="AtlasRad — Biblioteca de radiologia veterinária">
    <span className="atlasrad-wordmark"><strong>Atlas</strong><strong>Rad</strong></span>
  </span>;
}

const cranioPreLaudo = `- Calota craniana sem alterações radiográficas dignas de nota;\n- Cavidades nasais, seios frontais e osso vômer com adequada visibilização do padrão trabecular de conchas nasais e etmoturbinados;\n- Corpos mandibulares e ramos maxilares sem evidências radiográficas de alterações;\n- Arcos zigomáticos preservados;\n- Articulações temporomandibulares congruentes e coaptadas;\n- Bulas timpânicas e condutos auditivos preservados;\n- Dentes e alvéolos dentários habituais;\n- Demais estruturas passíveis de avaliação sem evidências radiográficas sugestivas de alterações pelas incidências realizadas.`;

const regionGuide: Record<string, string[]> = {
  "Crânio": ["Avalie simetria e contornos ósseos.", "Compare radiopacidade das cavidades e seios.", "Procure lise, proliferação e efeito de massa."],
  "Cervical": ["Siga o lúmen da faringe, laringe e traqueia.", "Avalie espessura e deslocamento de tecidos moles.", "Confirme a alteração em mais de uma projeção."],
  "Coluna": ["Identifique o segmento e a vértebra.", "Avalie alinhamento, espaço intervertebral e placas terminais.", "Procure proliferação, lise e possível comprometimento do canal."],
  "Membros": ["Defina osso, lado e terço acometido.", "Descreva cortical, medular, periósteo e tecidos moles.", "Classifique agressividade, alinhamento e extensão."],
  "Coxal": ["Compare congruência e simetria bilateral.", "Avalie acetábulo, cabeça e colo femoral.", "Procure remodelamento e osteófitos periarticulares."],
  "Tórax": ["Determine o padrão pulmonar predominante.", "Avalie distribuição e intensidade.", "Revise silhueta cardíaca, pleura, mediastino e vias aéreas."],
  "Abdômen": ["Localize a alteração por compartimento e órgão.", "Descreva tamanho, forma, margens e radiopacidade.", "Avalie deslocamentos e efeitos sobre estruturas vizinhas."],
  "Gestacional": ["Conte estruturas fetais individualizáveis.", "Avalie mineralização, posicionamento e vitalidade quando aplicável.", "Registre limitações da estimativa radiográfica."],
  "Outros": ["Localize a estrutura com precisão.", "Descreva forma, margens, radiopacidade e distribuição.", "Correlacione com histórico e incidências realizadas."],
};

const chapterByRegion: Record<string, string> = {
  "Crânio": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., cap. 8.",
  "Cervical": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seções de cabeça, pescoço e vias aéreas.",
  "Coluna": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., cap. 11.",
  "Membros": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seção do esqueleto apendicular.",
  "Coxal": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seção do esqueleto apendicular.",
  "Tórax": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seção do tórax.",
  "Abdômen": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seção do abdômen.",
  "Gestacional": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed., seção do trato reprodutivo.",
  "Outros": "Thrall, Diagnóstico de Radiologia Veterinária, 6ª ed.",
};

type NormalLine = { avoid: string[]; text: string };
const normalLinesByRegion: Record<string, NormalLine[]> = {
  "Crânio": [
    { avoid: ["nasal", "seio", "vômer", "rinite"], text: "Cavidades nasais e seios frontais simétricos, com radiopacidade e contornos preservados." },
    { avoid: ["temporomandibular", "mandíbula", "mandibular"], text: "Articulações temporomandibulares congruentes e coaptadas." },
    { avoid: ["otite", "bula", "auditivo"], text: "Bulas timpânicas e condutos auditivos com radiopacidade e contornos preservados." },
    { avoid: ["dent", "periodontal", "periapical", "maxilar"], text: "Dentes e alvéolos dentários avaliados sem alterações radiográficas adicionais." },
  ],
  "Cervical": [
    { avoid: ["palato", "faring", "laringe"], text: "Nasofaringe, orofaringe e laringe com lúmen e contornos preservados." },
    { avoid: ["traque"], text: "Traqueia cervical com diâmetro uniforme e trajeto preservado." },
    { avoid: ["esôfago", "esofág"], text: "Não há evidências de dilatação ou conteúdo radiopaco no trajeto esofágico cervical." },
    { avoid: ["hióide"], text: "Aparelho hioide com alinhamento e integridade preservados." },
  ],
  "Coluna": [
    { avoid: ["luxação", "listese", "instabilidade", "fratura"], text: "Alinhamento vertebral preservado nos demais segmentos avaliados." },
    { avoid: ["disco", "intervertebral", "espondil"], text: "Demais espaços intervertebrais com altura regular, sem sinais de colapso ou estreitamento." },
    { avoid: ["forame", "compress"], text: "Forames intervertebrais com dimensões e contornos preservados." },
    { avoid: ["processo", "osteofit", "espondil"], text: "Processos espinhosos, transversos e articulares sem alterações radiográficas adicionais." },
  ],
  "Membros": [
    { avoid: ["fratura", "luxação", "subluxação"], text: "Alinhamento ósseo e relações articulares preservados nas demais estruturas avaliadas." },
    { avoid: ["osteólise", "neopl", "tumor", "osteomiel"], text: "Corticais e cavidades medulares remanescentes com radiopacidade e contornos preservados." },
    { avoid: ["artrose", "osteoart", "artrite", "patelar"], text: "Demais superfícies articulares regulares, sem proliferações periarticulares significativas." },
    { avoid: ["edema", "tecido mole", "massa"], text: "Tecidos moles adjacentes sem alterações radiográficas dignas de nota." },
  ],
  "Coxal": [
    { avoid: ["sacroilíaca", "sacroiliaca"], text: "Articulações sacroilíacas simétricas e congruentes." },
    { avoid: ["coxofemoral", "quadril", "femoral"], text: "Articulações coxofemorais com congruência e cobertura acetabular preservadas." },
    { avoid: ["pelve", "pélv", "fratura"], text: "Ossos da pelve com corticais contínuas e trabeculado ósseo preservado." },
    { avoid: ["massa", "tecido mole"], text: "Tecidos moles da região pélvica sem alterações radiográficas adicionais." },
  ],
  "Tórax": [
    { avoid: ["traque", "brônqu", "bronqu"], text: "Traqueia com diâmetro uniforme e trajeto preservado." },
    { avoid: ["cardio", "coração", "pericárd"], text: "Silhueta cardíaca com dimensões e contornos preservados." },
    { avoid: ["mediast"], text: "Mediastino e estruturas hilares sem alterações radiográficas dignas de nota." },
    { avoid: ["pleural", "pneumotórax", "pneumotorax"], text: "Espaço pleural sem evidências de líquido ou gás livre." },
    { avoid: ["pulmon", "pneumonia", "bronco", "alveolar", "intersticial"], text: "Campos pulmonares remanescentes com radiopacidade preservada." },
  ],
  "Abdômen": [
    { avoid: ["efusão", "peritoneal"], text: "Detalhamento seroso abdominal preservado." },
    { avoid: ["hepato", "fígado", "espleno", "baço", "renal", "rim"], text: "Silhuetas hepática, esplênica e renais com dimensões e contornos preservados." },
    { avoid: ["gástr", "intestinal", "esôfago", "corpo estranho", "obstru"], text: "Estômago e alças intestinais com distribuição e conteúdo dentro do esperado." },
    { avoid: ["vesical", "bexiga", "cist", "uro"], text: "Bexiga urinária com contornos regulares e conteúdo homogêneo." },
  ],
  "Gestacional": [
    { avoid: [], text: "Demais estruturas abdominais passíveis de avaliação sem alterações radiográficas adicionais." },
  ],
  "Outros": [
    { avoid: [], text: "Demais estruturas avaliadas sem alterações radiográficas dignas de nota." },
  ],
};

function recommendedComment(item: Reference) {
  if (item.suggestedComment) return item.suggestedComment;
  const title = item.title.toLowerCase();
  if (/hidrocef|occipital|vertebral|coluna|disco|wobbler|atlanto|neurol/.test(title)) return "A critério clínico, na presença de sinais neurológicos, sugere-se tomografia computadorizada e/ou ressonância magnética para melhor caracterização.";
  if (/fratura|luxação|subluxação|ruptura|instabilidade/.test(title)) return "A critério clínico, sugere-se avaliação ortopédica e controle por imagem após a instituição das medidas terapêuticas.";
  if (/neopl|tumor|massa|nódulo|nodulo/.test(title)) return "Sugere-se complementação diagnóstica para caracterização e estadiamento, conforme a localização do achado.";
  if (/cardio|pericárd|coração/.test(title)) return "A critério clínico, sugere-se avaliação ecocardiográfica para melhor caracterização.";
  if (/pneumotórax|pleural/.test(title)) return "Recomenda-se correlação imediata com a condição respiratória e avaliação complementar do espaço pleural conforme indicação clínica.";
  if (/pulmon|pneumonia|bronco|traque/.test(title)) return "Sugere-se correlação com histórico, ausculta, hemograma e acompanhamento radiográfico conforme evolução clínica.";
  if (/corpo estranho|obstrução|gástr|intestinal/.test(title)) return "A critério clínico, sugere-se ultrassonografia abdominal e avaliação cirúrgica conforme os sinais de obstrução.";
  if (/gesta|prenhez|fetal|feto/.test(title)) return "A estimativa radiográfica deve ser correlacionada com ultrassonografia e acompanhamento obstétrico.";
  return "A critério clínico, sugere-se correlação com histórico, exame físico e exames complementares pertinentes.";
}

function completeDescription(item: Reference) {
  if (item.kind === "pre-laudo" || item.complete) return item.model;
  const title = item.title.toLowerCase();
  const main = item.model.trim().replace(/[.;]$/, "");
  const normalLines = (normalLinesByRegion[item.region] || normalLinesByRegion["Outros"])
    .filter((line) => !line.avoid.some((term) => title.includes(term)))
    .map((line) => `- ${line.text}`);
  return [`- ${main}.`, ...normalLines, "- Demais estruturas passíveis de avaliação sem alterações radiográficas dignas de nota."].join("\n");
}

function formatReportText(text: string) {
  return text
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .filter((line) => line.trim().length > 0)
    .join("\n\n");
}

function fullModelText(item: Reference) {
  return formatReportText(`RELATÓRIO RADIOGRÁFICO
${completeDescription(item)}

IMPRESSÕES DIAGNÓSTICAS
- ${item.impression}

COMENTÁRIOS
- ${recommendedComment(item)}`);
}

const clinicalDetails: Record<string, Partial<Reference>> = {
  "Hidrocefalia": {
    impression: "Achados radiográficos sugestivos de hidrocefalia.",
    appearance: ["Abaulamento da calota craniana.", "Adelgaçamento das corticais.", "Aspecto homogêneo da calvária e fontanela persistente."],
    differentials: ["Variações conformacionais do crânio.", "Outras causas de aumento do volume craniano."],
    source: "Thrall, 6ª ed., cap. 8, pp. 269-270.",
    visual: { src: "/reference-images/hidrocefalia-thrall-p270.png", alt: "Radiografia lateral de crânio canino com hidrocefalia grave", caption: "A calvária apresenta aspecto homogêneo e perda das marcações normais.", source: "Thrall, 6ª ed., Fig. 8-4, p. 270." },
  },
  "Displasia do Occipital": {
    impression: "Achados compatíveis com displasia occipital.",
    appearance: ["Extensão dorsal do forame magno.", "Alteração de forma do osso occipital.", "A avaliação é mais precisa por TC do que por radiografia."],
    differentials: ["Variação morfológica em braquicefálicos.", "Malformação do tipo Chiari."],
    source: "Thrall, 6ª ed., cap. 8, p. 271.",
    visual: { src: "/reference-images/displasia-occipital-thrall-p271.png", alt: "Reconstrução tomográfica do osso occipital com extensão dorsal do forame magno", caption: "A imagem demonstra a extensão dorsal do forame magno e áreas displásicas do osso occipital.", source: "Thrall, 6ª ed., Fig. 8-6, p. 271." },
  },
  "Hiperostose da Calota Craniana": {
    impression: "Proliferação óssea lisa compatível com hiperostose da calota craniana.",
    appearance: ["Espessamento ósseo liso e progressivo.", "Acometimento variável e por vezes assimétrico.", "Possível redução dos seios frontais por hiperostose periférica."],
    differentials: ["Osteopatia craniomandibular.", "Processo proliferativo ósseo de outra origem."],
    source: "Thrall, 6ª ed., cap. 8, pp. 301-302.",
    visual: { src: "/reference-images/hiperostose-thrall-p302.png", alt: "Radiografia lateral de crânio canino com hiperostose", caption: "Há espessamento liso das corticais mandibular, nasal dorsal e da calota craniana.", source: "Thrall, 6ª ed., Fig. 8-33, p. 302." },
  },
  "Hemivértebra": {
    impression: "Alteração morfológica vertebral compatível com hemivértebra.",
    appearance: ["Corpo vertebral em cunha na projeção lateral.", "Aspecto de borboleta na projeção ventrodorsal.", "Pode ocorrer isoladamente ou em múltiplos níveis."],
    differentials: ["Vértebra em bloco.", "Outras malformações vertebrais congênitas."],
    source: "Thrall, 6ª ed., cap. 11, pp. 398-399.",
    visual: { src: "/reference-images/hemivertebra-thrall-p399.png", alt: "Radiografia e reconstrução tridimensional de coluna torácica com hemivértebras", caption: "Múltiplas hemivértebras torácicas alteram a morfologia e o alinhamento vertebral.", source: "Thrall, 6ª ed., Fig. 11-8, p. 399." },
  },
  "Displasia Coxofemoral": {
    impression: "Achados radiográficos compatíveis com displasia coxofemoral.",
    appearance: ["Subluxação ou incongruência coxofemoral.", "Cobertura acetabular reduzida da cabeça femoral.", "Remodelamento da cabeça e do colo femoral quando há doença degenerativa associada."],
    differentials: ["Frouxidão articular sem osteoartrose.", "Posicionamento inadequado simulando incongruência."],
    source: "Thrall, 6ª ed., cap. 18, pp. 729-730.",
    visual: { src: "/reference-images/displasia-coxofemoral-thrall-p730.png", alt: "Estudo radiográfico PennHIP de articulações coxofemorais", caption: "As projeções em compressão e distração evidenciam e quantificam a subluxação coxofemoral.", source: "Thrall, 6ª ed., Fig. 18-35, p. 730." },
  },
  "Luxação Patelar": {
    impression: "Deslocamento patelar compatível com luxação patelar.",
    appearance: ["Patela fora do sulco troclear.", "Deslocamento e rotação em relação ao eixo normal do membro.", "Aumento aparente da dimensão craniocaudal da patela na projeção lateral."],
    differentials: ["Posicionamento ou rotação inadequados.", "Subluxação patelar intermitente."],
    source: "Thrall, 6ª ed., cap. 19, pp. 772-773.",
    visual: { src: "/reference-images/luxacao-patelar-thrall-p773.png", alt: "Radiografia de joelho com luxação patelar lateral", caption: "A patela está deslocada lateralmente e sobreposta à tróclea femoral.", source: "Thrall, 6ª ed., Fig. 19-6, p. 773." },
  },
  "Efusão/ Derrame Pleural": {
    impression: "Achados radiográficos compatíveis com efusão pleural.",
    appearance: ["Alargamento das fissuras interlobares.", "Retração das margens pulmonares.", "Aumento difuso da radiopacidade torácica e perda variável do contorno cardíaco."],
    differentials: ["Espessamento pleural.", "Artefato conformacional da parede torácica.", "Massa pleural ou extrapleural."],
    source: "Thrall, 6ª ed., cap. 31, pp. 1222-1235.",
    visual: { src: "/reference-images/efusao-pleural-thrall-p1227.png", alt: "Radiografias torácicas de cão com efusão pleural moderada", caption: "Fissuras interlobares, retração pulmonar e aumento da radiopacidade variam conforme a projeção.", source: "Thrall, 6ª ed., Fig. 31-6, p. 1227." },
  },
  "Pneumotórax": {
    impression: "Achados radiográficos compatíveis com pneumotórax.",
    appearance: ["Ar livre no espaço pleural.", "Retração dos lobos pulmonares em relação à parede torácica.", "Separação entre coração e esterno e aumento da radiotransparência pleural."],
    differentials: ["Dobras cutâneas.", "Tórax muito profundo ou hipovolemia simulando elevação cardíaca.", "Bolhas ou cistos pulmonares."],
    source: "Thrall, 6ª ed., cap. 31, pp. 1236-1245.",
    visual: { src: "/reference-images/pneumotorax-thrall-p1238.png", alt: "Radiografias torácicas de cão com pneumotórax moderado", caption: "O ar pleural causa retração pulmonar dorsocaudal e separação entre coração e esterno.", source: "Thrall, 6ª ed., Fig. 31-16, p. 1238." },
  },
  "Corpo Estranho Intestinal": {
    impression: "Achados radiográficos sugestivos de corpo estranho gastrointestinal com possível obstrução.",
    appearance: ["Dilatação focal ou segmentar de alças intestinais.", "Conteúdo gasoso e de tecido mole com aspecto mosqueado.", "Plicatura intestinal quando há componente linear."],
    differentials: ["Íleo funcional.", "Enterite focal.", "Massa ou estenose intestinal."],
    source: "Thrall, 6ª ed., cap. 44, p. 1700.",
    visual: { src: "/reference-images/corpo-estranho-thrall-p1700.png", alt: "Radiografias abdominais com corpo estranho gastrointestinal linear", caption: "A redistribuição do gás evidencia corpo estranho e plicatura do duodeno proximal.", source: "Thrall, 6ª ed., Fig. 44-7, p. 1700." },
  },
};

function directImpression(title: string, raw: string) {
  const lower = raw.toLowerCase();
  if (lower.startsWith("imagens que sugerem") || lower.startsWith("sugestivo de") || lower.startsWith("sugestiva de")) {
    return `Achados radiográficos sugestivos de ${title.toLowerCase()}.`;
  }
  if (lower.startsWith("relacionado a") || lower.startsWith("relacionada a") || lower.startsWith("compatível com")) {
    return `Achados radiográficos compatíveis com ${title.toLowerCase()}.`;
  }
  return raw;
}

const references: Reference[] = [
  { id: "pre-laudo-cranio", title: "Pré-laudo Crânio", region: "Crânio", kind: "pre-laudo", model: cranioPreLaudo, impression: "Estruturas cranianas avaliadas sem alterações radiográficas dignas de nota.", appearance: ["Calota e estruturas ósseas preservadas.", "Cavidades, seios e bulas sem alterações.", "Articulações e estruturas dentárias habituais."], readingGuide: regionGuide["Crânio"], differentials: [], source: "Ebook 200 Descrições de Alterações Radiográficas, seção Pré-laudos." },
  ...ebookFindings.map((item, index) => {
    const parts = item.text.split(/\s+[–-]\s+(?=[A-ZÀ-Ú])/);
    const last = parts.at(-1)?.trim() || item.text;
    const description = parts[0]?.trim() || item.text;
    const detail = clinicalDetails[item.title] || {};
    const appearance = description.split(/,\s+/).map((part) => part.trim().replace(/[.;]$/, "")).filter(Boolean).slice(0, 4);
    return {
      id: `ebook-${index}`,
      title: item.title,
      region: item.region,
      kind: "alteração" as const,
      model: description,
      impression: directImpression(item.title, last),
      appearance,
      readingGuide: regionGuide[item.region] || regionGuide["Outros"],
      differentials: ["Correlacionar com sinais clínicos, histórico e exames complementares."],
      source: chapterByRegion[item.region] || chapterByRegion["Outros"],
      ...detail,
    };
  }),
  {
    id: "cenario-torax-normal",
    title: "Tórax dentro da normalidade",
    region: "Tórax",
    kind: "alteração",
    complete: true,
    model: `- Campos pulmonares de radiopacidade adequada e padrão pulmonar preservado.
- Silhueta traqueal de diâmetro e contornos preservados.
- Silhueta cardíaca de tamanho e contorno preservados.
- Mediastino cranial normoespesso e de radiopacidade ideal.
- Demais estruturas sem alterações radiográficas dignas de nota.`,
    impression: "Achados radiográficos torácicos dentro dos padrões de normalidade.",
    appearance: ["Campos pulmonares com radiopacidade e padrão preservados.", "Traqueia, coração e mediastino sem desvios ou alterações de contorno.", "Ausência de alterações pleurais ou de outras estruturas avaliadas."],
    readingGuide: regionGuide["Tórax"],
    differentials: ["Avaliar a qualidade técnica e a fase respiratória antes de concluir normalidade."],
    suggestedComment: "Correlacionar com os sinais clínicos; alterações discretas ou incipientes podem não ser radiograficamente evidentes.",
    source: "Cenário de tórax baseado em laudo do acervo pessoal, anonimizado (2026).",
  },
  {
    id: "cenario-torax-broncopneumopatia-cardiomegalia-diafragma",
    title: "Broncopneumopatia, cardiomegalia e alteração diafragmática",
    region: "Tórax",
    kind: "alteração",
    complete: true,
    model: `- Campos pulmonares discretamente opacificados por padrão intersticiobronquial, mais evidente em lobos craniais.
- Cúpula diafragmática direita projetada cranialmente, promovendo deslocamento contralateral da silhueta cardíaca.
- Silhueta traqueal de diâmetro e aspecto preservados.
- Silhueta cardíaca aumentada de tamanho, promovendo deslocamento dorsal da silhueta traqueal.
- Mediastino cranial normoespesso e de radiopacidade ideal.
- Demais estruturas sem alterações radiográficas dignas de nota.`,
    impression: "Broncopneumopatia inflamatória crônica discreta; cardiomegalia esquerda; alteração de cúpula diafragmática direita, tendo paralisia diafragmática unilateral como diagnóstico diferencial.",
    appearance: ["Padrão intersticiobronquial com predomínio cranial.", "Aumento cardíaco com deslocamento dorsal da traqueia.", "Cúpula diafragmática assimétrica e projetada cranialmente."],
    readingGuide: regionGuide["Tórax"],
    differentials: ["Processo infeccioso inicial nos lobos craniais.", "Outras causas de alteração de posição da cúpula diafragmática."],
    suggestedComment: "A critério clínico, sugere-se ecodopplercardiograma e acompanhamento radiográfico conforme a evolução clínica e respiratória.",
    source: "Cenário de tórax baseado em laudo do acervo pessoal, anonimizado (2026).",
  },
  {
    id: "cenario-torax-hernia-diafragmatica-trauma",
    title: "Hérnia diafragmática traumática e pneumomediastino",
    region: "Tórax",
    kind: "alteração",
    complete: true,
    model: `- Perda da definição das cúpulas diafragmáticas, com deslocamento cranial de órgãos abdominais sobrepondo-se aos campos pulmonares e deslocando a silhueta cardíaca.
- Conteúdo gasoso adjacente ao segmento traqueal cervical e distribuído pelo mediastino cranial, sem descontinuidade traqueal radiograficamente evidente.
- Tecidos moles laterais à parede torácica com acúmulo de conteúdo gasoso.
- Campos pulmonares passíveis de avaliação com aumento de radiopacidade e focos tendendo ao padrão alveolar.
- Demais estruturas sem alterações radiográficas dignas de nota.`,
    impression: "Hérnia diafragmática com herniação cranial de estruturas abdominais; pneumomediastino; enfisema subcutâneo; aumento de radiopacidade pulmonar sugestivo de contusão ou hemorragia pulmonar.",
    appearance: ["Perda do contorno diafragmático e presença de órgãos abdominais no tórax.", "Gás livre delineando estruturas do mediastino.", "Focos pulmonares intersticiais a alveolares em contexto traumático."],
    readingGuide: regionGuide["Tórax"],
    differentials: ["Pequena lesão traqueal não identificável radiograficamente.", "Perfuração da parede musculotorácica associada."],
    suggestedComment: "Recomenda-se estabilização clínica e controle radiográfico após as medidas terapêuticas, conforme a condição do paciente.",
    source: "Cenário de tórax baseado em laudo do acervo pessoal, anonimizado (2026).",
  },
  {
    id: "cenario-torax-metaplasia-ossea-acompanhamento",
    title: "Metaplasia óssea pulmonar em acompanhamento",
    region: "Tórax",
    kind: "alteração",
    complete: true,
    model: `- Múltiplas estruturas puntiformes de radiopacidade mineral, medindo menos de 2 mm, dispersas pelo parênquima pulmonar.
- Achados sem evidências radiográficas de progressão em comparação ao exame anterior, quando disponível.
- Coluna torácica e esterno devem ser descritos separadamente caso haja alterações concomitantes.
- Demais estruturas avaliadas sem alterações radiográficas dignas de nota.`,
    impression: "Múltiplos focos mineralizados estáveis no parênquima pulmonar, compatíveis com metaplasia óssea pulmonar (osteomas).",
    appearance: ["Focos minerais diminutos e múltiplos no parênquima pulmonar.", "Distribuição difusa, geralmente sem efeito de massa.", "Estabilidade temporal é um dado relevante para a conclusão."],
    readingGuide: regionGuide["Tórax"],
    differentials: ["Granulomas mineralizados.", "Metástases mineralizadas, conforme contexto clínico."],
    suggestedComment: "Quando houver exame anterior, descreva objetivamente a estabilidade ou progressão dos focos mineralizados.",
    source: "Cenário de tórax baseado em laudo do acervo pessoal, anonimizado (2026).",
  },
  {
    id: "cenario-torax-megaesofago-broncopneumopatia",
    title: "Megaesôfago e broncopneumopatia crônica",
    region: "Tórax",
    kind: "alteração",
    complete: true,
    model: `- Campos pulmonares discretamente opacificados por padrão intersticiobronquial.
- Esôfago dilatado por conteúdo gasoso em toda a sua extensão, associado a área de espessamento de tecidos moles em sua porção cranial.
- Silhueta traqueal de diâmetro e aspecto preservados.
- Silhueta cardíaca de tamanho e formato preservados.
- Mediastino cranial normoespesso e de radiopacidade ideal.
- Demais estruturas sem alterações radiográficas dignas de nota.`,
    impression: "Megaesôfago; espessamento parietal em porção cranial do esôfago, com diferenciais de pólipo, neoplasia ou inflamação; broncopneumopatia inflamatória crônica discreta.",
    appearance: ["Dilatação esofágica por gás em toda a extensão.", "Espessamento de tecidos moles no segmento esofágico cranial.", "Padrão intersticiobronquial discreto associado."],
    readingGuide: regionGuide["Tórax"],
    differentials: ["Pólipo esofágico.", "Processo neoplásico ou inflamatório esofágico.", "Pneumonia aspirativa, conforme distribuição pulmonar e sinais clínicos."],
    suggestedComment: "A critério clínico, sugere-se esofagograma e/ou endoscopia para melhor caracterização do esôfago, além de correlação com os sinais respiratórios.",
    source: "Cenário de tórax baseado em laudo do acervo pessoal, anonimizado (2026).",
  },
];

const regionOrder = ["Crânio", "Cervical", "Coluna", "Membros", "Coxal", "Tórax", "Abdômen", "Gestacional", "Outros"];
const regionModules: Record<string, { icon: string; description: string; tone: string; cover: string }> = {
  "Crânio": { icon: "/region-icons/cranio.webp", description: "Calota, cavidades nasais, bulas, dentes e articulações.", tone: "cranio", cover: "/region-covers/cranio.jpg" },
  "Cervical": { icon: "/region-icons/cervical.webp", description: "Faringe, laringe, traqueia e estruturas cervicais.", tone: "cervical", cover: "/region-covers/cervical.jpg" },
  "Coluna": { icon: "/region-icons/coluna.webp", description: "Alinhamento, discos, vértebras e alterações degenerativas.", tone: "coluna", cover: "/region-covers/coluna.jpg" },
  "Membros": { icon: "/region-icons/membros.webp", description: "Fraturas, lesões ósseas e doenças articulares.", tone: "membros", cover: "/region-covers/membros.jpg" },
  "Coxal": { icon: "/region-icons/coxal.webp", description: "Pelve, articulações coxofemorais e sacroilíacas.", tone: "coxal", cover: "/region-covers/coxal.jpg" },
  "Tórax": { icon: "/region-icons/torax.webp", description: "Pulmões, coração, pleura, mediastino e vias aéreas.", tone: "torax", cover: "/region-covers/torax.jpg" },
  "Abdômen": { icon: "/region-icons/abdomen.webp", description: "Órgãos, trato gastrointestinal e sistema urinário.", tone: "abdomen", cover: "/region-covers/abdomen.jpg" },
  "Gestacional": { icon: "/region-icons/gestacional.webp", description: "Avaliação gestacional, fetos e relação fetopélvica.", tone: "gestacional", cover: "/region-covers/gestacional.jpg" },
  "Outros": { icon: "/region-icons/outros.webp", description: "Achados diversos, artefatos e materiais radiopacos.", tone: "outros", cover: "/region-covers/outros.jpg" },
};

export default function Home() {
  const [region, setRegion] = useState("Todos");
  const [search, setSearch] = useState("");
  const [active, setActive] = useState<Reference | null>(null);
  const [fullText, setFullText] = useState("");
  const [drafts, setDrafts] = useState<Draft[]>([]);
  const [draftsLoaded, setDraftsLoaded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [saved, setSaved] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [openGuideModules, setOpenGuideModules] = useState<string[]>([]);
  const [confirmOpen, setConfirmOpen] = useState(true);
  const [pitfallsOpen, setPitfallsOpen] = useState(false);
  const [draftOpen, setDraftOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [recentLoaded, setRecentLoaded] = useState(false);
  const [compactSearch, setCompactSearch] = useState(false);
  const regionCarousel = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const stored = window.localStorage.getItem("atlasrad-drafts") || window.localStorage.getItem("radiovet-drafts");
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) setDrafts(parsed.filter((draft) => draft?.id && draft?.fullText));
        }
      } catch {
        window.localStorage.removeItem("atlasrad-drafts");
        window.localStorage.removeItem("radiovet-drafts");
      } finally {
        setDraftsLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (draftsLoaded) window.localStorage.setItem("atlasrad-drafts", JSON.stringify(drafts));
  }, [drafts, draftsLoaded]);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem("atlasrad-recent");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) setRecentIds(parsed.filter((id): id is string => typeof id === "string").slice(0, 8));
      }
    } catch {
      window.localStorage.removeItem("atlasrad-recent");
    } finally {
      setRecentLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (recentLoaded) window.localStorage.setItem("atlasrad-recent", JSON.stringify(recentIds));
  }, [recentIds, recentLoaded]);

  useEffect(() => {
    const updateCompactSearch = () => setCompactSearch(window.scrollY > 230);
    updateCompactSearch();
    window.addEventListener("scroll", updateCompactSearch, { passive: true });
    return () => window.removeEventListener("scroll", updateCompactSearch);
  }, []);

  useEffect(() => {
    if (!saved) return;
    const timer = window.setTimeout(() => setSaved(false), 2600);
    return () => window.clearTimeout(timer);
  }, [saved]);

  useEffect(() => {
    const restore = (state: AtlasRadHistoryState | undefined) => {
      if (!state || state.view === "library") {
        setActive(null);
        setGuideOpen(false);
        setRegion(state?.view === "library" ? state.region : "Todos");
        setSearch(state?.view === "library" ? state.search : "");
        setShowAll(state?.view === "library" ? Boolean(state.catalog) : false);
        scrollToTop();
        return;
      }
      if (state.view === "guide") {
        setActive(null);
        setGuideOpen(true);
        scrollToTop();
        return;
      }
      const item = references.find((reference) => reference.id === state.id);
      if (!item) return;
      setGuideOpen(false);
      setSaved(false);
      setConfirmOpen(true);
      setPitfallsOpen(false);
      setActive(item);
      setFullText(fullModelText(item));
      scrollToTop();
    };

    const current = window.history.state?.atlasrad as AtlasRadHistoryState | undefined;
    if (!current) window.history.replaceState(historyState({ view: "library", region: "Todos", search: "" }), "", window.location.href);
    else restore(current);

    const onPopState = (event: PopStateEvent) => restore(event.state?.atlasrad as AtlasRadHistoryState | undefined);
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  const visible = useMemo(() => references.filter((item) => {
    const text = `${item.title} ${item.region} ${item.model}`.toLowerCase();
    return (region === "Todos" || item.region === region) && text.includes(search.toLowerCase());
  }).sort((first, second) => first.title.localeCompare(second.title, "pt-BR", { sensitivity: "base" })), [region, search]);
  const continueItems = useMemo(() => {
    const recent = recentIds.map((id) => references.find((item) => item.id === id)).filter((item): item is Reference => Boolean(item));
    const fallback = regionOrder.map((module) => references.find((item) => item.region === module)).filter((item): item is Reference => Boolean(item));
    return [...recent, ...fallback.filter((item) => !recent.some((recentItem) => recentItem.id === item.id))].slice(0, 8);
  }, [recentIds]);
  const output = drafts.length ? drafts.map((draft) => formatReportText(draft.fullText)).join("\n\n") : formatReportText(`RELATÓRIO RADIOGRÁFICO
- [Adicione um modelo da biblioteca]

IMPRESSÕES DIAGNÓSTICAS
- [Impressão diagnóstica]

COMENTÁRIOS
- [Comentário]`);
  const activeContext = active ? getThrallContext(active.title, active.region) : null;
  const pushHistory = (state: AtlasRadHistoryState) => window.history.pushState(historyState(state), "", window.location.href);
  const goBack = () => {
    if (window.history.state?.atlasrad) window.history.back();
    else {
      setActive(null);
      setGuideOpen(false);
      scrollToTop();
    }
  };
  const openGuide = () => {
    pushHistory({ view: "guide" });
    setGuideOpen(true);
    scrollToTop();
  };
  const openWriter = (item: Reference) => {
    const existing = drafts.find((draft) => draft.id === item.id);
    setSaved(false);
    setConfirmOpen(true);
    setPitfallsOpen(false);
    setActive(item);
    setRecentIds((current) => [item.id, ...current.filter((id) => id !== item.id)].slice(0, 8));
    setFullText(existing ? formatReportText(existing.fullText) : fullModelText(item));
    pushHistory({ view: "reference", id: item.id });
    scrollToTop();
  };
  const openRegion = (nextRegion: string) => {
    setRegion(nextRegion);
    setSearch("");
    setShowAll(false);
    pushHistory({ view: "library", region: nextRegion, search: "" });
    scrollToTop();
  };
  const openAllCards = () => {
    setRegion("Todos");
    setSearch("");
    setShowAll(true);
    pushHistory({ view: "library", region: "Todos", search: "", catalog: true });
    scrollToTop();
  };
  const scrollRegions = (direction: -1 | 1) => {
    const row = regionCarousel.current;
    if (row) row.scrollBy({ left: direction * Math.max(260, row.clientWidth * 0.72), behavior: "smooth" });
  };
  const renderLearningCard = (item: Reference) => <article className={`learning-card course-style-card ${item.kind === "pre-laudo" ? "ready-model" : ""}`} key={item.id} role="button" tabIndex={0} aria-label={`Abrir ficha completa: ${item.title}`} onClick={() => openWriter(item)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); openWriter(item); } }}>
    <div className={`course-card-cover tone-${regionModules[item.region]?.tone || "outros"}`}>
      <img src={regionModules[item.region]?.cover} alt={`Radiografia ilustrativa da região ${item.region.toLowerCase()}`} loading="lazy" decoding="async" />
    </div>
    <div className="course-card-body">
      <div className="card-meta"><span>{item.kind === "pre-laudo" ? "PRÉ-LAUDO" : "FICHA DE ESTUDO"}</span><small>{getThrallContext(item.title, item.region).chapter}</small></div>
      <h3>{item.title}</h3>
      <p>{item.model}</p>
      <div className="card-impression"><b>Impressão direta</b><span>{item.impression}</span></div>
      <span className="card-open-link">Abrir conteúdo <b>→</b></span>
    </div>
  </article>;
  const saveDraft = () => {
    if (!active || !fullText.trim()) return;
    const draft = { id: active.id, title: active.title, region: active.region, fullText: formatReportText(fullText) };
    const nextDrafts = drafts.some((item) => item.id === draft.id) ? drafts.map((item) => item.id === draft.id ? draft : item) : [...drafts, draft];
    window.localStorage.setItem("atlasrad-drafts", JSON.stringify(nextDrafts));
    setDrafts(nextDrafts);
    setSaved(true);
    goBack();
  };
  const copy = async () => { await navigator.clipboard.writeText(formatReportText(output)); setCopied(true); window.setTimeout(() => setCopied(false), 1800); };

  if (guideOpen) return <main className="thrall-guide-page">
    <header><AtlasRadBrand compact /><p>Guia de interpretação</p><BookLinks/><button className="back" type="button" onClick={goBack}>← Voltar à biblioteca</button></header>
    <section className="guide-hero"><p className="eyebrow">SÍNTESE APLICADA ATLASRAD</p><h1>Entenda o sinal antes de concluir.</h1><p>Um roteiro prático para transformar a observação radiográfica em descrição, impressão e recomendação, reunindo técnica, trauma, ortopedia e raciocínio diferencial.</p><div className="guide-stats"><span><b>{references.length}</b> fichas relacionadas</span><span><b>{thrallStudyGuides.length}</b> módulos de leitura</span><span><b>1</b> biblioteca integrada</span></div></section>
    <section className="guide-shell">
      <aside className="guide-index"><p className="section-label">NESTE GUIA</p>{thrallStudyGuides.map((guide, index) => <a href={`#${guide.id}`} key={guide.id}><span>{String(index + 1).padStart(2, "0")}</span>{guide.title}</a>)}</aside>
      <section className="guide-modules">{thrallStudyGuides.map((guide, index) => { const expanded = openGuideModules.includes(guide.id); return <article className="guide-module" id={guide.id} key={guide.id}><div className="guide-module-head"><span>{String(index + 1).padStart(2, "0")}</span><div><p>{guide.chapters}</p><h2>{guide.title}</h2></div></div><p className="guide-introduction">{guide.introduction}</p><div className="guide-essentials"><p className="section-label">IDEIAS ESSENCIAIS</p><ul>{guide.essentials.map((item) => <li key={item}>{item}</li>)}</ul></div><button className="disclosure-button" type="button" aria-expanded={expanded} aria-controls={`guide-details-${guide.id}`} onClick={() => setOpenGuideModules((current) => expanded ? current.filter((id) => id !== guide.id) : [...current, guide.id])}>{expanded ? "Ocultar passo a passo e armadilhas" : "Ver passo a passo e armadilhas"}<span>{expanded ? "−" : "+"}</span></button>{expanded && <div className="guide-details" id={`guide-details-${guide.id}`}><div><p className="section-label">SEQUÊNCIA DE LEITURA</p><ol>{guide.sequence.map((item) => <li key={item}>{item}</li>)}</ol></div><div><p className="section-label">ARMADILHAS</p><ul>{guide.traps.map((item) => <li key={item}>{item}</li>)}</ul></div></div>}</article>; })}</section>
    </section>
  </main>;

  if (active) return <main className="writing-mode">
    <header><AtlasRadBrand compact /><p>Ficha de consulta</p><BookLinks/><button className="back" type="button" onClick={goBack}>← Voltar à biblioteca</button></header>
    <section className="writing-head"><p className="eyebrow">{active.kind === "pre-laudo" ? "MODELO PRONTO" : "ALTERAÇÃO RADIOGRÁFICA"} · {active.region.toUpperCase()}</p><h1>{active.title}</h1><p>Veja como a alteração aparece, consulte uma descrição completa e leve uma impressão diagnóstica direta para o seu rascunho.</p></section>
    <section className="clinical-grid">
      <section className="clinical-reference">
        <article className="ready-texts">
          <div className="ready-block"><p className="section-label">MODELO COMPLETO</p><p>{fullModelText(active)}</p></div>
        </article>
        <article className="recognition-card"><p className="section-label">COMO ESSA ALTERAÇÃO APARECE</p><h2>O que procurar na imagem</h2><ul>{active.appearance.map((item) => <li key={item}>{item}</li>)}</ul></article>
        {active.visual && <figure className="visual-reference"><img src={active.visual.src} alt={active.visual.alt} loading="lazy" decoding="async" /><figcaption><b>{active.visual.caption}</b></figcaption></figure>}
        {activeContext && <article className="thrall-context-card"><div className="thrall-context-head"><div><p className="section-label">CONTEXTO DE ESTUDO</p><h2>{activeContext.chapterTitle}</h2></div><span>{activeContext.chapter}</span></div><p className="thrall-summary">{activeContext.summary}</p><div className="thrall-explain"><div><p className="section-label">POR QUE APARECE ASSIM</p><p>{activeContext.mechanism}</p></div><div><p className="section-label">QUANDO OUTRO EXAME AJUDA</p><p>{activeContext.nextStep}</p></div></div><button className="disclosure-button" type="button" aria-expanded={confirmOpen} aria-controls="context-confirm-list" onClick={() => setConfirmOpen((current) => !current)}>O que confirmar antes de concluir<span>{confirmOpen ? "−" : "+"}</span></button>{confirmOpen && <ul className="context-disclosure-panel" id="context-confirm-list">{activeContext.confirm.map((item) => <li key={item}>{item}</li>)}</ul>}<button className="disclosure-button" type="button" aria-expanded={pitfallsOpen} aria-controls="context-pitfalls-list" onClick={() => setPitfallsOpen((current) => !current)}>Armadilhas e limitações<span>{pitfallsOpen ? "−" : "+"}</span></button>{pitfallsOpen && <ul className="context-disclosure-panel" id="context-pitfalls-list">{activeContext.pitfalls.map((item) => <li key={item}>{item}</li>)}</ul>}</article>}
        <article className="consult-card"><div><p className="section-label">ROTEIRO DE LEITURA</p><ul>{active.readingGuide.map((item) => <li key={item}>{item}</li>)}</ul></div><div><p className="section-label">DIFERENCIAIS E CUIDADOS</p><ul>{active.differentials.length ? active.differentials.map((item) => <li key={item}>{item}</li>) : <li>Não se aplica ao modelo de normalidade.</li>}</ul></div></article>
      </section>
      <article className="editor-card clinical-editor"><p className="section-label">ADAPTE PARA O SEU CASO</p><h2>Modelo completo</h2><p className="editor-help">Todo o conteúdo está dentro de uma única caixa. Ajuste o texto livremente e salve o conjunto completo.</p><label>Relatório, impressões e comentários<textarea className="full-model-editor" value={fullText} onChange={(event) => setFullText(event.target.value)} /></label><div className="writing-actions"><button type="button" className="secondary" onClick={goBack}>Cancelar</button><button type="button" className="primary" onClick={saveDraft}>Salvar modelo completo</button></div></article>
    </section>
  </main>;

  return <main className="portal">
    <header className="portal-header">
      <button className="header-home-button" type="button" onClick={() => openRegion("Todos")} aria-label="Voltar ao início"><AtlasRadBrand /></button>
      <label className={`portal-search portal-search-compact${compactSearch || region !== "Todos" || search || showAll ? " visible" : ""}`}><span>⌕</span><input aria-label="Buscar modelo no cabeçalho" value={search} onChange={(event) => { setSearch(event.target.value); setRegion("Todos"); setShowAll(false); }} placeholder="Pesquisar alteração, estrutura ou modelo" /></label>
        <div className="header-actions" role="group" aria-label="Acessos rápidos">
        <details className="materials-menu"><summary>Materiais</summary><div><BookLinks/></div></details>
        <button className="header-guide-button" type="button" onClick={openGuide}>Guia</button>
        <button className={`header-draft-button${draftOpen ? " active" : ""}`} type="button" onClick={() => setDraftOpen((current) => !current)}>Rascunho <span>{drafts.length}</span></button>
        </div>
    </header>
    <section className="portal-main">
      {saved && <div className="save-notice" role="status">Modelo salvo no seu rascunho.</div>}
      {region === "Todos" && !showAll && <section className="portal-hero">
        <div className="hero-copy"><p className="eyebrow">BIBLIOTECA DE RADIOLOGIA VETERINÁRIA</p><h1>Encontre o modelo certo<br/><em>para cada achado.</em></h1><p>Pesquise alterações, estruturas ou regiões e acesse descrições completas para estudar e adaptar ao seu caso.</p></div>
        <label className="hero-search"><span>⌕</span><input aria-label="Pesquisar na biblioteca" value={search} onChange={(event) => { setSearch(event.target.value); setRegion("Todos"); setShowAll(false); }} placeholder="Pesquisar alteração, estrutura ou modelo" /></label>
        <div className="hero-summary" aria-label="Resumo da biblioteca"><span><b>{references.length}</b> fichas</span><span><b>{regionOrder.length}</b> regiões</span><span><b>{thrallStudyGuides.length}</b> módulos de interpretação</span></div>
      </section>}

      {draftOpen && <section className="portal-draft"><div className="portal-section-head"><div><p className="section-label">MEU RASCUNHO</p><h2>Modelos salvos</h2></div><button type="button" onClick={() => setDraftOpen(false)}>Fechar ×</button></div>{drafts.length ? <div className="draft-list">{drafts.map((draft) => <button type="button" key={draft.id} onClick={() => { const item = references.find((reference) => reference.id === draft.id); if (item) openWriter(item); }}><span>{draft.region}</span>{draft.title}</button>)}</div> : <div className="draft-empty"><b>Ainda vazio.</b><p>Abra uma ficha e salve o modelo completo aqui.</p></div>}<pre>{output}</pre><div className="draft-actions"><button type="button" className="secondary" onClick={() => setDrafts([])} disabled={!drafts.length}>Limpar</button><button type="button" className="primary" onClick={copy} disabled={!drafts.length}>{copied ? "Copiado" : "Copiar modelo"}</button></div></section>}

      {search ? <section className="portal-library"><div className="portal-section-head"><div><p className="section-label">RESULTADOS DA BUSCA</p><h2>{visible.length} {visible.length === 1 ? "ficha encontrada" : "fichas encontradas"}</h2></div><button type="button" onClick={() => openRegion("Todos")}>Limpar busca ×</button></div>{visible.length ? <div className="reference-grid portal-results">{visible.map(renderLearningCard)}</div> : <div className="search-empty" role="status"><b>Nenhum modelo encontrado.</b><p>Tente outra alteração, estrutura ou região anatômica.</p></div>}</section>
      : region !== "Todos" ? <section className="portal-library module-library"><div className="module-library-cover"><img src={regionModules[region]?.cover} alt=""/><div><p className="section-label">MÓDULO DE ESTUDO</p><h2>{region}</h2><p>{regionModules[region]?.description}</p><span>{visible.length} {visible.length === 1 ? "ficha" : "fichas"} em ordem alfabética</span></div></div><div className="portal-section-head module-results-head"><div><h3>Fichas do módulo</h3></div><button type="button" onClick={() => openRegion("Todos")}>← Todas as regiões</button></div><div className="reference-grid portal-results">{visible.map(renderLearningCard)}</div></section>
      : showAll ? <section className="portal-library"><div className="portal-section-head"><div><p className="section-label">CATÁLOGO COMPLETO</p><h2>Todas as fichas</h2><p>{references.length} modelos organizados alfabeticamente.</p></div><button type="button" onClick={() => openRegion("Todos")}>← Voltar ao início</button></div><div className="reference-grid portal-results">{visible.map(renderLearningCard)}</div></section>
      : !search && <section className="home-dashboard">
        <section className="region-explorer" aria-labelledby="region-explorer-title">
          <div className="home-section-head"><div><p className="section-label">CONTEÚDOS DISPONÍVEIS</p><h2 id="region-explorer-title">Estude por região</h2><p>Escolha uma área anatômica para abrir todas as fichas relacionadas.</p></div><div className="region-carousel-actions"><button type="button" aria-label="Voltar regiões" onClick={() => scrollRegions(-1)}>←</button><button type="button" aria-label="Avançar regiões" onClick={() => scrollRegions(1)}>→</button></div></div>
          <div className="region-card-row" ref={regionCarousel}>{regionOrder.map((item) => { const count = references.filter((reference) => reference.region === item).length; return <button className="region-card" type="button" key={item} onClick={() => openRegion(item)} aria-label={`Abrir ${item}: ${count} fichas`}><img src={regionModules[item].icon} alt="" loading="lazy" decoding="async"/><span><b>{item}</b><small>{count} {count === 1 ? "ficha" : "fichas"}</small></span></button>; })}</div>
        </section>
        <section className="continue-section" aria-labelledby="continue-title">
          <div className="home-section-head"><div><p className="section-label">SUA BIBLIOTECA</p><h2 id="continue-title">{recentIds.length ? "Continuar estudando" : "Comece por aqui"}</h2><p>{recentIds.length ? "As últimas fichas abertas neste navegador." : "Uma seleção inicial com diferentes regiões anatômicas."}</p></div><button className="view-all" type="button" onClick={openAllCards}>Ver todas as fichas →</button></div>
          <div className="reference-grid continue-grid">{continueItems.map(renderLearningCard)}</div>
        </section>
      </section>}
    </section>
  </main>;
}
