import type { DeckSetGroup } from './deckSetGroup';
import type { TagColor } from './tagColors';
import type {
  AppBackup,
  BackupApplyMode,
  BackupPreview,
} from './backup';

export interface Tag {
  id: number;
  /** Stable identity for backup import; assigned on create. */
  uuid: string;
  name: string;
  color: TagColor;
  /** Decks carrying this tag; present on the tag list, omitted on a deck's own tags. */
  deck_count?: number;
}

export interface EditionHolding {
  set_code: string;
  set_name: string;
  quantity: number;
  in_decks: number;
}

export interface Card {
  /** Inventory print ID shared by all translations in this set. */
  id: string;
  oracle_id: string;
  name: string;
  /** Scryfall language code for this print (`en`, `es`, …). */
  lang: string;
  /** Localized printed name when lang is not English. */
  printed_name: string | null;
  printed_type_line: string | null;
  printed_text: string | null;
  mana_cost: string;
  cmc: number;
  type_line: string;
  oracle_text: string;
  colors: string[];
  color_identity: string[];
  keywords: string[];
  power: string | null;
  toughness: string | null;
  rarity: string;
  set_code: string;
  set_name: string;
  collector_number: string;
  layout: string;
  image_uri_small: string | null;
  image_uri_normal: string | null;
  image_uri_large: string | null;
  image_uri_art_crop: string | null;
  face_back_name: string | null;
  face_back_image_uri_normal: string | null;
  legalities: Record<string, string>;
  released_at: string;
  artist: string;
}

export interface Deck {
  id: number;
  /** Stable identity for backup import; assigned on create / migration. */
  uuid: string;
  name: string;
  format: string;
  description: string;
  cover_card_id: string | null;
  owned: boolean;
  created_at: string;
  updated_at: string;
  card_count?: number;
  /** True when an owned deck differs from its last confirmed card quantities. */
  has_unconfirmed_changes?: boolean;
  color_identity?: string[];
  set_group?: DeckSetGroup;
  /** Edition filter the deck's card search starts with, derived from its cards. */
  search_sets?: string[];
  tags?: Tag[];
}

export interface DeckCard {
  id: number;
  deck_id: number;
  card_id: string;
  quantity: number;
  /** Confirmed quantity for owned decks; null for unowned decks and pending additions. */
  owned_quantity: number | null;
  /** When true, the copy limit is not enforced for this card in this deck. */
  ignore_copy_limit: boolean;
  /** When true, this card name doesn't contribute to the deck's color identity. */
  ignore_color_identity: boolean;
  board: 'main' | 'sideboard';
  card?: Card;
}

export interface CardFilters {
  query?: string;
  /** Preferred display language. Fall back within the same set when unavailable. */
  lang?: string;
  colors?: string[];
  colorCategories?: ('multicolor' | 'colorless')[];
  colorMode?: 'include' | 'exact' | 'at_most';
  types?: string[];
  rarity?: string[];
  sets?: string[];
  /** Exact mana values to include; '7+' represents seven or more. */
  manaValues?: (number | '7+')[];
  /** Legacy range fields kept for older saved filter state. */
  cmcMin?: number;
  cmcMax?: number;
  format?: string;
  page?: number;
  pageSize?: number;
  sortBy?: 'name' | 'cmc' | 'rarity' | 'released_at';
}

export interface AppSettings {
  locale: string;
  /** Languages imported on the next Scryfall sync (JSON array of codes). */
  syncLanguages: string[];
  /** Preferred language for card browsers / search. */
  browseLanguage: string;
}

export interface CardSearchResult {
  cards: Card[];
  total: number;
}

export interface CardSet {
  code: string;
  name: string;
  releasedAt: string;
  blockCode: string | null;
  blockName: string | null;
  iconSvgUri?: string | null;
}

export interface CollectionCard {
  card_id: string;
  /** Loose copies, not in any deck; 0 when every copy is in owned decks. */
  quantity: number;
  /** Confirmed copies held in owned decks. */
  in_decks: number;
  /** Null for cards held only in decks. */
  added_at: string | null;
  card: Card;
}

export interface CollectionStats {
  uniqueCards: number;
  /** Loose copies, not in any deck. */
  totalCopies: number;
  /** Confirmed copies held in owned decks. */
  inDeckCopies: number;
}

export interface WantSource {
  deck_id: number;
  deck_name: string;
  /** True when the need is an unconfirmed addition to an owned deck (vs a wishlist deck). */
  pending: boolean;
  need: number;
}

/** A card still to buy: needs and owned copies are matched by name across printings. */
export interface WantItem {
  name: string;
  /** Copies wanted across all wishlist decks and pending additions. */
  needed: number;
  /** Copies of any printing already in the collection. */
  owned: number;
  /** max(needed - owned, 0); items are omitted when 0. */
  to_buy: number;
  /** Representative printing, for image/mana display. */
  card: Card;
  sources: WantSource[];
}

