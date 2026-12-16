import Icon, { type IconName } from './Icon';
import { useI18n } from '../i18n/I18nProvider';

interface Props<T extends string> {
  value: T;
  onChange: (next: T) => void;
  label?: string;
  options?: { value: T; label: string; icon?: IconName }[];
}

export default function ViewToggle<T extends string = 'grid' | 'list'>({
  value,
  onChange,
  label,
  options,
}: Props<T>) {
  const { t } = useI18n();
  const opts: NonNullable<Props<T>['options']> = options ?? [
    { value: 'grid' as T, label: t('viewToggle.grid'), icon: 'grid' },
    { value: 'list' as T, label: t('viewToggle.list'), icon: 'list' },
  ];

  return (
    <div
      role={label ? 'group' : undefined}
      aria-label={label}
      className={options ? 'view-toggle' : 'view-toggle view-icons'}
    >
      {opts.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          aria-label={o.label}
          title={options ? undefined : o.label}
        >
          {o.icon && <Icon icon={o.icon} />}
          {options && o.label}
        </button>
      ))}
    </div>
  );
}
