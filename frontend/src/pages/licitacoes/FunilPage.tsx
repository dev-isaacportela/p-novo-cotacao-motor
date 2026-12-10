// Funil de licitações (spec 006 RF-005, RF-015, T-263, admin): versões, editor do rascunho, palavras publicadas,
// comparação com a vigente (obrigatória antes de ativar, RN-006) e teste de base suja.
import { useCallback, useEffect, useState } from 'react';
import { motor, ErroMotor } from '@/lib/motor';
import { fmtInstante } from '@/lib/formato';
import { aderencia, nomeProprio, ROTULO_PRIORIDADE } from '@/lib/licitacao';
import type { Comparacao, FunilConfig, FunilVersaoDetalhe, FunilVersaoResumo } from '@/lib/tiposLicitacao';
import {
  Alert, Badge, Button, CheckRow, ComIndice, Dash, EmptyState, Faixa, Fato, Fatos, GradeCampos, Input, LabelledField, LinhaAbre, Nota, PageHeader, Panel, PanelHeader,
  Pilha, Resumido, RowMeta, Selos, Status, Table, Td, TextLink, Textarea, Th, Tr,
} from '@/components/page';

const VAZIA: FunilConfig = { portfolio: [], palavrasAdicionais: [], exclusoes: [], cnaes: [], ufs: [], raioKm: null, valorMinimo: null, modalidades: ['PREGAO', 'DISPENSA', 'CONCORRENCIA', 'REGISTRO_PRECO'], frequencia: 'PT2H', capacidadeSemanal: 20, periodoComparacaoDias: 30 };
const TOM_ESTADO = { RASCUNHO: 'attention', ATIVA: 'live', APOSENTADA: 'off' } as const;

function mensagem(e: unknown, padrao: string) {
  return e instanceof ErroMotor ? `${e.regra ? e.regra + ': ' : ''}${e.message}` : padrao;
}

const linhas = (s: string) => s.split(/[\n,;]/).map((x) => x.trim()).filter(Boolean);
const numeros = (s: string) => linhas(s).map(Number).filter(Number.isFinite);
const texto = (l: (string | number)[] | null | undefined) => (l ?? []).join('\n');
const virgulas = (l: (string | number)[] | null | undefined) => (l ?? []).join(', ');   // campos de uma linha

