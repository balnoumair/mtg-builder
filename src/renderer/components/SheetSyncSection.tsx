import { useEffect, useState } from 'react';
import type { SheetPullPreview, SheetPushPlan, SheetSyncSettings } from '../../shared/types';
import SheetMappings from './SheetMappings';
import SheetPushPreview from './SheetPushPreview';
import SheetPullPreviewView from './SheetPullPreview';
import { useI18n } from '../i18n/I18nProvider';

interface Props {
  onPulled?: () => void;
}

/**
 * Playgroup sheet sync, as a section of the import/export screen: identity,
 * pull, push (with the plan rendered inline rather than in a modal), and the
 * block/set mapping editor.
 */
export default function SheetSyncSection({ onPulled }: Props) {
  const { t } = useI18n();
  const [settings, setSettings] = useState<SheetSyncSettings | null>(null);
  const [playerDraft, setPlayerDraft] = useState('');
  const [sheetDraft, setSheetDraft] = useState('');
  const [busy, setBusy] = useState<'pull' | 'apply' | 'plan' | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [plan, setPlan] = useState<SheetPushPlan | null>(null);
  const [pullPreview, setPullPreview] = useState<SheetPullPreview | null>(null);
  const [showMappings, setShowMappings] = useState(false);
  // Bumped after each applied pull so an open mapping list reloads the labels.
  const [mappingsVersion, setMappingsVersion] = useState(0);

  useEffect(() => {
    window.electronAPI.getSheetSyncSettings().then((s) => {
      setSettings(s);
      setPlayerDraft(s.playerName);
      setSheetDraft(s.spreadsheetId);
    });
  }, []);

  const commitSpreadsheet = async () => {
    const value = sheetDraft.trim();
    if (!settings || value === settings.spreadsheetId) return;
    const next = await window.electronAPI.updateSheetSyncSettings({ spreadsheetId: value });
    setSettings(next);
    setSheetDraft(next.spreadsheetId);
    setPlan(null);
    if (value && !next.spreadsheetId) {
      setError(t('sheetSync.invalidSheet'));
    }
  };

  const commitPlayerName = async () => {
    const name = playerDraft.trim();
    if (!settings || name === settings.playerName) return;
    setSettings(await window.electronAPI.updateSheetSyncSettings({ playerName: name }));
    setPlan(null);
  };

  const handlePull = async () => {
    setBusy('pull');
    setStatus(null);
    setError(null);
    const result = await window.electronAPI.previewSheetPull();
    if (result.error) {
      setError(result.error);
    } else if (result.preview) {
      setPullPreview(result.preview);
    } else {
      setError(t('sheetSync.pullPreviewFailed'));
    }
    setBusy(null);
  };

  const applyPull = async () => {
    if (!pullPreview) return;
    setBusy('apply');
    setStatus(null);
    setError(null);
    const result = await window.electronAPI.applySheetPull({
      rows: pullPreview.rows,
      ediciones: pullPreview.ediciones,
      mazosLabels: pullPreview.mazosLabels,
    });
    if (result.error) {
      setError(result.error);
    } else {
      setStatus(
        t(result.imported === 1 ? 'sheetSync.pulledOne' : 'sheetSync.pulledOther', {
          count: result.imported,
          players: result.players.join(', ') || t('sheetSync.nobody'),
        }),
      );
      setSettings(await window.electronAPI.getSheetSyncSettings());
      setPullPreview(null);
      setMappingsVersion((v) => v + 1);
      onPulled?.();
    }
    setBusy(null);
  };

  const handlePlanPush = async () => {
    setBusy('plan');
    setStatus(null);
    setError(null);
    const result = await window.electronAPI.planSheetPush();
    if (result.error) setError(result.error);
    else setPlan(result);
    setBusy(null);
  };

  const handlePickKey = async () => {
    setError(null);
    try {
      setSettings(await window.electronAPI.pickServiceAccountKey());
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  if (!settings) return null;

  const hasKey = !!settings.serviceAccountKeyPath;
  const hasSheet = !!settings.spreadsheetId;

  return (
    <div className="settings-section">
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 4 }}>
        <h2>{t('sheetSync.title')}</h2>
        <span style={{ fontFamily: 'var(--font-mono)', fontSize: 10, color: 'var(--text-mute)' }}>
          {settings.lastPulledAt
            ? t('sheetSync.lastPulled', { date: new Date(settings.lastPulledAt).toLocaleString() })
            : t('sheetSync.neverPulled')}
        </span>
      </div>
      <p className="settings-hint">
        {t('sheetSync.intro')}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        <Card title={t('sheetSync.spreadsheetCard')}>
          <input
            value={sheetDraft}
            onChange={(e) => setSheetDraft(e.target.value)}
            onBlur={() => void commitSpreadsheet()}
            placeholder={t('sheetSync.spreadsheetPlaceholder')}
            spellCheck={false}
            className="settings-id"
            aria-invalid={!hasSheet}
          />
          <p className="settings-hint">
            {hasSheet
              ? t('sheetSync.spreadsheetHint')
              : t('sheetSync.spreadsheetRequired')}
          </p>
        </Card>

        <Card title={t('sheetSync.identityCard')}>
          <label
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 12,
              color: 'var(--text-dim)',
            }}
          >
            <span style={{ flexShrink: 0 }}>{t('sheetSync.playerLabel')}</span>
            <input
              value={playerDraft}
              onChange={(e) => setPlayerDraft(e.target.value)}
              onBlur={() => void commitPlayerName()}
              placeholder="Bryan"
              style={{ flex: 1, minWidth: 0 }}
            />
          </label>
          <p className="settings-hint">
            {t('sheetSync.playerHint')}
          </p>
        </Card>

        <Card title={t('sheetSync.pullCard')}>
          <button
            onClick={() => void handlePull()}
            disabled={busy !== null || !hasSheet || !hasKey}
            className="action primary"
          >
            {busy === 'pull' ? t('sheetSync.pulling') : t('sheetSync.pullNow')}
          </button>
          <p className="settings-hint">
            {!hasSheet
              ? t('sheetSync.pullNeedsSheet')
                : !hasKey
                  ? t('sheetSync.pullNeedsKey')
                : t('sheetSync.pullHint')}
          </p>
        </Card>

        {pullPreview && (
          <SheetPullPreviewView
            preview={pullPreview}
            busy={busy === 'apply'}
            onCancel={() => setPullPreview(null)}
            onConfirm={() => void applyPull()}
          />
        )}

        <Card title={t('sheetSync.pushCard')}>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              onClick={() => void handlePlanPush()}
              disabled={busy !== null || !hasSheet || !hasKey}
              className="action primary"
            >
              {busy === 'plan'
                ? t('sheetSync.preparing')
                : plan
                  ? t('sheetSync.rebuildPlan')
                  : t('sheetSync.preparePush')}
            </button>
            <button onClick={() => void handlePickKey()} className="action">
              {hasKey ? t('sheetSync.changeKey') : t('sheetSync.setKey')}
            </button>
          </div>
          <p className="settings-hint settings-path">
            {hasKey
              ? t('sheetSync.keyConfigured')
              : t('sheetSync.keyNeeded')}
          </p>
        </Card>

        {plan && (
          <SheetPushPreview
            plan={plan}
            variant="inline"
            onClose={() => setPlan(null)}
            onDone={(message) => {
              setPlan(null);
              setStatus(message);
            }}
          />
        )}

        <Card
          title={t('sheetSync.mappingsCard')}
          action={
            <button onClick={() => setShowMappings((v) => !v)} className="action">
              {showMappings ? t('sheetSync.hide') : t('sheetSync.show')}
            </button>
          }
        >
          {showMappings ? (
            <div style={{ marginTop: 8 }}>
              <SheetMappings key={mappingsVersion} />
            </div>
          ) : (
            <p className="settings-hint">
              {t('sheetSync.mappingsHint')}
            </p>
          )}
        </Card>

        {(status || error) && (
          <p
            onClick={() => {
              setStatus(null);
              setError(null);
            }}
            title={t('settings.dismiss')}
            style={{
              margin: 0,
              fontFamily: 'var(--font-mono)',
              fontSize: 10,
              color: error ? 'var(--danger)' : 'var(--text-dim)',
              cursor: 'pointer',
              overflowWrap: 'anywhere',
            }}
          >
            {error ?? status}
          </p>
        )}
      </div>
    </div>
  );
}

function Card({
  title,
  action,
  children,
}: {
  title: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="settings-card">
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          marginBottom: 8,
        }}
      >
        <h3>{title}</h3>
        {action}
      </div>
      {children}
    </section>
  );
}
