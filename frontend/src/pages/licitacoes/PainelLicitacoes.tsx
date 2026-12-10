// Seção Licitações do painel (spec 006 RF-014, T-265): quatro números do funil, dois gráficos que viram tabela (funil por
// camada e fontes), propostas e pós-venda em fatos, e as tabelas de motivos de regra e situação atual (design.md §9.7).
import { useEffect, useState } from 'react';
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { motor, ErroMotor } from '@/lib/motor';
import { ROTULO_CAMADA, ROTULO_STATUS_LICITACAO } from '@/lib/licitacao';
import { fmtData } from '@/lib/formato';
import type { MetricasLicitacoes } from '@/lib/tiposLicitacao';
import {
  Alert, AlternaVisao, Cartao, ChartContainer, ChartTooltip, ChartTooltipContent, Coluna, corDeSerie, Dash, Fato, Fatos, GradeGraficos, GradeKpi, Kpi, Nota, PainelGrafico,
  Panel, PanelHeader, Pilha, Table, Td, Th, Tr,
  type ChartConfig,
} from '@/components/page';

const CONFIG: ChartConfig = { total: { label: 'Licitações', color: corDeSerie(0) } };

export function PainelLicitacoes({ de, ate }: { de: string; ate: string }) {
  const [m, setM] = useState<MetricasLicitacoes | null>(null);
  const [erro, setErro] = useState('');

  useEffect(() => {
    motor<MetricasLicitacoes>('GET', 'painel/licitacoes', { consulta: { de: de ? `${de}T00:00:00Z` : '', ate: ate ? `${ate}T23:59:59Z` : '' } })
      .then((x) => { setM(x); setErro(''); })
      .catch((e: unknown) => setErro(e instanceof ErroMotor ? e.message : 'Não foi possível carregar as métricas de licitações.'));
  }, [de, ate]);

  const soma = (r: Record<string, number> | undefined, chaves: string[]) => chaves.reduce((s, k) => s + (r?.[k] ?? 0), 0);
  const analisadas = soma(m?.porStatus, ['EM_ANALISE', 'PRONTA_PARA_PROPOSTA']);
  const funil: Linha[] = m ? [
    { nome: 'Captadas', total: m.captadas },
    { nome: 'Passaram as regras', total: m.captadas - (m.porCamada.REGRAS ?? 0) },
    { nome: 'Passaram a pré-leitura', total: m.captadas - (m.porCamada.REGRAS ?? 0) - (m.porCamada.PRE_LEITURA ?? 0) },
    { nome: 'Decididas: participar', total: analisadas },
    { nome: 'Prontas para proposta', total: m.porStatus.PRONTA_PARA_PROPOSTA ?? 0 },
  ] : [];
  const fontes: Linha[] = Object.entries(m?.porFonte ?? {}).map(([nome, total]) => ({ nome, total }));
  const emAndamento = ['EM_REVISAO', 'APROVADA', 'ENVIADA'];

  return (
    <Pilha>
      {erro ? <Alert tone="error">{erro}</Alert> : null}
      <GradeKpi>
        <Kpi rotulo="Captadas" valor={m ? m.captadas : <Dash />} hint={m ? `${Object.keys(m.porFonte).length} fontes` : undefined} />
        <Kpi rotulo="Descartadas por regra" valor={m ? m.porCamada.REGRAS ?? 0 : <Dash />} hint={m ? `${m.porCamada.PRE_LEITURA ?? 0} na pré-leitura · ${m.porCamada.DECISAO ?? 0} na decisão` : undefined} />
        <Kpi rotulo="Em análise" valor={m ? analisadas : <Dash />} hint={m?.horasAteDecisao != null ? `${m.horasAteDecisao} h até a decisão` : undefined} />
        <Kpi rotulo="Perdidas por não captação" valor={m ? m.perdidasPorNaoCaptacao : <Dash />} hint={m ? Object.entries(m.perdidasPorFonte).map(([f, n]) => `${f}: ${n}`).join(' · ') || undefined : undefined} />
      </GradeKpi>
      <GradeGraficos>
        <Grafico titulo="Funil por camada" hint="Quantas seguem a cada camada no período." coluna="Camada" linhas={funil} largura={170} />
        <Grafico titulo="Por fonte" hint="De onde vieram as licitações captadas no período." coluna="Fonte" linhas={fontes} largura={120} />
      </GradeGraficos>
      <Cartao>
        <Coluna titulo="Propostas e pós-venda">
          <Fatos>
            <Fato rotulo="Propostas em andamento" detalhe={m ? emAndamento.map((k) => `${ROTULO_STATUS_LICITACAO[k]}: ${m.propostasPorEstado[k] ?? 0}`).join(' · ') : null}>
              {m ? soma(m.propostasPorEstado, emAndamento) : null}
            </Fato>
            <Fato rotulo="Ganhas no período" detalhe={m ? `${m.resultadoDoPeriodo.PERDIDA ?? 0} perdidas` : null}>{m ? m.resultadoDoPeriodo.GANHA ?? 0 : null}</Fato>
            <Fato rotulo="Atas vigentes" detalhe={m ? `${m.itensDeAtaComSaldo} itens com saldo` : null}>{m ? m.atasVigentes : null}</Fato>
            <Fato rotulo="Não participação humana" detalhe={m?.linhaDeBase != null ? `linha de base do Pipefy: ${m.linhaDeBase} %; meta abaixo de 25 %` : null}>
              {m?.naoParticipacaoHumana != null ? `${m.naoParticipacaoHumana} %` : null}
            </Fato>
            <Fato rotulo="Recusas que uma regra pegaria" detalhe={m?.recusasDetectaveis?.sugestoes.join(' · ') || null}>
              {m?.recusasDetectaveis ? `${m.recusasDetectaveis.detectaveis} de ${m.recusasDetectaveis.recusas}` : null}
            </Fato>
            <Fato rotulo="Tabela de governo" detalhe={m ? (m.tabelaGovernoDesatualizada ? 'desatualizada: carregue a tabela nova nas configurações' : m.tabelaGovernoReferencia ? 'em dia' : 'nenhuma tabela carregada') : null}>
              {m?.tabelaGovernoReferencia ? fmtData(m.tabelaGovernoReferencia) : null}
            </Fato>
          </Fatos>
        </Coluna>
      </Cartao>
      <GradeGraficos>
        <Tabela titulo="Motivos de descarte por regra" coluna="Motivo" linhas={m?.motivosDeRegra} />
        <Tabela titulo="Situação atual" coluna="Situação" linhas={m ? Object.fromEntries(Object.entries(m.porStatus).map(([k, v]) => [ROTULO_STATUS_LICITACAO[k] ?? ROTULO_CAMADA[k] ?? k, v])) : undefined} />
      </GradeGraficos>
      {m?.aproveitamento?.length ? (
        <Panel>
          <PanelHeader title="Aproveitamento por mês, UF e fonte" hint="Do captado ao ganho, para comparar com o histórico do Pipefy." />
          <Table>
            <thead><tr><Th>Mês</Th><Th>UF</Th><Th>Fonte</Th><Th numeric>Captados</Th><Th numeric>Descartados por regra</Th><Th numeric>Recusados por pessoa</Th><Th numeric>Disputados</Th><Th numeric>Ganhos</Th></tr></thead>
            <tbody>{m.aproveitamento.map((r) => (
              <Tr key={`${r.mes}-${r.uf}-${r.fonte}`}><Td>{r.mes}</Td><Td>{r.uf}</Td><Td>{r.fonte}</Td><Td numeric>{r.captados}</Td><Td numeric>{r.descartados_por_regra}</Td>
                <Td numeric>{r.recusados_por_pessoa}</Td><Td numeric>{r.disputados}</Td><Td numeric>{r.ganhos}</Td></Tr>
            ))}</tbody>
          </Table>
        </Panel>
      ) : null}
    </Pilha>
  );
}

