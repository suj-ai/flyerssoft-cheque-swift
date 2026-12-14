/**
 * DEMO DATA. Synthetic cheques for the mock API, modelled on the 19 samples in the AI cheque
 * processing design (scripts/make_samples.py) plus generated variations so queues look like a
 * real session. No real customers, accounts or banks. Replace with the cheques API when it exists.
 */
import type {
  AuditEvent,
  Cheque,
  ChequeExtraction,
  ChequeFlag,
  Fils,
  PipelineStage,
  ScanDefect,
  SettlementBatch,
  StageResult,
} from '../types/cheque.types';
import { REASONS, routingAmount, STP_LIMIT_FILS } from '../types/cheque.rules';

export const OWN_BANK = { code: '015', name: 'Synthetic Demo Bank' };
export const DEMO_TODAY = '2026-12-14';
export const DEMO_NOW = '2026-12-14T14:28:00+04:00';

const LOADED_AT = Date.now();
/** Demo clock: 14:28 GST on the demo day, ticking forward from page load. */
export const demoNow = () => new Date(new Date(DEMO_NOW).getTime() + (Date.now() - LOADED_AT));

const OTHER_BANKS: Record<string, string> = {
  '033': 'Gulf Demo Bank',
  '021': 'Creek Demo Bank',
  '046': 'Oasis Demo Bank',
};

const VALID_IBANS = [
  'AE820150001234567890123',
  'AE870150009876543210987',
  'AE430150004455667788990',
  'AE540150007788990011223',
];

// ─── Small deterministic helpers ────────────────────────────────────────────

/** Deterministic 64-hex "SHA-256" for demo hashes (not a real digest). */
export function demoHash(seed: string): string {
  let h1 = 0x811c9dc5;
  let out = '';
  for (let round = 0; out.length < 64; round++) {
    for (const char of `${seed}:${round}`) {
      h1 ^= char.charCodeAt(0);
      h1 = Math.imul(h1, 0x01000193) >>> 0;
    }
    out += h1.toString(16).padStart(8, '0');
  }
  return out.slice(0, 64);
}

const ONES = [
  '',
  'One',
  'Two',
  'Three',
  'Four',
  'Five',
  'Six',
  'Seven',
  'Eight',
  'Nine',
  'Ten',
  'Eleven',
  'Twelve',
  'Thirteen',
  'Fourteen',
  'Fifteen',
  'Sixteen',
  'Seventeen',
  'Eighteen',
  'Nineteen',
];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

function underThousand(n: number): string {
  const parts: string[] = [];
  if (n >= 100) parts.push(`${ONES[Math.floor(n / 100)]} Hundred`);
  const rest = n % 100;
  if (rest >= 20)
    parts.push(TENS[Math.floor(rest / 10)] + (rest % 10 ? `-${ONES[rest % 10]}` : ''));
  else if (rest > 0) parts.push(ONES[rest] ?? '');
  return parts.join(' ');
}

/** 12534550 → "Dirhams One Hundred Twenty-Five Thousand Three Hundred Forty-Five and Fils Fifty Only". */
export function amountInWords(fils: Fils): string {
  const dirhams = Math.floor(fils / 100);
  const rest = fils % 100;
  const millions = Math.floor(dirhams / 1_000_000);
  const thousands = Math.floor((dirhams % 1_000_000) / 1000);
  const units = dirhams % 1000;
  const parts = [
    millions && `${underThousand(millions)} Million`,
    thousands && `${underThousand(thousands)} Thousand`,
    units && underThousand(units),
  ].filter(Boolean);
  const filsPart = rest ? ` and Fils ${underThousand(rest)}` : '';
  return `Dirhams ${parts.join(' ')}${filsPart} Only`;
}

const at = (time: string) => `${DEMO_TODAY}T${time}:00+04:00`;

// ─── Builder ────────────────────────────────────────────────────────────────

interface SampleSpec {
  n: number;
  sample: string;
  time: string;
  payee?: string;
  drawer?: string;
  figures?: Fils | null;
  words?: Fils | null;
  wordsText?: string;
  wordsLanguage?: 'en' | 'ar';
  wordsConfidence?: number;
  date?: string;
  backAccount?: string | null;
  drawnOnCode?: string;
  micrRaw?: string;
  micrBroken?: boolean;
  channel?: Cheque['channel'];
  direction?: Cheque['direction'];
  flags?: ChequeFlag[];
  defects?: ScanDefect[];
  status?: Cheque['status'];
  approvals?: Cheque['approvals'];
  depositor?: string;
}

