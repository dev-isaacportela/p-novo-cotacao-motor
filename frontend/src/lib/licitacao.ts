// Regra pura das telas de licitação (spec 006): rótulos e tons, aderência, situação de documento por data e a quebra
// do texto do edital em páginas para o salto a partir de um achado. Sem React, sem SDK — `tests/licitacao.test.mjs`.

import { moeda } from './formato.ts';
import { ROTULO_MARCA } from './cobertura.ts';

export type Tom = 'live' | 'attention' | 'alert' | 'off';

/** Aderência 0–100 vinda da pré-leitura ⇒ "80 %"; vazio sem valor. O espaço não quebra: o número não se separa do símbolo. */
export function aderencia(valor: number | string | null | undefined): string {
  const n = Number(valor);
  if (valor == null || valor === '' || !Number.isFinite(n)) return '';
  return `${Math.round(n)}\u00a0%`;
}

export const ROTULO_PRIORIDADE: Record<string, string> = { ALTA: 'alta', MEDIA: 'média', BAIXA: 'baixa' };

export function tomDaPrioridade(p: string | null | undefined): Tom {
  if (p === 'ALTA') return 'live';
  if (p === 'MEDIA') return 'attention';
  if (p === 'BAIXA') return 'off';
  return 'off';
}

export const ROTULO_STATUS_LICITACAO: Record<string, string> = {
  NOVA: 'Nova',
  EM_FUNIL: 'No funil',
  EM_DECISAO: 'Em decisão',
  EM_ESPERA: 'Em espera',
  EM_ANALISE: 'Em análise',
  PRONTA_PARA_PROPOSTA: 'Pronta para proposta',
  EM_REVISAO: 'Proposta em revisão',
  APROVADA: 'Proposta aprovada',
  ENVIADA: 'Enviada',
  GANHA: 'Ganha',
  PERDIDA: 'Perdida',
  NAO_PARTICIPAR: 'Não participar',
  ENCERRADA: 'Encerrada',
};

export const TOM_STATUS_LICITACAO: Record<string, Tom> = {
  NOVA: 'off',
  EM_FUNIL: 'off',
  EM_DECISAO: 'attention',
  EM_ESPERA: 'off',
  EM_ANALISE: 'attention',
  PRONTA_PARA_PROPOSTA: 'live',
  EM_REVISAO: 'attention',
  APROVADA: 'live',
  ENVIADA: 'live',
  GANHA: 'live',
  PERDIDA: 'off',
  NAO_PARTICIPAR: 'off',
  ENCERRADA: 'off',
};

export const ROTULO_CAMADA: Record<string, string> = { REGRAS: 'regras', PRE_LEITURA: 'pré-leitura', DECISAO: 'decisão' };

export type SituacaoDocumento = 'VALIDO' | 'VENCE_EM_BREVE' | 'VENCIDO';

/** RN-012: vencido antes de hoje; vence em breve dentro da antecedência; sem validade é sempre válido. */
export function situacaoDocumento(validadeIso: string | null | undefined, hojeIso: string, antecedenciaDias = 30): SituacaoDocumento {
  if (!validadeIso) return 'VALIDO';
  if (validadeIso < hojeIso) return 'VENCIDO';
  const limite = new Date(Date.UTC(...(hojeIso.split('-').map(Number) as [number, number, number]).map((v, i) => (i === 1 ? v - 1 : v)) as [number, number, number]));
  limite.setUTCDate(limite.getUTCDate() + antecedenciaDias);
  return validadeIso <= limite.toISOString().slice(0, 10) ? 'VENCE_EM_BREVE' : 'VALIDO';
}

export const ROTULO_SITUACAO_DOC: Record<SituacaoDocumento, string> = { VALIDO: 'Válido', VENCE_EM_BREVE: 'Vence em breve', VENCIDO: 'Vencido' };
export const TOM_SITUACAO_DOC: Record<SituacaoDocumento, Tom> = { VALIDO: 'live', VENCE_EM_BREVE: 'attention', VENCIDO: 'alert' };

export const ROTULO_EXIGENCIA: Record<string, string> = { ATENDIDO: 'Atendido', AUSENTE: 'Ausente', INADEQUADO: 'Inadequado' };
export const TOM_EXIGENCIA: Record<string, Tom> = { ATENDIDO: 'live', AUSENTE: 'alert', INADEQUADO: 'attention' };

