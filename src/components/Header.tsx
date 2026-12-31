import { Bell, Menu, ShoppingBag, X } from 'lucide-react';
import { useState } from 'react';
import type { SiteTranslations } from '../i18n/translations';

export type ActiveView = 'store' | 'track' | 'admin';

interface HeaderProps {
  activeView: ActiveView;
  cartCount: number;
  unreadNotifications: number;
  labels: SiteTranslations['nav'];
  onNavigate: (view: ActiveView, sectionId?: string) => void;
  onOpenNotifications: () => void;
  onOpenCart: () => void;
}

export function Header({
  activeView,
  cartCount,
  unreadNotifications,
  labels,
  onNavigate,
  onOpenNotifications,
  onOpenCart,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (view: ActiveView, sectionId?: string) => {
    setMobileOpen(false);
    onNavigate(view, sectionId);
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E0D8] bg-[#FAF9F6]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element brand wordmark */}
        <button
          type="button"
          onClick={() => go('store', 'top')}
          className="font-display text-base font-semibold tracking-tight text-[#1C1917] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#4A1F24] transition-colors sm:text-lg"
        >
          SWEET CRUMBS BY SADHANA
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav className="hidden items-center gap-7 text-sm font-medium text-[#57534E] md:flex" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => go('store', 'menu')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#1C1917] ${
              activeView === 'store' ? 'text-[#1C1917] underline decoration-[#4A1F24] underline-offset-8' : ''
            }`}
          >
            {labels.menu}
          </button>
          <button
            type="button"
            onClick={() => go('track')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#1C1917] ${
              activeView === 'track' ? 'text-[#1C1917] underline decoration-[#4A1F24] underline-offset-8' : ''
            }`}
          >
            {labels.trackOrder}
          </button>
          <button
            type="button"
            onClick={() => go('store', 'story')}
            className="cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#1C1917]"
          >
            {labels.ourStory}
          </button>
          <button
            type="button"
            onClick={() => go('admin')}
            className={`cursor-pointer whitespace-nowrap shrink-0 py-1 transition-colors hover:text-[#1C1917] ${
              activeView === 'admin' ? 'text-[#1C1917] underline decoration-[#4A1F24] underline-offset-8' : ''
            }`}
          >
            {labels.admin}
          </button>
        </nav>

        {/* Zone 3: Order Notifications Bell + Shopping Bag */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label={
              unreadNotifications > 0
                ? `Order notifications (${unreadNotifications} new)`
                : 'Order notifications'
            }
            title="Order Notifications"
            className="relative inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] bg-white text-[#4A1F24] transition-colors hover:border-[#4A1F24] hover:bg-[#F7EFE2]"
          >
            <Bell className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#B91C1C] px-1 text-[10px] font-bold text-white tabular-nums shadow-sm ring-2 ring-[#FAF9F6]">
                {unreadNotifications > 9 ? '9+' : unreadNotifications}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-lg bg-[#4A1F24] px-3.5 py-2 text-sm font-medium text-[#FAF9F6] whitespace-nowrap shrink-0 transition-colors hover:bg-[#361519] sm:px-4"
            aria-label={`Open shopping bag with ${cartCount} items`}
          >
            <ShoppingBag className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">
              {labels.bag} ({cartCount})
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg border border-[#E4E0D8] text-[#1C1917] md:hidden"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="border-t border-[#E4E0D8] bg-[#FAF9F6] px-4 py-3 md:hidden" aria-label="Mobile navigation">
          <div className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => go('store', 'menu')}
              className="min-h-[44px] w-full cursor-pointer rounded-md px-3 text-left text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
            >
              {labels.menu}
            </button>
            <button
              type="button"
              onClick={() => go('track')}
              className="min-h-[44px] w-full cursor-pointer rounded-md px-3 text-left text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
            >
              {labels.trackOrder}
            </button>
            <button
              type="button"
              onClick={() => go('store', 'story')}
              className="min-h-[44px] w-full cursor-pointer rounded-md px-3 text-left text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
            >
              {labels.ourStory}
            </button>
            <button
              type="button"
              onClick={() => go('admin')}
              className="min-h-[44px] w-full cursor-pointer rounded-md px-3 text-left text-sm font-medium text-[#1C1917] hover:bg-[#F3F1EC]"
            >
              {labels.admin}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