/** Review deadlines (GST, demo day): one overdue, a few close, the rest through the afternoon. */
const DUE: Record<number, string> = {
  3: '16:40',
  4: '14:16',
  5: '15:30',
  6: '15:45',
  7: '16:10',
  8: '14:44',
  9: '14:52',
  10: '15:20',
  11: '16:00',
  12: '16:20',
  13: '16:30',
  14: '16:45',
  15: '16:50',
  16: '15:10',
  19: '16:15',
  21: '15:05',
  22: '15:55',
  23: '16:35',
  24: '16:05',
  25: '15:40',
  26: '16:55',
};

/** Distinct courtesy amounts so a session does not read as one cheque copied. */
const FIGURES: Record<number, Fils> = {
  5: 18_420_00,
  6: 7_350_75,
  7: 64_000_00,
  8: 125_345_50,
  9: 38_915_00,
  10: 2_780_00,
  11: 96_500_00,
  12: 11_240_50,
  13: 5_600_00,
  14: 142_000_00,
  15: 27_330_00,
  16: 73_118_25,
  19: 9_450_00,
};

const STAGE_TIMES: Record<PipelineStage, number> = {
  ingest: 140,
  physical: 410,
  tamper: 320,
  extraction: 2380,
  validation: 64,
  routing: 6,
};

function buildCheque(spec: SampleSpec): Cheque {
  const chequeNumber = String(100000 + spec.n * 137).padStart(6, '0');
  const drawnOnCode = spec.drawnOnCode ?? '033';
  const routing = `0${drawnOnCode}10101`;
  const account = String(1234567890 + spec.n * 7919).padStart(13, '0');
  const figures = spec.figures === undefined ? (FIGURES[spec.n] ?? 125_345_50) : spec.figures;
  const words = spec.words === undefined ? figures : spec.words;
  const micrRaw =
    spec.micrRaw ??
    `C${chequeNumber}C A${routing}A ${account}C ${spec.direction === 'inward' ? '02' : '01'}`;

  const extraction: ChequeExtraction = {
    payee: { value: spec.payee ?? 'Al Noor Trading LLC', confidence: 0.97, gate: 0.85 },
    drawer: { value: spec.drawer ?? 'Emirates Steelworks LLC', confidence: 0.95, gate: 0.8 },
    date: { value: spec.date ?? '2026-12-10', confidence: 0.98, gate: 0.9 },
    figures: { value: figures, confidence: 0.96, gate: 0.9 },
    words: {
      value: words,
      text: spec.wordsText ?? (words === null ? '' : amountInWords(words)),
      language: spec.wordsLanguage ?? 'en',
      confidence: spec.wordsConfidence ?? 0.94,
      gate: 0.85,
    },
    signature: { value: true, confidence: 0.93, gate: 0.8 },
    currency: { value: 'AED', confidence: 0.99, gate: 0.9 },
    micr: spec.micrBroken
      ? {
          raw: micrRaw,
          chequeNumber,
          routing: null,
          account,
          transactionCode: '01',
          bankCode: null,
          confidence: 0.41,
          gate: 0.9,
        }
      : {
          raw: micrRaw,
          chequeNumber,
          routing,
          account,
          transactionCode: spec.direction === 'inward' ? '02' : '01',
          bankCode: drawnOnCode,
          confidence: 0.99,
          gate: 0.9,
        },
    backAccount: {
      value:
        spec.backAccount === undefined
          ? (VALID_IBANS[spec.n % VALID_IBANS.length] ?? null)
          : spec.backAccount,
      confidence: spec.backAccount === null ? 0 : 0.95,
      gate: 0.85,
    },
  };

  const flags = [...(spec.flags ?? [])];
  const partial = { extraction };
  const amount = routingAmount(partial);
  if (amount !== null && amount > STP_LIMIT_FILS) {
    flags.push({
      code: 'AMOUNT_ABOVE_STP_LIMIT',
      detail: 'The larger amount reading is above AED 200,000.00.',
    });
  }
  const route = flags.length ? 'review' : 'stp';
  const direction = spec.direction ?? 'outward';

  const settlement: Cheque['settlement'] = spec.micrBroken
    ? null
    : direction === 'inward'
      ? 'inward_debit'
      : drawnOnCode === OWN_BANK.code
        ? 'on_us_internal'
        : 'off_us_iccs';

  const flaggedStages = new Set(flags.map((flag) => REASONS[flag.code].raisedBy));
  const stages: StageResult[] = (Object.keys(STAGE_TIMES) as PipelineStage[]).map((stage) => ({
    stage,
    durationMs: STAGE_TIMES[stage] + ((spec.n * 37) % 90),
    outcome: flaggedStages.has(stage) ? 'flagged' : 'pass',
  }));

  const captured = at(spec.time);
  const slaDueAt = route === 'review' ? at(DUE[spec.n] ?? '16:30') : undefined;

  return {
    id: `chq-${String(spec.n).padStart(3, '0')}`,
    sample: spec.sample,
    chequeNumber,
    channel: spec.channel ?? (spec.n % 3 === 0 ? 'cdm' : 'branch_scanner'),
    direction,
    capturedAt: captured,
    processingDate: DEMO_TODAY,
    extraction,
    flags,
    route,
    status: spec.status ?? (route === 'stp' ? 'released' : 'in_review'),
    settlement,
    drawnOn:
      drawnOnCode === OWN_BANK.code ? OWN_BANK.name : (OTHER_BANKS[drawnOnCode] ?? 'Unknown bank'),
    depositor: spec.depositor ?? spec.payee ?? 'Al Noor Trading LLC',
    defects: spec.defects ?? [],
    stages,
    approvals: spec.approvals ?? [],
    slaDueAt,
    imageHashes: { front: demoHash(`${spec.n}-front`), back: demoHash(`${spec.n}-back`) },
    versions: { model: 'nova-pro-v1:0 · demo mock', prompt: 'extract-v7', rules: '2026.12.10' },
  };
}