export const ROTULO_ESTADO_PONTO: Record<string, string> = {
  SUGERIDO: 'Sugerido', APROVADO: 'Aprovado', ENVIADO_PELA_PESSOA: 'Enviado', DESCARTADO: 'Descartado', FORA_DO_PRAZO: 'Fora do prazo',
};
export const TOM_ESTADO_PONTO: Record<string, Tom> = { SUGERIDO: 'attention', APROVADO: 'live', ENVIADO_PELA_PESSOA: 'live', DESCARTADO: 'off', FORA_DO_PRAZO: 'alert' };

export const ROTULO_EVENTO: Record<string, string> = {
  ESCLARECIMENTO: 'Esclarecimento', IMPUGNACAO: 'Impugnação', SESSAO: 'Sessão pública', RECURSO: 'Recurso', ASSINATURA: 'Assinatura', VIGENCIA_ATA: 'Fim da vigência da ata',
};

export interface PaginaTexto {
  pagina: number;
  texto: string;
}

const MARCADOR = /^=== Página (\d+) ===$/m;

/** Texto do edital como o motor guarda (`=== Página N ===`) ⇒ uma entrada por página, para o salto a partir do achado. */
export function paginasDoTexto(texto: string | null | undefined): PaginaTexto[] {
  if (!texto) return [];
  const partes = texto.split(MARCADOR);
  const paginas: PaginaTexto[] = [];
  for (let i = 1; i < partes.length; i += 2) paginas.push({ pagina: Number(partes[i]), texto: (partes[i + 1] ?? '').trim() });
  return paginas;
}

// ── Cabeçalho da análise ─────────────────────────────────────────────────

const MODALIDADE: Record<string, string> = {
  PREGAO: 'Pregão', DISPENSA: 'Dispensa', CONCORRENCIA: 'Concorrência', LEILAO: 'Leilão', INEXIGIBILIDADE: 'Inexigibilidade',
  ADESAO_ATA: 'Adesão a ata', CREDENCIAMENTO: 'Credenciamento',
};

/** "PREGAO" ⇒ "Pregão"; desconhecida vira a primeira letra maiúscula. */
export function nomeModalidade(m: string | null | undefined): string {
  if (!m) return 'Licitação';
  return MODALIDADE[m.toUpperCase()] ?? m.charAt(0).toUpperCase() + m.slice(1).toLowerCase().replace(/_/g, ' ');
}

const MINUSCULAS = new Set(['de', 'da', 'do', 'das', 'dos', 'e', 'em', 'a', 'o', 'para']);

/** Órgão como os portais mandam, tudo em caixa alta ⇒ nome próprio; quem já vem misturado fica como está. */
export function nomeProprio(s: string | null | undefined): string {
  if (!s) return '';
  if (s !== s.toUpperCase()) return s;
  return s.toLowerCase().split(/\s+/).map((p, i) => (i > 0 && MINUSCULAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1))).join(' ');
}

/** Distância em dias de calendário até a data (fuso local): "hoje", "amanhã", "em 17 dias", "há 3 dias". */
export function diasAte(iso: string | null | undefined, agora: Date = new Date()): string {
  if (!iso) return '';
  const alvo = new Date(iso);
  if (Number.isNaN(alvo.getTime())) return '';
  const dia = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const n = Math.round((dia(alvo) - dia(agora)) / 86_400_000);
  if (n === 0) return 'hoje';
  if (n === 1) return 'amanhã';
  if (n === -1) return 'ontem';
  return n > 0 ? `em ${n} dias` : `há ${-n} dias`;
}

/** Porte da pré-leitura ⇒ "15 de 16 itens no escopo"; sem contagem, vazio. */
export function porteDaPreLeitura(porte: Record<string, unknown> | null | undefined): string {
  const total = Number(porte?.itensTotal);
  const escopo = Number(porte?.itensNoEscopo);
  if (!Number.isFinite(total) || total <= 0) return '';
  return Number.isFinite(escopo) ? `${escopo} de ${total} ${total === 1 ? 'item' : 'itens'} no escopo` : `${total} ${total === 1 ? 'item' : 'itens'}`;
}

/** RF-019, RN-017: valor no escopo é estimativa; sem valor fica "valor não informado", nunca zero. Null em pré-leitura sem os campos. */
export function valorNoEscopo(r: { itensNoEscopo: number | null; valorNoEscopo: number | null; valorParcial: boolean }): { valor: string; rotulo: string } | null {
  if (r.itensNoEscopo == null) return null;
  if (r.valorNoEscopo == null) return { valor: 'valor não informado', rotulo: '' };
  return { valor: moeda(r.valorNoEscopo), rotulo: r.valorParcial ? 'estimativa parcial' : 'estimativa' };
}

