/**
 * Cheque processing domain, shaped on the AI cheque processing design (AED, CBUAE ICCS):
 * capture → ingest → physical → tamper → extraction → validation → routing → review → settlement.
 * Amounts are AED in fils (integer) so comparisons are exact.
 */

export type Fils = number;

export type Channel = 'branch_scanner' | 'cdm' | 'mobile' | 'corporate_scanner' | 'iccs_inward';

/** OUTWARD: deposited with us. INWARD: drawn on us, presented by another bank through ICCS. */
export type Direction = 'outward' | 'inward';

export type PipelineStage =
  'ingest' | 'physical' | 'tamper' | 'extraction' | 'validation' | 'routing';

export type Route = 'stp' | 'review';

export type ChequeStatus =
  /** In the pipeline right now. */
  | 'processing'
  /** In the HITL queue, no approvals yet. */
  | 'in_review'
  /** Above the limit (or unknown amount): one approval recorded, a second, different person must sign. */
  | 'awaiting_second'
  /** Released for settlement (STP or approved). */
  | 'released'
  /** Returned to the presenter or depositor with a reason. */
  | 'returned'
  | 'settled';

export type SettlementPath = 'on_us_internal' | 'off_us_iccs' | 'inward_debit';

export type ReasonCode =
  | 'AMOUNT_ABOVE_STP_LIMIT'
  | 'AMOUNT_MISMATCH'
  | 'AMOUNT_FIGURES_UNREADABLE'
  | 'AMOUNT_WORDS_UNREADABLE'
  | 'AMOUNT_UNKNOWN'
  | 'AMOUNT_INVALID'
  | 'LOW_CONFIDENCE'
  | 'PHYS_TEAR'
  | 'PHYS_MISSING_CORNER'
  | 'PHYS_CREASE'
  | 'PHYS_OBSTRUCTION'
  | 'IMG_BLUR'
  | 'IMG_EXPOSURE'
  | 'IMG_NO_DOCUMENT'
  | 'TAMPER_CORRECTION_FLUID'
  | 'TAMPER_INK_INCONSISTENCY'
  | 'TAMPER_STRIKETHROUGH'
  | 'TAMPER_OVERWRITE'
  | 'TAMPER_ERASURE'
  | 'TAMPER_DIGITAL_ALTERATION'
  | 'SIGNATURE_MISSING'
  | 'EXTRACT_MISSING_PAYEE'
  | 'EXTRACTION_FAILED'
  | 'DATE_POST_DATED'
  | 'DATE_STALE'
  | 'DATE_INVALID'
  | 'MICR_INVALID'
  | 'ONUS_AMBIGUOUS'
  | 'DIRECTION_UNKNOWN'
  | 'DIRECTION_CONFLICT'
  | 'BACK_ACCOUNT_MISSING'
  | 'BACK_ACCOUNT_INVALID'
  | 'BACK_IBAN_CHECKSUM_FAIL'
  | 'BACK_ACCOUNT_NOT_OWN_BANK'
  | 'CURRENCY_NOT_AED';

export type ReasonCategory =
  | 'amount'
  | 'physical'
  | 'image'
  | 'tamper'
  | 'signature'
  | 'extraction'
  | 'date'
  | 'micr'
  | 'classification'
  | 'back'
  | 'currency';

/** Regions of the cheque the checks look at. Coordinates live in the image renderer. */
export type ChequeRegion =
  | 'payee'
  | 'date'
  | 'figures'
  | 'words'
  | 'signature'
  | 'micr'
  | 'top_edge'
  | 'corner_br'
  | 'crease'
  | 'back_account';

export interface ChequeFlag {
  code: ReasonCode;
  /** Where on the image the problem is, when it has a place. */
  region?: ChequeRegion;
  side?: 'front' | 'back';
  /** One plain sentence: what the check saw. */
  detail: string;
}

export interface ExtractedField<T = string> {
  value: T | null;
  /** 0–1 model confidence. */
  confidence: number;
  /** Gate from rules.yaml; below it raises LOW_CONFIDENCE. */
  gate: number;
}

