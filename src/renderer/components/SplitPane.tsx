import { useState, useRef, useEffect, type ReactNode, type PointerEvent } from 'react';
import { useI18n } from '../i18n/I18nProvider';

export type PaneLayout = 'left' | 'split' | 'right';

interface Props {
  layout: PaneLayout;
  left: ReactNode;
  right: ReactNode;
  defaultRightWidth?: number;
  minLeft?: number;
  minRight?: number;
  storageKey?: string;
}

const DIVIDER_W = 4;

function loadWidth(key: string | undefined, fallback: number) {
  if (!key) return fallback;
  try {
    const n = Number(localStorage.getItem(key));
    return Number.isFinite(n) && n > 0 ? n : fallback;
  } catch {
    return fallback;
  }
}

export default function SplitPane({
  layout,
  left,
  right,
  defaultRightWidth = 360,
  minLeft = 300,
  minRight = 260,
  storageKey,
}: Props) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ startX: number; startWidth: number } | null>(null);
  const [preferredWidth, setPreferredWidth] = useState(() => loadWidth(storageKey, defaultRightWidth));
  const [containerWidth, setContainerWidth] = useState(Infinity);
  const maxRight = Math.max(minRight, containerWidth - minLeft - DIVIDER_W);
  const rightWidth = Math.max(minRight, Math.min(preferredWidth, maxRight));

  // Resizing the window or sidebar should not overwrite the user's split width.
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, String(preferredWidth));
    } catch {
      // Keep the in-memory preference when storage is unavailable.
    }
  }, [preferredWidth, storageKey]);

  const startDrag = (e: PointerEvent<HTMLDivElement>) => {
    dragRef.current = { startX: e.clientX, startWidth: rightWidth };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const resize = (e: PointerEvent<HTMLDivElement>) => {
    if (!dragRef.current) return;
    const width = dragRef.current.startWidth + dragRef.current.startX - e.clientX;
    setPreferredWidth(Math.max(minRight, Math.min(width, maxRight)));
  };

  return (
    <div className="split-pane" ref={containerRef}>
      {layout !== 'right' && <div className="split-pane-content">{left}</div>}
      {layout === 'split' && (
        <div
          role="separator"
          aria-orientation="vertical"
          aria-valuenow={rightWidth}
          aria-valuemin={minRight}
          aria-valuemax={Number.isFinite(maxRight) ? maxRight : undefined}
          className="split-divider"
          onPointerDown={startDrag}
          onPointerMove={resize}
          onLostPointerCapture={() => { dragRef.current = null; }}
          onDoubleClick={() => setPreferredWidth(defaultRightWidth)}
          title={t('splitPane.dividerTitle')}
          style={{ width: DIVIDER_W }}
        />
      )}
      {layout !== 'left' && (
        <div
          className="split-pane-content"
          style={layout === 'split' ? { flex: 'none', width: rightWidth } : undefined}
        >
          {right}
        </div>
      )}
    </div>
  );
}