// ─── The 19 design samples ──────────────────────────────────────────────────

const SAMPLES: SampleSpec[] = [
  { n: 1, sample: '01 clean Off-Us', time: '08:12' },
  {
    n: 2,
    sample: '02 exactly 200,000, On-Us',
    time: '08:19',
    figures: 200_000_00,
    drawnOnCode: OWN_BANK.code,
    payee: 'Marina Pearl Hospitality',
  },
  {
    n: 3,
    sample: '03 one fil over',
    time: '09:02',
    figures: 200_000_01,
    payee: 'Desert Rose Contracting',
  },
  {
    n: 4,
    sample: '04 figures 15k, words 50k',
    time: '09:20',
    figures: 15_000_00,
    words: 50_000_00,
    payee: 'Falcon Logistics FZE',
    flags: [
      {
        code: 'AMOUNT_MISMATCH',
        region: 'figures',
        detail: 'Figures read 15,000.00 and words read 50,000.00. Code compared both reads.',
      },
    ],
  },
  {
    n: 5,
    sample: '05 torn top edge',
    time: '09:41',
    defects: ['torn_top'],
    flags: [
      { code: 'PHYS_TEAR', region: 'top_edge', detail: 'Edge notch 14 mm deep on the top edge.' },
    ],
  },
  {
    n: 6,
    sample: '06 missing corner',
    time: '10:03',
    defects: ['missing_corner'],
    payee: 'Harbour Line Shipping',
    flags: [
      {
        code: 'PHYS_MISSING_CORNER',
        region: 'corner_br',
        detail: 'Bottom-right corner shows backdrop where paper should be.',
      },
    ],
  },
  {
    n: 7,
    sample: '07 heavy crease',
    time: '10:22',
    defects: ['crease'],
    payee: 'Oasis Medical Centre',
    flags: [
      {
        code: 'PHYS_CREASE',
        region: 'crease',
        detail: 'Edge-to-edge dark line across the cheque.',
      },
    ],
  },
  {
    n: 8,
    sample: '08 white-out on figures',
    time: '10:48',
    defects: ['whiteout_figures'],
    payee: 'Gulf Crest Interiors',
    flags: [
      {
        code: 'TAMPER_CORRECTION_FLUID',
        region: 'figures',
        detail: 'A patch in the figures box is whiter than the security tint.',
      },
    ],
  },
  {
    n: 9,
    sample: '09 figures re-inked',
    time: '11:05',
    defects: ['reinked_figures'],
    payee: 'Blue Dhow Seafood',
    flags: [
      {
        code: 'TAMPER_INK_INCONSISTENCY',
        region: 'figures',
        detail: 'Two ink colours inside the figures box (blue-black and black).',
      },
      {
        code: 'TAMPER_OVERWRITE',
        region: 'figures',
        detail: 'Vision model reports overwriting on digits 3–5 at 0.82 confidence.',
      },
    ],
  },
  {
    n: 10,
    sample: '10 payee struck through',
    time: '11:31',
    defects: ['strike_payee'],
    payee: 'Zahra Textiles',
    flags: [
      {
        code: 'TAMPER_STRIKETHROUGH',
        region: 'payee',
        detail: 'One stroke runs across 88% of the payee field.',
      },
    ],
  },
  {
    n: 11,
    sample: '11 sticker on date',
    time: '11:52',
    defects: ['sticker_date'],
    payee: 'Sand Dune Motors LLC',
    flags: [
      {
        code: 'PHYS_OBSTRUCTION',
        region: 'date',
        detail: 'The date region is 100% covered (more than the 55% limit).',
      },
    ],
  },
  {
    n: 12,
    sample: '12 no back account',
    time: '12:10',
    backAccount: null,
    defects: ['blank_back'],
    payee: 'Saeed Al Mansoori',
    flags: [
      {
        code: 'BACK_ACCOUNT_MISSING',
        region: 'back_account',
        side: 'back',
        detail: 'No account number written on the back.',
      },
    ],
  },
  {
    n: 13,
    sample: '13 IBAN fails mod-97',
    time: '12:24',
    backAccount: 'AE830150001234567890123',
    payee: 'Ayesha Rahman',
    flags: [
      {
        code: 'BACK_IBAN_CHECKSUM_FAIL',
        region: 'back_account',
        side: 'back',
        detail: 'AE83 0150 0012 3456 7890 123 fails the mod-97 check.',
      },
    ],
  },
  {
    n: 14,
    sample: '14 dated 1 May 2026',
    time: '12:40',
    date: '2026-05-01',
    payee: 'Marina Pearl Hospitality',
    flags: [
      {
        code: 'DATE_STALE',
        region: 'date',
        detail: 'Presented 7 months and 13 days after the cheque date (limit 6 months, Art. 649).',
      },
    ],
  },
  {
    n: 15,
    sample: '15 dated 20 Dec 2026',
    time: '13:02',
    date: '2026-12-20',
    payee: 'Desert Rose Contracting',
    flags: [
      {
        code: 'DATE_POST_DATED',
        region: 'date',
        detail: 'Cheque date is 6 days after today. Not presentable before its date (Art. 648(1)).',
      },
    ],
  },
  {
    n: 16,
    sample: '16 words at 71% confidence',
    time: '13:15',
    wordsConfidence: 0.71,
    payee: 'Harbour Line Shipping',
    flags: [
      {
        code: 'LOW_CONFIDENCE',
        region: 'words',
        detail: 'Amount in words read at 71%, below its 85% gate.',
      },
    ],
  },
  {
    n: 17,
    sample: '17 Arabic legal amount',
    time: '13:31',
    figures: 3_500_00,
    wordsText: 'ثلاثة آلاف وخمسمائة درهم فقط',
    wordsLanguage: 'ar',
    payee: 'Oasis Medical Centre',
  },
  {
    n: 18,
    sample: '18 ICCS inward, drawn on us',
    time: '13:46',
    figures: 48_000_00,
    channel: 'iccs_inward',
    direction: 'inward',
    drawnOnCode: OWN_BANK.code,
    payee: 'Creek Side Builders',
    drawer: 'Falcon Logistics FZE',
    depositor: 'Presented by Creek Demo Bank',
  },
  {
    n: 19,
    sample: '19 unreadable MICR digit',
    time: '14:05',
    micrBroken: true,
    micrRaw: 'C000123C A00?310101A 0001234567890C 01',
    payee: 'Zahra Textiles',
    defects: ['smudged_micr'],
    flags: [
      {
        code: 'MICR_INVALID',
        region: 'micr',
        detail: 'Routing group has an unreadable digit (position 4).',
      },
      {
        code: 'ONUS_AMBIGUOUS',
        region: 'micr',
        detail: 'Bank code cannot be read, so On-Us is unknown.',
      },
    ],
  },
];

