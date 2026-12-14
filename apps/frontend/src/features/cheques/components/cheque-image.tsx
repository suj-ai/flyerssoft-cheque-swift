import type { Cheque, ChequeFlag, ChequeRegion } from '../types/cheque.types';
import { formatFils, formatIban, REASONS } from '../types/cheque.rules';
import { handwrittenDate } from '../types/cheque.format';
import { cn } from '@/lib/utils';

/**
 * Synthetic cheque scan, drawn as SVG so flagged regions sit exactly on the document.
 * A scan keeps its own colours in both themes (--scan-* tokens): paper never inverts.
 * Geometry is in a 1000 × 460 viewBox; the paper sits on the scanner bed with a 20px margin.
 */

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Where each check looks. Shared by the overlays and the field list. */
const REGIONS: Record<ChequeRegion, Box> = {
  payee: { x: 96, y: 116, w: 580, h: 50 },
  date: { x: 736, y: 46, w: 210, h: 46 },
  figures: { x: 716, y: 178, w: 230, h: 56 },
  words: { x: 128, y: 176, w: 566, h: 80 },
  signature: { x: 676, y: 272, w: 270, h: 96 },
  micr: { x: 96, y: 386, w: 620, h: 38 },
  top_edge: { x: 470, y: 8, w: 110, h: 58 },
  corner_br: { x: 868, y: 348, w: 120, h: 104 },
  crease: { x: 22, y: 232, w: 956, h: 40 },
  back_account: { x: 76, y: 146, w: 620, h: 80 },
};

const PAPER = { x: 20, y: 20, w: 960, h: 420 };

interface ChequeImageProps {
  cheque: Cheque;
  side: 'front' | 'back';
  /** Draw outlines for flags on this side. */
  showFlags?: boolean;
  /** Emphasise one region (hovered in the inspector list). */
  highlight?: ChequeRegion | null;
  className?: string;
}

export function ChequeImage({
  cheque,
  side,
  showFlags = true,
  highlight,
  className,
}: ChequeImageProps) {
  const flags = cheque.flags.filter((flag) => flag.region && (flag.side ?? 'front') === side);
  const lowConfidence = side === 'front' ? lowConfidenceRegions(cheque) : [];
  const amount = cheque.extraction.figures.value;

  return (
    <svg
      viewBox="0 0 1000 460"
      role="img"
      aria-label={`${side === 'front' ? 'Front' : 'Back'} of cheque ${cheque.chequeNumber}${
        amount !== null ? `, AED ${formatFils(amount)}` : ''
      }. Synthetic specimen.`}
      className={cn('block h-auto w-full select-none', className)}
    >
      <defs>
        <filter id={`smudge-${cheque.id}`} x="-10%" y="-40%" width="120%" height="180%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
        <pattern id={`guilloche-${cheque.id}`} width="44" height="22" patternUnits="userSpaceOnUse">
          <path
            d="M0 11 Q 11 0 22 11 T 44 11"
            fill="none"
            strokeWidth="0.8"
            className="stroke-scan-tint"
          />
        </pattern>
      </defs>

      {/* Scanner bed */}
      <rect width="1000" height="460" rx="6" className="fill-scan-backdrop" />

      {/* Paper, with tears and missing corners cut out of its outline */}
      <path d={paperPath(cheque, side)} className="fill-scan-paper" />
      <path d={paperPath(cheque, side)} fill={`url(#guilloche-${cheque.id})`} opacity="0.55" />

      {side === 'front' ? <Front cheque={cheque} /> : <Back cheque={cheque} />}

      {cheque.defects.includes('crease') && (
        <g aria-hidden>
          <path
            d="M20 258 C 300 246, 640 262, 980 244"
            strokeWidth="2.4"
            fill="none"
            className="stroke-scan-crease"
          />
          <path
            d="M20 261 C 300 249, 640 265, 980 247"
            strokeWidth="1"
            fill="none"
            className="stroke-scan-whiteout"
            opacity="0.5"
          />
        </g>
      )}

      {showFlags && (
        <g>
          {lowConfidence.map((region) => (
            <RegionOutline
              key={`lc-${region}`}
              region={region}
              tone="caution"
              label="Low confidence"
              emphasised={highlight === region}
            />
          ))}
          {dedupeByRegion(flags).map((flag) => (
            <RegionOutline
              key={`${flag.code}-${flag.region}`}
              region={flag.region!}
              tone={flag.code === 'LOW_CONFIDENCE' ? 'caution' : 'flag'}
              label={REASONS[flag.code].label}
              emphasised={highlight === flag.region}
            />
          ))}
        </g>
      )}
    </svg>
  );
}

