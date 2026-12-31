import { Megaphone } from 'lucide-react';
import type { NoticeSpeed } from '../../shared/catalog';

interface NoticeTickerProps {
  text: string;
  speed: NoticeSpeed;
  rounded?: boolean;
}

const SPEED_CLASS: Record<NoticeSpeed, string> = {
  slow: 'notice-speed-slow',
  normal: 'notice-speed-normal',
  fast: 'notice-speed-fast',
};

export function NoticeTicker({ text, speed, rounded = false }: NoticeTickerProps) {
  const clean = text.trim();
  if (!clean) return null;

  const speedClass = SPEED_CLASS[speed] ?? 'notice-speed-normal';

  return (
    <div
      className={`notice-marquee-wrap flex items-center overflow-hidden border-y border-[#8F6A34]/50 bg-[#4A1F24] text-[#FAF9F6] ${
        rounded ? 'rounded-lg border-x' : ''
      }`}
      role="region"
      aria-label={`Bakery Notice: ${clean}`}
    >
      <div className="z-10 flex shrink-0 items-center gap-1.5 border-r border-[#D8BE94]/35 bg-[#361519] px-3 py-2 text-[11px] font-bold tracking-wider text-[#F3DFB8] uppercase">
        <Megaphone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Notice</span>
      </div>

      <div className="relative min-w-0 flex-1 overflow-hidden py-2">
        <div className={`notice-marquee-track ${speedClass}`}>
          <div className="flex shrink-0 items-center">
            <span className="whitespace-nowrap px-8 text-xs font-medium tracking-wide text-[#FAF9F6] sm:text-sm">
              {clean}
            </span>
            <span className="text-[#D8BE94]" aria-hidden="true">
              •
            </span>
            <span className="whitespace-nowrap px-8 text-xs font-medium tracking-wide text-[#FAF9F6] sm:text-sm" aria-hidden="true">
              {clean}
            </span>
            <span className="text-[#D8BE94]" aria-hidden="true">
              •
            </span>
          </div>
          <div className="notice-marquee-duplicate flex shrink-0 items-center" aria-hidden="true">
            <span className="whitespace-nowrap px-8 text-xs font-medium tracking-wide text-[#FAF9F6] sm:text-sm">
              {clean}
            </span>
            <span className="text-[#D8BE94]">•</span>
            <span className="whitespace-nowrap px-8 text-xs font-medium tracking-wide text-[#FAF9F6] sm:text-sm">
              {clean}
            </span>
            <span className="text-[#D8BE94]">•</span>
          </div>
        </div>
      </div>
    </div>
  );
}