export default function FunilPage() {
  const [versoes, setVersoes] = useState<{ ativa: number | null; versoes: FunilVersaoResumo[] } | null>(null);
  const [selecionada, setSelecionada] = useState<number | null>(null);
  const [detalhe, setDetalhe] = useState<FunilVersaoDetalhe | null>(null);
  const [aviso, setAviso] = useState<{ tone: 'error' | 'success'; texto: string } | null>(null);
  const avisar = (tone: 'error' | 'success', texto: string) => setAviso({ tone, texto });

  const carregarVersoes = useCallback(() => {
    motor<{ ativa: number | null; versoes: FunilVersaoResumo[] }>('GET', 'funil').then((v) => {
      setVersoes(v);
      setSelecionada((s) => s ?? v.versoes[0]?.versao ?? null);
    }).catch((e) => avisar('error', mensagem(e, 'Falha ao carregar o funil.')));
  }, []);
  useEffect(carregarVersoes, [carregarVersoes]);

  const carregarDetalhe = useCallback(() => {
    if (selecionada == null) return;
    motor<FunilVersaoDetalhe>('GET', `funil/versoes/${selecionada}`).then(setDetalhe).catch((e) => avisar('error', mensagem(e, 'Falha ao carregar a versão.')));
  }, [selecionada]);
  useEffect(carregarDetalhe, [carregarDetalhe]);

  async function novaVersao() {
    try {
      const r = await motor<FunilVersaoResumo>('POST', 'funil/versoes', { corpo: { config: detalhe?.config ?? VAZIA, dono: detalhe?.resumo.dono ?? null } });
      avisar('success', `Rascunho v${r.versao} criado a partir da v${detalhe?.resumo.versao ?? '—'}.`);
      carregarVersoes();
      setSelecionada(r.versao);
    } catch (e) { avisar('error', mensagem(e, 'Falha ao criar o rascunho.')); }
  }

  // Spec 009 RF-001, RF-004: importa os cards do Pipefy (só leitura) e propõe a versão calibrada pelas UFs e modalidades que ganham.
  async function importarHistorico() {
    try {
      const r = await motor<{ lidos: number; novos: number; atualizados: number }>('POST', 'admin/historico/importar');
      avisar('success', `Histórico importado: ${r.lidos} cards lidos, ${r.novos} novos, ${r.atualizados} atualizados.`);
    } catch (e) { avisar('error', mensagem(e, 'Falha ao importar o histórico.')); }
  }
  async function proporDoHistorico() {
    try {
      const r = await motor<FunilVersaoResumo>('POST', 'funil/versoes/do-historico');
      avisar('success', `Rascunho v${r.versao} proposto pelo histórico. Compare com a vigente antes de ativar.`);
      carregarVersoes();
      setSelecionada(r.versao);
    } catch (e) { avisar('error', mensagem(e, 'Falha ao propor a versão; importe o histórico primeiro.')); }
  }

  const editandoRascunho = detalhe?.resumo.versao === selecionada && detalhe?.resumo.estado === 'RASCUNHO';

  return (
    <>
      <PageHeader module="Licitações" title="Funil" description="Versões da configuração: rascunho, comparação com a vigente e ativação. Só uma versão fica ativa."
        // uma ação principal por tela: com um rascunho aberto ela é "Salvar rascunho", lá no painel da versão
        actions={<>
          <Button variant="secondary" onClick={importarHistorico}>Importar histórico do Pipefy</Button>
          <Button variant="secondary" onClick={proporDoHistorico}>Propor versão pelo histórico</Button>
          <Button variant={editandoRascunho ? 'secondary' : 'primary'} onClick={novaVersao}>Nova versão</Button>
        </>} />
      <Pilha>
        {aviso ? <Alert tone={aviso.tone}>{aviso.texto}</Alert> : null}
        <ComIndice indice={
          <Panel>
            <PanelHeader title="Versões" />
            {versoes && versoes.versoes.length === 0 ? <EmptyState title="Nenhuma versão" hint="Crie a primeira: ela pode ser ativada sem comparação." /> : (
              <Table>
                <thead><tr><Th>Versão</Th><Th>Estado</Th></tr></thead>
                <tbody>
                  {(versoes?.versoes ?? []).map((v) => (
                    <LinhaAbre key={v.versao} onAbrir={() => setSelecionada(v.versao)} selecionada={v.versao === selecionada}>
                      <Td>
                        <TextLink aria-current={v.versao === selecionada ? 'true' : undefined} onClick={(e) => { e.stopPropagation(); setSelecionada(v.versao); }}>v{v.versao}</TextLink>
                        <RowMeta>{fmtInstante(v.criadoEm)}</RowMeta>
                      </Td>
                      <Td><Status tone={TOM_ESTADO[v.estado]}>{v.estado.toLowerCase()}</Status></Td>
                    </LinhaAbre>
                  ))}
                </tbody>
              </Table>
            )}
          </Panel>
        }>
          {detalhe && detalhe.resumo.versao === selecionada ? <Versao key={detalhe.resumo.versao} d={detalhe} ativa={versoes?.ativa ?? null} avisar={avisar} onMudou={() => { carregarVersoes(); carregarDetalhe(); }} /> : <Panel><EmptyState title="Escolha uma versão" /></Panel>}
        </ComIndice>
        <BaseSuja avisar={avisar} />
      </Pilha>
    </>
  );
}

type Avisar = (tone: 'error' | 'success', texto: string) => void;

