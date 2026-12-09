/**
 * Vocabulário do produto — design.md §8.
 *
 * Camada 2, montada sobre os primitivos de `ui/`. A fronteira: nome que só faz
 * sentido dentro deste sistema (Panel, Status, Code) mora aqui; nome genérico
 * (Button, Input, Table) é reexport ou envoltório fino.
 *
 * Uma listagem inteira se escreve com estes nomes, sem uma classe Tailwind
 * sequer no arquivo da página. Se uma tela precisou de classe crua, ou falta um
 * nome aqui ou o primitivo está mal ajustado — corrija aqui, não na tela.
 */
import * as React from 'react';
import {
  ArrowDownRight,
  ArrowUpRight,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Minus,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';

import { cn } from '@/lib/utils';
import { Button as ButtonPrimitive } from '@/components/ui/button';
import { Input as InputPrimitive } from '@/components/ui/input';
import { Badge as BadgePrimitive } from '@/components/ui/badge';
import { Alert as AlertPrimitive, AlertDescription as AlertDescriptionPrimitive } from '@/components/ui/alert';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { DialogContent as DialogContentPrimitive } from '@/components/ui/dialog';
import { TabsList as TabsListPrimitive } from '@/components/ui/tabs';
import {
  accentInsensitiveFilter,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';

export { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
export { Input } from '@/components/ui/input';
export { Textarea } from '@/components/ui/textarea';
export { Tabs, TabsContent, TabsTrigger } from '@/components/ui/tabs';
export {
  Dialog,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
/* Gráfico (§12): a tela importa tudo daqui, como importa Table e SelectMenu.
   `recharts` só é dependência de projeto que tem gráfico — se não tiver,
   apague estas duas linhas e o bloco 8.7 lá embaixo. */
export {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
export type { ChartConfig } from '@/components/ui/chart';

// ── 8.1 Estrutura de tela ─────────────────────────────────────────────────

interface PageHeaderProps {
  module: string;
  title: string;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  meta?: React.ReactNode;
}

/**
 * Gruda no topo só a partir de `lg`: no mobile quem já está fixo é a barra do
 * layout, e dois cabeçalhos grudados comem a tela inteira. O `-top-8` compensa
 * o `lg:p-8` do <main> — o navegador desconta o padding do container de
 * rolagem ao grudar, e com `top-0` sobraria uma faixa de 32px por onde a
 * tabela rolada continuaria aparecendo.
 */
export function PageHeader({ module, title, description, actions, meta }: PageHeaderProps) {
  return (
    <header className="mb-6 bg-ground pb-4 lg:sticky lg:-top-8 lg:z-20 lg:pt-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="mb-1 text-[11px] font-semibold tracking-[0.14em] text-primary uppercase">
            {module}
          </p>
          <h1 className="font-title text-2xl font-bold text-ink">{title}</h1>
          {description ? (
            <p className="mt-1 text-[13px] text-ink-secondary">{description}</p>
          ) : null}
        </div>
        {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
      </div>
      {meta ? (
        <p className="mt-3 flex flex-wrap items-center gap-1 text-[12px] text-ink-secondary">
          {meta}
        </p>
      ) : null}
    </header>
  );
}

/**
 * Sem `overflow-hidden` de propósito: ele recortaria o menu de filtro na borda.
 * O canto arredondado se resolve pelo fundo branco do cabeçalho da tabela
 * (mesma cor do painel) e pela última linha sem filete inferior.
 */
export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <section className={cn('rounded-2xl border border-rule-table bg-card', className)}>
      {children}
    </section>
  );
}

export function PanelHeader({
  title,
  hint,
  children,
}: {
  title: string;
  hint?: React.ReactNode;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-rule-row px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 className="font-title text-[15px] font-bold text-ink">{title}</h2>
        {hint ? <p className="mt-0.5 text-[12px] text-ink-secondary">{hint}</p> : null}
      </div>
      {children ? <div className="flex items-center gap-2">{children}</div> : null}
    </div>
  );
}

// ── 8.2 Filtros ───────────────────────────────────────────────────────────

/** Linha de filtros, colada na tabela que ela filtra (§9.2). */
export function Toolbar({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end gap-3 border-b border-rule-row px-4 py-3',
        className
      )}
    >
      {children}
    </div>
  );
}

/**
 * Um seletor fechado não mostra que está filtrando quando o rótulo saiu da
 * tela; a ficha mostra, e ainda dá o clique para desfazer.
 */
export function FilterChip({
  label,
  value,
  onClear,
}: {
  label: string;
  value: string;
  onClear: () => void;
}) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-2 py-1 text-[12px] text-accent-foreground">
      <span className="font-semibold">{label}:</span>
      <span>{value}</span>
      <button
        type="button"
        onClick={onClear}
        aria-label={`Remover filtro ${label}`}
        title={`Remover filtro ${label}`}
        className="rounded-lg p-0.5 transition-colors hover:bg-brand-100"
      >
        <X className="size-3" aria-hidden />
      </button>
    </span>
  );
}

/**
 * Filtro raro atras de um botao (§9.2): a linha fica com o que se usa toda
 * visita e o resto abre num painel, em vez de seis seletores competindo por
 * atencao. Nada filtra escondido — a contagem no botao e as fichas acima da
 * tabela continuam mostrando o que esta ativo.
 */
