import { useState } from 'react';
import { ArrowRight, Download } from 'lucide-react';
import {
  ALL_CHAPTERS,
  BOOK_META,
  BOOK_PARTS,
  TOTAL_READ_MINUTES,
  getChaptersByPart
} from '../data/novel';
import { SupportBlock } from './SupportBlock';

interface CoverViewProps {
  onStartReading: () => void;
  onSelectChapter: (chapterId: string) => void;
  onOpenArchive: () => void;
  onDownloadManuscript: () => void;
  onDownloadFb2: () => void;
  onDownloadEpub: () => void;
  onOpenTelegramUrl?: (url: string) => boolean;
  hasProgress: boolean;
  lastChapterTitle?: string;
}

export function CoverView({
  onStartReading,
  onSelectChapter,
  onOpenArchive,
  onDownloadManuscript,
  onDownloadFb2,
  onDownloadEpub,
  onOpenTelegramUrl,
  hasProgress,
  lastChapterTitle
}: CoverViewProps) {
  const [coverFailed, setCoverFailed] = useState(false);

  return (
    <main className="mx-auto max-w-[1200px] px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      {/* Editorial Hero Split */}
      <section className="grid items-stretch gap-12 lg:grid-cols-12 lg:gap-16">
        {/* Left: Book typography & primary action */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p
              className="mb-6 text-xs tracking-wide"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              {BOOK_META.genre}
            </p>

            <h1
              className="balance-text font-[var(--font-display)] font-medium leading-[0.98] tracking-tight"
              style={{
                fontSize: 'clamp(3rem, 6.2vw, 5.2rem)',
                color: 'var(--ink)'
              }}
            >
              {BOOK_META.title}
            </h1>

            <p
              className="mt-4 max-w-xl font-[var(--font-display)] text-2xl italic leading-snug sm:text-3xl"
              style={{ color: 'var(--ink-muted)' }}
            >
              {BOOK_META.subtitle}
            </p>

            <div
              className="my-8 h-px w-full"
              style={{ backgroundColor: 'var(--hairline)' }}
            />

            <blockquote
              className="max-w-xl font-[var(--font-serif)] text-lg italic leading-relaxed sm:text-xl"
              style={{ color: 'var(--ink)' }}
            >
              {BOOK_META.epigraph}
            </blockquote>

            <p
              className="mt-6 max-w-xl text-base leading-[1.78]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {BOOK_META.logline}
            </p>
          </div>

          <div className="mt-10 flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={onStartReading}
              className="inline-flex items-center gap-3 rounded-sm px-6 py-3.5 text-sm font-medium transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                backgroundColor: 'var(--ink)',
                color: 'var(--canvas)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <span>
                {hasProgress
                  ? `Продолжить: ${lastChapterTitle || 'книга'}`
                  : 'Читать с первой главы'}
              </span>
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <div
              className="inline-flex flex-wrap items-center gap-3 text-xs"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              <span className="inline-flex items-center gap-1.5" style={{ color: 'var(--ink-subtle)' }}>
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Скачать:</span>
              </span>
              <button
                type="button"
                onClick={onDownloadEpub}
                className="border-b pb-0.5 transition-opacity hover:opacity-75 cursor-pointer"
                style={{ borderColor: 'var(--hairline)', color: 'var(--ink)' }}
              >
                EPUB
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onDownloadFb2}
                className="border-b pb-0.5 transition-opacity hover:opacity-75 cursor-pointer"
                style={{ borderColor: 'var(--hairline)', color: 'var(--ink)' }}
              >
                FB2
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={onDownloadManuscript}
                className="border-b pb-0.5 transition-opacity hover:opacity-75 cursor-pointer"
                style={{ borderColor: 'var(--hairline)', color: 'var(--ink-muted)' }}
              >
                MD
              </button>
            </div>
          </div>
        </div>

        {/* Right: Framed atmospheric book cover */}
        <div className="lg:col-span-5">
          <div
            className="relative aspect-[3/4] w-full overflow-hidden rounded-sm border lg:h-full"
            style={{
              borderColor: 'var(--hairline)',
              backgroundColor: 'var(--surface)'
            }}
          >
            {!coverFailed ? (
              <img
                src={BOOK_META.coverImage}
                alt="Тёмный бетонный подвал с тремя мониторами в холодном синем свете и стальной дверью"
                referrerPolicy="no-referrer"
                onError={() => setCoverFailed(true)}
                className="h-full w-full scale-[1.34] object-cover object-center"
              />
            ) : (
              <div
                className="flex h-full w-full flex-col items-center justify-center p-10 text-center"
                style={{
                  background:
                    'linear-gradient(160deg, var(--surface-elevated), var(--surface))'
                }}
              >
                <span
                  className="font-[var(--font-display)] text-5xl"
                  style={{ color: 'var(--ink)' }}
                >
                  Подвал
                </span>
              </div>
            )}
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to top, rgba(12,15,19,0.88) 0%, rgba(12,15,19,0.22) 48%, rgba(12,15,19,0.38) 100%)'
              }}
            />
            <div className="absolute inset-x-0 bottom-0 p-7 sm:p-9">
              <p
                className="text-xs tracking-wide text-stone-300/85"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                {BOOK_META.edition} · {BOOK_META.year}
              </p>
              <p className="mt-2 font-[var(--font-display)] text-3xl font-medium leading-tight text-stone-100">
                Пять частей, десять глав и эпилог
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Unboxed editorial metadata strip */}
      <section
        className="mt-16 grid grid-cols-2 gap-8 border-y py-8 sm:grid-cols-4"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div>
          <p
            className="text-xs"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Структура
          </p>
          <p
            className="mt-1 font-[var(--font-display)] text-2xl tabular-nums"
            style={{ color: 'var(--ink)' }}
          >
            {BOOK_PARTS.length} частей
          </p>
        </div>
        <div>
          <p
            className="text-xs"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Объём
          </p>
          <p
            className="mt-1 font-[var(--font-display)] text-2xl tabular-nums"
            style={{ color: 'var(--ink)' }}
          >
            {ALL_CHAPTERS.length} глав
          </p>
        </div>
        <div>
          <p
            className="text-xs"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Время чтения
          </p>
          <p
            className="mt-1 font-[var(--font-display)] text-2xl tabular-nums"
            style={{ color: 'var(--ink)' }}
          >
            ≈ {TOTAL_READ_MINUTES} мин
          </p>
        </div>
        <div>
          <p
            className="text-xs"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Дополнительно
          </p>
          <button
            type="button"
            onClick={onOpenArchive}
            className="mt-1 border-b font-[var(--font-display)] text-2xl transition-opacity hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--accent)', borderColor: 'var(--accent)' }}
          >
            Архив дела
          </button>
        </div>
      </section>

      {/* Five-Part Editorial Architecture */}
      <section className="mt-20">
        <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <h2
            className="font-[var(--font-display)] text-3xl font-medium sm:text-4xl"
            style={{ color: 'var(--ink)' }}
          >
            Пять актов замкнутого круга
          </h2>
          <p className="max-w-md text-sm" style={{ color: 'var(--ink-muted)' }}>
            От первой зарубки на сыром бетоне до майского солнца на улице
            Овражной.
          </p>
        </div>

        <div className="divide-y" style={{ borderColor: 'var(--hairline)' }}>
          {BOOK_PARTS.map((part) => {
            const chapters = getChaptersByPart(part.id);
            const firstChapter = chapters[0];
            return (
              <div
                key={part.id}
                className="grid gap-4 py-7 transition-colors sm:grid-cols-12 sm:items-baseline sm:gap-8"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <div className="sm:col-span-2">
                  <span
                    className="text-xs tracking-wide"
                    style={{
                      color: 'var(--ink-subtle)',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {part.roman}
                  </span>
                </div>
                <div className="sm:col-span-4">
                  <button
                    type="button"
                    onClick={() => firstChapter && onSelectChapter(firstChapter.id)}
                    className="text-left font-[var(--font-display)] text-2xl font-medium transition-opacity hover:opacity-75 cursor-pointer sm:text-3xl"
                    style={{ color: 'var(--ink)' }}
                  >
                    {part.title}
                  </button>
                </div>
                <div className="sm:col-span-4">
                  <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
                    {part.subtitle}
                  </p>
                </div>
                <div className="sm:col-span-2 sm:text-right">
                  <button
                    type="button"
                    onClick={() => firstChapter && onSelectChapter(firstChapter.id)}
                    className="border-b pb-0.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
                    style={{
                      color: 'var(--accent)',
                      borderColor: 'var(--accent)',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    Открыть →
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <SupportBlock onOpenTelegramUrl={onOpenTelegramUrl} />
    </main>
  );
}
