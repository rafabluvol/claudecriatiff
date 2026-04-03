/**
 * Prompt Templates para Geração de Histórias e Questões
 * Sistema de Aprendizado IA - Língua Portuguesa
 *
 * Uso: Estes templates são usados com a Claude API (claude-sonnet-4-6)
 * para gerar histórias e questões alinhadas ao currículo BNCC + SAEB.
 */

// ---------------------------------------------------------------------------
// CONFIGURAÇÃO DE COMPLEXIDADE POR ANO ESCOLAR
// Fonte: bncc-lingua-portuguesa.json
// ---------------------------------------------------------------------------

const COMPLEXIDADE_POR_ANO = {
  EF01: { palavras_min: 50,  palavras_max: 150,  frases_por_par: "2-3",  vocabulario: "simples, palavras do cotidiano",               elementos: ["personagem principal", "lugar", "ação simples"] },
  EF02: { palavras_min: 100, palavras_max: 250,  frases_por_par: "3-4",  vocabulario: "simples com algumas palavras novas",            elementos: ["personagens", "lugar", "problema simples", "resolução"] },
  EF03: { palavras_min: 200, palavras_max: 400,  frases_por_par: "4-5",  vocabulario: "variado com contexto para inferência",          elementos: ["personagens múltiplos", "lugar e tempo", "conflito", "clímax", "resolução"] },
  EF04: { palavras_min: 300, palavras_max: 600,  frases_por_par: "5-6",  vocabulario: "rico com palavras de áreas do conhecimento",    elementos: ["narrador em 1ª e 3ª pessoa", "descrição de personagens", "ambientação detalhada", "subconflitos"] },
  EF05: { palavras_min: 400, palavras_max: 800,  frases_por_par: "6-8",  vocabulario: "amplo com polissemia e linguagem figurada",     elementos: ["ponto de vista", "ironia leve", "metáfora", "múltiplos personagens psicológicos"] },
  EF06: { palavras_min: 600, palavras_max: 1200, frases_por_par: "var.", vocabulario: "sofisticado com figuras de linguagem",           elementos: ["narrador com ponto de vista definido", "personagens complexos", "conflito psicológico", "simbolismo básico"] },
  EF07: { palavras_min: 800, palavras_max: 1500, frases_por_par: "var.", vocabulario: "literário com figuras de linguagem",             elementos: ["crítica social implícita", "humor e ironia", "personagens arquetípicos brasileiros"] },
  EF08: { palavras_min: 1000, palavras_max: 2000, frases_por_par: "var.", vocabulario: "refinado com intertextualidade",               elementos: ["intertextualidade", "metalinguagem", "estrutura não linear", "múltiplos narradores"] },
  EF09: { palavras_min: 1200, palavras_max: 2500, frases_por_par: "var.", vocabulario: "complexo, acadêmico e literário",               elementos: ["análise ideológica", "contexto histórico-cultural", "relações intertextuais"] },
};

// ---------------------------------------------------------------------------
// DESCRITORES SAEB — referência rápida para montar o prompt de questões
// Fonte: descritores-saeb-lingua-portuguesa.json
// ---------------------------------------------------------------------------

const DESCRITORES_SAEB = {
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
  // 9º ano adiciona D18-D21:
  D18: "Reconhecer o efeito de sentido decorrente do uso de figuras de linguagem (avançado)",
  D19: "Identificar o efeito de sentido que a seleção lexical produz no texto",
  D20: "Identificar efeitos de ironia ou humor em textos variados",
  D21: "Reconhecer o efeito de sentido decorrente do uso de variantes linguísticas (avançado)",
};

// ---------------------------------------------------------------------------
// TEMPLATE 1 — GERAÇÃO DE HISTÓRIA
// ---------------------------------------------------------------------------

/**
 * Monta o system prompt para geração de história.
 * Estático: define o papel e as regras invariáveis da IA.
 */
function buildStorySystemPrompt() {
  return `Você é um escritor especializado em literatura infantojuvenil brasileira e em educação.
Sua função é criar histórias em português brasileiro que:

1. Estejam alinhadas à Base Nacional Comum Curricular (BNCC) para Língua Portuguesa
2. Usem vocabulário, extensão e complexidade narrativa adequados ao ano escolar informado
3. Incorporem naturalmente conteúdos de História e/ou Geografia que o aluno está estudando no bimestre
4. Despertem engajamento e curiosidade por meio de personagens identificáveis e situações envolventes
5. Contenham elementos textuais que permitam elaborar questões nos descritores do SAEB indicados

Regras obrigatórias:
- Nunca use violência explícita, preconceito ou linguagem inapropriada
- Represente diversidade étnica, regional e social do Brasil de forma natural
- Evite estereótipos negativos sobre qualquer grupo
- O desfecho deve ser positivo ou reflexivo — nunca nihilista
- Escreva em português brasileiro, com registro adequado à faixa etária`;
}