function Versao({ d, ativa, avisar, onMudou }: { d: FunilVersaoDetalhe; ativa: number | null; avisar: Avisar; onMudou: () => void }) {
  const c = d.config;
  const rascunho = d.resumo.estado === 'RASCUNHO';
  const [portfolio, setPortfolio] = useState(texto(c.portfolio));
  const [palavras, setPalavras] = useState(texto(c.palavrasAdicionais));
  const [exclusoes, setExclusoes] = useState(texto(c.exclusoes));
  const [cnaes, setCnaes] = useState(texto(c.cnaes));
  const [ufs, setUfs] = useState(virgulas(c.ufs));
  const [modalidades, setModalidades] = useState(virgulas(c.modalidades));
  const [raioKm, setRaioKm] = useState(c.raioKm == null ? '' : String(c.raioKm));
  const [valorMinimo, setValorMinimo] = useState(c.valorMinimo == null ? '' : String(c.valorMinimo));
  const [capacidade, setCapacidade] = useState(c.capacidadeSemanal == null ? '' : String(c.capacidadeSemanal));
  const [periodo, setPeriodo] = useState(String(c.periodoComparacaoDias ?? 30));
  const [diasUteis, setDiasUteis] = useState(c.diasUteisProposta == null ? '' : String(c.diasUteisProposta));
  const [ufsPresencial, setUfsPresencial] = useState(virgulas(c.ufsPresencial));
  const [ocupado, setOcupado] = useState(false);

  // `...c` preserva os campos da calibração (spec 009) que o formulário não edita.
  const config = (): FunilConfig => ({
    ...c, diasUteisProposta: diasUteis ? Number(diasUteis) : null, ufsPresencial: linhas(ufsPresencial).map((u) => u.toUpperCase()),
    portfolio: numeros(portfolio), palavrasAdicionais: linhas(palavras), exclusoes: linhas(exclusoes), cnaes: linhas(cnaes), ufs: linhas(ufs).map((u) => u.toUpperCase()),
    raioKm: raioKm ? Number(raioKm) : null, valorMinimo: valorMinimo ? Number(valorMinimo) : null, modalidades: linhas(modalidades).map((m) => m.toUpperCase()),
    frequencia: c.frequencia, capacidadeSemanal: capacidade ? Number(capacidade) : null, periodoComparacaoDias: periodo ? Number(periodo) : null,
  });

  async function rodar(fn: () => Promise<unknown>, sucesso: string, falha: string) {
    setOcupado(true);
    try { await fn(); avisar('success', sucesso); onMudou(); } catch (e) { avisar('error', mensagem(e, falha)); } finally { setOcupado(false); }
  }
  const v = d.resumo.versao;
  const faltaComparar = ativa != null && !d.resumo.comparada;
  const salvar = () => rodar(() => motor('PATCH', `funil/versoes/${v}`, { corpo: config() }), 'Rascunho salvo.', 'Falha ao salvar.');
  const publicar = () => rodar(() => motor('POST', `funil/versoes/${v}/publicar`), 'Palavras geradas a partir do portfólio.', 'Falha ao publicar.');
  const comparar = () => rodar(() => motor('POST', `funil/versoes/${v}/comparar`, { consulta: { periodo } }), 'Comparação feita com a versão vigente.', 'Falha ao comparar.');
  const ativar = () => rodar(() => motor('POST', `funil/versoes/${v}/ativar`), `v${v} ativa; a anterior foi aposentada.`, 'Falha ao ativar.');

  return (
    <Pilha>
      <Panel>
        <Faixa>
          <Fatos>
            <Fato rotulo="Versão">v{v}</Fato>
            <Fato rotulo="Estado"><Status tone={TOM_ESTADO[d.resumo.estado]}>{d.resumo.estado.toLowerCase()}</Status></Fato>
            <Fato rotulo="Dono">{d.resumo.dono}</Fato>
            <Fato rotulo="Autor">{d.resumo.autor}</Fato>
            {d.resumo.ativadoEm ? <Fato rotulo="Ativa desde">{fmtInstante(d.resumo.ativadoEm)}</Fato> : null}
          </Fatos>
        </Faixa>
        <Faixa>
        <GradeCampos>
          <LabelledField label="Portfólio (códigos de produto)" hint="Um por linha; as palavras saem do nome e da categoria no Busca360."><Textarea value={portfolio} onChange={(e) => setPortfolio(e.target.value)} rows={3} disabled={!rascunho} /></LabelledField>
          <LabelledField label="Palavras adicionais"><Textarea value={palavras} onChange={(e) => setPalavras(e.target.value)} rows={3} disabled={!rascunho} /></LabelledField>
          <LabelledField label="Exclusões (termos)"><Textarea value={exclusoes} onChange={(e) => setExclusoes(e.target.value)} rows={2} disabled={!rascunho} /></LabelledField>
          <LabelledField label="CNAEs"><Textarea value={cnaes} onChange={(e) => setCnaes(e.target.value)} rows={2} disabled={!rascunho} /></LabelledField>
          <LabelledField label="UFs prioritárias"><Input value={ufs} onChange={(e) => setUfs(e.target.value)} disabled={!rascunho} placeholder="SP, MG, PR" /></LabelledField>
          <LabelledField label="Modalidades" hint="PREGAO, DISPENSA, CONCORRENCIA, REGISTRO_PRECO, INEXIGIBILIDADE; separe por vírgula."><Input value={modalidades} onChange={(e) => setModalidades(e.target.value)} disabled={!rascunho} /></LabelledField>
          <LabelledField label="Raio (km)"><Input value={raioKm} onChange={(e) => setRaioKm(e.target.value)} disabled={!rascunho} inputMode="numeric" /></LabelledField>
          <LabelledField label="Valor mínimo (R$)" hint="Abaixo disso descarta, salvo estratégica."><Input value={valorMinimo} onChange={(e) => setValorMinimo(e.target.value)} disabled={!rascunho} inputMode="decimal" /></LabelledField>
          <LabelledField label="Capacidade semanal de análise" hint="Acima disso, prioridade baixa espera (RF-016)."><Input value={capacidade} onChange={(e) => setCapacidade(e.target.value)} disabled={!rascunho} inputMode="numeric" /></LabelledField>
          <LabelledField label="Prazo mínimo até a proposta (dias úteis)" hint="Vazio não aplica a regra (spec 009)."><Input value={diasUteis} onChange={(e) => setDiasUteis(e.target.value)} disabled={!rascunho} inputMode="numeric" /></LabelledField>
          <LabelledField label="UFs onde vai a pregão presencial" hint="Fora delas, presencial é descartado."><Input value={ufsPresencial} onChange={(e) => setUfsPresencial(e.target.value)} disabled={!rascunho} placeholder="GO, DF" /></LabelledField>
          <LabelledField label="Período da comparação (dias)"><Input value={periodo} onChange={(e) => setPeriodo(e.target.value)} inputMode="numeric" /></LabelledField>
        </GradeCampos>
        {rascunho ? (
          <Selos>
            <Button variant="primary" onClick={salvar} disabled={ocupado}>Salvar rascunho</Button>
            <Button onClick={publicar} disabled={ocupado}>Gerar palavras</Button>
            <Button onClick={comparar} disabled={ocupado || ativa == null}>Comparar com a vigente</Button>
            <Button onClick={ativar} disabled={ocupado || faltaComparar}>Ativar</Button>
          </Selos>
        ) : null}
        {rascunho && faltaComparar ? <RowMeta>Para ativar, compare antes com a versão vigente (RN-006).</RowMeta> : null}
        </Faixa>
      </Panel>

      <Panel>
        <PanelHeader title={`Palavras-chave (${d.palavras.length})`} hint="Materializadas ao gerar; a versão ativa usa exatamente estas." />
        {d.palavras.length === 0 ? <EmptyState title="Sem palavras ainda" hint="Gere a partir do portfólio e das adicionais." /> : (
          <Faixa>
            <Selos>{d.palavras.map((p) => <Badge key={p.termo} tone={p.origem === 'PORTFOLIO' ? 'accent' : 'neutral'}>{p.termo}</Badge>)}</Selos>
          </Faixa>
        )}
      </Panel>

      {d.comparacao ? <ComparacaoPainel c={d.comparacao} versao={v} /> : null}
    </Pilha>
  );
}

