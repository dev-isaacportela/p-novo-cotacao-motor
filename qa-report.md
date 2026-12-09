# QA — Motor de Cotações · telas de licitação — 2026-12-09

Veredito: **REPROVADO** na entrada · **APROVADO COM RESSALVAS** depois das correções desta branch, com 1 pendência crítica que não é do front (achado 2)
Telas: 7 (27 estados) · Viewports: 375 / 768 / 1440 · Temas: claro e escuro · Achados: 2 críticos, 9 altos, 12 médios, 4 baixos

Norma: skill `qa-ui` e `docs/design.md` (§5, §9.7, §13, §14). Ambiente: simulador Mitra local + motor Java local com
PostgreSQL e dados de teste; nada foi executado contra produção.

Estado depois das correções: 19 corrigidos · 2 corrigidos em parte · 4 do kit de design (não se corrige neste projeto) · 1 contornado aqui · 1 aceito.

| # | Sev. | Tela | Viewport | Problema | Evidência | Correção | Estado |
|---|------|------|----------|----------|-----------|----------|--------|
| 1 | Crítico | /licitacoes/cofre | todos | "Nova validade" nunca gravava em documento sem arquivo: o motor respondia HTTP 500 (NullPointerException no `PATCH /api/documentos/{id}`) | rede: `status 500` na SF gateway | `findFirst()` antes do `map` em `DocumentoController.atualizar` (repositório `cotacao-motor`, PR próprio) + caso em `LicitacaoApiTest` | Corrigido no motor; o caso JUnit não rodou aqui (sem Docker) |
| 2 | Crítico | /licitacoes/:id | todos | Licitação com edital escaneado (`SEM_TEXTO_EDITAL`) não tem caminho para a proposta: a conciliação não roda e a RN-011 bloqueia. A tela dizia "Atualize em instantes" com o botão desabilitado para sempre | `qa-screens/07-analise-sem-texto-1440-antes.png` → `-depois.png` | Tela passou a dizer a verdade (`proximoPasso(..., semTexto)` em `src/lib/licitacao.ts`). O beco em si é do motor: `LeituraCompletaService.java:94` marca e não enfileira a conciliação; `ConciliacaoService.avancar` exige a etapa de conciliação | **Em parte**: mensagem corrigida; falta decisão de produto (spec 006) sobre como seguir com leitura humana |
| 3 | Alto | /licitacoes/:id | 375 | Página inteira rola para o lado (100 px): a faixa de 5 abas é `w-fit` e passa da tela | `qa-screens/01-analise-historico-375-antes.png` → `-depois.png` | `TabsList` do vocabulário rola por dentro (`src/components/page.tsx`, seção 8.8) | Corrigido |
| 4 | Alto | /painel | 375 | Gráfico "Funil por camada" vaza 66 px e empurra a página | `qa-screens/02-painel-375-antes.png` → `-depois.png` | `min-w-0` no `PainelGrafico` | Corrigido |
| 5 | Alto | /licitacoes/:id/proposta | 768, 1440 | Diálogo "Registrar resultado": o `max-w-4xl` da tela perde para o `sm:max-w-lg` do kit; coluna "Preço vencedor" cortada | `qa-screens/03-resultado-768-antes.png` → `-depois.png` | `DialogContent largura="larga"` no vocabulário | Corrigido |
| 6 | Alto | /licitacoes/cofre | todos | "Nova validade" abria `window.prompt` do navegador pedindo data digitada (§14: diálogo nativo) | funcional: diálogo nativo capturado | Diálogo do sistema com `<input type="date">` | Corrigido |
| 7 | Alto | /painel | 768, 1440 | Bloco de licitações com 8 KPIs, um gráfico esticado de ponta a ponta e sem o par Gráfico/Tabela (§9.7) | `qa-screens/05-painel-1440-antes.png` → `-depois.png` | 4 KPIs, dois gráficos lado a lado com `AlternaVisao`, demais números em `Fatos` e duas tabelas | Corrigido |
| 8 | Alto | /licitacoes/cofre | 768 | Formulário "Guardar documento": a dica de um campo cai em cima do rótulo do seguinte | `qa-screens/04-cofre-768-antes.png` → `-depois.png` | Formulário em `Panel` + `GradeCampos colunas={3}` | Corrigido |
| 9 | Alto | /licitacoes/:id/proposta | 375 | Cabeçalho grudento ocupa um terço da tela ao rolar; resumo em `Definicoes` esticado (emenda de 2026-10-30 pede `Fatos`) | `qa-screens/06-proposta-375-antes.png` → `-depois.png` | `CabecalhoFixo` gruda só a partir de `lg`; resumo em `Fatos` | Corrigido |
| 10 | Alto | /licitacoes, /licitacoes/funil, /licitacoes/atas | todos | Linha de tabela abre por clique, mas não há caminho pelo teclado | funcional: Tab não alcançava a linha | `LinhaAbre` + `TextLink` no identificador da linha | Corrigido |
| 11 | Alto | /configuracoes | 375 | Mesma faixa de abas do achado 3 (6 abas): conteúdo 345 px mais largo que a tela | medição `main.scrollWidth` | Tela passou a importar `TabsList` do vocabulário | Corrigido |
| 12 | Médio | /licitacoes (diálogo Decidir) | todos | Escolha exclusiva (participar ou não) feita com duas caixas de seleção | — | `Escolha` (radiogroup, setas do teclado) | Corrigido |
| 13 | Médio | triagem, análise, proposta | todos | Rótulos crus e sem acento: "pregao", "sem correspondencia", órgão em CAIXA ALTA, histórico "status: PRONTA_PARA_PROPOSTA", "motor motor" | `qa-screens/08-triagem-1440-antes.png`, `10-analise-historico-1440-antes.png` → `-depois.png` | `nomeModalidade`, `nomeProprio`, `rotuloSituacaoLinha`, `tituloDoEvento`, `detalheDoEvento` (com teste) | Corrigido |
| 14 | Médio | triagem, proposta | 375, 768 | "55 %" e "1.000 FR" quebram entre o número e a unidade | — | Espaço não separável em `aderencia`, `percentualSaldo` e `quantidade` | Corrigido |
| 15 | Médio | /licitacoes/:id/proposta, /licitacoes/funil | todos | Dois ou três botões primários na mesma tela | `qa-screens/09-funil-1440-antes.png` → `-depois.png` | Um primário por vez (o próximo passo); o resto `secondary` | Corrigido |
| 16 | Médio | /licitacoes/cofre | todos | "Desativar" age sem pedir confirmação | — | Diálogo de confirmação (`variant="danger"`) | Corrigido |
| 17 | Médio | /licitacoes | todos | Com filtro que não acha nada, a tela diz "Nada para decidir" (parece fila zerada) | — | "Nada neste filtro" + "Limpar filtros" | Corrigido |
| 18 | Médio | /licitacoes/funil (Base suja) | todos | Lia `motivo`, campo que o motor não envia (o certo é `motivoNormal`); o link "detalhes" jogava JSON cru num alerta; coluna "Valor" sempre vazia | — | Campo certo, resumo em `RowMeta`, coluna removida | Corrigido |
| 19 | Médio | telas de licitação | — | Classes Tailwind soltas nas telas (design.md: "tela não escreve classe solta") | — | Nomes novos na seção 8.8 do vocabulário: `Faixa`, `GradeCampos`, `Nota`, `Lista`, `Realce`, `Resumido`, `AcoesDaLinha`, `ComIndice`. Restam só larguras de controle | Corrigido |
| 20 | Médio | /licitacoes/atas | todos | Registrar ata pede "Licitação (id)", número interno sem explicação | — | Rótulo "Código da licitação" com dica de onde achar (`AtasPage.tsx:148`). O ideal é escolher a licitação ganha numa lista | **Em parte** |
| 21 | Médio | /licitacoes/cofre | 768 | Ações da linha quebram em três linhas e desalinham a tabela | `qa-screens/04-cofre-768-antes.png` | `AcoesDaLinha`; nome do arquivo virou `RowMeta` | Corrigido |
| 22 | Médio | todas (kit) | todos | Contraste abaixo de 4,5:1 em tokens do kit: `--attention` sobre `--attention-bg` 4,29:1 (Badge/Status âmbar); texto do `Alert warn` 3,63:1 (`ui/alert.tsx:15`); aba inativa 4,37:1 (`ui/tabs.tsx:65`); "·" em `ink-muted` 3,50:1 | `audit.js`: `contraste-baixo` | Escurecer `--attention` e tirar o `/90` e o `/60` no kit (`benenutri/claude-plugins`, `skills/design/assets`) | Não corrigido: é do kit |
| 23 | Médio | todas (kit) | 375 | `TextLink` em célula de tabela tem 20 px de altura (mínimo 24 px) | `audit.js`: `alvo-pequeno` | `min-h-6` no `TextLink` do kit (`page.tsx:565`) | Não corrigido: é do kit |
| 24 | Baixo | menu lateral (kit) | 1440 | E-mail do usuário truncado sem `title` | `AdminLayout.tsx:159` | `title={usuario.EMAIL}` no kit | Não corrigido: é do kit |
| 25 | Baixo | kit | — | `TabsList` `w-fit`, `DialogContent` preso em `sm:max-w-lg` e `PainelGrafico` sem `min-w-0` foram contornados aqui por wrappers; a correção definitiva é no kit | — | Levar os três para `skills/design/assets` | Contornado aqui |
| 26 | Baixo | /licitacoes/funil | todos | "Modalidades" aceita códigos do portal em texto livre | — | Tela de admin; aceito como está | Aceito |
| 27 | Baixo | /licitacoes (kit) | 375 | Rodapé da tabela mostra "1·1 licitações" sem espaço | — | Ajustar `Pagination` no kit | Não corrigido: é do kit |