/**
 * Monta o user prompt para geração de história.
 *
 * @param {Object} params
 * @param {string} params.ano_escolar        - "EF03", "EF05", "EF09", etc.
 * @param {number} params.bimestre           - 1, 2, 3 ou 4
 * @param {string[]} params.descritores_alvo - Ex.: ["D3", "D11", "D16"]
 * @param {string} params.conteudo_lp        - Conteúdo de LP do bimestre. Ex.: "Texto narrativo - conto"
 * @param {string} params.conteudo_historia  - Conteúdo de História do bimestre. Ex.: "Brasil Colonial"
 * @param {string} params.conteudo_geografia - Conteúdo de Geografia do bimestre. Ex.: "Nordeste brasileiro"
 * @param {string} params.genero_textual     - "conto" | "fábula" | "crônica" | "poema narrativo"
 * @param {string} params.tema_preferido     - "aventura" | "mistério" | "fantasia" | "humor" | "cotidiano"
 * @param {string} params.nivel_proficiencia - "basico" | "adequado" | "avancado"
 * @param {string[]} [params.palavras_novas] - Palavras para incorporar contextualmente (vocabulário novo)
 */
function buildStoryUserPrompt(params) {
  const {
    ano_escolar,
    bimestre,
    descritores_alvo,
    conteudo_lp,
    conteudo_historia,
    conteudo_geografia,
    genero_textual,
    tema_preferido,
    nivel_proficiencia,
    palavras_novas = [],
  } = params;

  const comp = COMPLEXIDADE_POR_ANO[ano_escolar];
  if (!comp) throw new Error(`Ano escolar inválido: ${ano_escolar}`);

  // Ajusta extensão pelo nível de proficiência
  const faixas = {
    basico:   { min: comp.palavras_min,                        max: Math.round(comp.palavras_min * 1.3) },
    adequado: { min: Math.round((comp.palavras_min + comp.palavras_max) / 2 * 0.9), max: Math.round((comp.palavras_min + comp.palavras_max) / 2 * 1.1) },
    avancado: { min: Math.round(comp.palavras_max * 0.85),     max: comp.palavras_max },
  };
  const extensao = faixas[nivel_proficiencia] ?? faixas.adequado;

  // Descritores formatados com sua descrição
  const descritoresFormatados = descritores_alvo
    .map(d => `  - ${d}: ${DESCRITORES_SAEB[d] ?? d}`)
    .join("\n");

  // Palavras novas formatadas
  const palavrasStr = palavras_novas.length > 0
    ? `\nPalavras para incorporar naturalmente ao texto (com contexto que permita inferir o significado):\n${palavras_novas.map(p => `  - "${p}"`).join("\n")}`
    : "";

  return `Crie uma história de ${genero_textual} para um aluno do ${ano_escolar.replace("EF", "")}º ano do Ensino Fundamental.

## PARÂMETROS CURRICULARES
- Ano escolar: ${ano_escolar} — ${bimestre}º Bimestre
- Conteúdo de Língua Portuguesa: ${conteudo_lp}
- Conteúdo de História: ${conteudo_historia}
- Conteúdo de Geografia: ${conteudo_geografia}

## PARÂMETROS DE LEITURA
- Gênero textual: ${genero_textual}
- Tema preferido pelo aluno: ${tema_preferido}
- Nível de proficiência: ${nivel_proficiencia}
- Extensão: entre ${extensao.min} e ${extensao.max} palavras
- Vocabulário: ${comp.vocabulario}
- Elementos narrativos obrigatórios: ${comp.elementos.join(", ")}
${palavrasStr}

## DESCRITORES SAEB QUE A HISTÓRIA DEVE PERMITIR AVALIAR
Os seguintes descritores devem estar presentes na estrutura do texto, de forma que questões sobre eles possam ser elaboradas:
${descritoresFormatados}

## FORMATO DE SAÍDA (JSON estrito)
Responda APENAS com JSON válido, sem markdown, sem texto fora do JSON:

{
  "titulo": "Título da história",
  "subtitulo": "Subtítulo opcional ou null",
  "genero_textual": "${genero_textual}",
  "ano_escolar": "${ano_escolar}",
  "bimestre": ${bimestre},
  "nivel_proficiencia": "${nivel_proficiencia}",
  "extensao_palavras": <número inteiro>,
  "texto": "Texto completo da história com parágrafos separados por \\n\\n",
  "descritores_cobertos": ${JSON.stringify(descritores_alvo)},
  "habilidades_bncc": ["EF__LP__", ...],
  "temas_historia": ["tema 1", "tema 2"],
  "temas_geografia": ["tema 1"],
  "vocabulario_novo": ["palavra1", "palavra2"],
  "resumo_pedagógico": "1-2 frases descrevendo o que o aluno pratica ao ler esta história"
}`;
}

