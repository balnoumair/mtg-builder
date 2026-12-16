import { useEffect, useState } from 'react';
import type { Card, EditionHolding } from '../../shared/types';
import { displayCardName, displayOracleText, displayTypeLine } from '../../shared/cardDisplay';
import ManaSymbols from './ManaSymbols';
import CountTag from './CountTag';
import { getManaMeta } from '../lib/mana';
import { CARD_DETAIL_WIDTH, CARD_SIZE_LABEL_KEYS, CARD_SIZE_ORDER, useCardSize } from '../lib/cardSize';
import type { MessageKey } from '../../shared/i18n';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  card: Card;
  onClose: () => void;
  onAddToDeck?: (card: Card) => void;
  /** Loose copies in My Cards; the stepper edits this count. */
  collectionQuantity?: number;
  /** Copies held in owned decks, added to the Owned total when given. */
  inDecksQuantity?: number;
  onAddToCollection?: (card: Card) => void;
  onUpdateCollectionQuantity?: (cardId: string, quantity: number) => void;
  onRemoveFromCollection?: (cardId: string) => void;
}

const RARITY_LABEL_KEYS: Record<string, MessageKey> = {
  common: 'cardDetail.rarities.common',
  uncommon: 'cardDetail.rarities.uncommon',
  rare: 'cardDetail.rarities.rare',
  mythic: 'cardDetail.rarities.mythic',
};

const EXPANDED_SIZE_KEY = 'mtg-builder.card-preview-expanded-size';

