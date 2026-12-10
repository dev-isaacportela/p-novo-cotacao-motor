// T-293: regra pura das telas de licitação (spec 006). Node puro.
import test from 'node:test';
import assert from 'node:assert/strict';
import { aderencia, paginasDoTexto, situacaoDocumento, tomDaPrioridade } from '../src/lib/licitacao.ts';

test('aderência vira percentual inteiro com espaço que não quebra', () => {
  assert.equal(aderencia(80), '80\u00a0%');
  assert.equal(aderencia('79.6'), '80\u00a0%');
  assert.equal(aderencia(null), '');
  assert.equal(aderencia('x'), '');
});

test('prioridade dá o tom do selo', () => {
  assert.equal(tomDaPrioridade('ALTA'), 'live');
  assert.equal(tomDaPrioridade('MEDIA'), 'attention');
  assert.equal(tomDaPrioridade(null), 'off');
});

test('RN-012: situação do documento por data', () => {
  assert.equal(situacaoDocumento('2026-11-10', '2026-10-23'), 'VENCE_EM_BREVE');
  assert.equal(situacaoDocumento('2026-10-22', '2026-10-23'), 'VENCIDO');
  assert.equal(situacaoDocumento('2027-01-15', '2026-10-23'), 'VALIDO');
  assert.equal(situacaoDocumento('2026-11-22', '2026-10-23'), 'VENCE_EM_BREVE', 'no limite entra');
  assert.equal(situacaoDocumento(null, '2026-10-23'), 'VALIDO');
});

test('texto do edital vira uma entrada por página', () => {
  const p = paginasDoTexto('=== Página 1 ===\nEDITAL\n\n=== Página 2 ===\nHabilitação\n\n');
  assert.deepEqual(p, [{ pagina: 1, texto: 'EDITAL' }, { pagina: 2, texto: 'Habilitação' }]);
  assert.deepEqual(paginasDoTexto(null), []);
});

test('cabeçalho da análise: modalidade, órgão e distância da sessão', async () => {
  const { nomeModalidade, nomeProprio, diasAte, porteDaPreLeitura } = await import('../src/lib/licitacao.ts');
  assert.equal(nomeModalidade('PREGAO'), 'Pregão');
  assert.equal(nomeModalidade('pregao'), 'Pregão');
  assert.equal(nomeModalidade('DIALOGO_COMPETITIVO'), 'Dialogo competitivo');
  assert.equal(nomeModalidade(null), 'Licitação');
  assert.equal(nomeProprio('SECRETARIA DE ESTADO DA SAUDE'), 'Secretaria de Estado da Saude');
  assert.equal(nomeProprio('Hospital Universitário de Campinas'), 'Hospital Universitário de Campinas', 'misturado fica');
  const agora = new Date(2026, 9, 30, 10, 0);
  assert.equal(diasAte(new Date(2026, 10, 16, 8, 0).toISOString(), agora), 'em 17 dias');
  assert.equal(diasAte(new Date(2026, 9, 30, 23, 0).toISOString(), agora), 'hoje');
  assert.equal(diasAte(new Date(2026, 9, 31, 1, 0).toISOString(), agora), 'amanhã');
  assert.equal(diasAte(new Date(2026, 9, 27, 9, 0).toISOString(), agora), 'há 3 dias');
  assert.equal(diasAte(null, agora), '');
  assert.equal(porteDaPreLeitura({ itensTotal: 16, itensNoEscopo: 15, valorEstimado: 1 }), '15 de 16 itens no escopo');
  assert.equal(porteDaPreLeitura({ itensTotal: 1 }), '1 item');
  assert.equal(porteDaPreLeitura(null), '');
});

test('C-018, C-019: valor no escopo e valor por item', async () => {
  const { valorNoEscopo, valorDoItem, itensDoEscopo } = await import('../src/lib/licitacao.ts');
  assert.equal(itensDoEscopo({ itensNoEscopo: 3, itensTotal: 181 }), '3 de 181 itens');
  assert.equal(itensDoEscopo({ itensNoEscopo: 1, itensTotal: null }), '1 item no escopo');
  assert.equal(itensDoEscopo({ itensNoEscopo: null, itensTotal: null }), '');
  const nb = (s) => s.replace(/ /g, ' ');
  const r = valorNoEscopo({ itensNoEscopo: 3, valorNoEscopo: 40000, valorParcial: false });
  assert.equal(nb(r.valor), 'R$ 40.000,00');
  assert.equal(r.rotulo, 'estimativa');
  assert.equal(valorNoEscopo({ itensNoEscopo: 3, valorNoEscopo: 100, valorParcial: true }).rotulo, 'estimativa parcial');
  assert.equal(valorNoEscopo({ itensNoEscopo: 3, valorNoEscopo: null, valorParcial: false }).valor, 'valor não informado');
  assert.equal(valorNoEscopo({ itensNoEscopo: null, valorNoEscopo: null, valorParcial: false }), null);
  assert.equal(nb(valorDoItem({ valorTotalEstimado: '1500.50', orcamentoSigiloso: false })), 'R$ 1.500,50');
  assert.equal(valorDoItem({ valorTotalEstimado: '', orcamentoSigiloso: true }), 'sigiloso');
  assert.equal(valorDoItem({ valorTotalEstimado: '', orcamentoSigiloso: false }), '');
});