/** C-018: "3 de 181 itens"; sem o total, só a quantidade no escopo. */
export function itensDoEscopo(r: { itensNoEscopo: number | null; itensTotal?: number | null }): string {
  if (r.itensNoEscopo == null) return '';
  if (r.itensTotal != null) return `${r.itensNoEscopo} de ${r.itensTotal} ${r.itensTotal === 1 ? 'item' : 'itens'}`;
  return `${r.itensNoEscopo} ${r.itensNoEscopo === 1 ? 'item' : 'itens'} no escopo`;
}

/** C-019: valor de um item na tabela; vazio vira traço na tela. */
export function valorDoItem(i: { valorTotalEstimado: string; orcamentoSigiloso: boolean }): string {
  if (i.valorTotalEstimado !== '') return moeda(i.valorTotalEstimado);
  return i.orcamentoSigiloso ? 'sigiloso' : '';
}

export type Aba = 'parecer' | 'documentos' | 'estrategia' | 'calendario' | 'historico';
export interface ProximoPasso { texto: string; aba?: Aba; acao?: string }

/**
 * O que falta para a licitação andar, em uma frase (spec 006 RF-008, RN-011; desde 30/10/2026 as exigências pendentes
 * seguram a aprovação da proposta, não a montagem). `conciliada` = edital lido e conciliado;
 * `pendentes` = exigências sem documento atendido nem justificativa; `semTexto` = edital escaneado (marca SEM_TEXTO_EDITAL),
 * em que a leitura não roda e prometer "atualize em instantes" seria mentira. Null quando a ação do cabeçalho já basta ou não há passo.
 */
export function proximoPasso(status: string, conciliada: boolean, pendentes: number, decisaoParticipar: boolean, semTexto = false): ProximoPasso | null {
  if (status === 'EM_DECISAO' || status === 'EM_ESPERA') return { texto: 'Leia o parecer da pré-leitura e decida se a Benenutri participa.', aba: 'parecer' };
  if (status === 'EM_ANALISE' && !conciliada && semTexto) {
    return { texto: 'O edital não tem texto extraível (escaneado): a leitura por IA e a conciliação com o cofre não rodam. Leia os arquivos no portal; sem a conciliação o motor não libera a proposta (RN-011).' };
  }
  if (status === 'EM_ANALISE' && !conciliada) {
    return { texto: decisaoParticipar ? 'O edital está sendo lido e conciliado com o cofre. Atualize em instantes.' : 'A leitura do edital começa depois da decisão de participar.' };
  }
  if (status === 'EM_ANALISE' && pendentes > 0) {
    return { texto: `Você já pode montar a proposta. ${pendentes} ${pendentes === 1 ? 'exigência de habilitação está' : 'exigências de habilitação estão'} sem documento nem justificativa e só ${pendentes === 1 ? 'trava' : 'travam'} a aprovação.`, aba: 'documentos', acao: 'Resolver' };
  }
  if (status === 'EM_ANALISE') return { texto: 'Documentos resolvidos. Marque como pronta para montar a proposta.' };
  if (status === 'PRONTA_PARA_PROPOSTA') return { texto: 'Monte a proposta: os itens, preços e tetos saem da leitura do edital.' };
  return null;
}

// ── Histórico ─────────────────────────────────────────────────────────────

const ROTULO_ACAO: Record<string, string> = {
  STATUS: 'Situação', FUNIL: 'Funil', PRE_LEITURA: 'Pré-leitura', DECISAO: 'Decisão', CALENDARIO: 'Calendário', LEITURA: 'Leitura do edital',
  CONCILIACAO: 'Conciliação com o cofre', MONTAR_PROPOSTA: 'Proposta montada', PROPOSTA_COM_PENDENCIAS: 'Proposta com exigências pendentes',
};

const ROTULO_CAMPO: Record<string, string> = { decisao: 'decisão', estrategico: 'estratégica', funilVersao: 'versão do funil', aderencia: 'aderência', promptVersao: 'versão do prompt',
  semCorrespondencia: 'sem correspondência', inviaveis: 'inviáveis', infoSuficiente: 'informação suficiente' };

/** "itensNoEscopo" ⇒ "itens no escopo"; "tetoAConferir" ⇒ "teto a conferir"; "PRE_LEITURA" ⇒ "pre leitura". */
function porExtenso(chave: string): string {
  return chave.replace(/_/g, ' ').replace(/([a-zà-ú0-9])([A-Z])/g, '$1 $2').replace(/([A-Z])([A-Z][a-zà-ú])/g, '$1 $2').toLowerCase();
}

