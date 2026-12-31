import { Download, Share, Smartphone, X } from 'lucide-react';
import { useEffect } from 'react';

interface InstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onClose: () => void;
}

export function InstallGuideModal({ open, isIOS, isInstalled, onClose }: InstallGuideModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Install Sweet Crumbs app"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#4A1F24] text-[#FAF9F6]">
              <Smartphone className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                {isInstalled ? 'App Already Installed' : 'Install Bakery App'}
              </h2>
              <p className="text-xs text-[#57534E]">SWEET CRUMBS BY SADHANA</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close install instructions"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isInstalled ? (
          <p className="mt-4 text-sm leading-relaxed text-[#57534E]">
            SWEET CRUMBS BY SADHANA is already installed on this device. You can open it directly from your home screen anytime.
          </p>
        ) : isIOS ? (
          <ol className="mt-5 space-y-3 rounded-xl border border-[#E4E0D8] bg-white p-4 text-sm text-[#1C1917]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                1
              </span>
              <span>
                Tap the <Share className="mx-0.5 inline h-3.5 w-3.5 text-[#4A1F24]" /> <strong>Share</strong> button in Safari.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                2
              </span>
              <span>
                Scroll down and tap <strong>Add to Home Screen</strong>.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                3
              </span>
              <span>
                Tap <strong>Add</strong> — the bakery app icon will appear on your home screen.
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 rounded-xl border border-[#E4E0D8] bg-white p-4 text-sm text-[#1C1917]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                1
              </span>
              <span>
                Open this website in <strong>Chrome</strong> or <strong>Edge</strong> (outside preview frame if needed).
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                2
              </span>
              <span>
                Tap the browser menu (<strong>⋮</strong>) or the <Download className="mx-0.5 inline h-3.5 w-3.5 text-[#4A1F24]" /> install icon in the address bar.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#4A1F24] text-[11px] font-semibold text-[#FAF9F6]">
                3
              </span>
              <span>
                Select <strong>Install app</strong> / <strong>Add to Home screen</strong> for one-tap ordering.
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-5 flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-lg bg-[#4A1F24] px-5 text-sm font-medium text-[#FAF9F6] hover:bg-[#361519]"
        >
          Got It
        </button>
      </div>
    </div>
  );
}
