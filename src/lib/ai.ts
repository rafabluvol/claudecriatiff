/**
 * ai.ts — Integração com a Claude API (Anthropic)
 *
 * Funções de geração de histórias, questões e adaptação de textos
 * para a plataforma CriaTiff Edu.
 *
 * Usa claude-opus-4-6 com streaming para geração de histórias (textos longos)
 * e adaptive thinking para geração de questões pedagógicas.
 *
 * Instale: npm install @anthropic-ai/sdk
 */

import Anthropic from "@anthropic-ai/sdk";

// ---------------------------------------------------------------------------
// TIPOS
// ---------------------------------------------------------------------------

export type AnoEscolar = "EF01" | "EF02" | "EF03" | "EF04" | "EF05" | "EF06" | "EF07" | "EF08" | "EF09";
export type NivelProficiencia = "basico" | "adequado" | "avancado";
export type GeneroTextual = "conto" | "fabula" | "cronica" | "poema_narrativo";
export type TemaPreferido = "aventura" | "misterio" | "fantasia" | "humor" | "cotidiano";

export interface ParametrosHistoria {
  ano_escolar: AnoEscolar;
  bimestre: 1 | 2 | 3 | 4;
  descritores_alvo: string[];       // Ex.: ["D3", "D11", "D16"]
  conteudo_lp: string;              // Ex.: "Texto narrativo - conto | Figuras de linguagem"
  conteudo_historia: string;        // Ex.: "Brasil Colonial | Ciclo do Açúcar"
  conteudo_geografia: string;       // Ex.: "Nordeste brasileiro | Biomas"
  genero_textual: GeneroTextual;
  tema_preferido: TemaPreferido;
  nivel_proficiencia: NivelProficiencia;
  palavras_novas?: string[];
}

export interface HistoriaGerada {
  titulo: string;
  subtitulo: string | null;
  genero_textual: string;
  ano_escolar: string;
  bimestre: number;
  nivel_proficiencia: string;
  extensao_palavras: number;
  texto: string;
  descritores_cobertos: string[];
  habilidades_bncc: string[];
  temas_historia: string[];
  temas_geografia: string[];
  vocabulario_novo: string[];
  resumo_pedagogico: string;
}

export interface Questao {
  id: number;
  descritor_saeb: string;
  descricao_descritor: string;
  nivel_cognitivo: "Básico" | "Intermediário" | "Avançado";
  enunciado: string;
  alternativas: { A: string; B: string; C: string; D: string };
  resposta_correta: "A" | "B" | "C" | "D";
  justificativa_pedagogica: string;
  trecho_referencia: string | null;
}

export interface QuestoesGeradas {
  questoes: Questao[];
}

// ---------------------------------------------------------------------------
// CONFIGURAÇÃO
// ---------------------------------------------------------------------------

const COMPLEXIDADE: Record<AnoEscolar, {
  palavras_min: number;
  palavras_max: number;
  vocabulario: string;
  elementos: string[];
}> = {
  EF01: { palavras_min: 50,   palavras_max: 150,  vocabulario: "simples, palavras do cotidiano",                 elementos: ["personagem principal", "lugar", "ação simples"] },
  EF02: { palavras_min: 100,  palavras_max: 250,  vocabulario: "simples com algumas palavras novas",             elementos: ["personagens", "lugar", "problema simples", "resolução"] },
  EF03: { palavras_min: 200,  palavras_max: 400,  vocabulario: "variado com contexto para inferência",           elementos: ["personagens múltiplos", "lugar e tempo", "conflito", "clímax", "resolução"] },
  EF04: { palavras_min: 300,  palavras_max: 600,  vocabulario: "rico com palavras de áreas do conhecimento",     elementos: ["narrador em 1ª e 3ª pessoa", "descrição de personagens", "ambientação detalhada"] },
  EF05: { palavras_min: 400,  palavras_max: 800,  vocabulario: "amplo com polissemia e linguagem figurada",      elementos: ["ponto de vista", "ironia leve", "metáfora", "múltiplos personagens"] },
  EF06: { palavras_min: 600,  palavras_max: 1200, vocabulario: "sofisticado com figuras de linguagem",           elementos: ["narrador com ponto de vista definido", "conflito psicológico", "simbolismo"] },
  EF07: { palavras_min: 800,  palavras_max: 1500, vocabulario: "literário com figuras de linguagem",             elementos: ["crítica social implícita", "humor e ironia", "personagens arquetípicos"] },
  EF08: { palavras_min: 1000, palavras_max: 2000, vocabulario: "refinado com intertextualidade",                 elementos: ["intertextualidade", "metalinguagem", "estrutura não linear"] },
  EF09: { palavras_min: 1200, palavras_max: 2500, vocabulario: "complexo, acadêmico e literário",                elementos: ["análise ideológica", "contexto histórico-cultural", "relações intertextuais"] },
};