// ─── Generated variations (fill the session) ───────────────────────────────

const REVIEWERS = {
  mariam: { reviewer: 'Mariam Al Suwaidi', reviewerId: 'rev-mariam' },
  rahul: { reviewer: 'Rahul Menon', reviewerId: 'rev-rahul' },
};

const EXTRA: SampleSpec[] = [
  {
    n: 21,
    sample: 'Above limit, first approval in',
    time: '08:44',
    figures: 250_000_00,
    payee: 'Sand Dune Motors LLC',
    status: 'awaiting_second',
    approvals: [
      {
        ...REVIEWERS.mariam,
        at: at('11:20'),
        decision: 'approve',
        comment: 'Drawer confirmed by phone, callback ref CB-2291.',
      },
    ],
  },
  {
    n: 22,
    sample: 'Above limit',
    time: '09:58',
    figures: 1_480_000_00,
    payee: 'Harbour Line Shipping',
    drawer: 'Gulf Crest Interiors',
    drawnOnCode: '021',
  },
  {
    n: 23,
    sample: 'Above limit, On-Us',
    time: '12:51',
    figures: 612_750_00,
    payee: 'Falcon Logistics FZE',
    drawnOnCode: OWN_BANK.code,
  },
  {
    n: 24,
    sample: 'Figures unreadable',
    time: '13:40',
    figures: null,
    words: 8_250_00,
    payee: 'Blue Dhow Seafood',
    flags: [
      {
        code: 'AMOUNT_FIGURES_UNREADABLE',
        region: 'figures',
        detail: 'The courtesy amount could not be parsed.',
      },
    ],
  },
  {
    n: 25,
    sample: 'Second approval waiting',
    time: '10:36',
    figures: 318_000_00,
    payee: 'Desert Rose Contracting',
    drawnOnCode: '046',
    status: 'awaiting_second',
    approvals: [{ ...REVIEWERS.rahul, at: at('12:02'), decision: 'approve' }],
  },
  {
    n: 26,
    sample: 'No signature',
    time: '14:12',
    figures: 22_400_00,
    payee: 'Ayesha Rahman',
    flags: [
      { code: 'SIGNATURE_MISSING', region: 'signature', detail: 'No drawer signature detected.' },
    ],
  },
];

