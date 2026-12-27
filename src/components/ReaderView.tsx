import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Download,
  Moon,
  Printer,
  Sun,
  Volume2,
  VolumeX
} from 'lucide-react';
import {
  ALL_CHAPTERS,
  getChapterById,
  getPartById
} from '../data/novel';
import type { BookmarkItem, ContentBlock } from '../data/novel/types';
import { SupportBlock } from './SupportBlock';
import { GratitudeCard } from './GratitudeCard';

interface ReaderViewProps {
  chapterId: string;
  onSelectChapter: (chapterId: string) => void;
  onMarkRead: (chapterId: string) => void;
  isDark: boolean;
  onToggleTheme: () => void;
  fontSize: number;
  onChangeFontSize: (next: number) => void;
  isAmbientPlaying: boolean;
  onToggleAmbient: () => void;
  bookmarks: BookmarkItem[];
  onToggleBookmark: (chapterId: string, chapterTitle: string, excerpt: string) => void;
  onDownloadManuscript: () => void;
  onDownloadFb2: () => void;
  onDownloadEpub: () => void;
  completedAt: string | null;
  onMarkBookComplete: () => void;
  onOpenTelegramUrl?: (url: string) => boolean;
  onHaptic?: () => void;
}

export function ReaderView({
  chapterId,
  onSelectChapter,
  onMarkRead,
  isDark,
  onToggleTheme,
  fontSize,
  onChangeFontSize,
  isAmbientPlaying,
  onToggleAmbient,
  bookmarks,
  onToggleBookmark,
  onDownloadManuscript,
  onDownloadFb2,
  onDownloadEpub,
  completedAt,
  onMarkBookComplete,
  onOpenTelegramUrl,
  onHaptic
}: ReaderViewProps) {
  const [plateFailed, setPlateFailed] = useState(false);

  const chapterIndex = Math.max(
    0,
    ALL_CHAPTERS.findIndex((c) => c.id === chapterId)
  );
  const chapter = ALL_CHAPTERS[chapterIndex] ?? getChapterById('ch-1')!;
  const part = getPartById(chapter.partId);
  const prevChapter = chapterIndex > 0 ? ALL_CHAPTERS[chapterIndex - 1] : null;
  const nextChapter =
    chapterIndex < ALL_CHAPTERS.length - 1 ? ALL_CHAPTERS[chapterIndex + 1] : null;

  const isFirstChapterInPart =
    chapterIndex === 0 || ALL_CHAPTERS[chapterIndex - 1].partId !== chapter.partId;

  useEffect(() => {
    setPlateFailed(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [chapter.id]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      onMarkRead(chapter.id);
    }, 6000);
    return () => window.clearTimeout(timer);
  }, [chapter.id, onMarkRead]);

  const isChapterBookmarked = bookmarks.some(
    (b) => b.chapterId === chapter.id && b.excerpt === chapter.subtitle
  );

  const findMarginNote = (noteId?: string) => {
    if (!noteId) return undefined;
    return chapter.marginNotes.find((n) => n.id === noteId);
  };

  const renderBlock = (block: ContentBlock, idx: number) => {
    if (block.type === 'paragraph') {
      const marginNote = findMarginNote(block.marginNoteId);
      return (
        <div
          key={idx}
          className="relative lg:grid lg:grid-cols-12 lg:gap-10"
        >
          <p
            className={`lg:col-span-8 leading-[1.85] ${
              block.dropCap ? 'novel-dropcap' : ''
            }`}
            style={{
              fontSize: `${fontSize}px`,
              color: 'var(--ink)'
            }}
          >
            {block.text}
          </p>

          {marginNote && (
            <aside className="mt-3 border-t pt-2.5 lg:col-span-4 lg:mt-1 lg:border-t lg:pt-2.5" style={{ borderColor: 'var(--hairline)' }}>
              <p
                className="text-[11px] tracking-wide"
                style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
              >
                {marginNote.label}
              </p>
              <p
                className="mt-1 font-[var(--font-serif)] text-[13px] italic leading-relaxed"
                style={{ color: 'var(--ink-muted)' }}
              >
                {marginNote.text}
              </p>
            </aside>
          )}
        </div>
      );
    }

    if (block.type === 'dialogue') {
      return (
        <div key={idx} className="space-y-3 lg:grid lg:grid-cols-12 lg:gap-10">
          <div className="space-y-2.5 lg:col-span-8">
            {block.lines.map((line, i) => (
              <p
                key={i}
                className="leading-[1.8]"
                style={{ fontSize: `${fontSize}px`, color: 'var(--ink)' }}
              >
                {line}
              </p>
            ))}
          </div>
        </div>
      );
    }

    if (block.type === 'sceneBreak') {
      return (
        <div key={idx} className="lg:grid lg:grid-cols-12 lg:gap-10" aria-hidden="true">
          <div className="flex items-center justify-center gap-6 py-4 lg:col-span-8">
            <span className="h-px w-12" style={{ backgroundColor: 'var(--hairline)' }} />
            <span
              className="text-sm tracking-[0.4em]"
              style={{ color: 'var(--ink-subtle)' }}
            >
              * * *
            </span>
            <span className="h-px w-12" style={{ backgroundColor: 'var(--hairline)' }} />
          </div>
        </div>
      );
    }

    if (block.type === 'pullQuote') {
      const saved = bookmarks.some(
        (b) => b.chapterId === chapter.id && b.excerpt === block.text
      );
      return (
        <div key={idx} className="lg:grid lg:grid-cols-12 lg:gap-10">
          <figure
            className="my-4 border-y py-8 lg:col-span-8"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <blockquote
              className="font-[var(--font-display)] text-2xl italic leading-snug sm:text-3xl"
              style={{ color: 'var(--ink)' }}
            >
              {block.text}
            </blockquote>
            <div className="mt-4 flex items-center justify-end no-print">
              <button
                type="button"
                onClick={() =>
                  onToggleBookmark(
                    chapter.id,
                    `${chapter.numberLabel}. ${chapter.title}`,
                    block.text
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
                style={{
                  color: saved ? 'var(--accent)' : 'var(--ink-subtle)',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                {saved ? (
                  <>
                    <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Цитата сохранена</span>
                  </>
                ) : (
                  <>
                    <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Сохранить цитату</span>
                  </>
                )}
              </button>
            </div>
          </figure>
        </div>
      );
    }

    if (block.type === 'document') {
      return (
        <div key={idx} className="lg:grid lg:grid-cols-12 lg:gap-10">
          <article
            className="my-4 rounded-sm border p-6 sm:p-7 lg:col-span-8"
            style={{
              backgroundColor: 'var(--surface)',
              borderColor: 'var(--hairline)'
            }}
          >
            <div
              className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
              style={{ borderColor: 'var(--hairline)' }}
            >
              <span
                className="text-xs font-medium tracking-wide"
                style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}
              >
                {block.title}
              </span>
              <span
                className="text-xs tabular-nums"
                style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
              >
                {block.timestamp}
              </span>
            </div>

            <div className="space-y-4">
              {block.lines.map((line, i) => (
                <div key={i} className="space-y-1">
                  {(line.sender || line.meta) && (
                    <div className="flex items-baseline gap-2.5">
                      {line.sender && (
                        <span
                          className="text-xs font-medium"
                          style={{
                            color: 'var(--accent)',
                            fontFamily: 'var(--font-mono)'
                          }}
                        >
                          {line.sender}
                        </span>
                      )}
                      {line.meta && (
                        <span
                          className="text-[11px] tabular-nums"
                          style={{
                            color: 'var(--ink-subtle)',
                            fontFamily: 'var(--font-mono)'
                          }}
                        >
                          {line.meta}
                        </span>
                      )}
                    </div>
                  )}
                  <p
                    className="text-sm leading-relaxed"
                    style={{
                      color: 'var(--ink)',
                      fontFamily:
                        block.kind === 'memo' || block.kind === 'leak'
                          ? 'var(--font-mono)'
                          : 'var(--font-serif)'
                    }}
                  >
                    {line.text}
                  </p>
                </div>
              ))}
            </div>
          </article>
        </div>
      );
    }

    return null;
  };

  return (
    <main className="mx-auto max-w-[1160px] px-5 pb-24 pt-6 sm:px-8 sm:pt-8">
      {/* Discreet Workspace Reader Toolbar */}
      <div
        className="no-print mb-12 flex flex-wrap items-center justify-between gap-4 border-b pb-4"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div className="flex items-center gap-3">
          <select
            aria-label="Выбрать главу"
            value={chapter.id}
            onChange={(e) => onSelectChapter(e.target.value)}
            className="max-w-[260px] truncate rounded-sm border bg-transparent px-3 py-1.5 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 cursor-pointer"
            style={{
              borderColor: 'var(--hairline)',
              color: 'var(--ink)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            {ALL_CHAPTERS.map((c) => (
              <option
                key={c.id}
                value={c.id}
                style={{ backgroundColor: 'var(--surface)', color: 'var(--ink)' }}
              >
                {c.numberLabel}. {c.title}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-3 sm:gap-5">
          {/* Font Size */}
          <div
            className="inline-flex items-center gap-2 border-r pr-3 sm:pr-5"
            style={{ borderColor: 'var(--hairline)' }}
          >
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.max(15, fontSize - 1))}
              aria-label="Уменьшить шрифт"
              className="px-1.5 py-1 text-xs transition-opacity hover:opacity-70 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              A−
            </button>
            <span
              className="text-xs tabular-nums"
              style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
            >
              {fontSize}
            </span>
            <button
              type="button"
              onClick={() => onChangeFontSize(Math.min(24, fontSize + 1))}
              aria-label="Увеличить шрифт"
              className="px-1.5 py-1 text-xs transition-opacity hover:opacity-70 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              A+
            </button>
          </div>

          {/* Theme */}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
          >
            {isDark ? (
              <>
                <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Дневной свет</span>
              </>
            ) : (
              <>
                <Moon className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Свет монитора</span>
              </>
            )}
          </button>

          {/* Ambient Audio */}
          <button
            type="button"
            onClick={onToggleAmbient}
            className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
            style={{
              color: isAmbientPlaying ? 'var(--accent)' : 'var(--ink-muted)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            {isAmbientPlaying ? (
              <>
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Звук подвала</span>
              </>
            ) : (
              <>
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Тишина</span>
              </>
            )}
          </button>

          {/* Bookmark Chapter */}
          <button
            type="button"
            onClick={() =>
              onToggleBookmark(
                chapter.id,
                `${chapter.numberLabel}. ${chapter.title}`,
                chapter.subtitle
              )
            }
            aria-label="Закладка на главу"
            className="inline-flex items-center gap-1.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
            style={{
              color: isChapterBookmarked ? 'var(--accent)' : 'var(--ink-muted)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            {isChapterBookmarked ? (
              <BookmarkCheck className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <Bookmark className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span className="hidden lg:inline">
              {isChapterBookmarked ? 'В закладках' : 'Закладка'}
            </span>
          </button>

          {/* Print & Export */}
          <button
            type="button"
            onClick={() => window.print()}
            aria-label="Печать или PDF"
            className="inline-flex items-center gap-1 text-xs transition-opacity hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
          >
            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onDownloadManuscript}
            aria-label="Скачать полную рукопись"
            className="inline-flex items-center gap-1 text-xs transition-opacity hover:opacity-75 cursor-pointer"
            style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Part Opener Plate (when starting a new Part) */}
      {isFirstChapterInPart && part && (
        <section className="mb-14">
          <div className="mb-6">
            <p
              className="text-xs tracking-wide"
              style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
            >
              {part.roman}
            </p>
            <h2
              className="mt-2 font-[var(--font-display)] text-4xl font-medium sm:text-5xl"
              style={{ color: 'var(--ink)' }}
            >
              {part.title}
            </h2>
            <p className="mt-2 max-w-xl text-sm" style={{ color: 'var(--ink-muted)' }}>
              {part.subtitle}
            </p>
          </div>

          {part.plateImage && !plateFailed && (
            <figure className="mt-8">
              <div
                className="aspect-[16/9] w-full overflow-hidden rounded-sm border"
                style={{
                  borderColor: 'var(--hairline)',
                  backgroundColor: 'var(--surface)'
                }}
              >
                <img
                  src={part.plateImage}
                  alt={part.plateCaption}
                  referrerPolicy="no-referrer"
                  onError={() => setPlateFailed(true)}
                  className="h-full w-full object-cover"
                />
              </div>
              <figcaption
                className="mt-2.5 font-[var(--font-serif)] text-xs italic"
                style={{ color: 'var(--ink-subtle)' }}
              >
                {part.plateCaption}
              </figcaption>
            </figure>
          )}
        </section>
      )}

      {/* Chapter Header */}
      <header className="mb-12 lg:grid lg:grid-cols-12 lg:gap-10">
        <div
          className="border-b pb-8 lg:col-span-8"
          style={{ borderColor: 'var(--hairline)' }}
        >
          <p
            className="text-xs tabular-nums"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            {chapter.numberLabel} · {chapter.dateStamp} · {chapter.readMinutes} мин чтения
          </p>
          <h1
            className="balance-text mt-3 font-[var(--font-display)] text-4xl font-medium leading-tight sm:text-5xl"
            style={{ color: 'var(--ink)' }}
          >
            {chapter.title}
          </h1>
          <p
            className="mt-3 font-[var(--font-serif)] text-base italic sm:text-lg"
            style={{ color: 'var(--ink-muted)' }}
          >
            {chapter.subtitle}
          </p>
        </div>
      </header>

      {/* Chapter Prose & Aligned Margin Notes */}
      <article className="print-prose space-y-6">
        {chapter.blocks.map((block, idx) => renderBlock(block, idx))}
      </article>

      {/* End of Chapter / Book Navigation */}
      <footer
        className="no-print mt-20 grid gap-6 border-t pt-10 sm:grid-cols-2 lg:w-2/3"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div>
          {prevChapter && (
            <button
              type="button"
              onClick={() => onSelectChapter(prevChapter.id)}
              className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <span
                className="inline-flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                Предыдущая
              </span>
              <p
                className="mt-1.5 font-[var(--font-display)] text-2xl transition-opacity group-hover:opacity-75"
                style={{ color: 'var(--ink)' }}
              >
                {prevChapter.numberLabel}. {prevChapter.title}
              </p>
            </button>
          )}
        </div>

        <div className="sm:text-right">
          {nextChapter ? (
            <button
              type="button"
              onClick={() => {
                onMarkRead(chapter.id);
                onSelectChapter(nextChapter.id);
              }}
              className="group inline-flex flex-col sm:items-end cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
            >
              <span
                className="inline-flex items-center gap-1.5 text-xs"
                style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
              >
                Далее
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </span>
              <p
                className="mt-1.5 font-[var(--font-display)] text-2xl transition-opacity group-hover:opacity-75"
                style={{ color: 'var(--ink)' }}
              >
                {nextChapter.numberLabel}. {nextChapter.title}
              </p>
            </button>
          ) : (
            <div>
              <p
                className="text-xs"
                style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
              >
                Скачать всю книгу
              </p>
              <div
                className="mt-2 inline-flex flex-wrap items-center gap-3 text-xs sm:justify-end"
                style={{ fontFamily: 'var(--font-mono)' }}
              >
                <button
                  type="button"
                  onClick={onDownloadEpub}
                  className="border-b pb-0.5 cursor-pointer"
                  style={{ color: 'var(--accent)', borderColor: 'var(--accent)' }}
                >
                  EPUB
                </button>
                <span aria-hidden="true" style={{ color: 'var(--ink-subtle)' }}>·</span>
                <button
                  type="button"
                  onClick={onDownloadFb2}
                  className="border-b pb-0.5 cursor-pointer"
                  style={{ color: 'var(--accent)', borderColor: 'var(--accent)' }}
                >
                  FB2
                </button>
                <span aria-hidden="true" style={{ color: 'var(--ink-subtle)' }}>·</span>
                <button
                  type="button"
                  onClick={onDownloadManuscript}
                  className="border-b pb-0.5 cursor-pointer"
                  style={{ color: 'var(--ink-muted)', borderColor: 'var(--hairline)' }}
                >
                  MD
                </button>
              </div>
            </div>
          )}
        </div>
      </footer>

      {!nextChapter && (
        <div className="no-print">
          <GratitudeCard
            completedAt={completedAt}
            onMarkComplete={onMarkBookComplete}
            onHaptic={onHaptic}
          />
          <SupportBlock compact onOpenTelegramUrl={onOpenTelegramUrl} />
        </div>
      )}
    </main>
  );
}