## O que foi testado e passou

- **Varredura final** (depois das correções): 27 estados × 3 viewports × 2 temas, 274 capturas. Sem rolagem horizontal
  da página, sem elemento vazando, sem texto cortado, sem erro de console. Única resposta não-ok de rede: o 404
  esperado de "licitação ainda sem proposta montada", que a tela trata com estado vazio.
- **Funcional** (49 verificações, todas ok): filtros e busca por UF com Enter; diálogos abrem e fecham por botão e Esc;
  decidir participar/não participar com validação de motivo; abas da análise; link direto, recarregar e voltar;
  proposta (editar linha, exceção de piso, registrar resultado); atas (registrar, abrir, empenhar com validação);
  cofre (guardar, nova validade, desativar com confirmação e cancelamento); funil (nova versão, rascunho, ativar
  bloqueado até comparar, troca de versão por teclado, base suja); painel (alternar gráfico e tabela).
- **Tema escuro**: nenhum achado próprio; mesmos itens de contraste do kit.
- **Regressão nas telas de cotações** que usam o vocabulário alterado (`/fila`, `/oportunidades/:id`, histórico,
  `/relatorios/lacunas`, `/configuracoes`, `/painel`) em 375 e 1440: sem erro de console e sem rolagem horizontal.
- `frontend`: `npm test` 32/32, `npm run build` limpo, `npm run lint` 0 erros (6 avisos que já existiam).
  `backend`: `npm test` (sim:check + sim:smoke) ok.

## Observações

- Tabelas em 375 rolam dentro do próprio contêiner: comportamento do kit, aceito.
- O marcador `mm/dd/yyyy` nos campos de data das capturas é do navegador de teste; o campo é o `<input type="date">` nativo, que segue o idioma do navegador de quem usa.
- As telas de cotações (Fila, Revisão) têm cerca de 80 classes soltas e a mesma convenção de linha clicável do achado 10. Ficaram fora deste QA.
