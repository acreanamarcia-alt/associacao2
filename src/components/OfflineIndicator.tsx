import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#9A3412]/30 bg-[#9A3412] px-3.5 py-2 text-xs font-semibold text-white shadow-lg dark:border-[#E5C158]/40"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>Modo offline — exibindo dados armazenados localmente</span>
    </div>
  );
}