test('RN-011: próximo passo da análise', async () => {
  const { proximoPasso } = await import('../src/lib/licitacao.ts');
  assert.equal(proximoPasso('EM_DECISAO', false, 0, false)?.aba, 'parecer');
  assert.match(proximoPasso('EM_ANALISE', false, 0, true)?.texto ?? '', /sendo lido/);
  assert.deepEqual(proximoPasso('EM_ANALISE', true, 20, true), { texto: 'Você já pode montar a proposta. 20 exigências de habilitação estão sem documento nem justificativa e só travam a aprovação.', aba: 'documentos', acao: 'Resolver' });
  assert.match(proximoPasso('EM_ANALISE', true, 1, true)?.texto ?? '', /1 exigência de habilitação está .* só trava a aprovação/);
  assert.match(proximoPasso('EM_ANALISE', true, 0, true)?.texto ?? '', /pronta/);
  assert.equal(proximoPasso('EM_REVISAO', true, 0, true), null);
  // edital escaneado: a leitura não roda, então não se promete "atualize em instantes"
  const semTexto = proximoPasso('EM_ANALISE', false, 0, true, true)?.texto ?? '';
  assert.match(semTexto, /não tem texto extraível/);
  assert.doesNotMatch(semTexto, /instantes/);
});

test('histórico: evento da auditoria em português', async () => {
  const { tituloDoEvento, detalheDoEvento } = await import('../src/lib/licitacao.ts');
  assert.equal(tituloDoEvento({ acao: 'STATUS', antes: { status: 'EM_ANALISE' }, depois: { status: 'PRONTA_PARA_PROPOSTA' } }), 'Situação: Em análise → Pronta para proposta');
  assert.equal(tituloDoEvento({ acao: 'STATUS', antes: null, depois: { status: 'NOVA' } }), 'Situação: Nova');
  assert.equal(tituloDoEvento({ acao: 'MONTAR_PROPOSTA', antes: null, depois: { linhas: 12 } }), 'Proposta montada');
  assert.equal(tituloDoEvento({ acao: 'ACAO_NOVA_DO_MOTOR', antes: null, depois: null }), 'Acao nova do motor');
  assert.equal(detalheDoEvento({ status: 'EM_REVISAO' }), '', 'a situação já está no título');
  assert.equal(detalheDoEvento({ motivo: 'null', decisao: 'PARTICIPAR', estrategico: false }), 'decisão: participar · estratégica: não');
  assert.equal(detalheDoEvento({ camada: 'REGRAS', seguiu: true, funilVersao: 1 }), 'camada: regras · seguiu: sim · versão do funil: 1');
  assert.equal(detalheDoEvento({ marca: 'SEM_TEXTO_EDITAL', itensNoEscopo: '5', prioridade: 'ALTA' }), 'marca: edital sem texto · itens no escopo: 5 · prioridade: alta');
  assert.equal(detalheDoEvento({ linhas: 12, tetoAConferir: 1, semCorrespondencia: 3 }), 'linhas: 12 · teto a conferir: 1 · sem correspondência: 3');
  assert.equal(detalheDoEvento(null), '');
});

test('spec 009: ficha do edital formata data, sim/não, meses e itens', async () => {
  const { valorDaFicha } = await import('../src/lib/licitacao.ts');
  assert.equal(valorDaFicha('dataDisputa', '2026-12-21'), '21/12/2026');
  assert.equal(valorDaFicha('cadastradoNoPortal', false), 'não');
  assert.equal(valorDaFicha('duracaoContrato', 12), '12 meses');
  assert.equal(valorDaFicha('itensMeEpp', 0), 'nenhum');
  assert.equal(valorDaFicha('prazoEntrega', null), '');
});

test('spec 009 RN-006: BUs do escopo e validação da decisão por BU', async () => {
  const { busDosItens, erroDaDecisaoPorBu } = await import('../src/lib/licitacao.ts');
  assert.deepEqual(busDosItens([{ bu: 'NUTRICAO', noEscopo: true }, { bu: 'MEDICAMENTO', noEscopo: true }, { bu: 'NUTRICAO', noEscopo: true }, { bu: 'ENFERMAGEM', noEscopo: false }]), ['NUTRICAO', 'MEDICAMENTO']);
  assert.deepEqual(busDosItens([{ noEscopo: false }]), ['A_DEFINIR']);
  assert.equal(erroDaDecisaoPorBu([{ bu: 'NUTRICAO', participar: null, motivo: '', texto: '' }]), 'Falta a decisão de Nutrição.');
  assert.equal(erroDaDecisaoPorBu([{ bu: 'MEDICAMENTO', participar: false, motivo: '', texto: '' }]), 'Escolha o motivo de Medicamento não participar.');
  assert.equal(erroDaDecisaoPorBu([{ bu: 'MEDICAMENTO', participar: false, motivo: 'OUTROS', texto: ' ' }]), 'Descreva o motivo "outros" de Medicamento.');
  assert.equal(erroDaDecisaoPorBu([{ bu: 'NUTRICAO', participar: true, motivo: '', texto: '' }, { bu: 'MEDICAMENTO', participar: false, motivo: 'VOLUME_BAIXO', texto: '' }]), null);
});
