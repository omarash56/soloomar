import React, { useState } from 'react';
import { Download, Smartphone, WifiOff, X } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { Language } from '../types/system';

interface PWAInstallButtonProps {
  lang: Language;
  compact?: boolean;
  alwaysShowGuide?: boolean;
}

export function PWAInstallButton({
  lang,
  compact = false,
  alwaysShowGuide = false,
}: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const labels =
    lang === 'ar'
      ? {
          installBtn: 'تثبيت كتطبيق',
          iosBtn: 'تثبيت على iPhone / iPad',
          manualBtn: 'طريقة التثبيت كتطبيق',
          guideTitle: 'تثبيت النظام على جهازك',
          iosStep1: '1. اضغط على زر المشاركة (Share) في شريط متصفح Safari بالأسفل.',
          iosStep2: '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
          desktopStep:
            'افتح قائمة المتصفح أو اضغط على أيقونة التثبيت بجانب شريط العنوان لاختيار «تثبيت التطبيق» (Install App). جميع بياناتك ستبقى محفوظة محليًا على جهازك.',
          close: 'إغلاق',
        }
      : {
          installBtn: 'Install App',
          iosBtn: 'Install on iOS',
          manualBtn: 'Install Guide',
          guideTitle: 'Install THE SYSTEM on Your Device',
          iosStep1: '1. Tap the Share button in Safari toolbar.',
          iosStep2: '2. Scroll down and tap "Add to Home Screen".',
          desktopStep:
            'Open your browser menu or click the Install icon in the address bar and choose "Install App". All your data stays stored locally on your device.',
          close: 'Close',
        };

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => {
          void install();
        }}
        className={`inline-flex items-center justify-center gap-2 rounded-xs bg-[#062147]/85 hover:bg-[#0A3268] border border-[#5CE1FF]/60 text-xs font-bold text-[#E8FAFF] transition-colors whitespace-nowrap cursor-pointer ${
          compact ? 'w-full py-2 px-3' : 'px-4 py-2.5'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[#5CE1FF] shrink-0" />
        <span>{labels.installBtn}</span>
      </button>
    );
  }

  if (isIOS || alwaysShowGuide) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowGuide(true)}
          className={`inline-flex items-center justify-center gap-2 rounded-xs bg-[#030D20]/75 hover:bg-[#071D3F]/90 border border-[#9BE7FF]/35 text-xs font-semibold text-[#D6F2FF] hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
            compact ? 'w-full py-2 px-3' : 'px-4 py-2.5'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#5CE1FF] shrink-0" />
          <span>{isIOS ? labels.iosBtn : labels.manualBtn}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#01050E]/80 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm sys-panel rounded-md p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-base font-extrabold text-[#F4FBFF] sys-text-glow-soft">
                  {labels.guideTitle}
                </h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={labels.close}
                  className="p-1.5 rounded-xs text-[#8AB3D8] hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {isIOS ? (
                <div className="space-y-2 text-sm text-[#C6E8FF] leading-relaxed">
                  <p>{labels.iosStep1}</p>
                  <p>{labels.iosStep2}</p>
                </div>
              ) : (
                <p className="text-sm text-[#C6E8FF] leading-relaxed">{labels.desktopStep}</p>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2.5 rounded-xs sys-btn-primary text-xs font-extrabold cursor-pointer"
              >
                {labels.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}

export function OfflineIndicator({ lang }: { lang: Language }) {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-xs bg-[#26190E]/95 border border-[#FBBF24]/60 px-3.5 py-2 text-xs font-semibold text-[#FDE68A] shadow-lg">
      <WifiOff className="w-3.5 h-3.5 text-[#FBBF24] shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — بياناتك محفوظة وتعمل على جهازك'
          : 'Offline Mode — Your local data remains fully accessible'}
      </span>
    </div>
  );
}