export function MoreFilters({
  count = 0,
  label = 'Mais filtros',
  children,
  onClear,
  className,
}: {
  count?: number;
  label?: string;
  children: React.ReactNode;
  onClear?: () => void;
  className?: string;
}) {
  const [open, setOpen] = React.useState(false);

  return (
    // Sem `modal`: o painel nao precisa travar a rolagem da pagina. Em
    // compensacao, abrir um SelectMenu de dentro dele move o foco para outro
    // portal — e o padrao do Radix seria fechar o painel junto. Dai o
    // `onFocusOutside` barrado; o clique realmente fora continua fechando.
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <ButtonPrimitive
          type="button"
          variant="outline"
          aria-expanded={open}
          className={cn(count > 0 && 'border-brand-400 text-primary', className)}
        >
          <SlidersHorizontal aria-hidden />
          {label}
          {count > 0 ? (
            <span className="rounded-full bg-primary px-1.5 text-[11px] leading-[18px] font-semibold text-primary-foreground">
              {count}
            </span>
          ) : null}
        </ButtonPrimitive>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-0" onFocusOutside={(e) => e.preventDefault()}>
        <div className="flex items-center justify-between border-b border-rule-row px-4 py-2.5">
          <span className="font-title text-[13px] font-bold text-ink">{label}</span>
          {onClear ? (
            <button
              type="button"
              onClick={onClear}
              disabled={count === 0}
              className="rounded-lg px-2 py-0.5 text-[12px] font-semibold text-primary transition-colors hover:bg-accent disabled:pointer-events-none disabled:text-ink-muted"
            >
              Limpar
            </button>
          ) : null}
        </div>
        <div className="flex flex-col gap-3 p-4">{children}</div>
      </PopoverContent>
    </Popover>
  );
}

