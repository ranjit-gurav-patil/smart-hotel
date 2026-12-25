import { useEffect, useState } from 'react';
import { WifiOff, Wifi, Download, X, Smartphone, Share2, MoreVertical } from 'lucide-react';
import { usePwa } from '../context/PwaContext';
import { Modal } from './SharedUI';

export function NetworkBanner() {
  const [online, setOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [justReconnected, setJustReconnected] = useState(false);
  const [dismissed, setDismissed] = useState(() => sessionStorage.getItem('Mejwani_pwa_dismissed') === '1');
  const { canNativeInstall, isInstalled, promptInstall, showGuideModal, setShowGuideModal } = usePwa();

  useEffect(() => {
    const onOffline = () => setOnline(false);
    const onOnline = () => {
      setOnline(true);
      setJustReconnected(true);
      setTimeout(() => setJustReconnected(false), 3500);
    };
    window.addEventListener('offline', onOffline);
    window.addEventListener('online', onOnline);
    return () => {
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('online', onOnline);
    };
  }, []);

  return (
    <>
      {!online && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full bg-red-600 px-5 py-2.5 text-xs font-semibold text-white shadow-elevated no-print">
          <WifiOff className="h-4 w-4" />
          You are offline — showing cached data. Changes sync when reconnected.
        </div>
      )}
      {online && justReconnected && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-full bg-sage-700 px-5 py-2.5 text-xs font-semibold text-white shadow-elevated no-print">
          <Wifi className="h-4 w-4" />
          Back online — live updates resumed!
        </div>
      )}

      {!isInstalled && !dismissed && (
        <div className="fixed bottom-4 right-4 z-40 hidden md:flex items-center gap-3 rounded-2xl border border-white/15 bg-charcoal-950/95 px-4 py-3 text-cream-50 shadow-3d-dark backdrop-blur-xl no-print">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-saffron-500 to-orange-600 shadow-lg">
            <Download className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="font-display text-xs font-bold">Install Mejwani PWA</p>
            <p className="text-[10px] text-cream-200/75">
              {canNativeInstall ? '1-tap offline-ready app install' : 'Add to home screen for tablet mode'}
            </p>
          </div>
          <button onClick={promptInstall} className="rounded-xl bg-saffron-600 px-3.5 py-1.5 text-xs font-bold hover:bg-saffron-500 transition">
            Install
          </button>
          <button
            aria-label="Dismiss install banner"
            onClick={() => {
              sessionStorage.setItem('Mejwani_pwa_dismissed', '1');
              setDismissed(true);
            }}
            className="text-cream-200/50 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <Modal open={showGuideModal} onClose={() => setShowGuideModal(false)} title="Install Mejwani App (PWA)" subtitle="Use Mejwani full-screen like a native mobile & tablet app">
        <div className="space-y-4 text-sm text-charcoal-800">
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 space-y-2">
            <p className="flex items-center gap-2 font-display font-bold text-charcoal-900">
              <Smartphone className="h-4 w-4 text-saffron-600" /> Android / Chrome / Edge
            </p>
            <p className="text-xs leading-relaxed">
              Tap the browser menu <MoreVertical className="inline h-3.5 w-3.5" /> in the top-right corner and select <strong>“Install app”</strong> or <strong>“Add to Home screen”</strong>.
            </p>
          </div>
          <div className="rounded-2xl border border-cream-300 bg-cream-50 p-4 space-y-2">
            <p className="flex items-center gap-2 font-display font-bold text-charcoal-900">
              <Share2 className="h-4 w-4 text-saffron-600" /> iPhone / iPad (Safari)
            </p>
            <p className="text-xs leading-relaxed">
              Tap the <strong>Share</strong> icon at the bottom of Safari, scroll down, and tap <strong>“Add to Home Screen”</strong>.
            </p>
          </div>
          <p className="text-[11px] text-charcoal-700/70">
            Note: In local dev over HTTP some browsers hide the automatic install button until served over HTTPS (like on Render). The app manifest and service worker are already active!
          </p>
          <button onClick={() => setShowGuideModal(false)} className="btn-primary w-full">Got It</button>
        </div>
      </Modal>
    </>
  );
}
