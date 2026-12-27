import { Bookmark, Check, Trash2 } from 'lucide-react';
import {
  BOOK_PARTS,
  TOTAL_READ_MINUTES,
  getChaptersByPart
} from '../data/novel';
import type { BookmarkItem } from '../data/novel/types';

interface TocViewProps {
  currentChapterId: string;
  readChapterIds: string[];
  bookmarks: BookmarkItem[];
  onSelectChapter: (chapterId: string) => void;
  onRemoveBookmark: (id: string) => void;
}

export function TocView({
  currentChapterId,
  readChapterIds,
  bookmarks,
  onSelectChapter,
  onRemoveBookmark
}: TocViewProps) {
  return (
    <main className="mx-auto max-w-[1040px] px-5 pb-24 pt-12 sm:px-8 sm:pt-16">
      <div className="flex flex-col justify-between gap-6 border-b pb-8 sm:flex-row sm:items-end" style={{ borderColor: 'var(--hairline)' }}>
        <div>
          <p
            className="text-xs tracking-wide"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            Оглавление · ≈ {TOTAL_READ_MINUTES} мин чтения
          </p>
          <h1
            className="mt-3 font-[var(--font-display)] text-4xl font-medium sm:text-5xl"
            style={{ color: 'var(--ink)' }}
          >
            Содержание книги
          </h1>
        </div>
        <p
          className="text-xs tabular-nums"
          style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
        >
          Прочитано глав: {readChapterIds.length} из 11
        </p>
      </div>

      <div className="mt-12 space-y-16">
        {BOOK_PARTS.map((part) => {
          const chapters = getChaptersByPart(part.id);
          return (
            <section key={part.id}>
              <div className="mb-6 flex flex-col gap-1 sm:flex-row sm:items-baseline sm:gap-4">
                <span
                  className="text-xs tracking-wide"
                  style={{
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  {part.roman}
                </span>
                <h2
                  className="font-[var(--font-display)] text-3xl font-medium"
                  style={{ color: 'var(--ink)' }}
                >
                  {part.title}
                </h2>
                <span className="text-sm" style={{ color: 'var(--ink-muted)' }}>
                  — {part.subtitle}
                </span>
              </div>

              <div
                className="divide-y border-t"
                style={{ borderColor: 'var(--hairline)' }}
              >
                {chapters.map((chapter) => {
                  const isCurrent = chapter.id === currentChapterId;
                  const isRead = readChapterIds.includes(chapter.id);

                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      onClick={() => onSelectChapter(chapter.id)}
                      className="group grid w-full gap-2 py-5 text-left transition-colors sm:grid-cols-12 sm:items-baseline sm:gap-6 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
                      style={{ borderColor: 'var(--hairline)' }}
                    >
                      <div className="sm:col-span-2">
                        <span
                          className="text-xs tabular-nums"
                          style={{
                            color: isCurrent ? 'var(--accent)' : 'var(--ink-subtle)',
                            fontFamily: 'var(--font-mono)'
                          }}
                        >
                          {chapter.numberLabel}
                        </span>
                      </div>

                      <div className="sm:col-span-7">
                        <p
                          className="font-[var(--font-display)] text-2xl font-medium transition-opacity group-hover:opacity-75"
                          style={{ color: 'var(--ink)' }}
                        >
                          {chapter.title}
                        </p>
                        <p
                          className="mt-1 text-sm"
                          style={{ color: 'var(--ink-muted)' }}
                        >
                          {chapter.subtitle}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-4 sm:col-span-3 sm:justify-end">
                        <span
                          className="text-xs tabular-nums"
                          style={{
                            color: 'var(--ink-subtle)',
                            fontFamily: 'var(--font-mono)'
                          }}
                        >
                          {chapter.readMinutes} мин
                        </span>
                        {isRead ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs"
                            style={{
                              color: 'var(--accent)',
                              fontFamily: 'var(--font-mono)'
                            }}
                          >
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Прочитано</span>
                          </span>
                        ) : isCurrent ? (
                          <span
                            className="text-xs"
                            style={{
                              color: 'var(--accent)',
                              fontFamily: 'var(--font-mono)'
                            }}
                          >
                            Текущая
                          </span>
                        ) : null}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>

      {/* Saved Bookmarks */}
      <section
        className="mt-20 border-t pt-12"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div className="mb-6 flex items-center gap-2">
          <Bookmark className="h-4 w-4" style={{ color: 'var(--ink-muted)' }} aria-hidden="true" />
          <h2
            className="font-[var(--font-display)] text-3xl font-medium"
            style={{ color: 'var(--ink)' }}
          >
            Закладки и выписки
          </h2>
        </div>

        {bookmarks.length === 0 ? (
          <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-muted)' }}>
            Пока пусто. В режиме чтения можно сохранить любую главу или
            понравившуюся цитату — они останутся здесь.
          </p>
        ) : (
          <div
            className="divide-y border-t"
            style={{ borderColor: 'var(--hairline)' }}
          >
            {bookmarks.map((bm) => (
              <div
                key={bm.id}
                className="flex flex-col justify-between gap-4 py-5 sm:flex-row sm:items-start"
                style={{ borderColor: 'var(--hairline)' }}
              >
                <div className="max-w-2xl">
                  <button
                    type="button"
                    onClick={() => onSelectChapter(bm.chapterId)}
                    className="text-left text-xs tracking-wide transition-opacity hover:opacity-75 cursor-pointer"
                    style={{
                      color: 'var(--accent)',
                      fontFamily: 'var(--font-mono)'
                    }}
                  >
                    {bm.chapterTitle} · {bm.createdAt}
                  </button>
                  <p
                    className="mt-2 font-[var(--font-serif)] text-base italic leading-relaxed"
                    style={{ color: 'var(--ink)' }}
                  >
                    {bm.excerpt}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onRemoveBookmark(bm.id)}
                  className="inline-flex shrink-0 items-center gap-1.5 text-xs transition-opacity hover:opacity-75 cursor-pointer"
                  style={{
                    color: 'var(--ink-subtle)',
                    fontFamily: 'var(--font-mono)'
                  }}
                  aria-label="Удалить закладку"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Удалить</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
