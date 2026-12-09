// Cofre de documentos (spec 006 RF-010, T-264, admin): situação por validade, inclusão com arquivo, validade nova e desativação.
import { useCallback, useEffect, useState } from 'react';
import { motor, ErroMotor } from '@/lib/motor';
import { fmtData } from '@/lib/formato';
import { ROTULO_SITUACAO_DOC, TOM_SITUACAO_DOC } from '@/lib/licitacao';
import type { Documento } from '@/lib/tiposLicitacao';
import {
  AcoesDaLinha, Alert, Button, Code, Dash, Dialog, DialogBody, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, EmptyState, Faixa, GradeCampos, Input,
  LabelledField, PageHeader, Panel, PanelHeader, Pilha, RowMeta, Selos, Status, Table, Td, TextLink, Th, Tr,
} from '@/components/page';

function mensagem(e: unknown, padrao: string) {
  return e instanceof ErroMotor ? `${e.regra ? e.regra + ': ' : ''}${e.message}` : padrao;
}

function lerBase64(arquivo: File): Promise<string> {
  return new Promise((ok, falha) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result).split(',')[1] ?? '');
    leitor.onerror = () => falha(leitor.error);
    leitor.readAsDataURL(arquivo);
  });
}

export default function CofrePage() {
  const [lista, setLista] = useState<Documento[] | null>(null);
  const [aviso, setAviso] = useState<{ tone: 'error' | 'success'; texto: string } | null>(null);
  const [tipo, setTipo] = useState('');
  const [emissor, setEmissor] = useState('');
  const [numero, setNumero] = useState('');
  const [validade, setValidade] = useState('');
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [renovando, setRenovando] = useState<Documento | null>(null);
  const [novaValidade, setNovaValidade] = useState('');
  const [desativando, setDesativando] = useState<Documento | null>(null);
  const [erroDialogo, setErroDialogo] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const carregar = useCallback(() => {
    motor<Documento[]>('GET', 'documentos').then(setLista).catch((e) => setAviso({ tone: 'error', texto: mensagem(e, 'Falha ao carregar o cofre.') }));
  }, []);
  useEffect(carregar, [carregar]);

  async function incluir(formulario: HTMLFormElement) {
    try {
      await motor('POST', 'documentos', { corpo: { tipo, emissor: emissor || null, numero: numero || null, validade: validade || null, arquivoNome: arquivo?.name ?? null, arquivoBase64: arquivo ? await lerBase64(arquivo) : null } });
      setTipo(''); setEmissor(''); setNumero(''); setValidade(''); setArquivo(null);
      formulario.reset();   // o campo de arquivo não é controlado: sem isto o nome do arquivo anterior continuava na tela
      setAviso({ tone: 'success', texto: 'Documento guardado no cofre.' });
      carregar();
    } catch (e) {
      setAviso({ tone: 'error', texto: mensagem(e, 'Falha ao incluir.') });
    }
  }

  function abrirRenovar(d: Documento) {
    setErroDialogo('');
    setNovaValidade(d.validade?.slice(0, 10) ?? '');
    setRenovando(d);
  }

  function abrirDesativar(d: Documento) {
    setErroDialogo('');
    setDesativando(d);
  }

  async function renovar() {
    if (!renovando) return;
    setOcupado(true);
    try {
      await motor('PATCH', `documentos/${renovando.id}`, { corpo: { tipo: renovando.tipo, emissor: renovando.emissor, numero: renovando.numero, validade: novaValidade || null } });
      setRenovando(null);
      setAviso({ tone: 'success', texto: 'Validade atualizada.' });
      carregar();
    } catch (e) {
      setErroDialogo(mensagem(e, 'Falha ao atualizar.'));
    } finally {
      setOcupado(false);
    }
  }

  async function desativar() {
    if (!desativando) return;
    setOcupado(true);
    try {
      await motor('DELETE', `documentos/${desativando.id}`);
      setAviso({ tone: 'success', texto: `${desativando.tipo} desativado; fica no histórico.` });
      setDesativando(null);
      carregar();
    } catch (e) {
      setErroDialogo(mensagem(e, 'Falha ao desativar.'));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <>
      <PageHeader module="Licitações" title="Cofre de documentos" description="O que a conciliação compara com as exigências do edital. Vencendo em 30 dias, o motor avisa." />
      <Pilha>
        {aviso ? <Alert tone={aviso.tone}>{aviso.texto}</Alert> : null}
        <form onSubmit={(e) => { e.preventDefault(); incluir(e.currentTarget); }}>
          <Panel>
            <PanelHeader title="Guardar documento" hint="O tipo é o código que a conciliação compara com a exigência do edital: CERTIDAO_FEDERAL, ATESTADO_CAPACIDADE, AUTORIZACAO_ANVISA…" />
            <Faixa>
              <GradeCampos colunas={3}>
                <LabelledField label="Tipo" obrigatorio><Input value={tipo} onChange={(e) => setTipo(e.target.value)} /></LabelledField>
                <LabelledField label="Emissor"><Input value={emissor} onChange={(e) => setEmissor(e.target.value)} /></LabelledField>
                <LabelledField label="Número"><Input value={numero} onChange={(e) => setNumero(e.target.value)} /></LabelledField>
                <LabelledField label="Validade" hint="Em branco: sem validade."><Input type="date" value={validade} onChange={(e) => setValidade(e.target.value)} /></LabelledField>
                <LabelledField label="Arquivo"><Input type="file" onChange={(e) => setArquivo(e.target.files?.[0] ?? null)} /></LabelledField>
              </GradeCampos>
              <Selos><Button type="submit" variant="primary" disabled={!tipo.trim()}>Guardar</Button></Selos>
            </Faixa>
          </Panel>
        </form>
        <Panel>
          <PanelHeader title="Documentos ativos" hint="Sem validade é sempre válido. Desativar não apaga: o histórico continua." />
          {lista && lista.length === 0 ? <EmptyState title="Cofre vazio" hint="Guarde as certidões e atestados que os editais costumam exigir." /> : (
            <Table>
              <thead><tr><Th>Tipo</Th><Th>Emissor · número</Th><Th>Validade</Th><Th>Situação</Th><Th /></tr></thead>
              <tbody>
                {(lista ?? []).map((d) => (
                  <Tr key={d.id}>
                    <Td><Code>{d.tipo}</Code>{d.arquivo ? <RowMeta>{d.arquivo.split('/').pop()}</RowMeta> : null}</Td>
                    <Td>{[d.emissor, d.numero].filter(Boolean).join(' · ') || <Dash />}</Td>
                    <Td>{d.validade ? fmtData(d.validade) : <Dash />}</Td>
                    <Td><Status tone={TOM_SITUACAO_DOC[d.situacao]}>{ROTULO_SITUACAO_DOC[d.situacao]}</Status></Td>
                    <Td numeric><AcoesDaLinha><TextLink onClick={() => abrirRenovar(d)}>Nova validade</TextLink><TextLink onClick={() => abrirDesativar(d)}>Desativar</TextLink></AcoesDaLinha></Td>
                  </Tr>
                ))}
              </tbody>
            </Table>
          )}
        </Panel>
      </Pilha>

      <Dialog open={renovando !== null} onOpenChange={(aberto) => !aberto && setRenovando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nova validade</DialogTitle>
            <DialogDescription>{renovando?.tipo}{renovando?.emissor ? ` · ${renovando.emissor}` : ''}{renovando?.numero ? ` · ${renovando.numero}` : ''}</DialogDescription>
          </DialogHeader>
          <DialogBody>
            <Pilha>
              {erroDialogo ? <Alert tone="error">{erroDialogo}</Alert> : null}
              <LabelledField label="Validade" hint="Em branco: o documento passa a não ter validade e conta sempre como válido.">
                <Input type="date" value={novaValidade} onChange={(e) => setNovaValidade(e.target.value)} />
              </LabelledField>
            </Pilha>
          </DialogBody>
          <DialogFooter>
            <Button onClick={() => setRenovando(null)}>Cancelar</Button>
            <Button variant="primary" onClick={renovar} disabled={ocupado}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={desativando !== null} onOpenChange={(aberto) => !aberto && setDesativando(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Desativar {desativando?.tipo}?</DialogTitle>
            <DialogDescription>O documento sai do cofre e a conciliação deixa de usá-lo nas próximas licitações. O histórico continua.</DialogDescription>
          </DialogHeader>
          {erroDialogo ? <DialogBody><Alert tone="error">{erroDialogo}</Alert></DialogBody> : null}
          <DialogFooter>
            <Button onClick={() => setDesativando(null)}>Cancelar</Button>
            <Button variant="danger" onClick={desativar} disabled={ocupado}>Desativar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
