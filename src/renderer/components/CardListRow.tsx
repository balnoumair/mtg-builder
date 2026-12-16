import { useState, type ReactNode } from 'react';
import { displayCardName, displayTypeLine } from '../../shared/cardDisplay';
import type { Card } from '../../shared/types';
import { previewOnModifiedClick } from '../lib/cardClick';
import Icon from './Icon';
import ManaSymbols from './ManaSymbols';

interface Props {
  card?: Card;
  selected?: boolean;
  removed?: boolean;
  onCardClick: (card: Card) => void;
  onViewCard?: (card: Card) => void;
  nameSuffix?: ReactNode;
  counts: ReactNode;
  showType?: boolean;
  children: ReactNode;
}

export default function CardListRow({
  card, selected, removed, onCardClick, onViewCard, nameSuffix, counts, showType, children,
}: Props) {
  const type = card ? displayTypeLine(card) : undefined;
  const name = card ? displayCardName(card) : '—';
  return (
    <div
      className="group card-list-row"
      data-selected={selected}
      data-removed={removed}
      onClickCapture={(e) => previewOnModifiedClick(e, card && onViewCard ? () => onViewCard(card) : undefined)}
      onClick={() => card && onCardClick(card)}
    >
      <CardThumbnail card={card} />
      <div className="card-list-info">
        <span className="card-list-name">
          <span title={name}>{name}</span>
          {nameSuffix}
        </span>
        {counts}
      </div>
      {showType && <span className="card-list-type" title={type}>{type}</span>}
      <span className="card-list-cost"><ManaSymbols cost={card?.mana_cost || ''} size={11} /></span>
      {children}
    </div>
  );
}

/** The adjacent row already gives the card's name. Keep its slot even without art. */
function CardThumbnail({ card }: { card?: Card }) {
  const [failed, setFailed] = useState<string[]>([]);
  const src = [card?.image_uri_small, card?.image_uri_normal, card?.image_uri_art_crop]
    .find((url) => url && !failed.includes(url));

  return (
    <span className="card-thumbnail" aria-hidden="true">
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          draggable={false}
          onError={() => setFailed((urls) => [...urls, src])}
        />
      ) : <Icon icon="stack" />}
    </span>
  );
}