function ComparacaoPainel({ c, versao }: { c: Comparacao; versao: number }) {
  const base = c.porVersao[String(c.versaoBase)];
  const nova = c.porVersao[String(versao)];
  return (
    <Panel>
      <PanelHeader title={`Comparação com a v${c.versaoBase ?? '—'}`} hint={`${c.total} licitações dos últimos ${c.periodoDias} dias, em ${fmtInstante(c.em)}.`} />
      <Table>
        <thead><tr><Th>Versão</Th><Th numeric>Seguem</Th><Th numeric>Descartadas</Th></tr></thead>
        <tbody>
          <Tr><Td>v{c.versaoBase} (vigente)</Td><Td numeric>{base?.seguem ?? <Dash />}</Td><Td numeric>{base?.descartadas ?? <Dash />}</Td></Tr>
          <Tr><Td>v{versao} (nova)</Td><Td numeric>{nova?.seguem ?? <Dash />}</Td><Td numeric>{nova?.descartadas ?? <Dash />}</Td></Tr>
        </tbody>
      </Table>
      {c.mudamDeLado.length ? (
        <>
          <PanelHeader title={`Mudam de lado (${c.mudamDeLado.length})`} />
          <Table>
            <thead><tr><Th>Licitação</Th><Th>Objeto</Th><Th>Vigente</Th><Th>Nova</Th></tr></thead>
            <tbody>
              {c.mudamDeLado.map((m) => (
                <Tr key={m.id}><Td>{m.numero}<RowMeta>{nomeProprio(m.orgao)}</RowMeta></Td><Td><Resumido>{m.objeto ?? ''}</Resumido></Td><Td>{m.vigente}</Td><Td>{m.nova}</Td></Tr>
              ))}
            </tbody>
          </Table>
        </>
      ) : <Nota>Nenhuma licitação muda de lado.</Nota>}
    </Panel>
  );
}