function Front({ cheque }: { cheque: Cheque }) {
  const { extraction, defects } = cheque;
  const words = extraction.words;
  const lines = words.language === 'ar' ? [words.text] : wrap(words.text, 52);
  const figures = extraction.figures.value;

  return (
    <g>
      {/* Pre-printed */}
      <text
        x="56"
        y="66"
        fontSize="17"
        fontWeight="700"
        letterSpacing="1.5"
        className="fill-scan-print-strong font-sans"
      >
        {cheque.drawnOn.toUpperCase()}
      </text>
      <text x="56" y="86" fontSize="11" letterSpacing="0.6" className="fill-scan-print font-sans">
        SYNTHETIC SPECIMEN · NOT A REAL CHEQUE
      </text>
      <text x="690" y="76" fontSize="13" className="fill-scan-print font-sans">
        Date
      </text>
      <rect
        x="740"
        y="50"
        width="200"
        height="38"
        rx="3"
        fill="none"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.5"
      />

      <text x="56" y="150" fontSize="13" className="fill-scan-print font-sans">
        Pay
      </text>
      <line
        x1="100"
        y1="160"
        x2="680"
        y2="160"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.6"
      />

      <text x="56" y="204" fontSize="13" className="fill-scan-print font-sans">
        Dirhams
      </text>
      <line
        x1="132"
        y1="214"
        x2="690"
        y2="214"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.4"
      />
      <line
        x1="132"
        y1="246"
        x2="690"
        y2="246"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.4"
      />

      <rect
        x="720"
        y="182"
        width="220"
        height="48"
        rx="3"
        strokeWidth="1.2"
        className="fill-scan-paper stroke-scan-print"
      />
      <text x="732" y="212" fontSize="12" className="fill-scan-print font-sans">
        AED
      </text>

      <line
        x1="690"
        y1="340"
        x2="940"
        y2="340"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.6"
      />
      <text x="815" y="358" fontSize="11" textAnchor="middle" className="fill-scan-print font-sans">
        Authorised signature
      </text>
      <text x="690" y="290" fontSize="12" className="fill-scan-print-strong font-sans">
        For {extraction.drawer.value}
      </text>

      {/* Handwritten */}
      {extraction.date.value && (
        <text
          x="840"
          y="80"
          fontSize="30"
          fontWeight="600"
          textAnchor="middle"
          className="fill-scan-pen font-hand"
        >
          {handwrittenDate(extraction.date.value)}
        </text>
      )}
      <text x="112" y="152" fontSize="34" fontWeight="600" className="fill-scan-pen font-hand">
        {extraction.payee.value}
      </text>
      {defects.includes('strike_payee') && (
        <path
          d="M104 142 L 470 136"
          strokeWidth="3"
          strokeLinecap="round"
          className="stroke-scan-pen-alt"
        />
      )}

      {lines.map((line, index) => (
        <text
          key={line}
          x={words.language === 'ar' ? 686 : 140}
          y={208 + index * 32}
          fontSize={words.language === 'ar' ? 24 : 25}
          fontWeight="600"
          textAnchor={words.language === 'ar' ? 'end' : 'start'}
          direction={words.language === 'ar' ? 'rtl' : 'ltr'}
          className="fill-scan-pen font-hand"
        >
          {line}
        </text>
      ))}

      {figures !== null ? (
        <text
          x="930"
          y="218"
          fontSize="32"
          fontWeight="600"
          textAnchor="end"
          className="fill-scan-pen font-hand"
        >
          {formatFils(figures)}
        </text>
      ) : (
        <path
          d="M790 214 q 14 -22 30 -4 t 30 -2 t 34 -6 t 34 4"
          strokeWidth="2.4"
          fill="none"
          className="stroke-scan-pen"
        />
      )}
      {defects.includes('whiteout_figures') && (
        <g aria-hidden>
          <rect x="812" y="190" width="70" height="34" rx="8" className="fill-scan-whiteout" />
          <text x="842" y="218" fontSize="30" fontWeight="600" className="fill-scan-pen font-hand">
            9
          </text>
        </g>
      )}
      {defects.includes('reinked_figures') && (
        <text
          x="868"
          y="219"
          fontSize="33"
          fontWeight="700"
          textAnchor="end"
          className="fill-scan-pen-alt font-hand"
        >
          8,3
        </text>
      )}

      {/* Signature */}
      {extraction.signature.value &&
        !cheque.flags.some((flag) => flag.code === 'SIGNATURE_MISSING') && (
          <path
            d="M712 326 c 18 -40 34 -46 40 -18 c 6 26 -8 30 6 6 c 16 -28 30 -36 34 -8 c 4 26 22 -24 42 -18 c 14 6 6 22 24 12 c 16 -10 36 -14 58 -6"
            fill="none"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-scan-pen"
          />
        )}

      {/* MICR band (E-13B rendered as its text form, as in the prototype) */}
      <text
        x="112"
        y="414"
        fontSize="21"
        letterSpacing="2"
        className="fill-scan-print-strong font-mono"
      >
        {cheque.extraction.micr.raw}
      </text>
      {defects.includes('smudged_micr') && (
        <ellipse
          cx="232"
          cy="406"
          rx="42"
          ry="14"
          className="fill-scan-print-strong"
          opacity="0.55"
          filter={`url(#smudge-${cheque.id})`}
        />
      )}

      {defects.includes('sticker_date') && (
        <rect
          x="732"
          y="44"
          width="216"
          height="50"
          rx="3"
          transform="rotate(-2 840 69)"
          className="fill-scan-sticker"
        />
      )}
    </g>
  );
}

