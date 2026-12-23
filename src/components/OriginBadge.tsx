import { AlertTriangle, CheckCircle2, HelpCircle } from 'lucide-react';
import { OriginStatus } from '../types/slang';
import { useI18n } from '../i18n/i18nContext';

interface OriginStatusLabelProps {
  status: OriginStatus;
  compact?: boolean;
}

export function OriginStatusLabel({ status, compact = false }: OriginStatusLabelProps) {
  const { t } = useI18n();

  if (status === 'verified') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400 whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? t.card.verified : t.card.verifiedOrigin}</span>
      </span>
    );
  }
  if (status === 'disputed') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-700 dark:text-amber-400 whitespace-nowrap shrink-0">
        <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>{compact ? t.card.disputed : t.card.disputedOrigin}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap shrink-0">
      <HelpCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{compact ? t.card.uncertain : t.card.uncertainOrigin}</span>
    </span>
  );
}