const DESCRITORES_SAEB: Record<string, string> = {
  D1:  "Localizar informações explícitas em um texto",
  D2:  "Inferir o sentido de uma palavra ou expressão",
  D3:  "Inferir informação implícita em um texto",
  D4:  "Identificar o tema de um texto",
  D5:  "Distinguir um fato da opinião relativa a esse fato",
  D6:  "Identificar o efeito de sentido decorrente do uso da pontuação",
  D7:  "Identificar o efeito de sentido decorrente da escolha de uma palavra ou expressão",
  D8:  "Identificar a finalidade do texto",
  D9:  "Comparar textos que tratam do mesmo tema",
  D10: "Estabelecer relações entre partes do texto (coesão referencial)",
  D11: "Identificar o conflito gerador do enredo e os elementos da narrativa",
  D12: "Estabelecer relação causa/consequência entre partes do texto",
  D13: "Identificar a tese de um texto argumentativo",
  D14: "Distinguir a informação principal das secundárias",
  D15: "Reconhecer diferentes formas de tratar uma informação",
  D16: "Reconhecer o efeito de sentido decorrente do uso de figuras de linguagem",
  D17: "Reconhecer o efeito de sentido decorrente do uso de variantes linguísticas",
  D18: "Reconhecer o efeito de sentido de figuras de linguagem (avançado)",
  D19: "Identificar o efeito de sentido que a seleção lexical produz",
  D20: "Identificar efeitos de ironia ou humor em textos variados",
  D21: "Reconhecer o efeito de sentido decorrente do uso de variantes linguísticas (avançado)",
};

// ---------------------------------------------------------------------------
// CLIENTE ANTHROPIC
// Usa VITE_ANTHROPIC_API_KEY em projetos Vite/Lovable
// ---------------------------------------------------------------------------

function getClient(): Anthropic {
  const apiKey =
    (typeof import.meta !== "undefined" && (import.meta as any).env?.VITE_ANTHROPIC_API_KEY) ||
    process.env.ANTHROPIC_API_KEY;

  if (!apiKey) {
    throw new Error("VITE_ANTHROPIC_API_KEY ou ANTHROPIC_API_KEY não configurada.");
  }

  return new Anthropic({ apiKey, dangerouslyAllowBrowser: true });
}

// ---------------------------------------------------------------------------
// FUNÇÃO 1: GERAR HISTÓRIA (streaming)
// ---------------------------------------------------------------------------

/**
 * Gera uma história via Claude API com streaming.
 * O texto é entregue progressivamente via callback `onChunk`.
 *
 * @param params         Parâmetros curriculares e de nível do aluno
 * @param onChunk        Callback chamado a cada trecho de texto recebido
 * @param onComplete     Callback chamado ao final com o objeto completo
 */