function Back({ cheque }: { cheque: Cheque }) {
  const account = cheque.extraction.backAccount.value;
  return (
    <g>
      <text x="56" y="70" fontSize="13" letterSpacing="0.6" className="fill-scan-print font-sans">
        ENDORSEMENT · DO NOT WRITE BELOW THIS LINE FOR BANK USE
      </text>
      <line
        x1="56"
        y1="84"
        x2="944"
        y2="84"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.4"
      />
      <text x="84" y="134" fontSize="13" className="fill-scan-print font-sans">
        For deposit only into account
      </text>
      <line
        x1="84"
        y1="206"
        x2="690"
        y2="206"
        strokeWidth="1"
        className="stroke-scan-print"
        opacity="0.5"
      />
      {account && (
        <text x="92" y="196" fontSize="36" fontWeight="600" className="fill-scan-pen font-hand">
          {formatIban(account)}
        </text>
      )}
      <text x="84" y="262" fontSize="13" className="fill-scan-print font-sans">
        Depositor
      </text>
      <text x="160" y="264" fontSize="28" fontWeight="600" className="fill-scan-pen font-hand">
        {cheque.depositor}
      </text>

      {/* Branch receipt stamp */}
      <g transform="rotate(-6 820 300)" opacity="0.8">
        <rect
          x="712"
          y="244"
          width="220"
          height="104"
          rx="6"
          fill="none"
          strokeWidth="2.4"
          className="stroke-scan-print-strong"
        />
        <text
          x="822"
          y="276"
          fontSize="14"
          fontWeight="700"
          textAnchor="middle"
          className="fill-scan-print-strong font-sans"
        >
          SYNTHETIC DEMO BANK
        </text>
        <text
          x="822"
          y="302"
          fontSize="13"
          textAnchor="middle"
          className="fill-scan-print-strong font-mono"
        >
          RECEIVED 14 DEC 2026
        </text>
        <text
          x="822"
          y="326"
          fontSize="12"
          textAnchor="middle"
          className="fill-scan-print-strong font-sans"
        >
          Branch 101 · Clearing
        </text>
      </g>
    </g>
  );
}

