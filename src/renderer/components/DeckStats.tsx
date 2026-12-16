import { useState } from 'react';
import type { DeckCard } from '../../shared/types';
import type { MessageKey } from '../../shared/i18n';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  cards: DeckCard[];
  board: 'main' | 'sideboard';
  targetTotal?: number;
  targetLands?: number;
}

interface CurveBucket {
  creatures: number;
  spells: number;
}

const CURVE_KEYS = ['0', '1', '2', '3', '4', '5', '6+'] as const;

function emptyCurve(): Record<string, CurveBucket> {
  return Object.fromEntries(CURVE_KEYS.map((k) => [k, { creatures: 0, spells: 0 }]));
}

function cmcKey(cmc: number): string {
  return cmc >= 6 ? '6+' : String(Math.floor(cmc));
}

type Translate = (key: MessageKey, vars?: Record<string, string | number>) => string;

function creatureCount(t: Translate, count: number): string {
  return t(count === 1 ? 'deckStats.creatureCountOne' : 'deckStats.creatureCountOther', { count });
}

function spellCount(t: Translate, count: number): string {
  return t(count === 1 ? 'deckStats.spellCountOne' : 'deckStats.spellCountOther', { count });
}

function formatCurveTooltip(bucket: CurveBucket, t: Translate): string {
  const total = bucket.creatures + bucket.spells;
  if (total === 0) return t('deckStats.noCards');
  const parts: string[] = [];
  if (bucket.creatures > 0) parts.push(creatureCount(t, bucket.creatures));
  if (bucket.spells > 0) parts.push(spellCount(t, bucket.spells));
  return parts.join(', ');
}

export default function DeckStats({ cards, board, targetTotal = 60, targetLands = 24 }: Props) {
  const { t } = useI18n();
  const boardCards = cards.filter((c) => c.board === board);

  let total = 0;
  let lands = 0;
  let creatures = 0;
  let spells = 0;
  const curve = emptyCurve();

  for (const dc of boardCards) {
    if (!dc.card) continue;
    const tl = dc.card.type_line.toLowerCase();
    total += dc.quantity;
    if (tl.includes('land')) {
      lands += dc.quantity;
    } else if (tl.includes('creature')) {
      creatures += dc.quantity;
      const k = cmcKey(dc.card.cmc);
      curve[k].creatures += dc.quantity;
    } else {
      spells += dc.quantity;
      const k = cmcKey(dc.card.cmc);
      curve[k].spells += dc.quantity;
    }
  }

  const tiles = [
    { l: t('deckStats.cards'), v: total, t: targetTotal },
    { l: t('deckStats.lands'), v: lands, t: targetLands },
    { l: t('deckStats.creatures'), v: creatures },
    { l: t('deckStats.spells'), v: spells },
  ];

  return (
    <div className="deck-stats">
      <dl>
        {tiles.map((s) => (
          <div key={s.l}>
            <dt>{s.l}</dt>
            <dd>{s.v}{s.t != null && <small> / {s.t}</small>}</dd>
          </div>
        ))}
      </dl>
      <ManaCurve curve={curve} />
    </div>
  );
}

function ManaCurve({ curve }: { curve: Record<string, CurveBucket> }) {
  const { t } = useI18n();
  const max = Math.max(
    1,
    ...CURVE_KEYS.map((k) => {
      const b = curve[k];
      return (b?.creatures ?? 0) + (b?.spells ?? 0);
    }),
  );
  const chartHeight = 34;

  return (
    <div>
      <div className="curve-label">{t('deckStats.curve')}</div>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          gap: 4,
          height: chartHeight + 18,
          maxWidth: 340,
        }}
      >
        {CURVE_KEYS.map((k) => {
          const bucket = curve[k] ?? { creatures: 0, spells: 0 };
          const total = bucket.creatures + bucket.spells;
          const barHeight = total > 0 ? Math.max(2, Math.round((total / max) * chartHeight)) : 0;
          return (
            <CurveBar
              key={k}
              cmc={k}
              bucket={bucket}
              barHeight={barHeight}
              tooltip={formatCurveTooltip(bucket, t)}
              total={total}
            />
          );
        })}
      </div>
    </div>
  );
}

function CurveBar({
  cmc,
  bucket,
  barHeight,
  tooltip,
  total,
}: {
  cmc: string;
  bucket: CurveBucket;
  barHeight: number;
  tooltip: string;
  total: number;
}) {
  const { t } = useI18n();
  const [hover, setHover] = useState(false);

  return (
    <div
      style={{
        flex: 1,
        minWidth: 0,
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
        gap: 3,
        position: 'relative',
      }}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      title={tooltip}
    >
      {hover && total > 0 && (
        <div
          style={{
            position: 'absolute',
            bottom: '100%',
            left: '50%',
            transform: 'translateX(-50%)',
            marginBottom: 6,
            padding: '5px 7px',
            background: 'var(--bg-panel)',
            border: '1px solid var(--border-strong)',
            borderRadius: 'var(--radius-sm)',
            boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
            fontSize: 10,
            lineHeight: 1.35,
            color: 'var(--text-dim)',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
            zIndex: 5,
          }}
        >
          {bucket.creatures > 0 && <div>{creatureCount(t, bucket.creatures)}</div>}
          {bucket.spells > 0 && <div>{spellCount(t, bucket.spells)}</div>}
        </div>
      )}
      {total > 0 && (
        <span
          style={{
            fontSize: 10,
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            fontVariantNumeric: 'tabular-nums',
            color: hover ? 'var(--text)' : 'var(--text-dim)',
            lineHeight: 1,
            marginBottom: 2,
          }}
        >
          {total}
        </span>
      )}
      <div
        style={{
          width: '100%',
          height: barHeight,
          background: 'var(--accent)',
          opacity: total > 0 ? (hover ? 1 : 0.85) : 0,
          borderRadius: 2,
          transition: 'opacity 120ms',
        }}
      />
      <div
        style={{
          fontSize: 10,
          fontFamily: 'var(--font-mono)',
          color: hover ? 'var(--text-dim)' : 'var(--text-mute)',
        }}
      >
        {cmc}
      </div>
    </div>
  );
}