export interface MicrLine {
  raw: string;
  chequeNumber: string | null;
  routing: string | null;
  account: string | null;
  transactionCode: string | null;
  /** Digits 2–4 of the routing number. */
  bankCode: string | null;
}

export interface ChequeExtraction {
  payee: ExtractedField;
  drawer: ExtractedField;
  /** ISO date as written on the cheque. */
  date: ExtractedField;
  /** Courtesy amount (figures), parsed to fils. */
  figures: ExtractedField<Fils>;
  /** Legal amount (words) as written, and its parse. */
  words: ExtractedField<Fils> & { text: string; language: 'en' | 'ar' };
  signature: ExtractedField<boolean>;
  currency: ExtractedField;
  micr: MicrLine & { confidence: number; gate: number };
  /** Account number or IBAN written on the back. */
  backAccount: ExtractedField;
}

/** How the synthetic scan is drawn: which defects to paint on it. */
export type ScanDefect =
  | 'torn_top'
  | 'missing_corner'
  | 'crease'
  | 'whiteout_figures'
  | 'reinked_figures'
  | 'strike_payee'
  | 'sticker_date'
  | 'blank_back'
  | 'smudged_micr';

export interface Approval {
  reviewer: string;
  reviewerId: string;
  at: string;
  decision: 'approve' | 'return';
  comment?: string;
}

export interface StageResult {
  stage: PipelineStage;
  /** ms the stage took. */
  durationMs: number;
  outcome: 'pass' | 'flagged';
}

export interface Cheque {
  id: string;
  /** Demo sample label, e.g. "05 torn top edge". */
  sample: string;
  chequeNumber: string;
  channel: Channel;
  direction: Direction;
  capturedAt: string;
  /** Processing date the date rules compare against. */
  processingDate: string;
  extraction: ChequeExtraction;
  /** Every reason code raised, in the order the pipeline raised them. */
  flags: ChequeFlag[];
  route: Route;
  status: ChequeStatus;
  settlement: SettlementPath | null;
  /** Bank name from the routing bank code, for display. */
  drawnOn: string;
  depositor: string;
  defects: ScanDefect[];
  stages: StageResult[];
  approvals: Approval[];
  /** When the review SLA runs out (review items only). */
  slaDueAt?: string;
  imageHashes: { front: string; back: string };
  versions: { model: string; prompt: string; rules: string };
}

export type AuditEventType =
  | 'INGESTED'
  | 'PHYSICAL_CHECKED'
  | 'TAMPER_CHECKED'
  | 'EXTRACTED'
  | 'VALIDATED'
  | 'ROUTED_STP'
  | 'ROUTED_HITL'
  | 'APPROVED'
  | 'RETURNED'
  | 'SETTLEMENT_QUEUED';

export interface AuditEvent {
  seq: number;
  at: string;
  chequeId: string;
  chequeNumber: string;
  type: AuditEventType;
  /** 'system' or a named reviewer. */
  actor: string;
  summary: string;
  hash: string;
  prevHash: string;
}

export type BatchStatus = 'building' | 'presented' | 'acknowledged' | 'settled';

export interface SettlementBatch {
  id: string;
  path: SettlementPath;
  window: string;
  items: number;
  valueFils: Fils;
  status: BatchStatus;
  cutoffAt: string;
}

export interface SessionSummary {
  processed: number;
  stp: number;
  inReview: number;
  needsMe: number;
  /** Open items with one approval in, waiting for a different second approver. */
  awaitingSecond: number;
  returned: number;
  settledValueFils: Fils;
  /** Cheques sitting at each stage right now. */
  inFlight: Record<PipelineStage, number>;
  /** Flags raised today by each stage. */
  flaggedByStage: Record<PipelineStage, number>;
  /** Review items today, by category. */
  reviewReasons: { category: ReasonCategory; count: number }[];
  session: { date: string; depositCutoff: string; presentmentClose: string; now: string };
}

/** One reviewer's decisions today, for their own desk. */
export interface ReviewerDay {
  approved: number;
  returned: number;
  /** Mean time from opening a cheque to deciding it, in seconds. */
  avgHandleSeconds: number;
  /** When they made their first decision today, or null before any. */
  firstDecisionAt: string | null;
}
