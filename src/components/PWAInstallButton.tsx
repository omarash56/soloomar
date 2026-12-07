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
        className={`inline-flex items-center justify-center gap-2 rounded-lg bg-[#38BDF8]/15 hover:bg-[#38BDF8]/25 border border-[#38BDF8]/35 text-xs font-semibold text-[#E0F2FE] transition-colors whitespace-nowrap cursor-pointer ${
          compact ? 'w-full py-2 px-3' : 'px-3.5 py-2'
        }`}
      >
        <Download className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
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
          className={`inline-flex items-center justify-center gap-2 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs font-medium text-[#CBD5E1] hover:text-white transition-colors whitespace-nowrap cursor-pointer ${
            compact ? 'w-full py-2 px-3' : 'px-3.5 py-2'
          }`}
        >
          <Smartphone className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          <span>{isIOS ? labels.iosBtn : labels.manualBtn}</span>
        </button>

        {showGuide && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-sm sys-panel rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">{labels.guideTitle}</h3>
                <button
                  type="button"
                  onClick={() => setShowGuide(false)}
                  aria-label={labels.close}
                  className="p-1.5 rounded-md text-[#94A3B8] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              {isIOS ? (
                <div className="space-y-2 text-sm text-[#CBD5E1] leading-relaxed">
                  <p>{labels.iosStep1}</p>
                  <p>{labels.iosStep2}</p>
                </div>
              ) : (
                <p className="text-sm text-[#CBD5E1] leading-relaxed">{labels.desktopStep}</p>
              )}
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full py-2 rounded-lg sys-btn-primary text-xs font-semibold cursor-pointer"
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
    <div className="fixed bottom-4 start-4 z-50 flex items-center gap-2 rounded-lg bg-[#1C160C]/95 border border-[#F59E0B]/45 px-3.5 py-2 text-xs font-medium text-[#FDE68A] shadow-lg backdrop-blur-md">
      <WifiOff className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — بياناتك محفوظة وتعمل على جهازك'
          : 'Offline Mode — Your local data remains fully accessible'}
      </span>
    </div>
  );
}