// ---------------------------------------------------------------------------
// TEMPLATE 2 — GERAÇÃO DE QUESTÕES
// ---------------------------------------------------------------------------

/**
 * Monta o system prompt para geração de questões de múltipla escolha.
 */
function buildQuestionsSystemPrompt() {
  return `Você é um especialista em avaliação educacional e na Matriz de Referência do SAEB para Língua Portuguesa.
Sua função é criar questões de múltipla escolha rigorosas, alinhadas aos descritores do SAEB, a partir de histórias fornecidas.

Regras para elaborar questões de qualidade:
1. Cada questão deve avaliar exatamente o descritor informado — sem ambiguidade
2. O enunciado deve ser claro e sem pegadinhas desnecessárias para a faixa etária
3. Apenas UMA alternativa é correta — as outras devem ser plausíveis mas claramente erradas
4. As alternativas distratoras devem cobrir erros de interpretação comuns (não absurdos)
5. Para descritores de inferência (D2, D3), o texto deve ser necessário — a resposta não pode vir do senso comum
6. Para descritores de figuras de linguagem (D16), cite o trecho exato do texto na questão
7. Numere as alternativas como A), B), C), D)
8. Não use "Todas as alternativas" ou "Nenhuma das alternativas"`;
}

/**
 * Monta o user prompt para geração de questões.
 *
 * @param {Object} params
 * @param {string} params.historia_titulo    - Título da história
 * @param {string} params.historia_texto     - Texto completo da história
 * @param {string} params.ano_escolar        - "EF03", "EF05", etc.
 * @param {string[]} params.descritores      - Descritores para gerar questões. Ex.: ["D1","D3","D11"]
 * @param {number} params.questoes_por_descritor - Quantas questões por descritor (padrão: 1)
 * @param {string} params.nivel_proficiencia - "basico" | "adequado" | "avancado"
 */
function buildQuestionsUserPrompt(params) {
  const {
    historia_titulo,
    historia_texto,
    ano_escolar,
    descritores,
    questoes_por_descritor = 1,
    nivel_proficiencia = "adequado",
  } = params;

  const descritoresDetalhados = descritores
    .map(d => `  - ${d}: ${DESCRITORES_SAEB[d] ?? d}`)
    .join("\n");

  const totalQuestoes = descritores.length * questoes_por_descritor;

  // Dificuldade das questões conforme nível de proficiência
  const dificuldade = {
    basico:   "Questões de nível BÁSICO: respostas claramente localizáveis ou inferências simples",
    adequado: "Questões de nível ADEQUADO: exigem leitura atenta e inferência moderada",
    avancado: "Questões de nível AVANÇADO: exigem análise, inferência complexa ou identificação de recursos estilísticos",
  }[nivel_proficiencia] ?? "Questões de nível adequado";

  return `A partir da história abaixo, crie ${totalQuestoes} questão(ões) de múltipla escolha.

## HISTÓRIA
Título: "${historia_titulo}"

${historia_texto}

## PARÂMETROS DAS QUESTÕES
- Ano escolar: ${ano_escolar}
- Nível de dificuldade: ${dificuldade}
- Questões por descritor: ${questoes_por_descritor}

## DESCRITORES SAEB PARA AVALIAR
Crie ${questoes_por_descritor} questão(ões) para cada descritor abaixo:
${descritoresDetalhados}

## FORMATO DE SAÍDA (JSON estrito)
Responda APENAS com JSON válido, sem markdown, sem texto fora do JSON:

{
  "questoes": [
    {
      "id": 1,
      "descritor_saeb": "D__",
      "descricao_descritor": "...",
      "nivel_cognitivo": "Básico | Intermediário | Avançado",
      "enunciado": "Enunciado completo da questão, podendo citar trecho do texto entre aspas.",
      "alternativas": {
        "A": "Texto da alternativa A",
        "B": "Texto da alternativa B",
        "C": "Texto da alternativa C",
        "D": "Texto da alternativa D"
      },
      "resposta_correta": "A",
      "justificativa_pedagogica": "Por que essa é a resposta correta e por que as outras estão erradas",
      "trecho_de_referencia": "Trecho exato do texto que embasa a resposta (ou null)"
    }
  ]
}`;
}

