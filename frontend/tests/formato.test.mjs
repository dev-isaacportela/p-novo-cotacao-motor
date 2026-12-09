// Testes do frontend: regra pura de `src/lib/` (formatação, cálculo, máscara,
// normalização de linhas do backend). Sem React, sem DOM, sem SDK — o que
// depende de tela é verificado nos cenários C-00N abertos no simulador.
//
// Cada `test` cita o requisito/cenário da spec no título (rastreabilidade).
// Node 22.18+ importa `.ts` direto (type stripping); não precisa de vitest.
//
// Uso: cd frontend && npm test   (= node --test "tests/**/*.test.mjs")
import test from 'node:test';
import assert from 'node:assert/strict';
import { fmtData, fmtDataHora, moeda, hojeIso } from '../src/lib/formato.ts';

test('RF-000: data ISO do backend aparece como dd/mm/aaaa', () => {
  assert.equal(fmtData('2026-08-27'), '27/08/2026');
  assert.equal(fmtDataHora('2026-09-03T14:00:00'), '03/09/2026 14:00');
  assert.equal(fmtDataHora('2026-09-03'), '03/09/2026');
});

test('entrada inválida não quebra a tela', () => {
  assert.equal(fmtData(''), '');
  assert.equal(fmtData(null), '');
  assert.equal(fmtData('27/08/2026'), '27/08/2026');
  assert.equal(moeda('abc'), '');
});

test('moeda em pt-BR', () => {
  assert.equal(moeda(120.5).replace(/ /g, ' '), 'R$ 120,50');
  assert.equal(moeda('0'), moeda(0));
});

test('hojeIso tem o formato aaaa-mm-dd', () => {
  assert.match(hojeIso(), /^\d{4}-\d{2}-\d{2}$/);
});

test('T-051: quantidade na unidade do comprador, sem zeros à direita', async () => {
  const { quantidade, numero, fmtInstante } = await import('../src/lib/formato.ts');
  assert.equal(quantidade('10.0000', 'UN'), '10\u00a0UN', 'a unidade não se separa do número');
  assert.equal(quantidade(12.5, 'LT'), '12,5\u00a0LT');
  assert.equal(quantidade(3), '3');
  assert.equal(quantidade(null, 'UN'), '');
  assert.equal(numero('0.6017', 4), '0,6017');
  assert.equal(numero(null), '');
  assert.match(fmtInstante('2026-10-23T09:00:00Z'), /^\d{2}\/\d{2}\/2026 \d{2}:\d{2}$/);
  assert.equal(fmtInstante('x'), '');
});
