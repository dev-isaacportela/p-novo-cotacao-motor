// Decisão humana (spec 006 RF-008, RN-001; spec 009 RN-006): cada BU do escopo decide; recusa exige motivo da lista padronizada
// e "outros" exige descrição. Uma BU aprovando, a licitação segue e os itens das que recusaram saem declinados. Usado na triagem e na análise.
import { useEffect, useState } from 'react';
import { motor, ErroMotor } from '@/lib/motor';
import { busDosItens, erroDaDecisaoPorBu, nomeProprio, ROTULO_BU, type DecisaoBu } from '@/lib/licitacao';
import { moeda } from '@/lib/formato';
import type { LicitacaoDetalhe, LicitacaoResumo } from '@/lib/tiposLicitacao';
import {
  Alert, Button, CheckRow, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Escolha, LabelledField, Pilha, SelectMenu, Textarea,
} from '@/components/page';

const OPCOES = [
  { valor: 'sim', rotulo: 'Participar', hint: 'A leitura completa do edital roda se ao menos uma BU participar.' },
  { valor: 'nao', rotulo: 'Não participar', hint: 'Os itens desta BU saem declinados.' },
] as const;

export function DialogoDecisao({ licitacao, onFechar, onDecidido }: { licitacao: LicitacaoResumo | null; onFechar: () => void; onDecidido: (status: string) => void }) {
  const [detalhe, setDetalhe] = useState<LicitacaoDetalhe | null>(null);
  const [motivos, setMotivos] = useState<{ codigo: string; rotulo: string }[]>([]);
  const [bus, setBus] = useState<DecisaoBu[]>([]);
  const [estrategico, setEstrategico] = useState(false);
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (!licitacao) return;
    Promise.all([motor<LicitacaoDetalhe>('GET', `licitacoes/${licitacao.id}`), motor<{ codigo: string; rotulo: string }[]>('GET', 'licitacoes/motivos')])
      .then(([d, m]) => {
        setDetalhe(d);
        setMotivos(m);
        setBus(busDosItens(d.itens).map((bu) => ({ bu, participar: null, motivo: '', texto: '' })));
      })
      .catch((e) => setErro(e instanceof ErroMotor ? e.message : 'Falha ao carregar a licitação.'));
  }, [licitacao]);

  const mudar = (i: number, d: Partial<DecisaoBu>) => setBus((l) => l.map((x, j) => (j === i ? { ...x, ...d } : x)));
  const pendencia = bus.length ? erroDaDecisaoPorBu(bus) : 'Carregando as BUs do edital…';

  async function confirmar() {
    if (!licitacao || pendencia) return;
    setOcupado(true);
    try {
      const corpo = { estrategico, bus: bus.map((b) => ({ bu: b.bu, participar: b.participar, motivo: b.participar ? null : b.motivo, texto: b.texto.trim() || null })) };
      const r = await motor<{ status: string }>('POST', `licitacoes/${licitacao.id}/decisao`, { corpo });
      onDecidido(r.status);
    } catch (e) {
      setErro(e instanceof ErroMotor ? `${e.regra ? e.regra + ': ' : ''}${e.message}` : 'Falha ao registrar a decisão.');
    } finally {
      setOcupado(false);
    }
  }

  const h = detalhe?.historicoOrgao;
  return (
    <Dialog open={licitacao !== null} onOpenChange={(aberto) => !aberto && onFechar()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Decidir sobre {licitacao?.numero ?? 'a licitação'}</DialogTitle>
          <DialogDescription>{nomeProprio(licitacao?.orgao)} · {licitacao?.objeto}{h ? ` · histórico do órgão: ${h.texto}` : ''}</DialogDescription>
        </DialogHeader>
        <DialogBody>
          <Pilha>
            {erro ? <Alert tone="error">{erro}</Alert> : null}
            {bus.map((b, i) => {
              const nome = b.bu === 'A_DEFINIR' ? 'Itens sem BU definida' : ROTULO_BU[b.bu] ?? b.bu;
              const valor = detalhe?.valorPorBu?.[b.bu];
              return (
                <LabelledField key={b.bu} label={nome} hint={valor != null ? `${moeda(valor)} no escopo` : undefined}>
                  <Pilha>
                    <Escolha rotulo={`Decisão de ${nome}`} valor={b.participar === null ? null : b.participar ? 'sim' : 'nao'} onMudar={(v) => mudar(i, { participar: v === 'sim' })} opcoes={[...OPCOES]} />
                    {b.participar === false ? (
                      <>
                        <SelectMenu value={b.motivo} onChange={(v) => mudar(i, { motivo: v })} label={`Motivo de ${nome}`} placeholder="Escolha o motivo"
                          options={motivos.map((m) => ({ value: m.codigo, label: m.rotulo }))} />
                        <Textarea value={b.texto} onChange={(e) => mudar(i, { texto: e.target.value })} rows={2}
                          placeholder={b.motivo === 'OUTROS' ? 'Descreva o motivo (obrigatório)' : 'Detalhe (opcional)'} />
                      </>
                    ) : null}
                  </Pilha>
                </LabelledField>
              );
            })}
            <CheckRow marcado={estrategico} onToggle={() => setEstrategico((v) => !v)} hint="Ignora o piso de valor nas próximas regras.">Estratégica</CheckRow>
            {bus.length && pendencia ? <p className="text-[13px] text-ink-secondary">{pendencia}</p> : null}
          </Pilha>
        </DialogBody>
        <DialogFooter>
          <Button onClick={onFechar}>Cancelar</Button>
          <Button variant="primary" onClick={confirmar} disabled={ocupado || pendencia !== null}>Confirmar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
