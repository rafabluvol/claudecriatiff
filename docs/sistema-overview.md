# Sistema de Histórias IA para Educação Pública Brasileira
## Arquitetura, Currículo e Estratégia de Impacto

---

## 1. Visão do Produto

**Problema:** 50% dos estudantes brasileiros estão abaixo do nível básico de leitura (PISA 2022). O ensino público carece de ferramentas engajadoras que conectem a prática de leitura com o currículo oficial.

**Solução:** Plataforma de histórias geradas por IA, personalizadas por aluno, alinhadas ao currículo BNCC e calibradas para os descritores das avaliações externas (SAEB, Prova Brasil, avaliações estaduais).

**Proposta de Valor para Escolas Públicas:**
- Aumenta o engajamento e o tempo de leitura dos alunos
- Melhora o desempenho nos descritores do SAEB
- Gera relatórios automáticos alinhados com métricas de qualidade do MEC
- Contribui diretamente para a melhoria do IDEB da escola

---

## 2. Documentação Técnica Disponível

| Arquivo | Descrição |
|---|---|
| `bncc-lingua-portuguesa.json` | Habilidades e competências BNCC por ano (EF01-EF09), complexidade de histórias por série |
| `descritores-saeb-lingua-portuguesa.json` | Todos os descritores D1-D21 do SAEB para 5º e 9º ano com exemplos de questões |
| `avaliacoes-externas-brasil.json` | SAEB, Prova Brasil, ANA, ENEM, PISA, SARESP, SIMAVE, SPAECE e outros |
| `grade-curricular-integrada.json` | Grade por bimestre de LP + História + Geografia com temas de histórias sugeridos |
| `metricas-e-relatorios.json` | Definição de todas as métricas, estrutura de relatórios e modelo de dados |

---

## 3. Arquitetura do Sistema

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (Lovable)                       │
│                                                                   │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐             │
│  │  Aluno      │  │  Professor  │  │  Gestor/    │             │
│  │  Interface  │  │  Dashboard  │  │  Secretaria │             │
│  └──────┬──────┘  └──────┬──────┘  └──────┬──────┘             │
└─────────┼───────────────┼───────────────┼───────────────────────┘
          │               │               │
┌─────────▼───────────────▼───────────────▼───────────────────────┐
│                           API LAYER                               │
│                                                                   │
│  /stories  /questions  /progress  /reports  /curriculum          │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                         CORE SERVICES                             │
│                                                                   │
│  ┌──────────────────────┐  ┌──────────────────────────────────┐ │
│  │  Story Generator     │  │  Assessment Engine               │ │
│  │                      │  │                                  │ │
│  │  Input:              │  │  - Gera questões por descritor  │ │
│  │  - Ano escolar       │  │  - Calcula proficiência         │ │
│  │  - Bimestre          │  │  - Mapeia nível SAEB equivalente│ │
│  │  - Descritores alvo  │  │  - Recomenda histórias de reforço│ │
│  │  - Nível do aluno    │  │                                  │ │
│  │  - Tema preferido    │  └──────────────────────────────────┘ │
│  │  - Conteúdo história │                                        │
│  │  - Conteúdo geo      │  ┌──────────────────────────────────┐ │
│  │                      │  │  Reports Engine                  │ │
│  │  Output:             │  │                                  │ │
│  │  - Texto da história │  │  - Relatório aluno              │ │
│  │  - Questões D1-D21   │  │  - Relatório professor          │ │
│  │  - Descritores cobertos│ │  - Relatório gestor escola      │ │
│  │  - Vocab novo        │  │  - Relatório secretaria/governo │ │
│  └──────────────────────┘  └──────────────────────────────────┘ │
└─────────────────────────────┬───────────────────────────────────┘
                              │
┌─────────────────────────────▼───────────────────────────────────┐
│                           DATA LAYER                              │
│                                                                   │
│  PostgreSQL:                                                      │
│  alunos | historias | questoes | respostas | sessoes_leitura     │
│  proficiencia_aluno | escolas | turmas                           │
│                                                                   │
│  Cache (Redis):                                                   │
│  histórias por [ano+bimestre+nível] | métricas de turma          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 4. Fluxo de Geração de Histórias

