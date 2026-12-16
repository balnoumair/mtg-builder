interface Props {
  label: string;
  compact?: boolean;
}

export default function DeckSetGroupLabel({ label, compact = false }: Props) {
  return (
    <div
      style={{
        padding: compact ? '6px 8px 2px 12px' : '0 0 6px',
        marginTop: compact ? 2 : 0,
      }}
    >
      <span
        style={{
          fontSize: compact ? 11 : 12,
          fontWeight: 500,
          color: 'var(--text-mute)',
          userSelect: 'none',
        }}
      >
        {label}
      </span>
    </div>
  );
}