const STP_PAYEES = [
  'Al Noor Trading LLC',
  'Marina Pearl Hospitality',
  'Oasis Medical Centre',
  'Gulf Crest Interiors',
  'Zahra Textiles',
  'Blue Dhow Seafood',
  'Saeed Al Mansoori',
  'Creek Side Builders',
];

const STP_EXTRA: SampleSpec[] = STP_PAYEES.map((payee, index) => ({
  n: 40 + index,
  sample: 'Clean',
  time: `${String(8 + Math.floor(index / 2)).padStart(2, '0')}:${index % 2 ? '35' : '05'}`,
  figures: [4_200_00, 87_310_25, 12_000_00, 156_900_00, 640_00, 31_775_50, 9_999_99, 74_500_00][
    index
  ],
  payee,
  drawnOnCode: index % 3 === 0 ? OWN_BANK.code : index % 3 === 1 ? '033' : '046',
  status: index < 5 ? 'settled' : 'released',
}));

const RETURNED: SampleSpec = {
  n: 30,
  sample: 'Returned: words and figures differ',
  time: '08:30',
  figures: 9_000_00,
  words: 90_000_00,
  payee: 'Gulf Crest Interiors',
  status: 'returned',
  flags: [
    { code: 'AMOUNT_MISMATCH', region: 'figures', detail: 'Figures 9,000.00, words 90,000.00.' },
  ],
  approvals: [
    {
      ...REVIEWERS.rahul,
      at: at('09:12'),
      decision: 'return',
      comment: 'Legal amount differs from figures. Returned to depositor.',
    },
  ],
};

export function buildFixtures(): Cheque[] {
  return [...SAMPLES, ...EXTRA, RETURNED, ...STP_EXTRA].map(buildCheque);
}

