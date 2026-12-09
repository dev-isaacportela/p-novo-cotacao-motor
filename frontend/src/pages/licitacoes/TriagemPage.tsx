// Triagem de licitações (spec 006 RF-007, T-261): lista pré-lida com prioridade, aderência, fontes e marcas; filtros por
// status, prioridade e UF; decisão em diálogo; resgate do que saiu pela decisão.
import { useCallback, useEffect, useState, useTransition } from 'react';
import { useNavigate } from 'react-router-dom';
import { motor, ErroMotor } from '@/lib/motor';
import { fmtData, moeda } from '@/lib/formato';
import { ROTULO_MARCA } from '@/lib/cobertura';
import { aderencia, itensDoEscopo, nomeModalidade, nomeProprio, ROTULO_PRIORIDADE, ROTULO_STATUS_LICITACAO, TOM_STATUS_LICITACAO, tomDaPrioridade, valorNoEscopo } from '@/lib/licitacao';
import type { LicitacaoLista, LicitacaoResumo } from '@/lib/tiposLicitacao';
import {
  Alert, Badge, Button, Code, Dash, EmptyState, Field, FilterChip, Input, LabelledField, LinhaAbre, PageHeader, Pagination, Panel, Pilha, Resumido, RowMeta,
  SelectMenu, Selos, Status, Table, Td, TextLink, Th, Toolbar,
} from '@/components/page';
import { DialogoCaptar, type Captada } from './DialogoCaptar';
import { DialogoDecisao } from './DialogoDecisao';

const CHAVE_FILTROS = 'cot-licitacoes-filtros';
const STATUS = [
  { value: '', label: 'Em decisão e em espera' }, { value: 'EM_DECISAO', label: 'Em decisão' }, { value: 'EM_ESPERA', label: 'Em espera' },
  { value: 'EM_ANALISE', label: 'Em análise' }, { value: 'PRONTA_PARA_PROPOSTA', label: 'Pronta para proposta' }, { value: 'NAO_PARTICIPAR', label: 'Não participar' },
  { value: 'ENCERRADA', label: 'Encerrada' },
];
const PRIORIDADES = [{ value: '', label: 'Todas' }, { value: 'ALTA', label: 'Alta' }, { value: 'MEDIA', label: 'Média' }, { value: 'BAIXA', label: 'Baixa' }];

interface Filtros { status: string; prioridade: string; uf: string; pagina: number }

function lerFiltros(): Filtros {
  try {
    const salvo = sessionStorage.getItem(CHAVE_FILTROS);
    if (salvo) return { status: '', prioridade: '', uf: '', pagina: 1, ...(JSON.parse(salvo) as Partial<Filtros>) };
  } catch {
    // sessão sem storage
  }
  return { status: '', prioridade: '', uf: '', pagina: 1 };
}