export interface ImportProgress {
  current: number;
  total: number;
  phase: 'downloading' | 'reading' | 'indexing' | 'restoring' | 'done';
}

export interface DbStatus {
  ready: boolean;
  cardCount: number;
}

export interface ExportBackupResult {
  saved: boolean;
  path?: string;
  error?: string;
}

export interface ImportBackupResult {
  /** Decks newly inserted (no matching local uuid). */
  decksImported: number;
  /** Existing local decks replaced by the backup copy (matched by uuid). */
  decksUpdated: number;
  /** Collection cards written from the backup (new or overwritten). */
  collectionCards: number;
  /** Tags newly created; tags matched to an existing local tag are not counted. */
  tagsImported: number;
  /** Cards from the backup that no longer exist in the local database; deck is null for collection entries. */
  missing: Array<{ deck: string | null; card: string; quantity: number }>;
  canceled?: boolean;
  error?: string;
}

export interface BackupPreviewResult {
  preview?: BackupPreview;
  backup?: AppBackup;
  filePath?: string;
  fileId?: string;
  fileName?: string;
  modifiedTime?: string;
  canceled?: boolean;
  error?: string;
}

export interface DriveSyncSettings {
  backupFileId: string;
  lastPushedAt: string;
  lastPulledAt: string;
}

export interface DrivePushResult {
  pushed: boolean;
  fileId?: string;
  fileName?: string;
  modifiedTime?: string;
  error?: string;
}

export interface DrivePullResult extends ImportBackupResult {
  fileId?: string;
  fileName?: string;
  modifiedTime?: string;
}

export interface SheetPullRow {
  player: string;
  block_label: string;
  colors: string;
  name: string;
  row_index: number;
}

export interface SheetPullDeckChange extends SheetPullRow {
  previous?: SheetPullRow;
}

export interface SheetPullPreview {
  added: SheetPullDeckChange[];
  updated: SheetPullDeckChange[];
  removed: SheetPullDeckChange[];
  /** Block-label changes the apply would make to the mapping list. */
  labels: {
    added: string[];
    removed: string[];
    unmapped: string[];
  };
  rows: SheetPullRow[];
  ediciones: string[][];
  /** Every label MAZOS uses, so labels EDICIONES doesn't list still get a mapping row. */
  mazosLabels: string[];
  players: string[];
  blockLabels: number;
}

export interface SheetPullPreviewResult {
  preview?: SheetPullPreview;
  error?: string;
}

export interface DriveBackupApplyPayload {
  backup: AppBackup;
  mode: BackupApplyMode;
  fileId: string;
  fileName?: string;
  modifiedTime?: string;
}

export interface SheetPullApplyPayload {
  rows: SheetPullRow[];
  ediciones: string[][];
  mazosLabels: string[];
}

/** A deck belonging to another player, mirrored from the playgroup sheet. */
export interface ExternalDeck {
  id: number;
  player: string;
  /** The sheet's own Spanish wording, kept for reference and pushes. */
  block_label: string;
  /** The same block resolved to the English set/block name the app uses. */
  set_label: string;
  /** WUBRG letters; the sheet stores these as emoji. */
  colors: string[];
  name: string;
  block_position: number;
  /** Newest release date covered by this block, used for Decks-view ordering. */
  set_sort_key: string;
  synced_at: string;
}

export interface SheetSyncSettings {
  playerName: string;
  spreadsheetId: string;
  serviceAccountKeyPath: string;
  lastPulledAt: string;
  lastPushedAt: string;
}

/** One row of the sheet's block vocabulary and the sets it maps to. */
export interface SheetBlockMapping {
  label: string;
  position: number;
  setCodes: string[];
  /** True when the user edited it; edits survive pulls. */
  manual: boolean;
  /** Whether a seeded default exists to reset back to. */
  hasDefault: boolean;
  /**
   * Where the last pull found the label: the EDICIONES tab, only in MAZOS
   * rows, or nowhere (kept so the mapping survives if it returns).
   */
  sheetStatus: 'ediciones' | 'mazos' | 'removed';
}

export interface SheetPullResult {
  imported: number;
  players: string[];
  blockLabels: number;
  error?: string;
}

/** One planned row write: `before` is what the preview saw, `row` what it becomes. */
export interface SheetPushRowChange {
  sheetRow: number;
  before: string[];
  row: string[];
}

export interface SheetPushPlan {
  playerName: string;
  spreadsheetId: string;
  updates: SheetPushRowChange[];
  appends: SheetPushRowChange[];
  clears: SheetPushRowChange[];
  /** Rows already matching a local deck, as ready-made clear operations. */
  matched: SheetPushRowChange[];
  /** Fully blank rows above the last used row, ascending; new decks fill these first. */
  blankRows: number[];
  /** First row past the last used one; new decks go here once no gap is left. */
  endRow: number;
  /** Owned decks whose sets match no sheet label; need a manual assignment. */
  unmapped: Array<{ deckId: number; deckName: string; setCodes: string[] }>;
  duplicates: string[];
  warnings: string[];
  error?: string;
}

