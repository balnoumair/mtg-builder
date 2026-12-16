import { contextBridge, ipcRenderer } from 'electron';
import type {
  AppSettings,
  CardFilters,
  Deck,
  ElectronAPI,
  ImportProgress,
  SheetPushPlan,
  SheetSyncSettings,
  DrivePullResult,
  DrivePushResult,
  DriveSyncSettings,
  BackupPreviewResult,
  DriveBackupApplyPayload,
  SheetPullApplyPayload,
  SheetPullPreviewResult,
} from './shared/types';
import type { AppBackup, BackupApplyMode } from './shared/backup';

const api: ElectronAPI = {
  getDbStatus: () => ipcRenderer.invoke('db:status'),
  syncCards: () => ipcRenderer.invoke('sync:cards'),
  onSyncProgress: (callback: (progress: ImportProgress) => void) => {
    const handler = (_event: Electron.IpcRendererEvent, progress: ImportProgress) => callback(progress);
    ipcRenderer.on('sync:progress', handler);
    return () => { ipcRenderer.removeListener('sync:progress', handler); };
  },
  searchCards: (filters: CardFilters) => ipcRenderer.invoke('cards:search', filters),
  getCard: (id: string, lang?: string) => ipcRenderer.invoke('cards:get', id, lang),
  getSets: () => ipcRenderer.invoke('cards:sets'),
  getAllSets: () => ipcRenderer.invoke('cards:allSets'),
  getAvailableCardLanguages: () => ipcRenderer.invoke('cards:languages'),
  getAppSettings: () => ipcRenderer.invoke('app:getSettings'),
  updateAppSettings: (updates: Partial<AppSettings>) =>
    ipcRenderer.invoke('app:updateSettings', updates),
  getDecks: () => ipcRenderer.invoke('decks:list'),
  getTags: () => ipcRenderer.invoke('tags:list'),
  createTag: (input: { name: string; color?: string }) => ipcRenderer.invoke('tags:create', input),
  updateTag: (id: number, updates: { name?: string; color?: string }) => ipcRenderer.invoke('tags:update', id, updates),
  deleteTag: (id: number) => ipcRenderer.invoke('tags:delete', id),
  setDeckTags: (deckId: number, tagIds: number[]) => ipcRenderer.invoke('decks:setTags', deckId, tagIds),
  exportBackup: () => ipcRenderer.invoke('backup:export'),
  importBackup: () => ipcRenderer.invoke('backup:import'),
  previewBackupImport: (): Promise<BackupPreviewResult> => ipcRenderer.invoke('backup:preview'),
  applyBackupImport: (backup: AppBackup, mode: BackupApplyMode) =>
    ipcRenderer.invoke('backup:apply', backup, mode),
  createDeck: (deck: { name: string; format?: string }) => ipcRenderer.invoke('decks:create', deck),
  updateDeck: (id: number, updates: Partial<Deck>) => ipcRenderer.invoke('decks:update', id, updates),
  deleteDeck: (id: number) => ipcRenderer.invoke('decks:delete', id),
  getDeckCards: (deckId: number, lang?: string) => ipcRenderer.invoke('decks:getCards', deckId, lang),
  addCardToDeck: (deckId: number, cardId: string, board?: string, count?: number) => ipcRenderer.invoke('decks:addCard', deckId, cardId, board, count),
  updateCardQuantity: (deckId: number, cardId: string, board: string, quantity: number) => ipcRenderer.invoke('decks:updateQuantity', deckId, cardId, board, quantity),
  removeCardFromDeck: (deckId: number, cardId: string, board: string) => ipcRenderer.invoke('decks:removeCard', deckId, cardId, board),
  setDeckCardIgnoreLimit: (deckId: number, cardId: string, ignore: boolean) => ipcRenderer.invoke('decks:setCardIgnoreLimit', deckId, cardId, ignore),
  setDeckCardIgnoreColors: (deckId: number, cardId: string, ignore: boolean) => ipcRenderer.invoke('decks:setCardIgnoreColors', deckId, cardId, ignore),
  claimDeckFromCollection: (deckId: number) => ipcRenderer.invoke('decks:claim', deckId),
  confirmDeckChanges: (deckId: number) => ipcRenderer.invoke('decks:confirmChanges', deckId),
  discardDeckChanges: (deckId: number) => ipcRenderer.invoke('decks:discardChanges', deckId),
  getCollection: (filters: CardFilters) => ipcRenderer.invoke('collection:get', filters),
  getCollectionQuantities: (cardIds: string[]) => ipcRenderer.invoke('collection:quantities', cardIds),
  getEditionHoldings: (cardId: string) => ipcRenderer.invoke('collection:editionHoldings', cardId),
  getInDeckQuantities: (cardIds: string[]) => ipcRenderer.invoke('collection:inDeckQuantities', cardIds),
  addToCollection: (cardId: string, quantity?: number) => ipcRenderer.invoke('collection:add', cardId, quantity),
  updateCollectionQuantity: (cardId: string, quantity: number) => ipcRenderer.invoke('collection:update', cardId, quantity),
  removeFromCollection: (cardId: string) => ipcRenderer.invoke('collection:remove', cardId),
  getCollectionStats: () => ipcRenderer.invoke('collection:stats'),
  getWants: (lang?: string) => ipcRenderer.invoke('wants:list', lang),
  getSheetSyncSettings: () => ipcRenderer.invoke('sheet:getSettings'),
  updateSheetSyncSettings: (updates: Partial<SheetSyncSettings>) =>
    ipcRenderer.invoke('sheet:updateSettings', updates),
  pickServiceAccountKey: () => ipcRenderer.invoke('sheet:pickKey'),
  getDriveSyncSettings: (): Promise<DriveSyncSettings> => ipcRenderer.invoke('drive:getSettings'),
  updateDriveSyncSettings: (updates: { backupFileId?: string }): Promise<DriveSyncSettings> =>
    ipcRenderer.invoke('drive:updateSettings', updates),
  pushBackupToDrive: (): Promise<DrivePushResult> => ipcRenderer.invoke('drive:pushBackup'),
  pullBackupFromDrive: (): Promise<DrivePullResult> => ipcRenderer.invoke('drive:pullBackup'),
  previewBackupFromDrive: (): Promise<BackupPreviewResult> => ipcRenderer.invoke('drive:previewPull'),
  applyBackupFromDrive: (payload: DriveBackupApplyPayload): Promise<DrivePullResult> =>
    ipcRenderer.invoke('drive:applyPull', payload),
  pullSheet: () => ipcRenderer.invoke('sheet:pull'),
  previewSheetPull: (): Promise<SheetPullPreviewResult> => ipcRenderer.invoke('sheet:previewPull'),
  applySheetPull: (payload: SheetPullApplyPayload) => ipcRenderer.invoke('sheet:applyPull', payload),
  getExternalDecks: () => ipcRenderer.invoke('sheet:externalDecks'),
  getSheetBlockLabels: () => ipcRenderer.invoke('sheet:blockLabels'),
  getSheetBlockMappings: () => ipcRenderer.invoke('sheet:blockMappings'),
  setSheetBlockCodes: (label: string, setCodes: string[]) =>
    ipcRenderer.invoke('sheet:setBlockCodes', label, setCodes),
  resetSheetBlockCodes: (label: string) => ipcRenderer.invoke('sheet:resetBlockCodes', label),
  planSheetPush: () => ipcRenderer.invoke('sheet:planPush'),
  executeSheetPush: (plan: SheetPushPlan) => ipcRenderer.invoke('sheet:executePush', plan),
  assignSheetBlock: (label: string, setCodes: string[]) =>
    ipcRenderer.invoke('sheet:assignBlock', label, setCodes),
};

contextBridge.exposeInMainWorld('electronAPI', api);