function BaseSuja({ avisar }: { avisar: Avisar }) {
  const [janela, setJanela] = useState('30');
  const [semExclusoes, setSemExclusoes] = useState(true);
  const [termos, setTermos] = useState('');
  const [resultado, setResultado] = useState<Record<string, unknown>[] | null>(null);
  const [ocupado, setOcupado] = useState(false);

  async function rodar() {
    setOcupado(true);
    try {
      setResultado(await motor<Record<string, unknown>[]>('POST', 'funil/base-suja', { corpo: { janelaDias: Number(janela) || 30, exclusoesDesligadas: semExclusoes, termosExtras: linhas(termos) } }));
    } catch (e) { avisar('error', mensagem(e, 'Falha ao rodar a base suja.')); } finally { setOcupado(false); }
  }

  return (
    <Panel>
      <PanelHeader title="Teste de base suja" hint="Reprocessa a janela sem as exclusões (e com termos extras) e lista o que a IA marcaria como alta ou média prioridade. Nada é gravado (RF-015)." />
      <Faixa>
        <GradeCampos colunas={3}>
          <LabelledField label="Janela (dias)"><Input value={janela} onChange={(e) => setJanela(e.target.value)} inputMode="numeric" /></LabelledField>
          <LabelledField label="Termos extras" hint="Separados por vírgula."><Input value={termos} onChange={(e) => setTermos(e.target.value)} placeholder="espessante, módulo" /></LabelledField>
          <CheckRow marcado={semExclusoes} onToggle={() => setSemExclusoes((v) => !v)} hint="Reprocessa como se a lista de exclusões estivesse vazia.">Desligar exclusões</CheckRow>
        </GradeCampos>
        <Selos><Button onClick={rodar} disabled={ocupado}>Rodar</Button></Selos>
      </Faixa>
      {resultado ? (
        resultado.length === 0 ? <EmptyState title="Nada escapou" hint="O funil vigente não deixou passar oportunidade relevante na janela." /> : (
          <Table>
            <thead><tr><Th>Licitação</Th><Th>Objeto</Th><Th>Prioridade</Th><Th>Motivo do descarte</Th></tr></thead>
            <tbody>
              {resultado.map((r, i) => {
                const prioridade = String(r.prioridade ?? '');
                return (
                  <Tr key={i}>
                    <Td>{String(r.numero ?? r.id ?? '')}<RowMeta>{nomeProprio(r.orgao == null ? '' : String(r.orgao))}</RowMeta></Td>
                    <Td><Resumido>{String(r.objeto ?? '')}</Resumido>{r.resumo ? <RowMeta>{String(r.resumo)}</RowMeta> : null}</Td>
                    <Td>{ROTULO_PRIORIDADE[prioridade] ?? (prioridade.toLowerCase() || <Dash />)}{r.aderencia != null ? <RowMeta>aderência {aderencia(r.aderencia as number | string)}</RowMeta> : null}</Td>
                    {/* o motor manda o motivo do descarte na regra normal em `motivoNormal` (BaseSuja.rodar) */}
                    <Td>{r.motivoNormal ? String(r.motivoNormal) : <Dash />}</Td>
                  </Tr>
                );
              })}
            </tbody>
          </Table>
        )
      ) : null}
    </Panel>
  );
}
