import type Database from 'better-sqlite3';
import { INVENTORY_ID } from './queries/editions';

// Collapse variant arts within a set only: keep one plain (lowest-numbered)
// print per (set_code, oracle_id, lang). Reprints in other sets and other
// languages stay — decks group by set/block and must keep the print from the
// set they belong to.
//
// Inventory references share one print across languages in that set. Keep
// this remapping separate from deletion: translations must remain available.
//
// Runs after every Scryfall import and once per startup (idempotent: once
// collapsed the remap table is empty and nothing happens). Returns the number
// of deleted prints.
export function dedupeCardPrints(db: Database.Database): number {
  const dedupe = db.transaction((): number => {
    // A single window pass, not a self-join: the join's plan depends on which
    // index the planner guesses is selective, and a bad guess is quadratic.
    db.exec(`
      CREATE TEMP TABLE variant_ids AS
      SELECT id FROM (
        SELECT id, FIRST_VALUE(id) OVER (
          PARTITION BY set_code, oracle_id, lang
          ORDER BY CAST(collector_number AS INTEGER) ASC,
                   collector_number ASC,
                   id ASC
        ) AS keep_id
        FROM cards
      )
      WHERE id <> keep_id
    `);
    // Only resolve ids that are actually in use, including pre-existing saves
    // with separate language rows. The target is always a surviving print.
    db.exec(`
      CREATE TEMP TABLE print_remap AS
      SELECT c.id AS old_id, ${INVENTORY_ID} AS new_id
      FROM cards c WHERE c.id IN (
        SELECT card_id FROM deck_cards UNION SELECT card_id FROM collection
        UNION SELECT cover_card_id FROM decks WHERE cover_card_id IS NOT NULL
      );
      DELETE FROM print_remap WHERE old_id = new_id;
      CREATE INDEX temp.idx_print_remap_old ON print_remap(old_id);
    `);

    // Deck entries move onto the surviving print; rows landing on the same
    // (deck, card, board) key merge quantities.
    db.exec(`
      INSERT INTO deck_cards (deck_id, card_id, quantity, owned_quantity, ignore_copy_limit, ignore_color_identity, board)
      SELECT dc.deck_id, r.new_id, dc.quantity, dc.owned_quantity, dc.ignore_copy_limit, dc.ignore_color_identity, dc.board
      FROM deck_cards dc JOIN print_remap r ON r.old_id = dc.card_id
      WHERE true
      ON CONFLICT(deck_id, card_id, board) DO UPDATE SET
        quantity = quantity + excluded.quantity,
        owned_quantity = CASE
          WHEN owned_quantity IS NULL AND excluded.owned_quantity IS NULL THEN NULL
          ELSE COALESCE(owned_quantity, 0) + COALESCE(excluded.owned_quantity, 0)
        END,
        ignore_copy_limit = MAX(ignore_copy_limit, excluded.ignore_copy_limit),
        ignore_color_identity = MAX(ignore_color_identity, excluded.ignore_color_identity)
    `);
    db.exec('DELETE FROM deck_cards WHERE card_id IN (SELECT old_id FROM print_remap)');

    db.exec(`
      INSERT INTO collection (card_id, quantity, added_at)
      SELECT r.new_id, col.quantity, col.added_at
      FROM collection col JOIN print_remap r ON r.old_id = col.card_id
      WHERE true
      ON CONFLICT(card_id) DO UPDATE SET
        quantity = quantity + excluded.quantity,
        added_at = MIN(added_at, excluded.added_at)
    `);
    db.exec('DELETE FROM collection WHERE card_id IN (SELECT old_id FROM print_remap)');

    db.exec(`
      UPDATE decks SET cover_card_id = (SELECT new_id FROM print_remap WHERE old_id = cover_card_id)
      WHERE cover_card_id IN (SELECT old_id FROM print_remap)
    `);

    const deleted = db
      .prepare('DELETE FROM cards WHERE id IN (SELECT id FROM variant_ids)')
      .run().changes;
    db.exec('DROP TABLE print_remap; DROP TABLE variant_ids');
    return deleted;
  });
  return dedupe();
}