function valorDoCampo(v: unknown): string {
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (Array.isArray(v)) return v.map(valorDoCampo).join(', ');
  const s = String(v);
  if (s === 'true' || s === 'false') return s === 'true' ? 'sim' : 'não';
  if (/^[A-Z][A-Z_]+$/.test(s)) return ROTULO_STATUS_LICITACAO[s] ?? ROTULO_MARCA[s] ?? ROTULO_CAMADA[s] ?? ROTULO_PRIORIDADE[s] ?? porExtenso(s);
  return s;
}

/** Título de um evento da auditoria: a mudança de situação vira "Situação: Em análise → Pronta para proposta"; o resto, o nome da ação. */
export function tituloDoEvento(e: { acao: string; antes: Record<string, unknown> | null; depois: Record<string, unknown> | null }): string {
  const nome = ROTULO_ACAO[e.acao] ?? porExtenso(e.acao).replace(/^./, (c) => c.toUpperCase());
  if (e.depois?.status == null) return nome;
  const de = e.antes?.status != null ? `${valorDoCampo(e.antes.status)} → ` : '';
  return `${nome}: ${de}${valorDoCampo(e.depois.status)}`;
}

/** O que o evento gravou além da situação, como "campo: valor"; vazio (ou "null" do motor) não aparece. */
export function detalheDoEvento(depois: Record<string, unknown> | null | undefined): string {
  return Object.entries(depois ?? {})
    .filter(([k, v]) => k !== 'status' && v != null && v !== '' && v !== 'null')
    .map(([k, v]) => `${ROTULO_CAMPO[k] ?? porExtenso(k)}: ${valorDoCampo(v)}`)
    .join(' · ');
}

// ── Spec 009: ficha do edital, BU e decisão por BU ─────────────────────────

export const ROTULO_BU: Record<string, string> = { NUTRICAO: 'Nutrição', ENFERMAGEM: 'Enfermagem', MEDICAMENTO: 'Medicamento', A_DEFINIR: 'a definir' };

/** Campos da ficha na ordem do card "Editais captados" do Pipefy (spec 009 RF-010). */
export const ROTULO_FICHA: [string, string][] = [
  ['plataformaCaptacao', 'Plataforma de captação'], ['portalParticipacao', 'Portal de participação'], ['cadastradoNoPortal', 'Cadastrada no portal'],
  ['itensMeEpp', 'Itens exclusivos ME/EPP'], ['limiteEsclarecimento', 'Limite para esclarecimento'], ['limiteProposta', 'Limite da proposta'],
  ['dataDisputa', 'Data da disputa'], ['dotacaoOrcamentaria', 'Dotação orçamentária'], ['prazoEntrega', 'Prazo de entrega'],
  ['validadeProposta', 'Validade da proposta'], ['duracaoContrato', 'Duração do contrato'],
];

/** Valor de um campo da ficha para a tela; vazio quando o edital não traz. */
export function valorDaFicha(chave: string, v: unknown): string {
  if (v == null || v === '') return '';
  if (typeof v === 'boolean') return v ? 'sim' : 'não';
  if (chave === 'duracaoContrato') return `${v} ${Number(v) === 1 ? 'mês' : 'meses'}`;
  if (chave === 'itensMeEpp') return Number(v) === 0 ? 'nenhum' : `${v} ${Number(v) === 1 ? 'item' : 'itens'}`;
  const s = String(v);
  const data = /^(\d{4})-(\d{2})-(\d{2})/.exec(s);
  return data ? `${data[3]}/${data[2]}/${data[1]}` : s;
}

export interface DecisaoBu { bu: string; participar: boolean | null; motivo: string; texto: string }

/** BUs dos itens no escopo, na ordem em que aparecem; sem item no escopo, as de todos os itens. */
export function busDosItens(itens: { bu?: string; noEscopo: boolean }[]): string[] {
  const escopo = itens.filter((i) => i.noEscopo);
  return [...new Set((escopo.length ? escopo : itens).map((i) => i.bu ?? 'A_DEFINIR'))];
}

/** RN-006: toda BU decide; recusa pede motivo da lista; "outros" pede descrição. Devolve o erro ou null. */
export function erroDaDecisaoPorBu(bus: DecisaoBu[]): string | null {
  for (const d of bus) {
    const nome = ROTULO_BU[d.bu] ?? d.bu;
    if (d.participar === null) return `Falta a decisão de ${nome}.`;
    if (!d.participar && !d.motivo) return `Escolha o motivo de ${nome} não participar.`;
    if (!d.participar && d.motivo === 'OUTROS' && !d.texto.trim()) return `Descreva o motivo "outros" de ${nome}.`;
  }
  return null;
}