export interface ElectronAPI {
  getDbStatus(): Promise<DbStatus>;
  syncCards(): Promise<void>;
  onSyncProgress(callback: (progress: ImportProgress) => void): () => void;
  searchCards(filters: CardFilters): Promise<CardSearchResult>;
  getCard(id: string, lang?: string): Promise<Card | null>;
  getSets(): Promise<CardSet[]>;
  /** Every set in the catalog, including ones with no cards imported. */
  getAllSets(): Promise<CardSet[]>;
  getAvailableCardLanguages(): Promise<string[]>;
  getAppSettings(): Promise<AppSettings>;
  updateAppSettings(updates: Partial<AppSettings>): Promise<AppSettings>;
  getDecks(): Promise<Deck[]>;
  getTags(): Promise<Tag[]>;
  createTag(input: { name: string; color?: string }): Promise<Tag>;
  updateTag(id: number, updates: { name?: string; color?: string }): Promise<Tag>;
  deleteTag(id: number): Promise<void>;
  setDeckTags(deckId: number, tagIds: number[]): Promise<void>;
  exportBackup(): Promise<ExportBackupResult>;
  importBackup(): Promise<ImportBackupResult>;
  previewBackupImport(): Promise<BackupPreviewResult>;
  applyBackupImport(backup: AppBackup, mode: BackupApplyMode): Promise<ImportBackupResult>;
  createDeck(deck: { name: string; format?: string }): Promise<Deck>;
  updateDeck(id: number, updates: Partial<Deck>): Promise<Deck>;
  deleteDeck(id: number): Promise<void>;
  getDeckCards(deckId: number, lang?: string): Promise<DeckCard[]>;
  addCardToDeck(deckId: number, cardId: string, board?: string, count?: number): Promise<void>;
  updateCardQuantity(deckId: number, cardId: string, board: string, quantity: number): Promise<void>;
  removeCardFromDeck(deckId: number, cardId: string, board: string): Promise<void>;
  setDeckCardIgnoreLimit(deckId: number, cardId: string, ignore: boolean): Promise<void>;
  setDeckCardIgnoreColors(deckId: number, cardId: string, ignore: boolean): Promise<void>;
  claimDeckFromCollection(deckId: number): Promise<void>;
  confirmDeckChanges(deckId: number): Promise<void>;
  discardDeckChanges(deckId: number): Promise<void>;
  getCollection(filters: CardFilters): Promise<{ cards: CollectionCard[]; total: number }>;
  getCollectionQuantities(cardIds: string[]): Promise<Record<string, number>>;
  /** Copies held in owned decks (basic lands excluded). */
  getEditionHoldings(cardId: string): Promise<EditionHolding[]>;
  getInDeckQuantities(cardIds: string[]): Promise<Record<string, number>>;
  addToCollection(cardId: string, quantity?: number): Promise<void>;
  updateCollectionQuantity(cardId: string, quantity: number): Promise<void>;
  removeFromCollection(cardId: string): Promise<void>;
  getCollectionStats(): Promise<CollectionStats>;
  getWants(lang?: string): Promise<WantItem[]>;
  getSheetSyncSettings(): Promise<SheetSyncSettings>;
  updateSheetSyncSettings(updates: Partial<SheetSyncSettings>): Promise<SheetSyncSettings>;
  pickServiceAccountKey(): Promise<SheetSyncSettings>;
  getDriveSyncSettings(): Promise<DriveSyncSettings>;
  updateDriveSyncSettings(updates: { backupFileId?: string }): Promise<DriveSyncSettings>;
  pushBackupToDrive(): Promise<DrivePushResult>;
  pullBackupFromDrive(): Promise<DrivePullResult>;
  previewBackupFromDrive(): Promise<BackupPreviewResult>;
  applyBackupFromDrive(payload: DriveBackupApplyPayload): Promise<DrivePullResult>;
  pullSheet(): Promise<SheetPullResult>;
  previewSheetPull(): Promise<SheetPullPreviewResult>;
  applySheetPull(payload: SheetPullApplyPayload): Promise<SheetPullResult>;
  getExternalDecks(): Promise<ExternalDeck[]>;
  getSheetBlockLabels(): Promise<string[]>;
  getSheetBlockMappings(): Promise<SheetBlockMapping[]>;
  setSheetBlockCodes(label: string, setCodes: string[]): Promise<void>;
  resetSheetBlockCodes(label: string): Promise<void>;
  planSheetPush(): Promise<SheetPushPlan>;
  executeSheetPush(plan: SheetPushPlan): Promise<{ written: number; error?: string }>;
  assignSheetBlock(label: string, setCodes: string[]): Promise<void>;
}

declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}