// ---------------------------------------------------------------------------
// TEMPLATE 3 — ADAPTAÇÃO DE HISTÓRIA POR NÍVEL (reescrita)
// ---------------------------------------------------------------------------

/**
 * Adapta uma história existente para um nível de proficiência diferente.
 * Útil para gerar versões mais simples ou avançadas da mesma história.
 *
 * @param {Object} params
 * @param {string} params.historia_original   - Texto completo da história
 * @param {string} params.nivel_origem        - "basico" | "adequado" | "avancado"
 * @param {string} params.nivel_destino       - "basico" | "adequado" | "avancado"
 * @param {string} params.ano_escolar         - "EF03", "EF05", etc.
 */
function buildAdaptationPrompt(params) {
  const { historia_original, nivel_origem, nivel_destino, ano_escolar } = params;
  const comp = COMPLEXIDADE_POR_ANO[ano_escolar];

  const instrucoes = {
    avancado_para_adequado: "Simplifique o vocabulário mantendo as ideias principais. Reduza frases subordinadas complexas. Mantenha todos os elementos narrativos.",
    avancado_para_basico:   "Simplifique bastante o vocabulário. Use frases curtas e diretas. Mantenha apenas o conflito principal e a resolução.",
    adequado_para_basico:   "Simplifique o vocabulário. Reduza a complexidade das frases. Torne o conflito mais explícito.",
    adequado_para_avancado: "Enriqueça o vocabulário. Adicione figuras de linguagem (metáfora, comparação). Aprofunde a psicologia dos personagens.",
    basico_para_adequado:   "Expanda o vocabulário. Adicione mais detalhes de ambientação. Torne o conflito mais elaborado.",
    basico_para_avancado:   "Reescreva com vocabulário literário rico. Adicione figuras de linguagem, narrador com ponto de vista definido e subconflitos.",
  }[`${nivel_origem}_para_${nivel_destino}`] ?? "Adapte conforme o nível de destino.";

  return {
    system: `Você é um especialista em adaptação de textos literários para diferentes níveis de leitura, respeitando a BNCC.`,
    user: `Adapte a história abaixo do nível "${nivel_origem}" para o nível "${nivel_destino}" para alunos do ${ano_escolar.replace("EF","")}.

Extensão alvo: entre ${comp.palavras_min} e ${comp.palavras_max} palavras.
Vocabulário alvo: ${comp.vocabulario}
Elementos narrativos esperados: ${comp.elementos.join(", ")}

Instrução específica: ${instrucoes}

HISTÓRIA ORIGINAL:
${historia_original}

Responda APENAS com JSON válido:
{
  "titulo": "...",
  "nivel_adaptado": "${nivel_destino}",
  "extensao_palavras": <número>,
  "texto": "Texto adaptado completo com parágrafos separados por \\n\\n",
  "mudancas_realizadas": ["lista das principais mudanças feitas"]
}`,
  };
}

// ---------------------------------------------------------------------------
// TEMPLATE 4 — RECOMENDAÇÃO DE HISTÓRIA (para o engine de recomendação)
// ---------------------------------------------------------------------------

/**
 * Gera um prompt para recomendar histórias do acervo com base no perfil do aluno.
 *
 * @param {Object} params
 * @param {string} params.ano_escolar
 * @param {number} params.bimestre
 * @param {Object} params.desempenho_descritores - { D1: 0.8, D3: 0.4, D11: 0.5, ... }
 * @param {string[]} params.historias_ja_lidas    - IDs das histórias já lidas
 * @param {string} params.tema_preferido
 * @param {Object[]} params.acervo               - Lista de histórias disponíveis (metadados)
 */