// ─── Audit chain ────────────────────────────────────────────────────────────

export function buildAudit(cheques: Cheque[]): AuditEvent[] {
  const raw: Omit<AuditEvent, 'seq' | 'hash' | 'prevHash'>[] = [];
  for (const cheque of cheques) {
    const base = new Date(cheque.capturedAt).getTime();
    const event = (offsetMs: number, type: AuditEvent['type'], summary: string, actor = 'system') =>
      raw.push({
        at: new Date(base + offsetMs).toISOString(),
        chequeId: cheque.id,
        chequeNumber: cheque.chequeNumber,
        type,
        actor,
        summary,
      });

    event(
      0,
      'INGESTED',
      `Front and back stored in me-central-1 · ${cheque.imageHashes.front.slice(0, 8)}`,
    );
    event(600, 'PHYSICAL_CHECKED', flagSummary(cheque, 'physical'));
    event(900, 'TAMPER_CHECKED', flagSummary(cheque, 'tamper'));
    event(3300, 'EXTRACTED', `${flagSummary(cheque, 'extraction')} · ${cheque.versions.model}`);
    event(3400, 'VALIDATED', flagSummary(cheque, 'validation'));
    if (cheque.route === 'stp') {
      event(3410, 'ROUTED_STP', 'At or under AED 200,000.00 with zero flags');
      event(3420, 'SETTLEMENT_QUEUED', 'Released by straight-through processing');
    } else {
      event(3410, 'ROUTED_HITL', cheque.flags.map((flag) => flag.code).join(', '));
    }
    for (const approval of cheque.approvals) {
      event(
        new Date(approval.at).getTime() - base,
        approval.decision === 'approve' ? 'APPROVED' : 'RETURNED',
        approval.comment ?? 'No comment',
        approval.reviewer,
      );
    }
  }

  raw.sort((a, b) => a.at.localeCompare(b.at));
  let prevHash = demoHash('genesis');
  // Earlier days' events precede today's in the chain.
  const firstSeq = 18_240;
  return raw.map((event, index) => {
    const hash = demoHash(`${prevHash}${event.at}${event.type}${event.chequeId}`);
    const linked = { ...event, seq: firstSeq + index, hash, prevHash };
    prevHash = hash;
    return linked;
  });
}

function flagSummary(cheque: Cheque, stage: PipelineStage) {
  const codes = cheque.flags.filter((flag) => REASONS[flag.code].raisedBy === stage);
  return codes.length ? `Flagged ${codes.map((flag) => flag.code).join(', ')}` : 'Passed';
}

// ─── Settlement batches ─────────────────────────────────────────────────────

export const BATCHES: SettlementBatch[] = [
  {
    id: 'ICCS-20261214-01',
    path: 'off_us_iccs',
    window: 'Morning presentment',
    items: 412,
    valueFils: 18_406_220_75,
    status: 'acknowledged',
    cutoffAt: at('10:00'),
  },
  {
    id: 'ICCS-20261214-02',
    path: 'off_us_iccs',
    window: 'Afternoon presentment',
    items: 268,
    valueFils: 11_092_410_00,
    status: 'building',
    cutoffAt: at('17:00'),
  },
  {
    id: 'ONUS-20261214-A',
    path: 'on_us_internal',
    window: 'Continuous',
    items: 231,
    valueFils: 9_874_300_50,
    status: 'settled',
    cutoffAt: at('14:00'),
  },
  {
    id: 'INW-20261214-01',
    path: 'inward_debit',
    window: 'Inward file 1',
    items: 186,
    valueFils: 8_820_115_25,
    status: 'settled',
    cutoffAt: at('11:00'),
  },
  {
    id: 'INW-20261214-02',
    path: 'inward_debit',
    window: 'Inward file 2',
    items: 47,
    valueFils: 2_104_900_00,
    status: 'presented',
    cutoffAt: at('15:30'),
  },
];

/** Cheques processed earlier today that are not in the fixture list (aggregates only). */
export const ARCHIVED_TODAY = { processed: 1_248, stp: 941, returned: 8 };

/** The signed-in reviewer's decisions earlier today (aggregates only, synthetic). */
export const ARCHIVED_MINE = {
  approved: 19,
  returned: 4,
  avgHandleSeconds: 220,
  firstDecisionAt: at('08:31'),
};
