import { CircleCheckIcon, CircleXIcon, MousePointerClickIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import type { Cheque, ChequeFlag, ChequeRegion, ExtractedField } from '../types/cheque.types';
import {
  amountsAgree,
  CHANNEL_LABEL,
  formatFils,
  formatIban,
  ibanIsValid,
  REASONS,
  routingAmount,
  SETTLEMENT_LABEL,
  STP_LIMIT_FILS,
} from '../types/cheque.rules';
import { formatChequeDate, percent } from '../types/cheque.format';
import { Amount } from './cheque-badges';
import { Meter } from './charts';

export function Panel({
  title,
  aside,
  children,
  className,
}: {
  title: string;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = `panel-${title.toLowerCase().replace(/\W+/g, '-')}`;
  return (
    <section
      aria-labelledby={id}
      className={cn('overflow-hidden rounded-md bg-surface-raised shadow-elevation-1', className)}
    >
      <header className="flex items-center justify-between gap-3 border-b px-5 py-3">
        <h2 id={id} className="text-h3 text-ink">
          {title}
        </h2>
        {aside}
      </header>
      {children}
    </section>
  );
}

/**
 * Why the cheque is held: every reason code, what the check saw and the usual action. Hovering or
 * focusing a reason outlines its region on the image; choosing it flips to the side it is on.
 */
export function HeldFor({
  cheque,
  onHighlight,
  onReveal,
}: {
  cheque: Cheque;
  onHighlight: (region: ChequeRegion | null) => void;
  onReveal: (flag: ChequeFlag) => void;
}) {
  if (cheque.flags.length === 0) {
    return (
      <Panel title="Held for">
        <p className="px-5 py-4 text-body text-ink-muted">
          No check raised a flag. This cheque went straight through.
        </p>
      </Panel>
    );
  }

  return (
    <Panel
      title="Held for"
      aside={
        <span className="figures text-small text-ink-subtle">
          {cheque.flags.length} reason{cheque.flags.length > 1 ? 's' : ''}
        </span>
      }
    >
      <ul>
        {cheque.flags.map((flag) => {
          const meta = REASONS[flag.code];
          const tamper = meta.category === 'tamper';
          return (
            <li key={flag.code} className="not-last:border-b">
              <button
                type="button"
                onMouseEnter={() => onHighlight(flag.region ?? null)}
                onMouseLeave={() => onHighlight(null)}
                onFocus={() => onHighlight(flag.region ?? null)}
                onBlur={() => onHighlight(null)}
                onClick={() => onReveal(flag)}
                disabled={!flag.region}
                className="group grid w-full grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-1 px-5 py-3.5 text-left transition-colors duration-(--duration-ui) enabled:hover:bg-surface-hover focus-visible:-outline-offset-2"
              >
                <span
                  aria-hidden
                  className={cn(
                    'mt-1.5 size-2',
                    tamper
                      ? 'rounded-[1px] bg-danger'
                      : 'rounded-full ring-[1.5px] ring-warning ring-inset',
                  )}
                />
                <span className="flex flex-col gap-1">
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className={cn('font-medium', tamper ? 'text-danger' : 'text-ink')}>
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-ink-subtle">{flag.code}</span>
                  </span>
                  <span className="text-small text-ink-muted">{flag.detail}</span>
                  <span className="flex items-center justify-between gap-3 text-small">
                    <span className="text-ink">
                      <span className="text-ink-subtle">Usually: </span>
                      {meta.action}
                    </span>
                    {flag.region && (
                      <span className="hidden items-center gap-1 text-ink-subtle group-hover:inline-flex group-focus-visible:inline-flex">
                        <MousePointerClickIcon className="size-3.5" />
                        Show on {flag.side === 'back' ? 'back' : 'image'}
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/**
 * Figures and words, read independently and compared in code. The larger reading routes the cheque,
 * so a misread can never push a large cheque into STP.
 */
export function AmountCheck({ cheque }: { cheque: Cheque }) {
  const { figures, words } = cheque.extraction;
  const agree = amountsAgree(cheque);
  const routing = routingAmount(cheque);
  const difference =
    figures.value !== null && words.value !== null ? Math.abs(figures.value - words.value) : null;

  const rows = [
    { label: 'Figures', field: figures, note: 'Courtesy amount' },
    {
      label: 'Words',
      field: words,
      note: words.language === 'ar' ? 'Legal amount, Arabic' : 'Legal amount, English',
      text: words.text,
    },
  ];

  return (
    <Panel
      title="Amount"
      aside={
        agree === null ? (
          <span className="text-small font-medium text-warning">One reading missing</span>
        ) : agree ? (
          <span className="inline-flex items-center gap-1.5 text-small font-medium text-success">
            <CircleCheckIcon className="size-4" />
            Readings agree
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-small font-medium text-danger">
            <CircleXIcon className="size-4" />
            Readings differ
          </span>
        )
      }
    >
      <dl>
        {rows.map(({ label, field, note, text }) => {
          const low = field.confidence < field.gate;
          return (
            <div
              key={label}
              className="grid grid-cols-[5.5rem_minmax(0,1fr)_auto] items-baseline gap-x-3 border-b px-5 py-3"
            >
              <dt className="flex flex-col">
                <span className="text-small font-medium text-ink">{label}</span>
                <span className="text-label text-ink-subtle">{note}</span>
              </dt>
              <dd className="flex min-w-0 flex-col gap-0.5">
                <Amount fils={field.value} className="text-body-lg font-semibold" />
                {text && (
                  <span
                    dir={words.language === 'ar' ? 'rtl' : undefined}
                    className="text-small text-ink-muted"
                  >
                    &ldquo;{text}&rdquo;
                  </span>
                )}
              </dd>
              <dd
                className={cn(
                  'figures text-small',
                  low ? 'font-medium text-warning' : 'text-ink-subtle',
                )}
              >
                {percent(field.confidence)}
              </dd>
            </div>
          );
        })}
      </dl>
      <div className="flex flex-col gap-1 px-5 py-3.5">
        <p className="flex items-baseline justify-between gap-3">
          <span className="text-small text-ink-muted">Routing amount, the larger reading</span>
          <Amount fils={routing} className="text-body-lg font-semibold" />
        </p>
        <p className="text-small text-ink-subtle">
          {routing === null
            ? 'No amount could be read, so this counts as above the limit.'
            : routing > STP_LIMIT_FILS
              ? `Above the AED ${formatFils(STP_LIMIT_FILS)} straight-through limit.`
              : `Within the AED ${formatFils(STP_LIMIT_FILS)} straight-through limit.`}
          {agree === false &&
            difference !== null &&
            ` The readings differ by AED ${formatFils(difference)}.`}
        </p>
      </div>
    </Panel>
  );
}

function ConfidenceCell({
  field,
}: {
  field: Pick<ExtractedField<unknown>, 'confidence' | 'gate'>;
}) {
  const low = field.confidence < field.gate;
  return (
    <div className="flex w-28 flex-col gap-1">
      <span
        className={cn('figures text-small', low ? 'font-medium text-warning' : 'text-ink-muted')}
      >
        {percent(field.confidence)}
        <span className="text-ink-subtle"> / gate {percent(field.gate)}</span>
      </span>
      <Meter
        value={field.confidence}
        className={low ? 'fill-warning' : 'fill-ink-subtle'}
        label={`Confidence ${percent(field.confidence)}, gate ${percent(field.gate)}`}
      />
    </div>
  );
}

/** What extraction returned, field by field, with confidence against each gate in rules.yaml. */
export function ExtractedFields({ cheque }: { cheque: Cheque }) {
  const { extraction: e } = cheque;
  const micr = e.micr;
  const rows: { label: string; value: ReactNode; field: { confidence: number; gate: number } }[] = [
    { label: 'Payee', value: e.payee.value ?? 'Not found', field: e.payee },
    { label: 'Drawer', value: e.drawer.value ?? 'Not found', field: e.drawer },
    {
      label: 'Date',
      value: e.date.value ? formatChequeDate(e.date.value) : 'Not found',
      field: e.date,
    },
    { label: 'Signature', value: e.signature.value ? 'Present' : 'Not found', field: e.signature },
    { label: 'Currency', value: e.currency.value, field: e.currency },
    {
      label: 'MICR',
      value: (
        <span className="flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-code">
          <span>
            <span className="font-sans text-ink-subtle">No. </span>
            {micr.chequeNumber ?? '–'}
          </span>
          <span>
            <span className="font-sans text-ink-subtle">Routing </span>
            {micr.routing ?? 'unreadable'}
          </span>
          <span>
            <span className="font-sans text-ink-subtle">Account </span>
            {micr.account ?? '–'}
          </span>
          <span>
            <span className="font-sans text-ink-subtle">Code </span>
            {micr.transactionCode ?? '–'}
          </span>
        </span>
      ),
      field: micr,
    },
    {
      label: 'Back account',
      value: e.backAccount.value ? (
        <span className="font-mono text-code">{formatIban(e.backAccount.value)}</span>
      ) : (
        'Not written'
      ),
      field: e.backAccount,
    },
  ];

  return (
    <Panel
      title="Extracted fields"
      aside={<span className="text-small text-ink-subtle">{cheque.versions.model}</span>}
    >
      <dl>
        {rows.map(({ label, value, field }) => (
          <div
            key={label}
            className="grid grid-cols-[7rem_minmax(0,1fr)] items-center gap-x-4 gap-y-2 border-line-hairline px-5 py-3 not-last:border-b sm:grid-cols-[7rem_minmax(0,1fr)_auto]"
          >
            <dt className="text-small text-ink-subtle">{label}</dt>
            <dd className="min-w-0 text-body text-ink">{value}</dd>
            <dd className="col-start-2 sm:col-start-3">
              <ConfidenceCell field={field} />
            </dd>
          </div>
        ))}
      </dl>
    </Panel>
  );
}

interface Check {
  label: string;
  ok: boolean;
  detail: string;
}

function checksFor(cheque: Cheque): Check[] {
  const has = (...codes: string[]) => cheque.flags.some((flag) => codes.includes(flag.code));
  const iban = cheque.extraction.backAccount.value;
  return [
    {
      label: 'Physical condition',
      ok: !has('PHYS_TEAR', 'PHYS_MISSING_CORNER', 'PHYS_CREASE', 'PHYS_OBSTRUCTION'),
      detail: 'Edges, corners, creases and covered fields',
    },
    {
      label: 'Image quality',
      ok: !has('IMG_BLUR', 'IMG_EXPOSURE', 'IMG_NO_DOCUMENT'),
      detail: 'Sharpness and exposure',
    },
    {
      label: 'Tamper heuristics',
      ok: !has(
        'TAMPER_CORRECTION_FLUID',
        'TAMPER_INK_INCONSISTENCY',
        'TAMPER_STRIKETHROUGH',
        'TAMPER_OVERWRITE',
        'TAMPER_ERASURE',
        'TAMPER_DIGITAL_ALTERATION',
      ),
      detail: 'White-out, ink mismatch, strike-through, model indicators',
    },
    {
      label: 'Figures match words',
      ok: amountsAgree(cheque) === true,
      detail: 'Parsed in code from two independent reads',
    },
    {
      label: 'Date',
      ok: !has('DATE_POST_DATED', 'DATE_STALE', 'DATE_INVALID'),
      detail: 'Not post-dated (Art. 648(1)), not over 6 months (Art. 649)',
    },
    {
      label: 'Signature present',
      ok: !has('SIGNATURE_MISSING'),
      detail: 'Presence only; specimen match not built',
    },
    {
      label: 'MICR parsed',
      ok: !has('MICR_INVALID'),
      detail: 'Four groups, E-13B, expected lengths',
    },
    {
      label: 'On-Us classification',
      ok: !has('ONUS_AMBIGUOUS', 'DIRECTION_UNKNOWN', 'DIRECTION_CONFLICT'),
      detail: cheque.settlement
        ? `${cheque.direction === 'inward' ? 'Inward' : 'Outward'} · ${SETTLEMENT_LABEL[cheque.settlement]}`
        : 'Bank code unreadable',
    },
    {
      label: 'Deposit account',
      ok: !has(
        'BACK_ACCOUNT_MISSING',
        'BACK_ACCOUNT_INVALID',
        'BACK_IBAN_CHECKSUM_FAIL',
        'BACK_ACCOUNT_NOT_OWN_BANK',
      ),
      detail: iban
        ? `UAE IBAN, mod-97 ${ibanIsValid(iban) ? 'passes' : 'fails'}`
        : 'No account on the back',
    },
    {
      label: 'Currency is AED',
      ok: !has('CURRENCY_NOT_AED'),
      detail: 'Other currencies go to the FX desk',
    },
  ];
}

/** The deterministic checks, pass or fail, in the order the pipeline runs them. */
export function ValidationChecks({ cheque }: { cheque: Cheque }) {
  const checks = checksFor(cheque);
  const failed = checks.filter((check) => !check.ok).length;
  return (
    <Panel
      title="Checks"
      aside={
        <span className="figures text-small text-ink-subtle">
          {checks.length - failed} of {checks.length} passed
        </span>
      }
    >
      <ul className="grid sm:grid-cols-2">
        {checks.map((check) => (
          <li
            key={check.label}
            className="flex gap-3 border-b border-line-hairline px-5 py-3 sm:odd:border-r"
          >
            {check.ok ? (
              <CircleCheckIcon
                aria-label="Passed"
                className="mt-0.5 size-4 shrink-0 text-success"
              />
            ) : (
              <CircleXIcon aria-label="Failed" className="mt-0.5 size-4 shrink-0 text-danger" />
            )}
            <span className="flex flex-col">
              <span className={cn('text-small font-medium', check.ok ? 'text-ink' : 'text-danger')}>
                {check.label}
              </span>
              <span className="text-small text-ink-subtle">{check.detail}</span>
            </span>
          </li>
        ))}
      </ul>
      <p className="px-5 py-2.5 text-small text-ink-subtle">
        {CHANNEL_LABEL[cheque.channel]} · rules {cheque.versions.rules} · prompt{' '}
        {cheque.versions.prompt}
      </p>
    </Panel>
  );
}