export function SearchInput({ className, ...props }: React.ComponentProps<'input'>) {
  return (
    <div className="relative">
      <Search
        className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-ink-muted"
        aria-hidden
      />
      <InputPrimitive type="search" className={cn('pl-9', className)} {...props} />
    </div>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  hint?: string;
}

/**
 * Popover + cmdk, não `<select>` nativo (§9.3): o nativo muda de altura e
 * largura conforme o sistema operacional, e uma linha com seis deles fica
 * irregular. Em compensação o nativo dava type-ahead de graça — por isso lista
 * acima de `searchThreshold` ganha campo de busca.
 */
export function SelectMenu({
  value,
  onChange,
  options,
  label,
  placeholder = 'Selecione',
  className,
  disabled,
  searchThreshold = 10,
}: {
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  label: string;
  placeholder?: string;
  className?: string;
  disabled?: boolean;
  searchThreshold?: number;
}) {
  const [open, setOpen] = React.useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    // `modal` é obrigatório: sem ele, dentro de um diálogo o FocusScope do
    // Radix rouba o foco do campo de busca e não dá para digitar (§9.3).
    <Popover modal open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          type="button"
          role="combobox"
          aria-expanded={open}
          aria-label={label}
          disabled={disabled}
          className={cn(
            'flex h-9 w-full items-center justify-between gap-2 rounded-xl border border-input bg-card px-3 text-[13px] text-ink shadow-xs transition-colors',
            'focus-visible:border-brand-400 focus-visible:ring-2 focus-visible:ring-ring/25 focus-visible:outline-none',
            'disabled:pointer-events-none disabled:bg-muted disabled:text-ink-muted',
            !selected && 'text-ink-secondary',
            className
          )}
        >
          <span className="truncate">{selected?.label ?? placeholder}</span>
          <ChevronDown className="size-3.5 shrink-0 text-ink-muted" aria-hidden />
        </button>
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--radix-popover-trigger-width) min-w-56 p-0"
      >
        <Command filter={accentInsensitiveFilter}>
          {options.length >= searchThreshold ? <CommandInput placeholder="Buscar..." /> : null}
          <CommandList>
            <CommandEmpty>Nada encontrado.</CommandEmpty>
            <CommandGroup>
              {options.map((option) => (
                <CommandItem
                  key={option.value}
                  value={option.label}
                  onSelect={() => {
                    onChange(option.value);
                    setOpen(false);
                  }}
                >
                  {/* A dica vai EMBAIXO do rótulo: lado a lado, um texto
                      comprido esmaga o nome até virar reticência. */}
                  <span className="flex min-w-0 flex-col">
                    <span className="truncate">{option.label}</span>
                    {option.hint ? (
                      <span className="truncate text-[12px] text-ink-secondary">{option.hint}</span>
                    ) : null}
                  </span>
                  {option.value === value ? (
                    <Check className="ml-auto size-3.5 text-primary" aria-hidden />
                  ) : null}
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

/** Asterisco de campo obrigatório — um só desenho para todo formulário. */
function MarcaObrigatorio() {
  return (
    <span className="text-destructive" title="Campo obrigatório" aria-label="obrigatório">
      {' '}*
    </span>
  );
}

/** Rótulo + controle. Use com SelectMenu — um <label> roubaria o clique dele. */
export function Field({
  label,
  hint,
  obrigatorio,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  obrigatorio?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-[12px] font-semibold text-ink-secondary">
        {label}
        {obrigatorio ? <MarcaObrigatorio /> : null}
      </span>
      {children}
      {hint ? <span className="text-[12px] text-ink-secondary">{hint}</span> : null}
    </div>
  );
}

/** Idem, embrulhado em <label> nativo — para input, textarea e afins. */
export function LabelledField({
  label,
  hint,
  // `error` tinge a mesma linha do hint: quando o campo tem o que dizer sobre
  // o que foi digitado, a resposta fica onde o olho já está, não num alerta
  // do rodapé.
  hintTone = 'muted',
  obrigatorio,
  children,
  className,
}: {
  label: string;
  hint?: React.ReactNode;
  hintTone?: 'muted' | 'error';
  obrigatorio?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex min-w-0 flex-col gap-1', className)}>
      <span className="text-[12px] font-semibold text-ink-secondary">
        {label}
        {obrigatorio ? <MarcaObrigatorio /> : null}
      </span>
      {children}
      {hint ? (
        <span className={cn('text-[12px]', hintTone === 'error' ? 'text-destructive' : 'text-ink-secondary')}>
          {hint}
        </span>
      ) : null}
    </label>
  );
}

// ── 8.3 Ações ─────────────────────────────────────────────────────────────

const BUTTON_VARIANT = {
  primary: 'default',
  secondary: 'outline',
  ghost: 'ghost',
  danger: 'destructive',
} as const;

/**
 * `variant` padrão é `secondary`, não primário: numa tela com dez botões, só um
 * é a ação principal. `type` padrão é "button" — dentro de um <form> o HTML
 * assume "submit", e um botão de ação interna acabava salvando e fechando o
 * diálogo.
 */
export function Button({
  variant = 'secondary',
  size = 'md',
  type = 'button',
  ...props
}: Omit<React.ComponentProps<typeof ButtonPrimitive>, 'variant' | 'size'> & {
  variant?: keyof typeof BUTTON_VARIANT;
  size?: 'sm' | 'md';
}) {
  return (
    <ButtonPrimitive
      type={type}
      variant={BUTTON_VARIANT[variant]}
      size={size === 'sm' ? 'sm' : 'default'}
      {...props}
    />
  );
}

const ICON_TONE = {
  neutral: 'text-primary hover:bg-accent',
  danger: 'text-destructive hover:bg-destructive-bg',
  attention: 'text-attention hover:bg-attention-bg',
} as const;

/**
 * Um único `label` vira `title` E `aria-label`. Quando eram dois atributos
 * separados, divergiam.
 */
export function IconButton({
  label,
  tone = 'neutral',
  className,
  type = 'button',
  ...props
}: Omit<React.ComponentProps<'button'>, 'aria-label' | 'title'> & {
  label: string;
  tone?: keyof typeof ICON_TONE;
}) {
  return (
    <button
      type={type}
      title={label}
      aria-label={label}
      className={cn(
        'inline-flex size-8 shrink-0 items-center justify-center rounded-lg bg-transparent transition-colors',
        // O glifo precisa de tamanho explicito: sem isto o lucide entrega 24px
        // dentro de um botao de 32px, e o icone encosta na borda. 16px e o que a
        // vitrine (.iconbtn svg) e todo icone do AdminLayout ja usavam.
        '[&_svg]:size-4 [&_svg]:shrink-0',
        'focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:text-ink-muted disabled:opacity-60',
        ICON_TONE[tone],
        className
      )}
      {...props}
    />
  );
}

/**
 * Item de checklist clicável — checkbox nativo é proibido (§6 do prompt).
 * Usado nos 6 itens da visita, no roteiro de dispositivos e nas modalidades
 * do município.
 */
export function CheckRow({
  marcado,
  onToggle,
  children,
  hint,
  disabled,
}: {
  marcado: boolean;
  onToggle: () => void;
  children: React.ReactNode;
  hint?: React.ReactNode;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onToggle}
      disabled={disabled}
      aria-pressed={marcado}
      className={cn(
        'flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left text-[13px] transition-colors',
        'hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:opacity-60'
      )}
    >
      <span
        className={cn(
          'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded border transition-colors',
          marcado ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-card'
        )}
        aria-hidden
      >
        {marcado ? <Check className="size-3" /> : null}
      </span>
      <span className="flex min-w-0 flex-col">
        <span className={marcado ? 'text-ink' : 'text-ink-secondary'}>{children}</span>
        {hint ? <span className="text-[12px] text-ink-secondary">{hint}</span> : null}
      </span>
    </button>
  );
}

/**
 * Ação terciária que se lê como link, não como botão: "Esqueci minha senha",
 * "Criar conta", "Voltar". É `<button>` e não `<a>` porque não navega — troca
 * o passo da mesma tela; o sublinhado no hover é o que sinaliza que clica.
 * Um terceiro botão numa coluna de botões apaga qual é a ação principal.
 */
export function TextLink({ className, type = 'button', ...props }: React.ComponentProps<'button'>) {
  return (
    <button
      type={type}
      className={cn(
        'inline-flex items-center gap-1 rounded-sm text-[13px] font-semibold text-primary transition-colors',
        'hover:underline focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
        'disabled:pointer-events-none disabled:text-ink-muted disabled:no-underline',
        className
      )}
      {...props}
    />
  );
}

// ── 8.4 Estado e sinalização ──────────────────────────────────────────────

const STATUS_TONE = {
  live: { dot: 'bg-primary', text: 'text-primary' },
  // Inativo é cinza, nunca vermelho: numa listagem em que quase tudo está
  // inativo, o vermelho vira alarme e apaga o destaque do que é crítico.
  off: { dot: 'bg-ink-muted', text: 'text-ink-secondary' },
  attention: { dot: 'bg-attention', text: 'text-attention' },
  alert: { dot: 'bg-destructive', text: 'text-destructive' },
} as const;

/** Estado dentro de tabela: ponto + texto. Selo preenchido não entra em célula. */
export function Status({
  tone,
  children,
}: {
  tone: keyof typeof STATUS_TONE;
  children: React.ReactNode;
}) {
  const style = STATUS_TONE[tone];
  return (
    <span className={cn('inline-flex items-center gap-1.5 whitespace-nowrap', style.text)}>
      <span className={cn('size-1.5 shrink-0 rounded-full', style.dot)} aria-hidden />
      {children}
    </span>
  );
}

const BADGE_TONE = {
  neutral: 'neutral',
  accent: 'accent',
  attention: 'attention',
  alert: 'destructive',
} as const;

/** Selo — FORA de tabela. Dentro de tabela, use Status. */
export function Badge({
  tone = 'neutral',
  ...props
}: Omit<React.ComponentProps<typeof BadgePrimitive>, 'variant'> & {
  tone?: keyof typeof BADGE_TONE;
}) {
  return <BadgePrimitive variant={BADGE_TONE[tone]} {...props} />;
}

const ETIQUETA_TONS = ['neutral', 'accent', 'attention', 'alert'] as const;

/** Tom guardado no banco → tom do selo; valor desconhecido cai em neutro. */
function tomEtiqueta(valor: string): (typeof ETIQUETA_TONS)[number] {
  return (ETIQUETA_TONS as readonly string[]).includes(valor)
    ? (valor as (typeof ETIQUETA_TONS)[number])
    : 'neutral';
}

/**
 * Etiquetas do atendimento (spec 003, D-005 do plan). Mesma fileira de selos no
 * card do quadro, no detalhe e no cadastro — com a mesma regra de corte.
 *
 * `limite` existe por causa do C-004: a coluna do quadro tem largura fixa e o
 * card não pode empurrar o resto para fora. Sem etiqueta, não renderiza nada —
 * nem espaço reservado, nem rótulo "sem etiquetas" (C-006).
 */
export function EtiquetaLista({
  etiquetas,
  limite,
}: {
  etiquetas: { id: number; tom: string; nome: string }[];
  limite?: number;
}) {
  if (etiquetas.length === 0) return null;
  const visiveis = limite ? etiquetas.slice(0, limite) : etiquetas;
  const ocultas = etiquetas.length - visiveis.length;

  return (
    <span className="flex flex-wrap items-center gap-1">
      {visiveis.map((etiqueta) => (
        <Badge key={etiqueta.id} tone={tomEtiqueta(etiqueta.tom)}>
          {etiqueta.nome}
        </Badge>
      ))}
      {ocultas > 0 ? (
        <span className="text-[12px] text-ink-secondary" title={etiquetas.map((e) => e.nome).join(', ')}>
          +{ocultas}
        </span>
      ) : null}
    </span>
  );
}

const ALERT_TONE = {
  success: 'success',
  error: 'destructive',
  warn: 'attention',
  info: 'default',
} as const;

/** Aviso no fluxo da tela, onde a ação aconteceu — e não some sozinho. */
export function Alert({
  tone,
  children,
  className,
}: {
  tone: keyof typeof ALERT_TONE;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <AlertPrimitive
      variant={ALERT_TONE[tone]}
      // role="alert" interrompe o leitor de tela: só erro merece isso.
      role={tone === 'error' ? 'alert' : 'status'}
      className={className}
    >
      {/* O primitivo é grid [0_1fr]: texto solto cai na coluna de largura
          zero e quebra palavra a palavra. A descrição o posiciona certo. */}
      <AlertDescriptionPrimitive>{children}</AlertDescriptionPrimitive>
    </AlertPrimitive>
  );
}

/** Convite para agir, com o próximo passo à mão — não uma frase triste. */
export function EmptyState({
  title,
  hint,
  action,
}: {
  title: string;
  hint?: React.ReactNode;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
      <p className="font-title text-[15px] font-bold text-ink">{title}</p>
      {hint ? <p className="max-w-sm text-[13px] text-ink-secondary">{hint}</p> : null}
      {action ? <div className="mt-2">{action}</div> : null}
    </div>
  );
}

/** Identificador discreto — sem selo. Precisa estar disponível, não competir. */
export function Code({
  children,
  prefix,
  className,
}: {
  children: React.ReactNode;
  prefix?: string;
  className?: string;
}) {
  return (
    <span className={cn('text-[12px] whitespace-nowrap text-ink-secondary', className)}>
      {prefix ? <span className="mr-0.5">{prefix}</span> : null}
      {children}
    </span>
  );
}

/** Ausência de dado. Nunca 0, nunca R$ 0,00 — isso seria afirmar um valor. */
export function Dash() {
  return (
    <span className="text-ink-secondary" aria-label="sem informação">
      —
    </span>
  );
}

/** Número em destaque dentro de uma frase. */
export function Stat({ children }: { children: React.ReactNode }) {
  return <span className="font-title font-bold text-ink">{children}</span>;
}

/** Separador entre contagens. */
export function MetaDot() {
  return (
    <span className="text-ink-muted" aria-hidden>
      ·
    </span>
  );
}

// ── 8.5 Quadro ────────────────────────────────────────────────────────────
//
// Colunas por estado, dentro do Panel. Sem arrastar cartão: o estado muda por
// controle explícito dentro do cartão (um SelectMenu), que funciona no teclado
// e no toque sem biblioteca de drag. Área rebaixada usa paper-sunken — nunca
// um terceiro cinza (§5).

/**
 * Altura da coluna, por nome. Mora no `Board` e não na `BoardColumn` porque a
 * altura é do quadro inteiro: se cada coluna escolhesse a sua, as fases
 * desalinhariam — que é justamente o que a altura fixa existe para evitar.
 *
 * `curto` cabe num cartão de dashboard; `padrao` é a tela de trabalho;
 * `alto` é para monitor grande, quando sobra altura e o quadro é o assunto
 * principal da tela. Precisou de outro valor? Acrescente um nome aqui, não uma
 * classe na tela.
 */
const BOARD_HEIGHT = {
  curto: '[--board-column-h:22rem]',
  padrao: '[--board-column-h:30rem]',
  alto: '[--board-column-h:40rem]',
} as const;

export function Board({
  height = 'padrao',
  children,
}: {
  height?: keyof typeof BOARD_HEIGHT;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4', BOARD_HEIGHT[height])}>
      {children}
    </div>
  );
}

/**
 * Coluna de altura FIXA em que só a pilha de cartões rola (§9.6).
 *
 * O cabeçalho da fase fica parado e visível — quem rolou trinta cartões ainda
 * sabe em que coluna está. E a coluna cheia não estica o quadro nem desalinha
 * as vizinhas: sem isto, uma fase com trinta itens empurra o rodapé para
 * milhares de pixels abaixo e as outras três viram faixas curtas no topo.
 *
 * A altura vem do `Board` pela variável `--board-column-h`; o valor no
 * fallback é o mesmo do `padrao`, para a coluna usada fora de um `Board`
 * continuar de pé em vez de colapsar.
 *
 * `min-h-0` no miolo não é enfeite: sem ele o filho de um flex container se
 * recusa a encolher abaixo do conteúdo, e o overflow nunca chega a rolar.
 */
export function BoardColumn({
  title,
  count,
  children,
}: {
  title: string;
  count: number;
  children: React.ReactNode;
}) {
  return (
    <section className="flex h-[var(--board-column-h,30rem)] flex-col gap-2 rounded-2xl bg-paper-sunken p-2">
      <header className="flex shrink-0 items-center justify-between px-1.5 py-1 text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">
        <span>{title}</span>
        <span>{count}</span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">{children}</div>
    </section>
  );
}

export function BoardCard({ children }: { children: React.ReactNode }) {
  return (
    <article className="flex flex-col gap-2 rounded-xl border border-rule-table bg-card p-3 text-[13px]">
      {children}
    </article>
  );
}

// ── 8.6 Tabela ────────────────────────────────────────────────────────────

/** Remove o filete da última linha — é o que fecha o canto do Panel. */
export function Table({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className="w-full overflow-x-auto">
      <table
        className={cn(
          'w-full border-collapse text-[13px] [&_tr:last-child>td]:border-b-0',
          className
        )}
      >
        {children}
      </table>
    </div>
  );
}

export function Th({ numeric, className, ...props }: React.ComponentProps<'th'> & { numeric?: boolean }) {
  return (
    <th
      scope="col"
      className={cn(
        'bg-card px-4 py-2.5 text-left align-middle text-[11px] font-semibold tracking-[0.14em] whitespace-nowrap text-ink-muted uppercase',
        numeric && 'text-right',
        className
      )}
      {...props}
    />
  );
}

export function Td({ numeric, className, ...props }: React.ComponentProps<'td'> & { numeric?: boolean }) {
  return (
    <td
      className={cn('border-b border-rule-row px-4 py-3 align-top', numeric && 'text-right', className)}
      {...props}
    />
  );
}

export function Tr({ className, ...props }: React.ComponentProps<'tr'>) {
  // Sem fundo alternado: a hierarquia vem de tipografia, alinhamento e espaço.
  return <tr className={cn('transition-colors hover:bg-accent', className)} {...props} />;
}

export function RowTitle({ children }: { children: React.ReactNode }) {
  return <span className="font-semibold text-ink">{children}</span>;
}

export function RowMeta({ children }: { children: React.ReactNode }) {
  return <span className="block text-[12px] text-ink-secondary">{children}</span>;
}

export function Pagination({
  page,
  lastPage,
  total,
  unit,
  busy,
  onPrevious,
  onNext,
}: {
  page: number;
  lastPage: number;
  total: number;
  unit: string;
  busy?: boolean;
  onPrevious: () => void;
  onNext: () => void;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-rule-row px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      {/* Contagem muda sozinha ao paginar — o leitor de tela precisa saber. */}
      <p className="text-[12px] text-ink-secondary" aria-live="polite">
        Página <Stat>{page}</Stat> de <Stat>{lastPage}</Stat>
        <MetaDot />
        <Stat>{total.toLocaleString('pt-BR')}</Stat> {unit}
      </p>
      <div className="flex items-center gap-2">
        <Button size="sm" onClick={onPrevious} disabled={busy || page <= 1}>
          <ChevronLeft aria-hidden />
          Anterior
        </Button>
        <Button size="sm" onClick={onNext} disabled={busy || page >= lastPage}>
          Próxima
          <ChevronRight aria-hidden />
        </Button>
      </div>
    </div>
  );
}

// ── 8.7 Gráficos e painel ─────────────────────────────────────────────────

/**
 * A cor de uma série. O índice é a POSIÇÃO DA SÉRIE NO CONTRATO — a ordem em
 * que o backend devolve as dimensões, os anos, as categorias —, nunca o índice
 * do array já filtrado: se o filtro apagar a série 2, a série 3 continua
 * `--data-3`. Cor que anda quando o filtro muda faz o leitor comparar duas
 * coisas diferentes achando que compara a mesma (design.md §12).
 */
export function corDeSerie(indice: number) {
  return `var(--data-${(indice % 8) + 1})`;
}

/**
 * Cor de célula por intensidade — mapa de calor, matriz de risco. Quatro
 * passos da rampa sequencial; ausência de dado devolve o fundo rebaixado, que
 * é o `Dash` da cor: célula vazia não é célula de valor mínimo.
 */
export function tomDeIntensidade(valor: number | null, maximo: number) {
  if (valor === null || maximo <= 0) return 'var(--muted)';
  const passo = Math.min(4, Math.max(1, Math.ceil((valor / maximo) * 4)));
  return `var(--data-seq-${passo})`;
}

/**
 * Variação contra o período anterior ou contra a meta. `inverso` é para o que
 * melhora caindo — turnover, custo, prazo, ruptura: aí o vermelho é a subida.
 * Variação abaixo de 0,05 p.p. é cinza, não verde: ruído não é conquista.
 */
export function Delta({
  valor,
  inverso,
  sufixo = '%',
}: {
  valor: number | null;
  inverso?: boolean;
  sufixo?: string;
}) {
  if (valor === null) return <Dash />;
  const parado = Math.abs(valor) < 0.05;
  const bom = inverso ? valor < 0 : valor > 0;
  const tom = parado ? 'text-ink-secondary' : bom ? 'text-primary' : 'text-destructive';
  const Icone = parado ? Minus : valor > 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={cn('inline-flex items-center gap-0.5 text-[12px] font-medium', tom)}>
      <Icone className="size-3.5" aria-hidden />
      {/* O sinal já está na seta; repetir "+" é ruído. */}
      {Math.abs(valor).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}
      {sufixo}
    </span>
  );
}

/**
 * Linha de tendência sem eixo e sem lib: mora dentro de um Kpi ou de uma
 * célula, e existe para dar direção ao número ao lado, não para ser lida em
 * valor. A última leitura ganha o ponto — é a única que o olho procura.
 * A cor vem do `text-*` de quem chama (`currentColor`).
 *
 * Tamanho fixo de propósito: sparkline é glifo de linha de texto, e glifo tem
 * tamanho de glifo. A regra da proporção do §12.1 — o desenho segue o
 * container — vale para o gráfico que ocupa um `PainelGrafico`.
 */
export function Sparkline({ valores, className }: { valores: number[]; className?: string }) {
  if (valores.length < 2) return <Dash />;
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const amplitude = max - min || 1;
  const x = (i: number) => (i / (valores.length - 1)) * 56 + 2;
  const y = (v: number) => 16 - ((v - min) / amplitude) * 14;
  const d = valores.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(' ');
  return (
    <svg
      viewBox="0 0 60 18"
      className={cn('h-[18px] w-[60px] text-primary', className)}
      aria-hidden
      focusable="false"
    >
      <path d={d} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x(valores.length - 1)} cy={y(valores[valores.length - 1])} r={2} fill="currentColor" />
    </svg>
  );
}

/** A faixa de números que abre um painel. Some abaixo de `sm` para uma coluna. */
export function GradeKpi({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{children}</div>;
}

/**
 * Um número com nome. O valor é o que se lê de longe; o resto é apoio.
 * Sem dado é `Dash`, nunca 0 — a regra da tabela vale aqui (§8.6).
 */
export function Kpi({
  rotulo,
  valor,
  delta,
  hint,
  grafico,
}: {
  rotulo: string;
  valor: React.ReactNode;
  delta?: React.ReactNode;
  hint?: React.ReactNode;
  grafico?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-rule-row bg-card p-4">
      <p className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{rotulo}</p>
      <div className="flex items-end justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="font-title text-2xl font-bold text-ink">{valor}</span>
          {delta}
        </div>
        {grafico}
      </div>
      {hint ? <p className="text-[12px] text-ink-secondary">{hint}</p> : null}
    </div>
  );
}

/**
 * A grade de gráficos do painel: duas colunas a partir de `lg`. Número ímpar
 * de gráficos deixa o último órfão, com meia faixa vazia ao lado — o último
 * então é `largura="total"`, e só se o dado justificar a largura (§9.7).
 */
export function GradeGraficos({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-3 lg:grid-cols-2">{children}</div>;
}

/**
 * A moldura de um gráfico. Existe por uma razão mecânica: o
 * `ResponsiveContainer` do recharts mede o PAI, e pai sem altura mede zero —
 * o gráfico some sem erro nenhum no console. A altura vive aqui, uma vez, em
 * vez de virar `h-[240px]` copiado por seis telas.
 *
 * `acoes` é onde mora o par Gráfico/Tabela: todo gráfico deve poder virar
 * tabela, porque três slots da rampa não alcançam 3:1 sobre o branco e porque
 * leitor de tela não lê barra (§12).
 *
 * `largura="total"` é para o gráfico que ocupa a faixa inteira da
 * `GradeGraficos`. Não é o remédio de qualquer sobra: quatro barras esticadas
 * por 1200px não ficam mais legíveis. Merecem a faixa a série temporal longa,
 * o mapa de calor, a matriz, a pilha de muitas categorias — o que tem o que
 * fazer com o eixo x (§9.7).
 */
export function PainelGrafico({
  titulo,
  hint,
  acoes,
  altura = 'padrao',
  largura = 'padrao',
  rodape,
  children,
}: {
  titulo: string;
  hint?: React.ReactNode;
  acoes?: React.ReactNode;
  altura?: 'padrao' | 'alta';
  largura?: 'padrao' | 'total';
  rodape?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Panel
      // `min-w-0`: item de grade não encolhe abaixo do conteúdo, e o recharts fixa a largura medida em px —
      // sem isto o gráfico empurrava a página para o lado no celular.
      className={cn('flex min-w-0 flex-col gap-3 p-4', largura === 'total' && 'lg:col-span-2')}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-title text-[14px] font-bold text-ink">{titulo}</h3>
          {hint ? <p className="mt-0.5 text-[12px] text-ink-secondary">{hint}</p> : null}
        </div>
        {acoes ? <div className="flex items-center gap-2">{acoes}</div> : null}
      </div>
      <div className={cn('w-full min-w-0', altura === 'alta' ? 'h-[320px]' : 'h-[220px]')}>
        {children}
      </div>
      {rodape}
    </Panel>
  );
}

// ── 8.8 Revisão e detalhe (spec 001 do cotacao-motor) ─────────────────────

/**
 * Faixa de abas que rola por dentro quando não cabe. A lista do primitivo é `w-fit`: com cinco abas num celular ela
 * passava da largura da tela e a página inteira ganhava rolagem horizontal.
 */
export function TabsList({ className, ...props }: React.ComponentProps<typeof TabsListPrimitive>) {
  return <TabsListPrimitive className={cn('max-w-full justify-start overflow-x-auto [scrollbar-width:none]', className)} {...props} />;
}

const LARGURA_DIALOGO = { padrao: '', media: 'sm:max-w-2xl', larga: 'sm:max-w-4xl' } as const;

/**
 * Diálogo com largura nomeada. O primitivo fixa `sm:max-w-lg`; um `max-w-4xl` solto na tela perde para ele a partir de
 * `sm` e a tabela do diálogo fica cortada. `media` é para formulário com tabela curta, `larga` para tabela de quatro colunas.
 */
export function DialogContent({ largura = 'padrao', className, ...props }: React.ComponentProps<typeof DialogContentPrimitive> & { largura?: keyof typeof LARGURA_DIALOGO }) {
  return <DialogContentPrimitive className={cn(LARGURA_DIALOGO[largura], className)} {...props} />;
}

/** Cartão de item da revisão: três colunas a partir de `lg` (pedido · casamento · proposta), uma no mobile. */
export function Cartao({ children, className }: { children: React.ReactNode; className?: string }) {
  return <article className={cn('rounded-2xl border border-rule-table bg-card p-4', className)}>{children}</article>;
}

export function Colunas({ children }: { children: React.ReactNode }) {
  return <div className="grid gap-4 lg:grid-cols-3">{children}</div>;
}

/** Uma coluna do cartão: título pequeno em caixa alta e o conteúdo empilhado. */
export function Coluna({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <p className="text-[11px] font-semibold tracking-[0.14em] text-ink-muted uppercase">{titulo}</p>
      {children}
    </div>
  );
}

/** Empilha blocos com o mesmo respiro. */
export function Pilha({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('flex flex-col gap-3', className)}>{children}</div>;
}

/** Rótulo e valor numa linha; ausência é `Dash`. */
export function Definicao({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-3 text-[13px]">
      <span className="shrink-0 text-ink-secondary">{rotulo}</span>
      <span className="min-w-0 text-right text-ink">{children ?? <Dash />}</span>
    </div>
  );
}

/** Lista de pares rótulo/valor. */
export function Definicoes({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-1">{children}</div>;
}

/**
 * Fatos do topo de uma tela de detalhe (§8.1): rótulo em caixa alta sobre o valor, em grade. Substitui a lista rótulo/valor
 * esticada de ponta a ponta, que numa tela larga deixava o valor a 1.500px do rótulo.
 */
export function Fatos({ children }: { children: React.ReactNode }) {
  return <dl className="grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-5">{children}</dl>;
}

export function Fato({ rotulo, children, detalhe }: { rotulo: string; children: React.ReactNode; detalhe?: React.ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-1">
      <dt className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{rotulo}</dt>
      <dd className="text-[14px] font-semibold text-ink">{children ?? <Dash />}</dd>
      {detalhe ? <dd className="text-[12px] text-ink-secondary">{detalhe}</dd> : null}
    </div>
  );
}

/** Texto corrido dentro de cartão (resumo, motivo, fundamento): corpo legível, sem virar tabela. */
export function Paragrafo({ children }: { children: React.ReactNode }) {
  return <p className="max-w-[80ch] text-[13px] leading-relaxed text-ink">{children}</p>;
}

/** Conteúdo principal com uma coluna lateral que gruda ao rolar (ex.: achados ao lado do texto do edital). */
export function ComLateral({ principal, lateral }: { principal: React.ReactNode; lateral: React.ReactNode }) {
  return (
    <div className="grid gap-4 lg:grid-cols-[3fr_2fr]">
      <div className="min-w-0">{principal}</div>
      <div className="min-w-0 lg:sticky lg:top-24 lg:self-start">{lateral}</div>
    </div>
  );
}

/** Texto longo em páginas, cada uma com âncora `pagina-N` para o salto a partir de um achado; rola por dentro. */
export function TextoPaginado({ paginas }: { paginas: { pagina: number; texto: string }[] }) {
  return (
    <div className="max-h-[70vh] overflow-y-auto px-4 py-3">
      {paginas.map((p) => (
        <section key={p.pagina} id={`pagina-${p.pagina}`} className="mb-4 scroll-mt-2">
          <p className="mb-1 text-[11px] font-semibold tracking-wide text-ink-muted uppercase">Página {p.pagina}</p>
          <pre className="font-sans text-[12px] whitespace-pre-wrap text-ink-secondary">{p.texto}</pre>
        </section>
      ))}
    </div>
  );
}

/** Link para fora do sistema (portal de origem, PDF original): abre em nova aba, sublinha no hover. */
export function LinkExterno({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-primary hover:underline">
      {children}
    </a>
  );
}

/** Área rebaixada dentro do componente (§5): evidência, snapshot, código. */
export function Rebaixado({ children, className }: { children: React.ReactNode; className?: string }) {
  return <div className={cn('rounded-xl bg-muted px-3 py-2 text-[12px] text-ink-secondary', className)}>{children}</div>;
}

/** Fileira de selos. */
export function Selos({ children }: { children: React.ReactNode }) {
  return <span className="flex flex-wrap items-center gap-1">{children}</span>;
}

/** Linha do tempo: um ponto por evento, em ordem. */
export function LinhaDoTempo({ children }: { children: React.ReactNode }) {
  return <ol className="flex flex-col gap-3 border-l border-rule-row pl-4">{children}</ol>;
}

export function Momento({ quando, titulo, children }: { quando: React.ReactNode; titulo: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="relative">
      <span className="absolute top-1.5 -left-[21px] size-2.5 rounded-full bg-primary" aria-hidden />
      <p className="text-[12px] text-ink-secondary">{quando}</p>
      <p className="text-[13px] font-semibold text-ink">{titulo}</p>
      {children ? <div className="mt-1 text-[12px] text-ink-secondary">{children}</div> : null}
    </li>
  );
}

/** Faixa de contadores clicáveis acima da fila (RF-006): o selecionado fica marcado. */
export function Contadores({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-wrap gap-2">{children}</div>;
}

export function Contador({ rotulo, valor, ativo, onClick }: { rotulo: string; valor: number; ativo?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={ativo}
      className={cn(
        'flex min-w-[7rem] flex-col items-start rounded-xl border px-3 py-2 text-left transition-colors',
        ativo ? 'border-brand-400 bg-accent' : 'border-rule-row bg-card hover:bg-accent',
      )}
    >
      <span className="text-[11px] font-semibold tracking-wide text-ink-muted uppercase">{rotulo}</span>
      <span className="font-title text-xl font-bold text-ink">{valor.toLocaleString('pt-BR')}</span>
    </button>
  );
}

/**
 * Cabeçalho que fica fixo no topo da revisão enquanto os cartões rolam. Só gruda a partir de `lg`: no celular ele tomava
 * um terço da tela e a lista rolava numa fresta.
 */
export function CabecalhoFixo({ children }: { children: React.ReactNode }) {
  return <div className="z-20 mb-4 rounded-2xl border border-rule-table bg-card p-4 shadow-sm lg:sticky lg:-top-8">{children}</div>;
}

/**
 * Linha que abre o detalhe com um clique em qualquer ponto. O clique na linha é atalho de mouse; o caminho de teclado e
 * de leitor de tela é o `TextLink` do título, dentro da própria linha. `selecionada` marca a linha aberta ao lado.
 */
export function LinhaAbre({ onAbrir, selecionada, children }: { onAbrir: () => void; selecionada?: boolean; children: React.ReactNode }) {
  return (
    <Tr onClick={onAbrir} aria-selected={selecionada || undefined} className={cn('cursor-pointer', selecionada && 'bg-accent')}>
      {children}
    </Tr>
  );
}

/**
 * Ações de texto na última célula da linha: lado a lado a partir de `lg`, empilhadas abaixo disso, e nenhuma quebra no
 * meio do rótulo ("Nova / validade" em três linhas numa coluna espremida).
 */
export function AcoesDaLinha({ children }: { children: React.ReactNode }) {
  return <span className="inline-flex flex-col items-end gap-1 whitespace-nowrap lg:flex-row lg:items-center lg:gap-3">{children}</span>;
}

/** Texto longo de célula (objeto da licitação) em até duas linhas; o texto inteiro fica no `title`. */
export function Resumido({ children }: { children: string }) {
  return <span className="line-clamp-2 max-w-md" title={children}>{children}</span>;
}

/** Trecho de texto que pede atenção (falta para aprovar) ou acusa erro (preço abaixo do mínimo) dentro de uma linha. */
export function Realce({ tom, children }: { tom: 'attention' | 'alert'; children: React.ReactNode }) {
  return <span className={tom === 'alert' ? 'text-destructive' : 'text-attention'}>{children}</span>;
}

/** Lista com marcador dentro de aviso ou cartão. */
export function Lista({ children }: { children: React.ReactNode }) {
  return <ul className="mt-1 list-disc pl-5">{children}</ul>;
}

/** Bloco de conteúdo dentro do `Panel`, com o respiro do cabeçalho e filete embaixo (some quando é o último). */
export function Faixa({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-col gap-3 border-b border-rule-row px-4 py-3 last:border-b-0">{children}</div>;
}

/** Uma frase no lugar da tabela vazia, quando um `EmptyState` inteiro seria barulho (seção secundária do painel). */
export function Nota({ children }: { children: React.ReactNode }) {
  return <p className="px-4 py-3 text-[13px] text-ink-secondary">{children}</p>;
}

const GRADE_CAMPOS = { 2: 'sm:grid-cols-2', 3: 'sm:grid-cols-2 lg:grid-cols-3' } as const;

/**
 * Grade de campos de formulário: uma coluna no celular, duas a partir de `sm`, três a partir de `lg` se pedido.
 * Alinha pelo topo: campo com dica embaixo não empurra o vizinho para fora da linha.
 */
export function GradeCampos({ colunas = 2, children }: { colunas?: keyof typeof GRADE_CAMPOS; children: React.ReactNode }) {
  return <div className={cn('grid items-start gap-3', GRADE_CAMPOS[colunas])}>{children}</div>;
}

/** Lista estreita de escolha à esquerda (versões) e o detalhe do escolhido à direita; empilha abaixo de `lg`. */
export function ComIndice({ indice, children }: { indice: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="grid gap-3 lg:grid-cols-[16rem_minmax(0,1fr)] lg:items-start">
      <div className="min-w-0">{indice}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

/**
 * Escolha exclusiva entre poucas opções com explicação (participar / não participar). `CheckRow` é caixa de marcar:
 * para "um ou outro" o indicador é redondo, o leitor de tela ouve "botão de opção, 1 de 2" e as setas trocam a opção.
 */
export function Escolha<T extends string>({
  rotulo,
  valor,
  onMudar,
  opcoes,
}: {
  rotulo: string;
  valor: T | null;
  onMudar: (valor: T) => void;
  opcoes: { valor: T; rotulo: string; hint?: React.ReactNode }[];
}) {
  const botoes = React.useRef<(HTMLButtonElement | null)[]>([]);
  const escolhido = opcoes.findIndex((o) => o.valor === valor);

  function tecla(e: React.KeyboardEvent, i: number) {
    const passo = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0;
    if (!passo) return;
    e.preventDefault();
    const j = (i + passo + opcoes.length) % opcoes.length;
    onMudar(opcoes[j].valor);
    botoes.current[j]?.focus();
  }

  return (
    <div role="radiogroup" aria-label={rotulo} className="flex flex-col">
      {opcoes.map((o, i) => {
        const marcado = o.valor === valor;
        return (
          <button
            key={o.valor}
            ref={(el) => { botoes.current[i] = el; }}
            type="button"
            role="radio"
            aria-checked={marcado}
            tabIndex={marcado || (escolhido < 0 && i === 0) ? 0 : -1}
            onClick={() => onMudar(o.valor)}
            onKeyDown={(e) => tecla(e, i)}
            className={cn(
              'flex w-full items-start gap-2.5 rounded-xl px-2 py-2 text-left text-[13px] transition-colors',
              'hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none'
            )}
          >
            <span
              className={cn(
                'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border bg-card transition-colors',
                marcado ? 'border-primary' : 'border-input'
              )}
              aria-hidden
            >
              {marcado ? <span className="size-2 rounded-full bg-primary" /> : null}
            </span>
            <span className="flex min-w-0 flex-col">
              <span className={marcado ? 'text-ink' : 'text-ink-secondary'}>{o.rotulo}</span>
              {o.hint ? <span className="text-[12px] text-ink-secondary">{o.hint}</span> : null}
            </span>
          </button>
        );
      })}
    </div>
  );
}

/** O par Gráfico/Tabela que mora em `acoes` do `PainelGrafico` (§9.7): todo gráfico precisa poder virar tabela. */
export function AlternaVisao({ visao, onMudar }: { visao: 'grafico' | 'tabela'; onMudar: (visao: 'grafico' | 'tabela') => void }) {
  return (
    <div role="group" aria-label="Visão" className="inline-flex h-8 shrink-0 items-center rounded-lg bg-muted p-0.5">
      {(['grafico', 'tabela'] as const).map((v) => (
        <button
          key={v}
          type="button"
          aria-pressed={visao === v}
          onClick={() => onMudar(v)}
          className={cn(
            'h-full rounded-md px-3 text-[12px] font-semibold transition-colors',
            'focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none',
            visao === v ? 'bg-card text-primary shadow-sm' : 'text-ink-secondary hover:text-ink'
          )}
        >
          {v === 'grafico' ? 'Gráfico' : 'Tabela'}
        </button>
      ))}
    </div>
  );
}