export async function gerarHistoria(
  params: ParametrosHistoria,
  onChunk: (text: string) => void,
  onComplete: (historia: HistoriaGerada) => void,
): Promise<void> {
  const client = getClient();
  const comp = COMPLEXIDADE[params.ano_escolar];

  const faixas: Record<NivelProficiencia, { min: number; max: number }> = {
    basico:   { min: comp.palavras_min, max: Math.round(comp.palavras_min * 1.3) },
    adequado: { min: Math.round((comp.palavras_min + comp.palavras_max) / 2 * 0.9), max: Math.round((comp.palavras_min + comp.palavras_max) / 2 * 1.1) },
    avancado: { min: Math.round(comp.palavras_max * 0.85), max: comp.palavras_max },
  };
  const extensao = faixas[params.nivel_proficiencia];

  const descritoresFormatados = params.descritores_alvo
    .map(d => `  - ${d}: ${DESCRITORES_SAEB[d] ?? d}`)
    .join("\n");

  const palavrasStr = params.palavras_novas?.length
    ? `\nPalavras para incorporar naturalmente (com contexto que permita inferir o significado):\n${params.palavras_novas.map(p => `  - "${p}"`).join("\n")}`
    : "";

  const systemPrompt = `Você é um escritor especializado em literatura infantojuvenil brasileira e em educação.
Crie histórias em português brasileiro alinhadas à BNCC, com vocabulário e complexidade adequados ao ano escolar.
Incorpore naturalmente conteúdos de História e Geografia do bimestre.
Regras: sem violência explícita ou preconceito; represente diversidade brasileira; desfecho positivo ou reflexivo.`;

  const userPrompt = `Crie uma história de ${params.genero_textual} para um aluno do ${params.ano_escolar.replace("EF", "")}º ano do Ensino Fundamental.

## PARÂMETROS CURRICULARES
- Ano: ${params.ano_escolar} — ${params.bimestre}º Bimestre
- Língua Portuguesa: ${params.conteudo_lp}
- História: ${params.conteudo_historia}
- Geografia: ${params.conteudo_geografia}

## PARÂMETROS DE LEITURA
- Gênero: ${params.genero_textual}
- Tema preferido: ${params.tema_preferido}
- Nível: ${params.nivel_proficiencia}
- Extensão: entre ${extensao.min} e ${extensao.max} palavras
- Vocabulário: ${comp.vocabulario}
- Elementos narrativos: ${comp.elementos.join(", ")}
${palavrasStr}

## DESCRITORES SAEB QUE A HISTÓRIA DEVE PERMITIR AVALIAR
${descritoresFormatados}

## FORMATO DE SAÍDA (JSON estrito, sem markdown)
{
  "titulo": "...",
  "subtitulo": null,
  "genero_textual": "${params.genero_textual}",
  "ano_escolar": "${params.ano_escolar}",
  "bimestre": ${params.bimestre},
  "nivel_proficiencia": "${params.nivel_proficiencia}",
  "extensao_palavras": 0,
  "texto": "Texto completo com parágrafos separados por \\n\\n",
  "descritores_cobertos": [],
  "habilidades_bncc": [],
  "temas_historia": [],
  "temas_geografia": [],
  "vocabulario_novo": [],
  "resumo_pedagogico": "..."
}`;

  let fullText = "";

  const stream = client.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 4096,
    thinking: { type: "adaptive" },
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  for await (const event of stream) {
    if (
      event.type === "content_block_delta" &&
      event.delta.type === "text_delta"
    ) {
      fullText += event.delta.text;
      onChunk(event.delta.text);
    }
  }

  const finalMessage = await stream.finalMessage();

  // Extrai o JSON da resposta (pode haver texto antes/depois)
  const jsonMatch = fullText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Resposta da IA não contém JSON válido.");
  }

  const historia: HistoriaGerada = JSON.parse(jsonMatch[0]);
  onComplete(historia);
}

// ---------------------------------------------------------------------------
// FUNÇÃO 2: GERAR QUESTÕES
// ---------------------------------------------------------------------------

/**
 * Gera questões de múltipla escolha para uma história.
 * Usa adaptive thinking para maior qualidade pedagógica.
 *
 * @param historiaTitulo   Título da história
 * @param historiaTexto    Texto completo da história
 * @param anoEscolar       Ex.: "EF05"
 * @param descritores      Descritores SAEB alvo. Ex.: ["D3", "D11"]
 * @param nivel            Nível de proficiência do aluno
 */
