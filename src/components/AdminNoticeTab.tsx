import { CheckCircle2, EyeOff, Megaphone, Radio } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { NoticeSpeed, SiteNotice } from '../../shared/catalog';
import { fetchNotice, updateAdminNotice } from '../utils/api';
import { formatDateTime } from '../utils/format';
import { NoticeTicker } from './NoticeTicker';

interface AdminNoticeTabProps {
  token: string;
  onNoticeChange: (notice: SiteNotice) => void;
  onAuthExpired: () => void;
}

const SPEED_OPTIONS: { value: NoticeSpeed; label: string }[] = [
  { value: 'slow', label: 'Slow' },
  { value: 'normal', label: 'Normal' },
  { value: 'fast', label: 'Fast' },
];

export function AdminNoticeTab({ token, onNoticeChange, onAuthExpired }: AdminNoticeTabProps) {
  const [text, setText] = useState('');
  const [isLive, setIsLive] = useState(false);
  const [speed, setSpeed] = useState<NoticeSpeed>('normal');
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'error'; message: string } | null>(null);

  useEffect(() => {
    let cancelled = false;
    fetchNotice()
      .then((res) => {
        if (!cancelled) {
          setText(res.text);
          setIsLive(res.isLive);
          setSpeed(res.speed);
          setUpdatedAt(res.updatedAt);
        }
      })
      .catch(() => {
        // leave empty defaults if fetch fails
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const persistNotice = async (nextText: string, nextLive: boolean, nextSpeed: NoticeSpeed) => {
    setFeedback(null);
    const trimmed = nextText.trim();
    if (nextLive && trimmed.length < 3) {
      setFeedback({
        type: 'error',
        message: 'Please write a notice message (at least 3 characters) before making it live.',
      });
      return;
    }

    setSaving(true);
    try {
      const saved = await updateAdminNotice(token, {
        text: trimmed,
        isLive: nextLive,
        speed: nextSpeed,
      });
      setText(saved.text);
      setIsLive(saved.isLive);
      setSpeed(saved.speed);
      setUpdatedAt(saved.updatedAt);
      onNoticeChange(saved);
      setFeedback({
        type: 'ok',
        message: saved.isLive
          ? 'Notice is now LIVE and scrolling on the home page.'
          : 'Notice saved and hidden from the home page.',
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to save notice.';
      if (/auth|session|expired/i.test(msg)) {
        onAuthExpired();
      }
      setFeedback({ type: 'error', message: msg });
    } finally {
      setSaving(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await persistNotice(text, isLive, speed);
  };

  return (
    <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-xl border border-[#E4E0D8] bg-white p-6 sm:p-8 lg:col-span-7"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              Live Home Page Notice
            </h2>
            <p className="mt-1 text-sm text-[#57534E]">
              Write any announcement in English, Hindi, or Assamese. When switched Live, it runs continuously on the home page.
            </p>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              isLive && text.trim()
                ? 'bg-[#1B7A43]/12 text-[#1B7A43]'
                : 'bg-[#F3F1EC] text-[#57534E]'
            }`}
          >
            {isLive && text.trim() ? (
              <>
                <Radio className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Live on Home</span>
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Hidden</span>
              </>
            )}
          </span>
        </div>

        {loading ? (
          <p className="text-sm text-[#57534E]">Loading current notice…</p>
        ) : (
          <>
            <div>
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="admin-notice-text" className="block text-xs font-medium text-[#57534E]">
                  Notice Message
                </label>
                <span className="text-xs text-[#78716C] tabular-nums">{text.length}/300</span>
              </div>
              <textarea
                id="admin-notice-text"
                rows={3}
                maxLength={300}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="e.g., Fresh Bihu & Birthday Cakes booking open today! Free delivery on orders above ₹799."
                className="mt-1.5 w-full rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2.5 text-sm leading-relaxed text-[#1C1917]"
              />
            </div>

            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <span className="block text-xs font-medium text-[#57534E]">Scrolling Speed</span>
                <div className="mt-2 inline-flex rounded-lg bg-[#F3F1EC] p-1" role="group" aria-label="Notice scroll speed">
                  {SPEED_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setSpeed(opt.value)}
                      className={`min-h-[34px] cursor-pointer rounded-md px-3.5 text-xs font-medium transition-colors ${
                        speed === opt.value
                          ? 'bg-white text-[#1C1917] shadow-sm'
                          : 'text-[#57534E] hover:text-[#1C1917]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-[#57534E]">Visibility</span>
                <label className="mt-2 inline-flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] px-3.5 py-2">
                  <input
                    type="checkbox"
                    checked={isLive}
                    onChange={(e) => setIsLive(e.target.checked)}
                    className="h-4 w-4 accent-[#4A1F24]"
                  />
                  <span className="text-xs font-semibold text-[#1C1917]">
                    Show Live on Home Page
                  </span>
                </label>
              </div>
            </div>

            {feedback && (
              <p
                role="status"
                className={`flex items-start gap-2 rounded-lg px-3.5 py-2.5 text-xs font-medium ${
                  feedback.type === 'ok'
                    ? 'bg-[#1B7A43]/10 text-[#1B7A43]'
                    : 'bg-[#9B1C1C]/8 text-[#9B1C1C]'
                }`}
              >
                {feedback.type === 'ok' && (
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{feedback.message}</span>
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E4E0D8] pt-5">
              <span className="text-xs text-[#57534E]">
                {updatedAt ? `Last updated ${formatDateTime(updatedAt)}` : ''}
              </span>

              <div className="flex flex-wrap items-center gap-2">
                {isLive && (
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => persistNotice(text, false, speed)}
                    className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg border border-[#E4E0D8] bg-white px-4 text-xs font-semibold text-[#57534E] hover:bg-[#F3F1EC] hover:text-[#1C1917] disabled:opacity-60"
                  >
                    <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Hide Notice</span>
                  </button>
                )}
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => persistNotice(text, true, speed)}
                  className="inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#4A1F24] px-5 text-xs font-semibold text-[#FAF9F6] hover:bg-[#361519] disabled:opacity-60"
                >
                  <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{saving ? 'Saving…' : 'Publish Live'}</span>
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex min-h-[42px] cursor-pointer items-center rounded-lg border border-[#1C1917] bg-white px-4 text-xs font-semibold text-[#1C1917] hover:bg-[#F3F1EC] disabled:opacity-60"
                >
                  Save Draft
                </button>
              </div>
            </div>
          </>
        )}
      </form>

      <aside className="lg:col-span-5">
        <div className="rounded-xl border border-[#E4E0D8] bg-white p-6">
          <p className="text-xs font-medium text-[#57534E]">Live Home Page Preview</p>
          <p className="mt-1 text-xs text-[#78716C]">
            Hover over the bar to pause reading. This matches how customers see it on the home page.
          </p>

          <div className="mt-4 overflow-hidden rounded-lg border border-[#E4E0D8] bg-[#FAF9F6] p-3">
            {text.trim() ? (
              <NoticeTicker text={text} speed={speed} rounded />
            ) : (
              <div className="rounded-lg border border-dashed border-[#D6D1C7] bg-white px-4 py-6 text-center text-xs text-[#78716C]">
                Type a notice message on the left to preview how it will scroll on the home page.
              </div>
            )}
          </div>

          <div className="mt-4 rounded-lg bg-[#FAF9F6] p-3.5 text-xs leading-relaxed text-[#57534E]">
            <p className="font-semibold text-[#1C1917]">Tips</p>
            <ul className="mt-1.5 list-disc space-y-1 pl-4">
              <li>Use short, clear announcements for festive bookings or delivery timing updates.</li>
              <li>Click <strong>Publish Live</strong> to show it immediately on the home page.</li>
              <li>Click <strong>Hide Notice</strong> anytime to remove it without deleting your text.</li>
            </ul>
          </div>
        </div>
      </aside>
    </div>
  );
}
