import type {
  AuditEventType,
  Channel,
  Cheque,
  ChequeStatus,
  Fils,
  PipelineStage,
  ReasonCategory,
  ReasonCode,
  SettlementPath,
} from './cheque.types';

/** routing.stp_limit_aed and routing.dual_approval_above_aed in config/rules.yaml. */
export const STP_LIMIT_FILS: Fils = 200_000_00;

/**
 * Route on the larger of the two amount readings, so a misread can never push a large cheque
 * into STP. Null when neither amount could be read.
 */
export function routingAmount(cheque: Pick<Cheque, 'extraction'>): Fils | null {
  const readings = [cheque.extraction.figures.value, cheque.extraction.words.value].filter(
    (value): value is Fils => value !== null,
  );
  return readings.length ? Math.max(...readings) : null;
}

/** 1 approver at or below the limit; 2 different people above it or when the amount is unknown. */
export function approversNeeded(cheque: Pick<Cheque, 'extraction'>): 1 | 2 {
  const amount = routingAmount(cheque);
  return amount === null || amount > STP_LIMIT_FILS ? 2 : 1;
}

export function amountsAgree(cheque: Pick<Cheque, 'extraction'>): boolean | null {
  const { figures, words } = cheque.extraction;
  if (figures.value === null || words.value === null) return null;
  return figures.value === words.value;
}