export async function gerarQuestoes(
  historiaTitulo: string,
  historiaTexto: string,
  anoEscolar: AnoEscolar,
  descritores: string[],
  nivel: NivelProficiencia = "adequado",
): Promise<QuestoesGeradas> {
  const client = getClient();

  const dificuldade = {
    basico:   "BÁSICO: respostas claramente localizáveis ou inferências simples",
    adequado: "ADEQUADO: exigem leitura atenta e inferência moderada",
    avancado: "AVANÇADO: exigem análise, inferência complexa ou identificação de recursos estilísticos",
  }[nivel];

  const descritoresDetalhados = descritores
    .map(d => `  - ${d}: ${DESCRITORES_SAEB[d] ?? d}`)
    .join("\n");

  const systemPrompt = `Você é um especialista em avaliação educacional e na Matriz de Referência do SAEB para Língua Portuguesa.
Crie questões de múltipla escolha rigorosas e alinhadas aos descritores do SAEB.
Regras: apenas UMA alternativa correta; distratoras plausíveis mas claramente erradas; para D16 cite o trecho exato.`;

  const userPrompt = `A partir da história abaixo, crie ${descritores.length} questões de múltipla escolha (1 por descritor).

## HISTÓRIA
Título: "${historiaTitulo}"

${historiaTexto}

## PARÂMETROS
- Ano escolar: ${anoEscolar}
- Dificuldade: ${dificuldade}

## DESCRITORES (1 questão cada)
${descritoresDetalhados}

## FORMATO DE SAÍDA (JSON estrito, sem markdown)
{
  "questoes": [
    {
      "id": 1,
      "descritor_saeb": "D__",
      "descricao_descritor": "...",
      "nivel_cognitivo": "Básico",
      "enunciado": "...",
      "alternativas": { "A": "...", "B": "...", "C": "...", "D": "..." },
      "resposta_correta": "A",
      "justificativa_pedagogica": "...",
      "trecho_referencia": null
    }
  ]
}`;

  const response = await client.messages.create({
    model: "claude-opus-4-6",
    max_tokens: 4096,
    thinking: { type: "adaptive" },
    system: systemPrompt,
    messages: [{ role: "user", content: userPrompt }],
  });

  // Extrai o texto da resposta
  const textBlock = response.content.find(b => b.type === "text");
  if (!textBlock || textBlock.type !== "text") {
    throw new Error("Nenhum bloco de texto na resposta da IA.");
  }

  const jsonMatch = textBlock.text.match(/\{[\s\S]*\}/);
  if (!jsonMatch) {
    throw new Error("Resposta não contém JSON válido.");
  }

  return JSON.parse(jsonMatch[0]) as QuestoesGeradas;
}

// ---------------------------------------------------------------------------
// FUNÇÃO 3: ADAPTAR HISTÓRIA POR NÍVEL
// ---------------------------------------------------------------------------

/**
 * Adapta uma história existente para um nível de proficiência diferente.
 * Útil para gerar versões básica/avançada da mesma história para uma turma heterogênea.
 *
 * @param textoOriginal    Texto completo da história
 * @param nivelOrigem      Nível atual do texto
 * @param nivelDestino     Nível para o qual adaptar
 * @param anoEscolar       Ano escolar do aluno
 * @param onChunk          Callback para streaming do texto adaptado
 */