export default function TriagemPage() {
  const navigate = useNavigate();
  const [filtros, setFiltros] = useState<Filtros>(lerFiltros);
  const [uf, setUf] = useState(filtros.uf);
  const [lista, setLista] = useState<LicitacaoLista | null>(null);
  const [aviso, setAviso] = useState<{ tone: 'warn' | 'success'; texto: string } | null>(null);
  const [decidindo, setDecidindo] = useState<LicitacaoResumo | null>(null);
  const [captando, setCaptando] = useState(false);
  const [ocupado, iniciar] = useTransition();

  useEffect(() => {
    try { sessionStorage.setItem(CHAVE_FILTROS, JSON.stringify(filtros)); } catch { /* preferência não crítica */ }
  }, [filtros]);

  const carregar = useCallback(() => {
    iniciar(async () => {
      try {
        setLista(await motor<LicitacaoLista>('GET', 'licitacoes', { consulta: { status: filtros.status, prioridade: filtros.prioridade, uf: filtros.uf, pagina: filtros.pagina } }));
      } catch (e: unknown) {
        setAviso({ tone: 'warn', texto: e instanceof ErroMotor ? e.message : 'Não foi possível falar com o motor.' });
      }
    });
  }, [filtros]);

  useEffect(carregar, [carregar]);

  const mudar = (parte: Partial<Filtros>) => setFiltros((f) => ({ ...f, pagina: 1, ...parte }));

  async function resgatar(l: LicitacaoResumo) {
    try {
      await motor('POST', `licitacoes/${l.id}/resgatar`);
      setAviso({ tone: 'success', texto: `${l.numero} voltou para a decisão.` });
      carregar();
    } catch (e) {
      setAviso({ tone: 'warn', texto: e instanceof ErroMotor ? e.message : 'Falha ao resgatar.' });
    }
  }

  const ultimaPagina = lista ? Math.max(1, Math.ceil(lista.total / lista.tamanho)) : 1;
  const decidivel = (s: string) => s === 'EM_DECISAO' || s === 'EM_ESPERA';
  const filtrando = Boolean(filtros.status || filtros.prioridade || filtros.uf);
  const aplicarUf = () => mudar({ uf: uf.trim().toUpperCase() });
  const limpar = () => { setUf(''); mudar({ status: '', prioridade: '', uf: '' }); };

  return (
    <>
      <PageHeader module="Licitações" title="Triagem" description="Licitações pré-lidas pela IA, da sessão mais próxima para a mais distante. A decisão é sua." actions={<><Button onClick={carregar} disabled={ocupado}>Atualizar</Button><Button variant="primary" onClick={() => setCaptando(true)}>Captar do PNCP</Button></>} />
      <Pilha>
        {aviso ? <Alert tone={aviso.tone}>{aviso.texto}</Alert> : null}
        <Panel>
          <Toolbar>
            <Field label="Status"><SelectMenu value={filtros.status} onChange={(v) => mudar({ status: v })} options={STATUS} label="Status" className="w-56" /></Field>
            <Field label="Prioridade"><SelectMenu value={filtros.prioridade} onChange={(v) => mudar({ prioridade: v })} options={PRIORIDADES} label="Prioridade" className="w-36" /></Field>
            <LabelledField label="UF"><Input value={uf} onChange={(e) => setUf(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') aplicarUf(); }} maxLength={2} className="w-16" /></LabelledField>
            <Button size="sm" onClick={aplicarUf}>Filtrar</Button>
            {filtros.uf ? <FilterChip label="UF" value={filtros.uf} onClear={() => { setUf(''); mudar({ uf: '' }); }} /> : null}
          </Toolbar>

          {lista && lista.itens.length === 0 ? (
            filtrando
              ? <EmptyState title="Nada neste filtro" hint="Nenhuma licitação com esse status, prioridade e UF." action={<Button onClick={limpar}>Limpar filtros</Button>} />
              : <EmptyState title="Nada para decidir" hint="Capte uma licitação do PNCP pelo id; depois do funil e da pré-leitura ela aparece aqui." action={<Button onClick={() => setCaptando(true)}>Captar do PNCP</Button>} />
          ) : (
            <Table>
              <thead>
                <tr>
                  <Th>Sessão</Th><Th>Licitação</Th><Th>Objeto</Th><Th numeric>Valor estimado</Th><Th>Prioridade</Th><Th>Status</Th><Th />
                </tr>
              </thead>
              <tbody>
                {(lista?.itens ?? []).map((l) => {
                  const escopo = valorNoEscopo(l);
                  const abrir = () => navigate(`/licitacoes/${l.id}`);
                  return (
                  <LinhaAbre key={l.id} onAbrir={abrir}>
                    <Td>{l.sessaoEm ? fmtData(l.sessaoEm) : <Dash />}<RowMeta>{nomeModalidade(l.modalidade)}</RowMeta></Td>
                    <Td>
                      <TextLink onClick={(e) => { e.stopPropagation(); abrir(); }}>{l.numero ?? l.id}</TextLink>
                      <RowMeta>{[nomeProprio(l.orgao), [l.municipio, l.uf].filter(Boolean).join('/')].filter(Boolean).join(' · ')}</RowMeta>
                      <RowMeta>{l.fontes.map((f) => <Code key={f}>{f}</Code>)}</RowMeta>
                    </Td>
                    <Td><Resumido>{l.objeto ?? ''}</Resumido>{l.resumoIa ? <RowMeta>{l.resumoIa}</RowMeta> : null}</Td>
                    <Td numeric>
                      {l.valorEstimado != null ? moeda(l.valorEstimado) : <Dash />}
                      {escopo ? <RowMeta>no escopo: {escopo.valor}{escopo.rotulo ? ` (${escopo.rotulo})` : ''}</RowMeta> : null}
                      {l.itensNoEscopo != null ? <RowMeta>{itensDoEscopo(l)}</RowMeta> : null}
                    </Td>
                    <Td>
                      {l.prioridade ? <Status tone={tomDaPrioridade(l.prioridade)}>{ROTULO_PRIORIDADE[l.prioridade] ?? l.prioridade.toLowerCase()}</Status> : <Dash />}
                      {l.aderencia != null ? <RowMeta>aderência {aderencia(l.aderencia)}</RowMeta> : null}
                      {l.marcas.length ? <Selos>{l.marcas.map((m) => <Badge key={m} tone="attention">{ROTULO_MARCA[m] ?? m}</Badge>)}</Selos> : null}
                    </Td>
                    <Td>
                      <Status tone={TOM_STATUS_LICITACAO[l.status] ?? 'off'}>{ROTULO_STATUS_LICITACAO[l.status] ?? l.status}</Status>
                      {l.estrategico ? <RowMeta>estratégica</RowMeta> : null}
                      {l.status === 'NAO_PARTICIPAR' && l.motivoDesfecho ? <RowMeta>{l.motivoDesfecho}</RowMeta> : null}
                    </Td>
                    <Td numeric>
                      {decidivel(l.status) ? <TextLink onClick={(e) => { e.stopPropagation(); setDecidindo(l); }}>Decidir</TextLink> : null}
                      {l.status === 'NAO_PARTICIPAR' ? <TextLink onClick={(e) => { e.stopPropagation(); resgatar(l); }}>Resgatar</TextLink> : null}
                    </Td>
                  </LinhaAbre>
                  );
                })}
              </tbody>
            </Table>
          )}
          {lista ? (
            <Pagination page={lista.pagina} lastPage={ultimaPagina} total={lista.total} unit="licitações" busy={ocupado}
              onPrevious={() => setFiltros((f) => ({ ...f, pagina: f.pagina - 1 }))} onNext={() => setFiltros((f) => ({ ...f, pagina: f.pagina + 1 }))} />
          ) : null}
        </Panel>
      </Pilha>

      <DialogoCaptar aberto={captando} onFechar={() => setCaptando(false)} onCaptada={(c: Captada) => {
        setCaptando(false);
        setAviso({ tone: 'success', texto: c.resultado === 'NOVA'
          ? `Licitação captada com ${c.itens} itens. O funil e a pré-leitura rodam agora; ela aparece aqui em instantes.`
          : 'Essa licitação já estava no motor; nada mudou nela.' });
        carregar();
      }} />
      <DialogoDecisao key={decidindo?.id ?? 'fechado'} licitacao={decidindo} onFechar={() => setDecidindo(null)}
        onDecidido={(status) => { setDecidindo(null); setAviso({ tone: 'success', texto: status === 'EM_ANALISE' ? 'Decisão registrada: a leitura completa entrou na fila.' : 'Decisão registrada.' }); carregar(); }} />
    </>
  );
}