const aed = new Intl.NumberFormat('en-AE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const aedCompact = new Intl.NumberFormat('en-AE', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

/** 12534550 → "125,345.50". Always two decimals: fils are never dropped. */
export const formatFils = (fils: Fils) => aed.format(fils / 100);
/** 4820000000 → "48.2M". Only for aggregates, never for a single cheque. */
export const formatFilsCompact = (fils: Fils) => aedCompact.format(fils / 100);

export interface ReasonMeta {
  label: string;
  category: ReasonCategory;
  raisedBy: PipelineStage;
  /** What the reviewer usually does. */
  action: string;
}

export const REASONS: Record<ReasonCode, ReasonMeta> = {
  AMOUNT_ABOVE_STP_LIMIT: {
    label: 'Above STP limit',
    category: 'amount',
    raisedBy: 'routing',
    action: 'Verify with the drawer, then approve',
  },
  AMOUNT_MISMATCH: {
    label: 'Figures and words differ',
    category: 'amount',
    raisedBy: 'validation',
    action: 'Check the legal amount; usually return',
  },
  AMOUNT_FIGURES_UNREADABLE: {
    label: 'Figures unreadable',
    category: 'amount',
    raisedBy: 'validation',
    action: 'Key the amount, then approve or return',
  },
  AMOUNT_WORDS_UNREADABLE: {
    label: 'Words unreadable',
    category: 'amount',
    raisedBy: 'validation',
    action: 'Key the amount, then approve or return',
  },
  AMOUNT_UNKNOWN: {
    label: 'No amount read',
    category: 'amount',
    raisedBy: 'routing',
    action: 'Key the amount or return',
  },
  AMOUNT_INVALID: {
    label: 'Amount zero or negative',
    category: 'amount',
    raisedBy: 'validation',
    action: 'Key the amount or return',
  },
  LOW_CONFIDENCE: {
    label: 'Low confidence',
    category: 'extraction',
    raisedBy: 'validation',
    action: 'Confirm the field against the image',
  },
  PHYS_TEAR: {
    label: 'Torn edge',
    category: 'physical',
    raisedBy: 'physical',
    action: 'Inspect the image; rescan or return',
  },
  PHYS_MISSING_CORNER: {
    label: 'Missing corner',
    category: 'physical',
    raisedBy: 'physical',
    action: 'Inspect the image; rescan or return',
  },
  PHYS_CREASE: {
    label: 'Heavy crease',
    category: 'physical',
    raisedBy: 'physical',
    action: 'Inspect the image; rescan or return',
  },
  PHYS_OBSTRUCTION: {
    label: 'Field covered',
    category: 'physical',
    raisedBy: 'physical',
    action: 'Rescan or return',
  },
  IMG_BLUR: { label: 'Blurred image', category: 'image', raisedBy: 'physical', action: 'Rescan' },
  IMG_EXPOSURE: {
    label: 'Poor exposure',
    category: 'image',
    raisedBy: 'physical',
    action: 'Rescan',
  },
  IMG_NO_DOCUMENT: {
    label: 'No cheque found',
    category: 'image',
    raisedBy: 'physical',
    action: 'Rescan',
  },
  TAMPER_CORRECTION_FLUID: {
    label: 'Correction fluid',
    category: 'tamper',
    raisedBy: 'tamper',
    action: 'Send to fraud review',
  },
  TAMPER_INK_INCONSISTENCY: {
    label: 'Two inks in one field',
    category: 'tamper',
    raisedBy: 'tamper',
    action: 'Send to fraud review',
  },
  TAMPER_STRIKETHROUGH: {
    label: 'Struck through',
    category: 'tamper',
    raisedBy: 'tamper',
    action: 'Send to fraud review',
  },
  TAMPER_OVERWRITE: {
    label: 'Overwritten',
    category: 'tamper',
    raisedBy: 'extraction',
    action: 'Send to fraud review',
  },
  TAMPER_ERASURE: {
    label: 'Erasure',
    category: 'tamper',
    raisedBy: 'extraction',
    action: 'Send to fraud review',
  },
  TAMPER_DIGITAL_ALTERATION: {
    label: 'Digital edit',
    category: 'tamper',
    raisedBy: 'extraction',
    action: 'Send to fraud review',
  },
  SIGNATURE_MISSING: {
    label: 'No signature',
    category: 'signature',
    raisedBy: 'validation',
    action: 'Return',
  },
  EXTRACT_MISSING_PAYEE: {
    label: 'Payee missing',
    category: 'extraction',
    raisedBy: 'validation',
    action: 'Key the payee or return',
  },
  EXTRACTION_FAILED: {
    label: 'Extraction failed',
    category: 'extraction',
    raisedBy: 'extraction',
    action: 'Re-run or key manually',
  },
  DATE_POST_DATED: {
    label: 'Post-dated',
    category: 'date',
    raisedBy: 'validation',
    action: 'Hold to the date or return (Art. 648(1))',
  },
  DATE_STALE: {
    label: 'Stale, over 6 months',
    category: 'date',
    raisedBy: 'validation',
    action: 'Bank may still pay (Art. 651(1)); decide',
  },
  DATE_INVALID: {
    label: 'Date missing or invalid',
    category: 'date',
    raisedBy: 'validation',
    action: 'Return',
  },
  MICR_INVALID: {
    label: 'MICR unreadable',
    category: 'micr',
    raisedBy: 'validation',
    action: 'Key MICR from the image or magnetic read',
  },
  ONUS_AMBIGUOUS: {
    label: 'On-Us unclear',
    category: 'classification',
    raisedBy: 'validation',
    action: 'Classify On-Us or Off-Us',
  },
  DIRECTION_UNKNOWN: {
    label: 'Direction unknown',
    category: 'classification',
    raisedBy: 'validation',
    action: 'Classify or return to presenter',
  },
  DIRECTION_CONFLICT: {
    label: 'Inward, not drawn on us',
    category: 'classification',
    raisedBy: 'validation',
    action: 'Return to presenter',
  },
  BACK_ACCOUNT_MISSING: {
    label: 'No account on back',
    category: 'back',
    raisedBy: 'validation',
    action: 'Contact the depositor',
  },
  BACK_ACCOUNT_INVALID: {
    label: 'Back account invalid',
    category: 'back',
    raisedBy: 'validation',
    action: 'Correct the account',
  },
  BACK_IBAN_CHECKSUM_FAIL: {
    label: 'IBAN fails mod-97',
    category: 'back',
    raisedBy: 'validation',
    action: 'Correct the account',
  },
  BACK_ACCOUNT_NOT_OWN_BANK: {
    label: 'IBAN at another bank',
    category: 'back',
    raisedBy: 'validation',
    action: 'Correct the account',
  },
  CURRENCY_NOT_AED: {
    label: 'Not AED',
    category: 'currency',
    raisedBy: 'validation',
    action: 'Route to the FX cheque desk',
  },
};

export const CATEGORY_LABEL: Record<ReasonCategory, string> = {
  amount: 'Amount',
  physical: 'Physical damage',
  image: 'Image quality',
  tamper: 'Possible tampering',
  signature: 'Signature',
  extraction: 'Extraction',
  date: 'Date rules',
  micr: 'MICR',
  classification: 'On-Us and direction',
  back: 'Back account',
  currency: 'Currency',
};

export const STAGES: { stage: PipelineStage; label: string; checks: string }[] = [
  { stage: 'ingest', label: 'Ingest', checks: 'Stored in UAE, SHA-256, audit opened' },
  { stage: 'physical', label: 'Physical', checks: 'Tear, corner, crease, obstruction, blur' },
  { stage: 'tamper', label: 'Tamper', checks: 'White-out, ink mismatch, strike-through' },
  { stage: 'extraction', label: 'Extraction', checks: 'Fields, MICR, back account' },
  { stage: 'validation', label: 'Validation', checks: 'Amounts, dates, MICR, On-Us, IBAN' },
  { stage: 'routing', label: 'Routing', checks: '≤ AED 200,000.00 and zero flags' },
];

export const CHANNEL_LABEL: Record<Channel, string> = {
  branch_scanner: 'Branch scanner',
  cdm: 'Cheque deposit machine',
  mobile: 'Mobile deposit',
  corporate_scanner: 'Corporate scanner',
  iccs_inward: 'ICCS inward file',
};

export const SETTLEMENT_LABEL: Record<SettlementPath, string> = {
  on_us_internal: 'On-Us book transfer',
  off_us_iccs: 'ICCS presentment',
  inward_debit: 'Inward debit',
};

export const STATUS_LABEL: Record<ChequeStatus, string> = {
  processing: 'Processing',
  in_review: 'In review',
  awaiting_second: 'Needs second approval',
  released: 'Released',
  returned: 'Returned',
  settled: 'Settled',
};

/** "AE07 0331 2345 6789 0123 456" — groups of four, as printed. */
export const formatIban = (iban: string) =>
  iban
    .replace(/\s+/g, '')
    .replace(/(.{4})/g, '$1 ')
    .trim();

/** ISO 13616 mod-97 check. */
export function ibanIsValid(iban: string): boolean {
  const compact = iban.replace(/\s+/g, '').toUpperCase();
  if (!/^AE\d{21}$/.test(compact)) return false;
  const rearranged = compact.slice(4) + compact.slice(0, 4);
  const digits = rearranged.replace(/[A-Z]/g, (char) => String(char.charCodeAt(0) - 55));
  let remainder = 0;
  for (const digit of digits) remainder = (remainder * 10 + Number(digit)) % 97;
  return remainder === 1;
}

export const EVENT_LABEL: Record<AuditEventType, string> = {
  INGESTED: 'Ingested',
  PHYSICAL_CHECKED: 'Physical checks',
  TAMPER_CHECKED: 'Tamper checks',
  EXTRACTED: 'Extracted',
  VALIDATED: 'Validated',
  ROUTED_STP: 'Routed straight through',
  ROUTED_HITL: 'Routed to review',
  APPROVED: 'Approved',
  RETURNED: 'Returned',
  SETTLEMENT_QUEUED: 'Queued for settlement',
};
