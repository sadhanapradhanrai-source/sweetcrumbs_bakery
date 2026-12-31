import {
  CheckCircle2,
  Copy,
  Download,
  FileDown,
  Globe,
  Phone,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { jsPDF } from 'jspdf';
import type { Product } from '../../shared/catalog';
import { WhatsAppIcon } from './WhatsAppIcon';

interface ShareModalProps {
  open: boolean;
  products: Product[];
  whatsappUrl: string;
  callUrl: string;
  youtubeUrl: string;
  isInstallable: boolean;
  isInstalled: boolean;
  onTriggerInstall: () => void;
  onClose: () => void;
}

export function ShareModal({
  open,
  products,
  whatsappUrl,
  callUrl,
  youtubeUrl,
  isInstallable,
  isInstalled,
  onTriggerInstall,
  onClose,
}: ShareModalProps) {
  const [activeTab, setActiveTab] = useState<'website' | 'install'>('website');
  const [websiteQr, setWebsiteQr] = useState<string>('');
  const [installQr, setInstallQr] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<'website' | 'install' | 'message' | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const websiteUrl = origin || 'https://sweetcrumbsbysadhana.app';
  const installUrl = `${websiteUrl}/?install=1`;

  const inviteMessage = [
    'SWEET CRUMBS BY SADHANA',
    '100% Pure Veg · Freshly Made After Order',
    'Cakes, Pastries, Cookies & Namkeen Home Delivery',
    '',
    `Order on Website: ${websiteUrl}`,
    `Direct App Install: ${installUrl}`,
    `YouTube: ${youtubeUrl}`,
  ].join('\n');

  useEffect(() => {
    if (!open) return;
    setStatusMessage(null);
    let cancelled = false;
    Promise.all([
      QRCode.toDataURL(websiteUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#4A1F24', light: '#FFFFFF' },
      }),
      QRCode.toDataURL(installUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#2F5233', light: '#FFFFFF' },
      }),
    ])
      .then(([webData, instData]) => {
        if (!cancelled) {
          setWebsiteQr(webData);
          setInstallQr(instData);
        }
      })
      .catch(() => {
        // leave empty gracefully
      });
    return () => {
      cancelled = true;
    };
  }, [open, websiteUrl, installUrl]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async (text: string, key: 'website' | 'install' | 'message') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setStatusMessage(
        key === 'website'
          ? 'Website link copied.'
          : key === 'install'
          ? 'Direct app install link copied.'
          : 'Share message copied.'
      );
      setTimeout(() => setCopiedKey(null), 2000);
    } catch {
      setStatusMessage('Copy failed. Please select and copy the link manually.');
    }
  };

  const handleNativeShareLink = async (mode: 'website' | 'install') => {
    const targetUrl = mode === 'website' ? websiteUrl : installUrl;
    const title = 'SWEET CRUMBS BY SADHANA';
    const text =
      mode === 'website'
        ? '100% Pure Veg fresh cakes, pastries, cookies & namkeen delivered home! Visit our website:'
        : 'Install the SWEET CRUMBS BY SADHANA bakery app directly on your phone for easy ordering:';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title, text, url: targetUrl });
        return;
      } catch {
        // user cancelled or unavailable — fall back to WhatsApp share URL copy
      }
    }
    await handleCopy(targetUrl, mode);
  };

  const buildSharePdf = async (): Promise<jsPDF> => {
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const pageW = doc.internal.pageSize.getWidth();

    // Warm cream canvas
    doc.setFillColor(250, 249, 246);
    doc.rect(0, 0, pageW, 297, 'F');

    // Deep burgundy top header band
    doc.setFillColor(74, 31, 36);
    doc.rect(0, 0, pageW, 44, 'F');
    doc.setDrawColor(216, 190, 148);
    doc.setLineWidth(0.8);
    doc.line(18, 44, pageW - 18, 44);

    doc.setTextColor(250, 249, 246);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(22);
    doc.text('SWEET CRUMBS BY SADHANA', pageW / 2, 21, { align: 'center' });

    doc.setTextColor(216, 190, 148);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(11);
    doc.text('100% Pure Veg  |  Freshly Made After Every Order', pageW / 2, 31, { align: 'center' });

    doc.setTextColor(240, 232, 224);
    doc.setFontSize(9.5);
    doc.text('Cakes  •  Pastries  •  Cookies  •  Namkeen  —  Home Delivery', pageW / 2, 39, {
      align: 'center',
    });

    // QR Cards Row (Option 1: Website + Option 2: Direct App Install)
    const cardW = 80;
    const cardH = 88;
    const leftX = 18;
    const rightX = pageW - 18 - cardW;
    const cardsY = 56;

    // Ensure QR images are ready
    const webQrData =
      websiteQr ||
      (await QRCode.toDataURL(websiteUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#4A1F24', light: '#FFFFFF' },
      }));
    const instQrData =
      installQr ||
      (await QRCode.toDataURL(installUrl, {
        width: 320,
        margin: 2,
        color: { dark: '#2F5233', light: '#FFFFFF' },
      }));

    // Left Card: Visit Website
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(228, 224, 216);
    doc.setLineWidth(0.5);
    doc.roundedRect(leftX, cardsY, cardW, cardH, 4, 4, 'FD');

    doc.setTextColor(74, 31, 36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('1. Search / Visit Website', leftX + cardW / 2, cardsY + 11, { align: 'center' });

    doc.addImage(webQrData, 'PNG', leftX + 16, cardsY + 16, 48, 48);

    doc.setTextColor(87, 83, 78);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Scan QR or click link below:', leftX + cardW / 2, cardsY + 71, { align: 'center' });

    doc.setTextColor(74, 31, 36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    const shortWeb = websiteUrl.length > 40 ? `${websiteUrl.slice(0, 38)}...` : websiteUrl;
    doc.textWithLink(shortWeb, leftX + cardW / 2, cardsY + 78, {
      align: 'center',
      url: websiteUrl,
    });

    // Right Card: Direct App Install
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(196, 216, 198);
    doc.roundedRect(rightX, cardsY, cardW, cardH, 4, 4, 'FD');

    doc.setTextColor(47, 82, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11.5);
    doc.text('2. Direct App Install', rightX + cardW / 2, cardsY + 11, { align: 'center' });

    doc.addImage(instQrData, 'PNG', rightX + 16, cardsY + 16, 48, 48);

    doc.setTextColor(87, 83, 78);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text('Scan QR to install on phone:', rightX + cardW / 2, cardsY + 71, { align: 'center' });

    doc.setTextColor(47, 82, 51);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.textWithLink('Tap here to Install App', rightX + cardW / 2, cardsY + 78, {
      align: 'center',
      url: installUrl,
    });

    // Menu Highlights Table
    const menuY = 158;
    doc.setTextColor(28, 25, 23);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text('Popular Fresh Bakery Menu', 18, menuY);

    doc.setDrawColor(216, 190, 148);
    doc.setLineWidth(0.4);
    doc.line(18, menuY + 3, pageW - 18, menuY + 3);

    const previewItems = products.slice(0, 10);
    let rowY = menuY + 11;
    doc.setFontSize(9.5);
    previewItems.forEach((product, idx) => {
      const base = product.variants[0];
      if (!base) return;
      if (idx % 2 === 0) {
        doc.setFillColor(243, 241, 236);
        doc.rect(18, rowY - 5, pageW - 36, 8.5, 'F');
      }
      doc.setTextColor(28, 25, 23);
      doc.setFont('helvetica', 'bold');
      doc.text(product.name, 22, rowY);

      doc.setTextColor(87, 83, 78);
      doc.setFont('helvetica', 'normal');
      const catText = product.category.charAt(0).toUpperCase() + product.category.slice(1);
      doc.text(`${catText}  •  ${base.label}`, 118, rowY);

      doc.setTextColor(74, 31, 36);
      doc.setFont('helvetica', 'bold');
      doc.text(`Rs. ${Math.round(base.price).toLocaleString('en-IN')}`, pageW - 22, rowY, {
        align: 'right',
      });
      rowY += 9;
    });

    // Contact & Social Footer Box
    const footY = 258;
    doc.setFillColor(247, 239, 226);
    doc.setDrawColor(216, 190, 148);
    doc.roundedRect(18, footY, pageW - 36, 26, 3, 3, 'FD');

    doc.setTextColor(74, 31, 36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text('Order & Connect With Us', 24, footY + 8.5);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.8);
    doc.setTextColor(27, 122, 67);
    doc.textWithLink('Chat on WhatsApp', 24, footY + 16, { url: whatsappUrl });
    doc.setTextColor(74, 31, 36);
    doc.textWithLink('Call Bakery Directly', 66, footY + 16, { url: callUrl });
    doc.setTextColor(28, 25, 23);
    doc.setFont('helvetica', 'normal');
    doc.textWithLink('YouTube: youtube.com/@sadhanapradhanrai3099', 110, footY + 16, {
      url: youtubeUrl,
    });
    doc.setTextColor(87, 83, 78);
    doc.setFontSize(8);
    doc.text('Daily Fresh Batches: 8:00 AM - 9:00 PM   |   UPI / QR, Card, Net Banking & COD', 24, footY + 22);

    return doc;
  };

  const handleDownloadPdf = async () => {
    setPdfBusy(true);
    setStatusMessage(null);
    try {
      const doc = await buildSharePdf();
      doc.save('SWEET-CRUMBS-BY-SADHANA.pdf');
      setStatusMessage('PDF brochure downloaded! Ready to share on WhatsApp or print.');
    } catch {
      setStatusMessage('Could not generate PDF. Please try again.');
    } finally {
      setPdfBusy(false);
    }
  };

  const handleSharePdf = async () => {
    setPdfBusy(true);
    setStatusMessage(null);
    try {
      const doc = await buildSharePdf();
      const blob = doc.output('blob');
      const file = new File([blob], 'SWEET-CRUMBS-BY-SADHANA.pdf', {
        type: 'application/pdf',
      });

      const nav = navigator as Navigator & {
        canShare?: (data?: ShareData) => boolean;
      };

      if (typeof nav.share === 'function' && typeof nav.canShare === 'function' && nav.canShare({ files: [file] })) {
        await nav.share({
          title: 'SWEET CRUMBS BY SADHANA',
          text: '100% Pure Veg bakery menu with Website & Direct App Install QR codes (PDF).',
          files: [file],
        });
        setStatusMessage('PDF shared successfully.');
      } else {
        doc.save('SWEET-CRUMBS-BY-SADHANA.pdf');
        setStatusMessage('PDF downloaded! Direct file sharing is supported on mobile browsers.');
      }
    } catch {
      setStatusMessage('Sharing cancelled or unavailable. Use Download PDF to share manually.');
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C1917]/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Share website and install app"
      onClick={onClose}
    >
      <div
        className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E4E0D8] bg-[#FAF9F6] px-6 py-4">
          <div>
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              Share Website &amp; App
            </h2>
            <p className="text-xs text-[#57534E]">
              Share website link, direct app install link, or downloadable PDF flyer.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917]"
            aria-label="Close share dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Two Clear Options Tab Switcher */}
          <div
            className="grid grid-cols-1 gap-2 rounded-xl bg-[#F3F1EC] p-1.5 sm:grid-cols-2"
            role="tablist"
            aria-label="Share options"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'website'}
              onClick={() => setActiveTab('website')}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-all ${
                activeTab === 'website'
                  ? 'bg-[#4A1F24] text-[#FAF9F6] shadow-sm'
                  : 'text-[#1C1917] hover:bg-white/70'
              }`}
            >
              <Globe className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>1. Website Search &amp; Link</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'install'}
              onClick={() => setActiveTab('install')}
              className={`flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg px-4 text-xs font-semibold transition-all ${
                activeTab === 'install'
                  ? 'bg-[#2F5233] text-[#FAF9F6] shadow-sm'
                  : 'text-[#1C1917] hover:bg-white/70'
              }`}
            >
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>2. Direct App Install</span>
            </button>
          </div>

          {/* Option 1: Website Search & Share */}
          {activeTab === 'website' && (
            <div className="rounded-xl border border-[#E4E0D8] bg-white p-5">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                <div className="shrink-0 rounded-xl border border-[#E4E0D8] bg-[#FAF9F6] p-2.5 text-center">
                  {websiteQr ? (
                    <img
                      src={websiteQr}
                      alt="QR code to open SWEET CRUMBS BY SADHANA website"
                      className="h-32 w-32 object-contain"
                    />
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center text-xs text-[#78716C]">
                      QR loading…
                    </div>
                  )}
                  <p className="mt-1 text-[10px] font-medium text-[#57534E]">Scan to visit website</p>
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-medium text-[#1C1917]">
                      Share Website Link
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#57534E]">
                      Customers can open or search the bakery online in any browser to browse pure veg cakes, pastries, cookies &amp; namkeen.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#1C1917]">
                      {websiteUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(websiteUrl, 'website')}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#E4E0D8] bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copiedKey === 'website' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleNativeShareLink('website')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#4A1F24] px-4 text-xs font-medium text-[#FAF9F6] hover:bg-[#361519]"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share Website</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(inviteMessage)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1B7A43]/35 bg-[#1B7A43]/10 px-4 text-xs font-medium text-[#1B7A43] transition-colors hover:bg-[#1B7A43] hover:text-white"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy(inviteMessage, 'message')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-white px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copiedKey === 'message' ? 'Copied' : 'Copy Text'}</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Option 2: Direct App Install */}
          {activeTab === 'install' && (
            <div className="rounded-xl border border-[#C4D8C6] bg-white p-5">
              <div className="flex flex-col items-center gap-5 sm:flex-row sm:items-start">
                <div className="shrink-0 rounded-xl border border-[#C4D8C6] bg-[#F5F9F5] p-2.5 text-center">
                  {installQr ? (
                    <img
                      src={installQr}
                      alt="QR code to install SWEET CRUMBS BY SADHANA app directly"
                      className="h-32 w-32 object-contain"
                    />
                  ) : (
                    <div className="flex h-32 w-32 items-center justify-center text-xs text-[#78716C]">
                      QR loading…
                    </div>
                  )}
                  <p className="mt-1 text-[10px] font-medium text-[#2F5233]">Scan to install app</p>
                </div>

                <div className="min-w-0 flex-1 space-y-3">
                  <div>
                    <h3 className="font-display text-lg font-medium text-[#1C1917]">
                      Direct App Install Link
                    </h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#57534E]">
                      Share this link so customers can directly install <strong>SWEET CRUMBS BY SADHANA</strong> onto their mobile home screen as an app.
                    </p>
                  </div>

                  <div className="flex items-center gap-2 rounded-lg border border-[#C4D8C6] bg-[#F5F9F5] px-3 py-2">
                    <span className="min-w-0 flex-1 truncate font-mono text-xs text-[#1C1917]">
                      {installUrl}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(installUrl, 'install')}
                      className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-md border border-[#C4D8C6] bg-white px-2.5 py-1.5 text-xs font-medium text-[#2F5233] hover:bg-[#EAF2EB]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copiedKey === 'install' ? 'Copied' : 'Copy'}</span>
                    </button>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={onTriggerInstall}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#2F5233] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#244027]"
                    >
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>
                        {isInstalled
                          ? 'App Installed'
                          : isInstallable
                          ? 'Install App Now'
                          : 'How to Install App'}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleNativeShareLink('install')}
                      className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-white px-3.5 text-xs font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
                    >
                      <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Share Install Link</span>
                    </button>
                    <a
                      href={`https://wa.me/?text=${encodeURIComponent(
                        `Install SWEET CRUMBS BY SADHANA bakery app directly on your phone (100% Pure Veg · Fresh after order):\n${installUrl}`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1B7A43]/35 bg-[#1B7A43]/10 px-3.5 text-xs font-medium text-[#1B7A43] transition-colors hover:bg-[#1B7A43] hover:text-white"
                    >
                      <WhatsAppIcon className="h-4 w-4 shrink-0" />
                      <span>WhatsApp</span>
                    </a>
                    <a
                      href={callUrl}
                      aria-label="Call bakery directly"
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#4A1F24]/30 bg-white px-3.5 text-xs font-medium text-[#4A1F24] transition-colors hover:bg-[#4A1F24] hover:text-white"
                    >
                      <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>Call</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Share & Download as PDF (Always accessible) */}
          <div className="rounded-xl border border-[#D8BE94] bg-[#F7EFE2] p-5">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h3 className="font-display text-base font-semibold text-[#4A1F24]">
                  Share as PDF Flyer (Menu + Both QR Codes)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-[#6B4E2E]">
                  Includes clickable Website, Direct App Install, WhatsApp &amp; Call links, both QR codes, and fresh menu prices.
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap gap-2">
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={handleSharePdf}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#4A1F24] px-4 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{pdfBusy ? 'Creating PDF…' : 'Share PDF'}</span>
                </button>
                <button
                  type="button"
                  disabled={pdfBusy}
                  onClick={handleDownloadPdf}
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#4A1F24] bg-white px-4 text-xs font-semibold text-[#4A1F24] hover:bg-[#FAF6EE] disabled:opacity-60"
                >
                  <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </button>
              </div>
            </div>
          </div>

          {statusMessage && (
            <p
              role="status"
              className="flex items-center gap-2 rounded-lg bg-[#2F5233]/10 px-3.5 py-2.5 text-xs font-medium text-[#2F5233]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
