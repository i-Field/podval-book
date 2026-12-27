import { useState } from 'react';
import { BookOpenCheck, Check, Share2 } from 'lucide-react';
import { BOOK_META } from '../data/novel';

interface GratitudeCardProps {
  completedAt: string | null;
  onMarkComplete: () => void;
  onHaptic?: () => void;
}

export function GratitudeCard({
  completedAt,
  onMarkComplete,
  onHaptic
}: GratitudeCardProps) {
  const [linkCopied, setLinkCopied] = useState(false);

  const handleShare = () => {
    const shareUrl = 'https://podval-book.qx420.workers.dev/';
    onHaptic?.();
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(shareUrl).catch(() => {});
    }
    setLinkCopied(true);
    window.setTimeout(() => setLinkCopied(false), 2400);
  };

  return (
    <section
      className="no-print mt-16 rounded-sm border p-8 sm:p-10"
      style={{
        borderColor: 'var(--hairline)',
        backgroundColor: 'var(--surface)'
      }}
    >
      <div className="mx-auto max-w-xl text-center">
        <p
          className="text-xs tracking-wide"
          style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
        >
          Колофон · Конец романа
        </p>

        <h2
          className="mt-3 font-[var(--font-display)] text-3xl font-medium sm:text-4xl"
          style={{ color: 'var(--ink)' }}
        >
          Спасибо, что дочитали до света
        </h2>

        <p
          className="mt-4 font-[var(--font-serif)] text-base italic leading-relaxed"
          style={{ color: 'var(--ink-muted)' }}
        >
          {BOOK_META.epigraph}
        </p>

        <div
          className="mx-auto my-6 h-px w-24"
          style={{ backgroundColor: 'var(--hairline)' }}
        />

        <p
          className="text-sm leading-relaxed"
          style={{ color: 'var(--ink-muted)' }}
        >
          Если эта история задержалась с вами хоть на минуту после последней
          строки — поделитесь ссылкой с другом или сохраните книгу в свою
          библиотеку.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          {completedAt ? (
            <span
              className="inline-flex items-center gap-2 text-xs"
              style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
            >
              <BookOpenCheck className="h-4 w-4" aria-hidden="true" />
              <span>Дочитано · {completedAt}</span>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => {
                onHaptic?.();
                onMarkComplete();
              }}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-90 cursor-pointer"
              style={{
                backgroundColor: 'var(--ink)',
                color: 'var(--canvas)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <BookOpenCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Отметить книгу прочитанной</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
            style={{
              borderColor: 'var(--hairline)',
              backgroundColor: 'var(--canvas)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            {linkCopied ? (
              <>
                <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                <span>Ссылка скопирована</span>
              </>
            ) : (
              <>
                <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Поделиться книгой</span>
              </>
            )}
          </button>
        </div>
      </div>
    </section>
  );
}