```
1. CONTEXTO DO ALUNO
   └─► Ano escolar + Bimestre atual + Nível de proficiência estimado
   
2. CONTEXTO CURRICULAR (grade-curricular-integrada.json)
   └─► Conteúdo de LP, História e Geografia do bimestre
   
3. DESCRITORES PRIORITÁRIOS (descritores-saeb-lingua-portuguesa.json)
   └─► Descritores com menor taxa de acerto do aluno (personalização)
   
4. GERAÇÃO IA (Claude API)
   Prompt incluirá:
   - Regras BNCC (nível de vocabulário, extensão, elementos narrativos)
   - Conteúdo curricular do bimestre
   - Tema preferido do aluno (aventura/mistério/fantasia/humor)
   - Gênero textual solicitado
   - Descritores que a história deve cobrir
   
5. GERAÇÃO DE QUESTÕES (Claude API)
   - 5-10 questões por história
   - Cada questão mapeada para um descritor D1-D21
   - Distribuição por nível cognitivo (básico/intermediário/avançado)
   
6. ENTREGA AO ALUNO
   └─► História + Questões + Gamificação (pontos, badges, ranking)
   
7. ANÁLISE DE RESPOSTAS
   └─► Atualiza proficiência estimada + Alimenta relatórios
```

---

## 5. Estratégia de Vendas B2G (Business to Government)

### Público-Alvo
| Nível | Decisor | Argumento Principal |
|---|---|---|
| Municipal | Secretário Municipal de Educação | IDEB do município |
| Estadual | Secretaria Estadual de Educação | Melhoria nos resultados do SAEB/avaliação estadual |
| Federal | FNDE/MEC | Alinhamento com PNA e metas do PNE |
| Diretoria de escola | Diretor/Coordenador Pedagógico | Facilidade de uso + relatórios para inspetores |

### Principais Argumentos
1. **Alinhamento com SAEB/IDEB** — Cada história e questão mapeada aos descritores oficiais
2. **Redução do Déficit de Leitura** — 50% dos alunos estão abaixo do básico no PISA. Mostramos a trajetória de melhoria
3. **Integração Curricular** — LP + História + Geografia no mesmo conteúdo = reforço interdisciplinar
4. **Relatórios Automatizados** — A secretaria recebe dados de impacto sem custo adicional de avaliação
5. **Custo por Aluno** — Muito menor que qualquer intervenção presencial equivalente

### Evidências Necessárias para Contratos Públicos
- Piloto com 2-3 escolas por 6 meses com dados de before/after
- Correlação entre uso da plataforma e desempenho em avaliação bimestral da escola
- Relatório executivo com metodologia clara (para edital/processo licitatório)
- Alinhamento documentado com BNCC (este documento serve como base)

---

## 6. Roadmap de Desenvolvimento

### Fase 1 - MVP (Meses 1-3)
- [ ] Geração de histórias por IA para 5º e 9º ano (foco no SAEB)
- [ ] 5 questões por história alinhadas aos descritores
- [ ] Interface básica aluno (ler história + responder questões)
- [ ] Dashboard professor (taxa de acerto por descritor)
- [ ] Cobertura: 3 descritores SAEB (D1, D3, D11)

### Fase 2 - Expansão Curricular (Meses 4-6)
- [ ] Todos os anos EF01-EF09
- [ ] Integração de temas de História e Geografia por bimestre
- [ ] Cobertura completa dos 17 descritores (5º ano) e 21 descritores (9º ano)
- [ ] Sistema de recomendação por nível e descritor

### Fase 3 - Relatórios e B2G (Meses 7-9)
- [ ] Relatório executivo para secretarias
- [ ] Projeção IDEB
- [ ] Dashboard para gestores de escola
- [ ] Exportação PDF/Excel
- [ ] Piloto com escola pública parceira

### Fase 4 - Escala e IA Avançada (Meses 10-12)
- [ ] Personalização por perfil de aprendizado (aluno)
- [ ] Histórias adaptativas (nível da história muda conforme desempenho)
- [ ] App mobile offline (acesso sem internet - realidade das escolas públicas)
- [ ] Integração com sistema de matrícula municipal (via API)

---

## 7. Referências e Fontes Oficiais

| Documento | Órgão | URL |
|---|---|---|
| BNCC - Língua Portuguesa | MEC | http://basenacionalcomum.mec.gov.br |
| Matriz SAEB LP | INEP | https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/saeb |
| Resultados PISA 2022 | INEP/OCDE | https://www.gov.br/inep/pt-br/assuntos/noticias/pisa |
| Resultados IDEB 2023 | INEP | https://www.gov.br/inep/pt-br/areas-de-atuacao/pesquisas-estatisticas-e-indicadores/ideb |
| Política Nacional de Alfabetização | MEC | https://alfabetizacao.mec.gov.br |
| Plano Nacional de Educação | MEC | https://pne.mec.gov.br |