function RegionOutline({
  region,
  tone,
  label,
  emphasised,
}: {
  region: ChequeRegion;
  tone: 'flag' | 'caution';
  label: string;
  emphasised?: boolean;
}) {
  const box = REGIONS[region];
  const tagWidth = Math.max(96, label.length * 8.4 + 22);
  const tagAbove = box.y > 34;
  const tagX = Math.min(box.x, 1000 - tagWidth - 6);
  const tagY = tagAbove ? box.y - 30 : box.y + box.h + 6;
  const stroke = tone === 'flag' ? 'stroke-scan-flag' : 'stroke-scan-caution';
  const fill = tone === 'flag' ? 'fill-scan-flag' : 'fill-scan-caution';

  return (
    <g className="transition-opacity duration-(--duration-ui)" aria-hidden>
      <rect
        x={box.x}
        y={box.y}
        width={box.w}
        height={box.h}
        rx="6"
        strokeWidth={emphasised ? 4 : 2.5}
        strokeDasharray={tone === 'caution' ? '8 6' : undefined}
        className={cn(stroke, fill)}
        fillOpacity={emphasised ? 0.16 : 0.07}
      />
      <rect x={tagX} y={tagY} width={tagWidth} height="24" rx="5" className={fill} />
      <text
        x={tagX + 11}
        y={tagY + 16.5}
        fontSize="13"
        fontWeight="600"
        className="fill-scan-whiteout font-sans"
      >
        {label}
      </text>
    </g>
  );
}

function lowConfidenceRegions(cheque: Cheque): ChequeRegion[] {
  // Regions already carried by a flag draw through the flag outline instead.
  const { extraction } = cheque;
  const regions: ChequeRegion[] = [];
  const low = (field: { confidence: number; gate: number }) => field.confidence < field.gate;
  if (low(extraction.words) && !hasFlagAt(cheque.flags, 'words')) regions.push('words');
  if (low(extraction.figures) && !hasFlagAt(cheque.flags, 'figures')) regions.push('figures');
  return regions;
}

const hasFlagAt = (flags: ChequeFlag[], region: ChequeRegion) =>
  flags.some((flag) => flag.region === region);

/** Two codes on one region (ink + overwrite) share one outline, labelled by the first. */
function dedupeByRegion(flags: ChequeFlag[]) {
  const seen = new Set<string>();
  return flags.filter((flag) => {
    const key = `${flag.side ?? 'front'}-${flag.region}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function paperPath(cheque: Cheque, side: 'front' | 'back') {
  const { x, y, w, h } = PAPER;
  const right = x + w;
  const bottom = y + h;
  const top = cheque.defects.includes('torn_top')
    ? `L 500 ${y} L 512 ${y + 18} L 524 ${y + 9} L 536 ${y + 30} L 548 ${y + 12} L 560 ${y}`
    : '';
  // Flipped over, the bottom-right corner of the front is the bottom-left of the back.
  const missing = cheque.defects.includes('missing_corner');
  const bottomRight =
    missing && side === 'front'
      ? `L ${right} ${bottom - 70} L ${right - 86} ${bottom}`
      : `L ${right} ${bottom}`;
  const bottomLeft =
    missing && side === 'back' ? `L ${x + 86} ${bottom} L ${x} ${bottom - 70}` : `L ${x} ${bottom}`;
  return `M ${x} ${y} ${top} L ${right} ${y} ${bottomRight} ${bottomLeft} Z`;
}

function wrap(text: string, max: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    if ((line + ' ' + word).trim().length > max) {
      lines.push(line.trim());
      line = word;
    } else line += ` ${word}`;
  }
  if (line.trim()) lines.push(line.trim());
  return lines.slice(0, 2);
}