function buildRecommendationPrompt(params) {
  const {
    ano_escolar,
    bimestre,
    desempenho_descritores,
    historias_ja_lidas,
    tema_preferido,
    acervo,
  } = params;

  // Identifica descritores com déficit (acerto < 60%)
  const descritores_deficit = Object.entries(desempenho_descritores)
    .filter(([, taxa]) => taxa < 0.6)
    .sort(([, a], [, b]) => a - b)  // piores primeiro
    .map(([d, taxa]) => `${d} (${Math.round(taxa * 100)}% de acerto)`);

  const acervo_filtrado = acervo
    .filter(h => !historias_ja_lidas.includes(h.id) && h.ano_escolar === ano_escolar)
    .slice(0, 20); // limita contexto

  return {
    system: `Você é um sistema de recomendação pedagógica especializado em personalização do ensino de Língua Portuguesa.`,
    user: `Recomende as 3 melhores histórias do acervo para este aluno, priorizando reforço nos descritores com déficit.

PERFIL DO ALUNO:
- Ano escolar: ${ano_escolar}, ${bimestre}º bimestre
- Tema preferido: ${tema_preferido}
- Histórias já lidas: ${historias_ja_lidas.length}
- Descritores com déficit (< 60% de acerto): ${descritores_deficit.join(", ") || "nenhum"}

ACERVO DISPONÍVEL:
${JSON.stringify(acervo_filtrado, null, 2)}

Responda APENAS com JSON válido:
{
  "recomendacoes": [
    {
      "historia_id": "...",
      "posicao": 1,
      "motivo_pedagogico": "Por que esta história é prioritária para este aluno agora",
      "descritores_trabalhados": ["D3", "D11"],
      "mensagem_para_aluno": "Frase motivadora curta, em linguagem adequada à faixa etária, para exibir na interface"
    }
  ]
}`,
  };
}

// ---------------------------------------------------------------------------
// EXEMPLO DE USO COMPLETO
// ---------------------------------------------------------------------------

/**
 * Exemplo de como montar e enviar os prompts para a Claude API.
 *
 * Instale o SDK: npm install @anthropic-ai/sdk
 */
async function exemploUsoCompleto() {
  // Importação dinâmica para não quebrar em ambientes sem o SDK instalado
  const Anthropic = (await import("@anthropic-ai/sdk")).default;
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  // --- Passo 1: Gerar história ---
  const storyParams = {
    ano_escolar: "EF05",
    bimestre: 2,
    descritores_alvo: ["D3", "D11", "D12", "D16"],
    conteudo_lp: "Texto narrativo - conto | Narrador em 1ª e 3ª pessoa | Figuras de linguagem",
    conteudo_historia: "Brasil Império | Independência do Brasil | Dom Pedro I",
    conteudo_geografia: "Sudeste brasileiro | Industrialização nascente",
    genero_textual: "conto",
    tema_preferido: "aventura",
    nivel_proficiencia: "adequado",
    palavras_novas: ["proclamação", "independência", "monarquia"],
  };

  const storyResponse = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 2048,
    system: buildStorySystemPrompt(),
    messages: [{ role: "user", content: buildStoryUserPrompt(storyParams) }],
  });

  const historia = JSON.parse(storyResponse.content[0].text);
  console.log("História gerada:", historia.titulo);

  // --- Passo 2: Gerar questões para a história ---
  const questionsParams = {
    historia_titulo: historia.titulo,
    historia_texto: historia.texto,
    ano_escolar: "EF05",
    descritores: ["D3", "D11", "D12", "D16"],
    questoes_por_descritor: 1,
    nivel_proficiencia: "adequado",
  };

  const questionsResponse = await client.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 3000,
    system: buildQuestionsSystemPrompt(),
    messages: [{ role: "user", content: buildQuestionsUserPrompt(questionsParams) }],
  });

  const questoes = JSON.parse(questionsResponse.content[0].text);
  console.log(`${questoes.questoes.length} questões geradas`);

  return { historia, questoes };
}

// ---------------------------------------------------------------------------
// EXPORTS
// ---------------------------------------------------------------------------

module.exports = {
  // Constantes de referência
  COMPLEXIDADE_POR_ANO,
  DESCRITORES_SAEB,

  // Builders de prompt
  buildStorySystemPrompt,
  buildStoryUserPrompt,
  buildQuestionsSystemPrompt,
  buildQuestionsUserPrompt,
  buildAdaptationPrompt,
  buildRecommendationPrompt,

  // Exemplo
  exemploUsoCompleto,
};
