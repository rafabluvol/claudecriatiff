# Prompt de Inicialização — CriaTiff Edu (Lovable)

Cole este prompt no chat do Lovable para criar o projeto completo.

---

## PROMPT PARA O LOVABLE

```
Crie um sistema web completo chamado "CriaTiff Edu" — uma plataforma de histórias geradas por IA para escolas públicas brasileiras, alinhada à BNCC e ao SAEB.

## STACK
- React + TypeScript + Tailwind CSS + shadcn/ui
- Supabase (autenticação + banco de dados PostgreSQL)
- Claude API (@anthropic-ai/sdk) para geração de histórias e questões
- React Router para navegação

## BANCO DE DADOS (Supabase)
Crie as seguintes tabelas SQL:

```sql
-- Escolas
create table escolas (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  municipio text not null,
  estado text not null,
  codigo_inep text unique,
  rede text check (rede in ('municipal','estadual','federal')),
  ideb_atual numeric(3,1),
  ideb_meta numeric(3,1),
  created_at timestamptz default now()
);

-- Turmas
create table turmas (
  id uuid primary key default gen_random_uuid(),
  escola_id uuid references escolas(id) on delete cascade,
  professor_id uuid references auth.users(id),
  ano_escolar text not null check (ano_escolar in ('EF01','EF02','EF03','EF04','EF05','EF06','EF07','EF08','EF09')),
  bimestre_atual int check (bimestre_atual between 1 and 4),
  ano_letivo int not null default extract(year from now()),
  nome text not null,
  created_at timestamptz default now()
);

-- Perfis de usuário
create table perfis (
  id uuid primary key references auth.users(id) on delete cascade,
  tipo text not null check (tipo in ('aluno','professor','gestor','admin')),
  nome text not null,
  escola_id uuid references escolas(id),
  turma_id uuid references turmas(id),
  ano_escolar text,
  tema_preferido text default 'aventura' check (tema_preferido in ('aventura','misterio','fantasia','humor','cotidiano')),
  nivel_proficiencia text default 'adequado' check (nivel_proficiencia in ('basico','adequado','avancado')),
  created_at timestamptz default now()
);

-- Histórias geradas
create table historias (
  id uuid primary key default gen_random_uuid(),
  titulo text not null,
  texto text not null,
  genero_textual text not null,
  ano_escolar text not null,
  bimestre int not null,
  nivel_proficiencia text not null,
  extensao_palavras int,
  descritores_saeb text[] default '{}',
  habilidades_bncc text[] default '{}',
  temas_historia text[] default '{}',
  temas_geografia text[] default '{}',
  vocabulario_novo text[] default '{}',
  resumo_pedagogico text,
  created_at timestamptz default now()
);

-- Questões
create table questoes (
  id uuid primary key default gen_random_uuid(),
  historia_id uuid references historias(id) on delete cascade,
  enunciado text not null,
  alternativas jsonb not null,
  resposta_correta text not null check (resposta_correta in ('A','B','C','D')),
  descritor_saeb text not null,
  nivel_cognitivo text not null,
  justificativa_pedagogica text,
  trecho_referencia text,
  created_at timestamptz default now()
);

-- Sessões de leitura
create table sessoes_leitura (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references auth.users(id),
  historia_id uuid references historias(id),
  iniciou_em timestamptz default now(),
  finalizou_em timestamptz,
  tempo_leitura_minutos int,
  concluida boolean default false,
  fora_horario_escolar boolean default false
);

-- Respostas dos alunos
create table respostas (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references auth.users(id),
  questao_id uuid references questoes(id),
  sessao_id uuid references sessoes_leitura(id),
  alternativa_escolhida text check (alternativa_escolhida in ('A','B','C','D')),
  correta boolean not null,
  tempo_resposta_segundos int,
  descritor_saeb text,
  respondida_em timestamptz default now()
);