interface Linha { nome: string; total: number }

/** Barras horizontais com o par Gráfico/Tabela: a tabela traz o número exato e é o que o leitor de tela lê (§9.7, §12). */
function Grafico({ titulo, hint, coluna, linhas, largura }: { titulo: string; hint: string; coluna: string; linhas: Linha[]; largura: number }) {
  const [visao, setVisao] = useState<'grafico' | 'tabela'>('grafico');
  return (
    <PainelGrafico titulo={titulo} hint={hint} altura="alta" acoes={<AlternaVisao visao={visao} onMudar={setVisao} />}>
      {linhas.length === 0 ? <Nota>Nada no período.</Nota> : visao === 'tabela' ? (
        <Table>
          <thead><tr><Th>{coluna}</Th><Th numeric>Licitações</Th></tr></thead>
          <tbody>{linhas.map((l) => <Tr key={l.nome}><Td>{l.nome}</Td><Td numeric>{l.total}</Td></Tr>)}</tbody>
        </Table>
      ) : (
        <ChartContainer config={CONFIG} className="h-full w-full">
          <BarChart data={linhas} layout="vertical" margin={{ left: 8, right: 16 }}>
            <CartesianGrid horizontal={false} />
            <XAxis type="number" allowDecimals={false} />
            <YAxis type="category" dataKey="nome" width={largura} tickLine={false} axisLine={false} />
            <ChartTooltip content={<ChartTooltipContent />} />
            <Bar dataKey="total" fill="var(--color-total)" radius={4} maxBarSize={28} />
          </BarChart>
        </ChartContainer>
      )}
    </PainelGrafico>
  );
}

function Tabela({ titulo, coluna, linhas }: { titulo: string; coluna: string; linhas: Record<string, number> | undefined }) {
  const entradas = Object.entries(linhas ?? {});
  return (
    <Panel>
      <PanelHeader title={titulo} />
      {entradas.length === 0 ? <Nota>Nada no período.</Nota> : (
        <Table>
          <thead><tr><Th>{coluna}</Th><Th numeric>Licitações</Th></tr></thead>
          <tbody>{entradas.map(([k, v]) => <Tr key={k}><Td>{k}</Td><Td numeric>{v}</Td></Tr>)}</tbody>
        </Table>
      )}
    </Panel>
  );
}
