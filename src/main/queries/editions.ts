import type Database from 'better-sqlite3';
import type { Card } from '../../shared/types';

// Inventory references one stable print per (Oracle card, set). Keep every
// translation in the catalog and choose its text and images only for display.
export const INVENTORY_ORDER = `
  (lang <> 'en'), lang, CAST(collector_number AS INTEGER), collector_number, id
`;

export const INVENTORY_ID = `(
  SELECT p.id FROM cards p
  WHERE p.oracle_id = c.oracle_id AND p.set_code = c.set_code
  ORDER BY ${INVENTORY_ORDER} LIMIT 1
)`;

export function inventoryId(db: Database.Database, cardId: string): string {
  const id = db.prepare(`SELECT ${INVENTORY_ID} FROM cards c WHERE c.id = ?`)
    .pluck().get(cardId) as string | undefined;
  return id ?? cardId;
}

// The catalog has one surviving print per language in each edition.
const TRANSLATION = `(
  SELECT p.id FROM cards p
  WHERE p.oracle_id = c.oracle_id AND p.set_code = c.set_code AND p.lang = @lang
  LIMIT 1
)`;

// Avoid a lookup for rows already in the requested language.
export const CATALOG_LANGUAGE = `(c.lang = @lang OR (
  ${TRANSLATION} IS NULL AND (c.lang = 'en' OR c.id = ${INVENTORY_ID})
))`;

// For a saved card, c is the inventory print. Use that very print when
// the requested translation is unavailable, never a different edition.
export const DISPLAY_ID = `COALESCE(${TRANSLATION}, c.id)`;

export function rowToCard(row: Record<string, unknown>, inventoryId = row.id as string): Card {
  return {
    ...row,
    id: inventoryId,
    colors: JSON.parse((row.colors as string) || '[]'),
    color_identity: JSON.parse((row.color_identity as string) || '[]'),
    keywords: JSON.parse((row.keywords as string) || '[]'),
    legalities: JSON.parse((row.legalities as string) || '{}'),
  } as Card;
}