export async function adaptarHistoria(
  textoOriginal: string,
  nivelOrigem: NivelProficiencia,
  nivelDestino: NivelProficiencia,
  anoEscolar: AnoEscolar,
  onChunk: (text: string) => void,
): Promise<{ texto_adaptado: string; mudancas: string[] }> {
  const client = getClient();
  const comp = COMPLEXIDADE[anoEscolar];

  const instrucoes: Record<string, string> = {
    "avancado_basico":   "Simplifique bastante o vocabulário. Use frases curtas e diretas. Mantenha apenas o conflito principal.",
    "avancado_adequado": "Simplifique o vocabulário. Reduza frases subordinadas complexas. Mantenha todos os elementos narrativos.",
    "adequado_basico":   "Simplifique o vocabulário. Reduza a complexidade das frases. Torne o conflito mais explícito.",
    "adequado_avancado": "Enriqueça o vocabulário. Adicione figuras de linguagem. Aprofunde a psicologia dos personagens.",
    "basico_adequado":   "Expanda o vocabulário. Adicione mais detalhes de ambientação. Torne o conflito mais elaborado.",
    "basico_avancado":   "Reescreva com vocabulário literário rico. Adicione figuras de linguagem e subconflitos.",
  };

  const chave = `${nivelOrigem}_${nivelDestino}`;
  const instrucao = instrucoes[chave] ?? "Adapte conforme o nível de destino.";

  const userPrompt = `Adapte esta história do nível "${nivelOrigem}" para "${nivelDestino}" para alunos do ${anoEscolar.replace("EF","")}º ano.

Extensão alvo: entre ${comp.palavras_min} e ${comp.palavras_max} palavras.
Vocabulário alvo: ${comp.vocabulario}
Instrução: ${instrucao}

HISTÓRIA ORIGINAL:
${textoOriginal}

Responda APENAS com JSON válido:
{
  "titulo": "...",
  "nivel_adaptado": "${nivelDestino}",
  "extensao_palavras": 0,
  "texto": "Texto adaptado com parágrafos separados por \\n\\n",
  "mudancas_realizadas": ["mudança 1", "mudança 2"]
}`;

  const stream = client.messages.stream({
    model: "claude-opus-4-6",
    max_tokens: 4096,
    messages: [{ role: "user", content: userPrompt }],
  });

  let fullText = "";
  for await (const event of stream) {
    if (event.type === "content_block_delta" && event.delta.type === "text_delta") {
      fullText += event.delta.text;
      onChunk(event.delta.text);
    }
  }

  const jsonMatch = fullText.match(/\{[\s\S]*\}/);
  if (!jsonMatch) throw new Error("Resposta não contém JSON válido.");

  const result = JSON.parse(jsonMatch[0]);
  return { texto_adaptado: result.texto, mudancas: result.mudancas_realizadas ?? [] };
}

// ---------------------------------------------------------------------------
// FUNÇÃO 4: CALCULAR PROFICIÊNCIA ESTIMADA
// ---------------------------------------------------------------------------

/**
 * Calcula o nível equivalente SAEB do aluno com base nas respostas.
 * Algoritmo simples de ponderação por nível cognitivo dos descritores.
 *
 * @param respostas  Array de { descritor, correta, nivel_cognitivo }
 * @returns          Nível 1-8 (escala SAEB) e pontuação estimada
 */
export function calcularProficiencia(
  respostas: Array<{
    descritor: string;
    correta: boolean;
    nivel_cognitivo: "Básico" | "Intermediário" | "Avançado";
  }>
): { nivel: number; pontuacao: number; taxa_acerto: number } {
  if (respostas.length === 0) return { nivel: 0, pontuacao: 150, taxa_acerto: 0 };

  const pesos = { Básico: 1, Intermediário: 1.5, Avançado: 2 };

  let somaPonderada = 0;
  let totalPeso = 0;

  for (const r of respostas) {
    const peso = pesos[r.nivel_cognitivo] ?? 1;
    totalPeso += peso;
    if (r.correta) somaPonderada += peso;
  }

  const taxaAcerto = somaPonderada / totalPeso;
  const taxaSimples = respostas.filter(r => r.correta).length / respostas.length;

  // Mapeia taxa de acerto ponderada para escala SAEB (150-400)
  const pontuacao = Math.round(150 + taxaAcerto * 250);

  // Mapeia para nível 1-8
  const nivel =
    pontuacao < 150 ? 1 :
    pontuacao < 175 ? 2 :
    pontuacao < 200 ? 3 :
    pontuacao < 225 ? 4 :
    pontuacao < 250 ? 5 :
    pontuacao < 275 ? 6 :
    pontuacao < 300 ? 7 : 8;

  return { nivel, pontuacao, taxa_acerto: Math.round(taxaSimples * 100) };
}

// ---------------------------------------------------------------------------
// EXPORTS ADICIONAIS (constantes úteis para a UI)
// ---------------------------------------------------------------------------

export { COMPLEXIDADE, DESCRITORES_SAEB };