-- Proficiência estimada do aluno
create table proficiencia_aluno (
  id uuid primary key default gen_random_uuid(),
  aluno_id uuid references auth.users(id),
  data_avaliacao date default current_date,
  nivel_equivalente_saeb int check (nivel_equivalente_saeb between 1 and 8),
  pontuacao_estimada numeric(5,1),
  bimestre int,
  ano_letivo int,
  calculado_em timestamptz default now()
);
```

## AUTENTICAÇÃO
Use Supabase Auth com login por email/senha. Ao criar conta, o usuário escolhe o perfil (aluno, professor, gestor). Redirecione para o dashboard correto após o login.

## VARIÁVEIS DE AMBIENTE
```
VITE_SUPABASE_URL=...
VITE_SUPABASE_ANON_KEY=...
VITE_ANTHROPIC_API_KEY=...
```

## TELAS E COMPONENTES

### 1. Landing Page (`/`)
- Hero com título "Histórias que ensinam, dados que comprovam"
- Subtítulo: "Plataforma IA de leitura alinhada à BNCC e ao SAEB para escolas públicas"
- 3 cards de benefícios: Engajamento, Alinhamento SAEB, Relatórios para governo
- CTA: "Começar grátis" → /cadastro
- Navbar com logo "CriaTiff Edu" e links Login / Cadastro

### 2. Login (`/login`) e Cadastro (`/cadastro`)
- Formulário limpo com Supabase Auth
- Cadastro: nome, email, senha, tipo de perfil (aluno/professor/gestor), escola

### 3. Dashboard do Aluno (`/aluno`)
- Boas-vindas com nome e nível atual (badge colorido: Básico/Adequado/Avançado)
- Card "Próxima história" com botão "Ler agora"
- Barra de progresso "Histórias lidas esta semana: X/5"
- Conquistas (badges): "Leitor Iniciante", "5 histórias", "10 histórias", etc.
- Lista de histórias recentes com status (lida ✓ / pendente)

### 4. Leitor de História (`/historia/:id`)
- Exibe o texto da história em fonte legível (Inter, tamanho 18px, line-height 1.8)
- Timer oculto que conta tempo de leitura
- Botão "Responder questões" que aparece após 60% do scroll
- Indicador de progresso de leitura (barra no topo)
- Após ler: transição suave para a tela de questões

### 5. Questões (`/historia/:id/questoes`)
- Uma questão por tela (não todas de uma vez)
- Enunciado em destaque
- 4 alternativas A/B/C/D com radio buttons grandes (fácil de clicar em mobile)
- Feedback imediato após resposta: ✓ verde (correta) ou ✗ vermelho (errada) com explicação
- Progresso: "Questão 2 de 5"
- Ao final: tela de resultado com pontuação e palavras novas aprendidas

### 6. Gerador de Histórias — Professor (`/professor/gerar`)
- Formulário com:
  - Ano escolar (dropdown EF01-EF09)
  - Bimestre (1-4)
  - Gênero textual (conto, fábula, crônica, poema narrativo)
  - Tema preferido (aventura, mistério, fantasia, humor, cotidiano)
  - Nível de proficiência (básico, adequado, avançado)
  - Descritores SAEB alvo (checkboxes D1-D17 para 5º ano, D1-D21 para 9º)
- Botão "Gerar História" → chama Claude API via streaming
- Área de preview com skeleton loading e texto aparecendo progressivamente
- Após geração: botões "Salvar para turma" e "Gerar questões"

### 7. Dashboard do Professor (`/professor`)
- Cards de métricas da turma:
  - Total de alunos ativos (última semana)
  - Média de acerto geral
  - Histórias lidas no bimestre
  - Alunos em risco (nível < básico)
- Heatmap de acerto por descritor SAEB (D1-D17):
  - Verde = >70% | Amarelo = 50-70% | Vermelho = <50%
- Lista de alunos com desempenho e último acesso
- Botão de alerta para alunos sem acesso há 7+ dias

### 8. Dashboard do Gestor / Secretaria (`/gestor`)
- Visão por escola ou por rede de escolas
- Gráfico de linha: evolução da proficiência média por bimestre
- Tabela ranking de escolas por engajamento e desempenho
- Card "Projeção de Impacto no IDEB"
- Botão "Exportar Relatório PDF"

## COMPONENTES COMPARTILHADOS
- `NivelBadge`: badge colorido (Básico=laranja, Adequado=azul, Avançado=verde)
- `DescritorHeatmap`: grid visual de descritores com cores por taxa de acerto
- `ProgressBar`: barra de progresso animada
- `HistoriaCard`: card com título, gênero, nível, tempo estimado de leitura
- `LoadingStory`: skeleton animado durante geração IA

## CHAMADAS À CLAUDE API
Crie o arquivo `src/lib/ai.ts` com funções:
- `gerarHistoria(params)` — streaming com claude-opus-4-6
- `gerarQuestoes(historia, descritores)` — retorna JSON com questões
- `adaptarHistoria(texto, nivelOrigem, nivelDestino)` — adapta complexidade

Use streaming obrigatório na geração de histórias (textos longos). Retorne o texto progressivamente via callback `onChunk(text)`.

## ESTILO E UX
- Cores primárias: azul educacional (#2563EB) + verde sucesso (#16A34A)
- Fonte: Inter para UI, Georgia/serif para o texto das histórias
- Layout responsivo: funciona em tablet (escolas usam tablets)
- Modo de leitura: fundo levemente amarelado (#FEFCE8) para conforto visual
- Animações suaves com Framer Motion nas transições de questão

## ROTEAMENTO
```
/                     Landing page
/login                Login
/cadastro             Cadastro
/aluno                Dashboard aluno
/aluno/historia/:id   Leitor
/aluno/historia/:id/questoes  Questões
/professor            Dashboard professor
/professor/gerar      Gerador de histórias
/professor/turma/:id  Detalhes da turma
/gestor               Dashboard gestor/secretaria
```
```