export default function CardDetail({
  card,
  onClose,
  onAddToDeck,
  collectionQuantity,
  inDecksQuantity: deckCopies,
  onAddToCollection,
  onUpdateCollectionQuantity,
  onRemoveFromCollection,
}: Props) {
  const { t } = useI18n();
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [onClose]);

  const tint = card.color_identity?.[0] ? getManaMeta(card.color_identity[0]) : null;
  const rarityKey = RARITY_LABEL_KEYS[card.rarity];
  const rarity = rarityKey ? t(rarityKey) : card.rarity;
  const power = card.power;
  const toughness = card.toughness;
  const hasPT = power !== null && toughness !== null;
  const [holdings, setHoldings] = useState<EditionHolding[]>([]);
  useEffect(() => {
    let cancelled = false;
    setHoldings([]);
    window.electronAPI.getEditionHoldings(card.id).then(rows => {
      if (!cancelled) setHoldings(rows);
    }).catch(console.error);
    return () => { cancelled = true; };
  }, [card.id]);

  const selected = holdings.find(row => row.set_code === card.set_code);
  const otherEditions = holdings.filter(row => row.set_code !== card.set_code);
  const owned = collectionQuantity ?? selected?.quantity ?? 0;
  const inDecksQuantity = deckCopies ?? selected?.in_decks ?? 0;
  const [cardSize, setCardSize] = useCardSize();
  const [expandedSize, setExpandedSize] = useState<'xl' | 'fit' | null>(() => {
    try {
      const saved = window.localStorage.getItem(EXPANDED_SIZE_KEY);
      return saved === 'xl' || saved === 'fit' ? saved : null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    try {
      if (expandedSize) window.localStorage.setItem(EXPANDED_SIZE_KEY, expandedSize);
      else window.localStorage.removeItem(EXPANDED_SIZE_KEY);
    } catch {
      // Keep the current selection when storage is unavailable.
    }
  }, [expandedSize]);
  const [frontRotation, setFrontRotation] = useState(0);
  const [backRotation, setBackRotation] = useState(0);
  useEffect(() => {
    setFrontRotation(0);
    setBackRotation(0);
  }, [card.id]);
  const cardWidth = expandedSize === 'xl' ? 520 : CARD_DETAIL_WIDTH[cardSize];
  const hasBackFace = Boolean(card.face_back_image_uri_normal);
  const getFaceStyles = (rotation: number) => {
    const sideways = rotation % 180 !== 0;
    const ratio = sideways ? 88 / 63 : 63 / 88;
    const width = expandedSize === 'fit'
      ? `min(calc((100vw - 56px - ${hasBackFace ? 12 : 0}px) / ${hasBackFace ? 2 : 1}), calc((100vh - 56px) * ${ratio}))`
      : `min(${cardWidth * (sideways ? 88 / 63 : 1)}px, calc((100vh - 56px) * ${ratio}))`;
    const frame: React.CSSProperties = {
      flex: '0 1 auto',
      width,
      minWidth: 0,
      aspectRatio: sideways ? '88 / 63' : '63 / 88',
      borderRadius: 12,
      overflow: 'hidden',
      background: 'var(--bg-panel)',
      border: '1px solid var(--border)',
      boxShadow: '0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)',
      display: 'flex',
      flexDirection: 'column',
      position: 'relative',
    };
    const image: React.CSSProperties = {
      position: 'absolute',
      top: '50%',
      left: '50%',
      width: sideways ? `${63 / 88 * 100}%` : '100%',
      height: sideways ? `${88 / 63 * 100}%` : '100%',
      objectFit: 'contain',
      display: 'block',
      transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
    };
    return { width, frame, image };
  };
  const frontFace = getFaceStyles(frontRotation);
  const backFace = getFaceStyles(backRotation);
  const faceLabelStyle: React.CSSProperties = {
    position: 'absolute',
    top: 8,
    left: 8,
    padding: '3px 6px',
    borderRadius: 'var(--radius-sm)',
    background: 'rgba(0,0,0,0.62)',
    border: '1px solid rgba(255,255,255,0.14)',
    color: 'rgba(255,255,255,0.82)',
    fontFamily: 'var(--font-mono)',
    fontSize: 8.5,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 100,
        background: 'rgba(0,0,0,0.55)',
        backdropFilter: 'blur(4px)',
        WebkitBackdropFilter: 'blur(4px)',
        display: 'flex',
        alignItems: 'flex-start',
        justifyContent: 'center',
        padding: 28,
        overflow: 'auto',
        animation: 'cardPreviewIn 140ms ease-out',
      }}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          margin: 'auto',
          justifyContent: 'center',
          alignItems: 'flex-start',
          gap: 18,
          maxWidth: '100%',
          width: `calc(${frontFace.width} + ${hasBackFace ? backFace.width : '0px'} + ${hasBackFace ? 12 : 0}px + 318px)`,
          fontFamily: 'var(--font-ui)',
          color: 'var(--text)',
        }}
      >
        {/* Card faces */}
        <div
          style={{
            display: 'flex',
            gap: 12,
            maxWidth: '100%',
            alignItems: 'flex-start',
            minWidth: 0,
          }}
        >
          <div onClick={(e) => e.stopPropagation()} style={frontFace.frame}>
            {card.image_uri_normal ? (
              <img
                src={card.image_uri_large || card.image_uri_normal}
                alt={displayCardName(card)}
                style={frontFace.image}
              />
            ) : (
              <>
                <div
                  style={{
                    padding: '10px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    background: 'rgba(0,0,0,0.3)',
                    borderBottom: '1px solid var(--border)',
                  }}
                >
                  <span
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 13.5,
                      fontWeight: 600,
                      overflow: 'hidden',
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {displayCardName(card)}
                  </span>
                  <ManaSymbols cost={card.mana_cost} size={12} />
                </div>
                <div
                  style={{
                    flex: 1,
                    background: tint
                      ? `linear-gradient(160deg, ${tint.hex}38, ${tint.hex}10 60%, transparent)`
                      : 'var(--bg-input)',
                    backgroundImage: `repeating-linear-gradient(135deg, rgba(255,255,255,0.03) 0 8px, transparent 8px 18px)${tint ? `, linear-gradient(160deg, ${tint.hex}38, ${tint.hex}10 60%, transparent)` : ''}`,
                    position: 'relative',
                  }}
                >
                  <span
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 12,
                      fontFamily: 'var(--font-mono)',
                      fontSize: 9,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      color: 'var(--text-faint)',
                    }}
                  >
                    {t('cardDetail.art')}
                  </span>
                  {hasPT && (
                    <span
                      style={{
                        position: 'absolute',
                        bottom: 10,
                        right: 12,
                        padding: '3px 8px',
                        fontSize: 13,
                        fontWeight: 600,
                        background: 'rgba(0,0,0,0.55)',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: 4,
                        fontVariantNumeric: 'tabular-nums',
                      }}
                    >
                      {power}/{toughness}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    padding: '8px 12px',
                    fontSize: 11.5,
                    color: 'var(--text-dim)',
                    borderTop: '1px solid var(--border)',
                    background: 'var(--bg-row)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <span>{displayTypeLine(card)}</span>
                  <div style={{ flex: 1 }} />
                  {rarity && (
                    <span
                      style={{
                        fontFamily: 'var(--font-mono)',
                        fontSize: 9,
                        textTransform: 'uppercase',
                        letterSpacing: '0.08em',
                        color: 'var(--text-mute)',
                      }}
                    >
                      {rarity}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    padding: '12px 12px 14px',
                    background: 'var(--bg-panel)',
                    fontSize: 12,
                    lineHeight: 1.5,
                    color: 'var(--text)',
                    flexShrink: 0,
                  }}
                >
                  {displayOracleText(card).split('\n').map((line, i) => (
                    <p key={i} style={{ margin: i ? '6px 0 0' : 0 }}>
                      {line || ' '}
                    </p>
                  ))}
                </div>
              </>
            )}
            {hasBackFace && <span style={faceLabelStyle}>{t('cardDetail.front')}</span>}
          </div>

          {hasBackFace && (
            <div onClick={(e) => e.stopPropagation()} style={backFace.frame}>
              <img
                src={card.face_back_image_uri_normal!}
                alt={t('cardDetail.backFaceAlt', { name: card.face_back_name || displayCardName(card) })}
                style={backFace.image}
              />
              <span style={faceLabelStyle}>{t('cardDetail.back')}</span>
            </div>
          )}
        </div>

        {/* Side panel */}
        <div
          onClick={(e) => e.stopPropagation()}
          style={{
            flex: '0 1 300px',
            minWidth: 0,
            maxWidth: '100%',
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
            padding: 18,
            background: 'var(--bg-panel)',
            border: '1px solid var(--border)',
            borderRadius: 12,
            boxShadow: '0 24px 60px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.04)',
          }}
        >
          <div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, marginBottom: 6 }}>
              <div
                style={{
                  fontSize: 9.5,
                  fontFamily: 'var(--font-mono)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  color: 'var(--text-mute)',
                }}
              >
                {t('cardDetail.card')}
              </div>
              <div role="group" aria-label={t('cardDetail.previewSize')} style={{ display: 'flex', gap: 4 }}>
                {[...CARD_SIZE_ORDER, 'xl', 'fit'].map((size) => {
                  const selected = (expandedSize ?? cardSize) === size;
                  return (
                    <button key={size} aria-pressed={selected}
                      onClick={() => {
                        if (size === 'xl' || size === 'fit') setExpandedSize(size);
                        else {
                          setExpandedSize(null);
                          setCardSize(size as keyof typeof CARD_DETAIL_WIDTH);
                        }
                      }}
                      style={{ ...secondaryBtn, padding: '4px 6px', background: selected ? 'var(--accent-soft)' : 'transparent' }}>
                      {size === 'xl'
                        ? t('cardSize.xl')
                        : size === 'fit'
                          ? t('cardSize.fit')
                          : t(CARD_SIZE_LABEL_KEYS[size as keyof typeof CARD_SIZE_LABEL_KEYS])}
                    </button>
                  );
                })}
              </div>
            </div>
            <div
              style={{
                fontFamily: 'var(--font-display)',
                fontSize: 22,
                fontWeight: 600,
                letterSpacing: '-0.01em',
                lineHeight: 1.15,
              }}
            >
              {displayCardName(card)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-dim)', marginTop: 4 }}>{displayTypeLine(card)}</div>
          </div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            <button onClick={() => setFrontRotation((value) => (value + 90) % 360)}
              disabled={!card.image_uri_normal}
              style={secondaryBtn} title={hasBackFace ? t('cardDetail.rotateFrontTitle') : t('cardDetail.rotateCardTitle')}>
              {t(hasBackFace ? 'cardDetail.rotateFront' : 'cardDetail.rotateCard', { degrees: frontRotation })}
            </button>
            {hasBackFace && (
              <button onClick={() => setBackRotation((value) => (value + 90) % 360)}
                style={secondaryBtn} title={t('cardDetail.rotateBackTitle')}>
                {t('cardDetail.rotateBack', { degrees: backRotation })}
              </button>
            )}
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 1,
              background: 'var(--border)',
              border: '1px solid var(--border)',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
            }}
          >
            {[
              { l: t('cardDetail.cost'), v: <ManaSymbols cost={card.mana_cost} size={11} /> },
              { l: t('cardDetail.rarity'), v: rarity || '—' },
              { l: t('cardDetail.edition'), v: <span title={card.set_name}>{card.set_code?.toUpperCase()}</span> },
              {
                l: t('cardDetail.owned'),
                v: (
                  <span
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}
                    title={t('cardDetail.ownedTotal', { count: owned + inDecksQuantity })}
                  >
                    {owned + inDecksQuantity === 0 && '0'}
                    {owned > 0 && <CountTag kind="free" count={owned} title={t('counts.notInAnyDeck')} />}
                    {inDecksQuantity > 0 && <CountTag kind="inDecks" count={inDecksQuantity} />}
                  </span>
                ),
              },
            ].map((s, i) => (
              <div key={i} style={{ background: 'var(--bg-panel)', padding: '7px 10px' }}>
                <div
                  style={{
                    fontSize: 9,
                    fontFamily: 'var(--font-mono)',
                    textTransform: 'uppercase',
                    letterSpacing: '0.08em',
                    color: 'var(--text-mute)',
                  }}
                >
                  {s.l}
                </div>
                <div
                  style={{
                    marginTop: 3,
                    fontSize: 13,
                    color: 'var(--text)',
                    minHeight: 16,
                    display: 'flex',
                    alignItems: 'center',
                  }}
                >
                  {s.v}
                </div>
              </div>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {onAddToDeck && (
              <button onClick={() => onAddToDeck(card)} style={primaryBtn}>
                {t('cardDetail.addToDeck')}
              </button>
            )}
            {onAddToCollection && owned === 0 && (
              <button onClick={() => onAddToCollection(card)} style={secondaryBtn}>
                {t('cardDetail.addToCollection')}
              </button>
            )}
            {owned > 0 && onUpdateCollectionQuantity && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  padding: '4px 8px',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-strong)',
                  background: 'var(--bg-chip)',
                  fontFamily: 'var(--font-mono)',
                  fontSize: 12,
                }}
              >
                <button
                  onClick={() => {
                    const next = owned - 1;
                    if (next <= 0) onRemoveFromCollection?.(card.id);
                    else onUpdateCollectionQuantity(card.id, next);
                  }}
                  style={stepBtn}
                  aria-label={t('cardDetail.decreaseOwned')}
                >
                  −
                </button>
                <span
                  style={{ minWidth: 18, textAlign: 'center', color: 'var(--text)' }}
                  title={inDecksQuantity > 0 ? t('cardDetail.looseCopies') : undefined}
                >
                  ×{owned}
                </span>
                <button
                  onClick={() => onUpdateCollectionQuantity(card.id, owned + 1)}
                  style={stepBtn}
                  aria-label={t('cardDetail.increaseOwned')}
                >
                  +
                </button>
              </div>
            )}
          </div>

          {owned > 0 && onRemoveFromCollection && (
            <button onClick={() => onRemoveFromCollection(card.id)}
              style={{ ...secondaryBtn, color: 'var(--danger)' }}
              title={t(owned === 1 ? 'cardDetail.removeAllTitleOne' : 'cardDetail.removeAllTitleOther', { count: owned })}>
              {t(owned === 1 ? 'cardDetail.removeAllOne' : 'cardDetail.removeAllOther', { count: owned })}
            </button>
          )}

          {otherEditions.length > 0 && (
            <section aria-label={t('cardDetail.otherEditions')} className="other-editions">
              <h3>{t('cardDetail.otherEditions')}</h3>
              <ul>
                {otherEditions.map(row => (
                  <li key={row.set_code}>
                    <span title={row.set_name}>{row.set_code.toUpperCase()}</span>
                    <span title={row.set_name}>{row.set_name}</span>
                    {row.quantity > 0 && <CountTag kind="free" count={row.quantity} />}
                    {row.in_decks > 0 && <CountTag kind="inDecks" count={row.in_decks} />}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <div style={{ flex: 1 }} />

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              fontSize: 10,
              fontFamily: 'var(--font-mono)',
              color: 'var(--text-faint)',
            }}
          >
            <span>{card.artist && t('cardDetail.artBy', { artist: card.artist })}</span>
            <span>{t('cardDetail.escToClose')}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const primaryBtn: React.CSSProperties = {
  padding: '7px 12px',
  background: 'var(--accent-soft)',
  color: 'var(--accent)',
  border: '1px solid var(--accent-line)',
  borderRadius: 'var(--radius-sm)',
  fontFamily: 'var(--font-ui)',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
};

const secondaryBtn: React.CSSProperties = {
  padding: '7px 12px',
  background: 'transparent',
  color: 'var(--text-dim)',
  border: '1px solid var(--border-strong)',
  borderRadius: 'var(--radius-sm)',
  fontFamily: 'var(--font-ui)',
  fontSize: 12,
  fontWeight: 500,
  cursor: 'pointer',
};

const stepBtn: React.CSSProperties = {
  width: 18,
  height: 18,
  borderRadius: 'var(--radius-sm)',
  background: 'transparent',
  border: 'none',
  color: 'var(--text-dim)',
  cursor: 'pointer',
  fontFamily: 'var(--font-mono)',
  fontSize: 12,
  lineHeight: 1,
  padding: 0,
};
