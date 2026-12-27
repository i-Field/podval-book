import { useCallback, useEffect, useState } from 'react';
import { Header, type AppView } from './components/Header';
import { CoverView } from './components/CoverView';
import { TocView } from './components/TocView';
import { ReaderView } from './components/ReaderView';
import { ArchiveView } from './components/ArchiveView';
import {
  ALL_CHAPTERS,
  BOOK_META,
  buildManuscriptMarkdown,
  getChapterById
} from './data/novel';
import type { BookmarkItem } from './data/novel/types';
import { useBunkerAmbience } from './hooks/useBunkerAmbience';
import { useTelegramMiniApp } from './hooks/useTelegramMiniApp';
import { SUPPORT_CONFIG } from './config/support';
import { downloadEpub, downloadFb2 } from './utils/exporters';

const STORAGE_KEYS = {
  chapter: 'podval_last_chapter',
  read: 'podval_read_chapters',
  bookmarks: 'podval_bookmarks',
  theme: 'podval_theme',
  fontSize: 'podval_font_size',
  completedAt: 'podval_completed_at'
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeView, setActiveView] = useState<AppView>('cover');
  const [currentChapterId, setCurrentChapterId] = useState<string>(() =>
    readStorage<string>(STORAGE_KEYS.chapter, ALL_CHAPTERS[0].id)
  );
  const [readChapterIds, setReadChapterIds] = useState<string[]>(() =>
    readStorage<string[]>(STORAGE_KEYS.read, [])
  );
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>(() =>
    readStorage<BookmarkItem[]>(STORAGE_KEYS.bookmarks, [])
  );
  const [isDark, setIsDark] = useState<boolean>(() =>
    readStorage<boolean>(STORAGE_KEYS.theme, true)
  );
  const [fontSize, setFontSize] = useState<number>(() =>
    readStorage<number>(STORAGE_KEYS.fontSize, 18)
  );
  const [completedAt, setCompletedAt] = useState<string | null>(() =>
    readStorage<string | null>(STORAGE_KEYS.completedAt, null)
  );
  const [scrollProgress, setScrollProgress] = useState(0);

  const ambience = useBunkerAmbience();
  const telegram = useTelegramMiniApp(isDark);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(STORAGE_KEYS.theme, JSON.stringify(isDark));
    } catch {
      // ignore storage errors
    }
  }, [isDark]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.chapter,
        JSON.stringify(currentChapterId)
      );
    } catch {
      // ignore
    }
  }, [currentChapterId]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.read,
        JSON.stringify(readChapterIds)
      );
    } catch {
      // ignore
    }
  }, [readChapterIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.bookmarks,
        JSON.stringify(bookmarks)
      );
    } catch {
      // ignore
    }
  }, [bookmarks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(
        STORAGE_KEYS.fontSize,
        JSON.stringify(fontSize)
      );
    } catch {
      // ignore
    }
  }, [fontSize]);

  useEffect(() => {
    const handleScroll = () => {
      const doc = document.documentElement;
      const scrollTop = window.scrollY || doc.scrollTop;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      setScrollProgress(scrollTop / maxScroll);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, [activeView, currentChapterId]);

  const handleSelectChapter = useCallback((chapterId: string) => {
    setCurrentChapterId(chapterId);
    setActiveView('reader');
  }, []);

  const handleMarkRead = useCallback((chapterId: string) => {
    setReadChapterIds((prev) =>
      prev.includes(chapterId) ? prev : [...prev, chapterId]
    );
  }, []);

  const handleToggleBookmark = useCallback(
    (chapterId: string, chapterTitle: string, excerpt: string) => {
      setBookmarks((prev) => {
        const exists = prev.some(
          (b) => b.chapterId === chapterId && b.excerpt === excerpt
        );
        if (exists) {
          return prev.filter(
            (b) => !(b.chapterId === chapterId && b.excerpt === excerpt)
          );
        }
        const entry: BookmarkItem = {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          chapterId,
          chapterTitle,
          excerpt,
          createdAt: new Date().toLocaleDateString('ru-RU', {
            day: 'numeric',
            month: 'short'
          })
        };
        return [entry, ...prev];
      });
    },
    []
  );

  const handleRemoveBookmark = useCallback((id: string) => {
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  }, []);

  const handleDownloadManuscript = useCallback(() => {
    const markdown = buildManuscriptMarkdown();
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'podval-roman.md';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, []);

  const handleMarkBookComplete = useCallback(() => {
    const label = new Date().toLocaleDateString('ru-RU', {
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    });
    setCompletedAt(label);
    try {
      window.localStorage.setItem(STORAGE_KEYS.completedAt, JSON.stringify(label));
    } catch {
      // ignore
    }
    setReadChapterIds(ALL_CHAPTERS.map((c) => c.id));
  }, []);

  const handleNavigate = useCallback(
    (view: AppView) => {
      telegram.hapticLight();
      setActiveView(view);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [telegram]
  );

  const hasProgress = readChapterIds.length > 0 || currentChapterId !== ALL_CHAPTERS[0].id;
  const lastChapter = getChapterById(currentChapterId);

  return (
    <div
      className="min-h-screen transition-colors duration-200"
      style={{ backgroundColor: 'var(--canvas)', color: 'var(--ink)' }}
    >
      <Header
        activeView={activeView}
        onNavigate={handleNavigate}
        onPrimaryAction={() => setActiveView('reader')}
        hasProgress={hasProgress}
        scrollProgress={scrollProgress}
      />

      {activeView === 'cover' && (
        <CoverView
          onStartReading={() => setActiveView('reader')}
          onSelectChapter={handleSelectChapter}
          onOpenArchive={() => handleNavigate('archive')}
          onDownloadManuscript={handleDownloadManuscript}
          onDownloadFb2={downloadFb2}
          onDownloadEpub={downloadEpub}
          onOpenTelegramUrl={telegram.openTelegramUrl}
          hasProgress={hasProgress}
          lastChapterTitle={lastChapter?.title}
        />
      )}

      {activeView === 'toc' && (
        <TocView
          currentChapterId={currentChapterId}
          readChapterIds={readChapterIds}
          bookmarks={bookmarks}
          onSelectChapter={handleSelectChapter}
          onRemoveBookmark={handleRemoveBookmark}
        />
      )}

      {activeView === 'reader' && (
        <ReaderView
          chapterId={currentChapterId}
          onSelectChapter={handleSelectChapter}
          onMarkRead={handleMarkRead}
          isDark={isDark}
          onToggleTheme={() => setIsDark((prev) => !prev)}
          fontSize={fontSize}
          onChangeFontSize={setFontSize}
          isAmbientPlaying={ambience.isPlaying}
          onToggleAmbient={ambience.toggle}
          bookmarks={bookmarks}
          onToggleBookmark={handleToggleBookmark}
          onDownloadManuscript={handleDownloadManuscript}
          onDownloadFb2={downloadFb2}
          onDownloadEpub={downloadEpub}
          completedAt={completedAt}
          onMarkBookComplete={handleMarkBookComplete}
          onOpenTelegramUrl={telegram.openTelegramUrl}
          onHaptic={telegram.hapticLight}
        />
      )}

      {activeView === 'archive' && <ArchiveView />}

      <footer
        className="no-print border-t py-10"
        style={{ borderColor: 'var(--hairline)' }}
      >
        <div className="mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-4 px-5 sm:flex-row sm:items-center sm:px-8">
          <p
            className="text-xs"
            style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
          >
            {BOOK_META.title} · {BOOK_META.edition} · {BOOK_META.year}
          </p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('toc')}
              className="text-xs transition-opacity hover:opacity-75 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              Оглавление
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('archive')}
              className="text-xs transition-opacity hover:opacity-75 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              Архив дела
            </button>
            <button
              type="button"
              onClick={downloadEpub}
              className="text-xs transition-opacity hover:opacity-75 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              EPUB
            </button>
            <button
              type="button"
              onClick={downloadFb2}
              className="text-xs transition-opacity hover:opacity-75 cursor-pointer"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              FB2
            </button>
            <a
              href={SUPPORT_CONFIG.telegramStarsUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={(e) => {
                if (telegram.openTelegramUrl(SUPPORT_CONFIG.telegramStarsUrl)) {
                  e.preventDefault();
                }
              }}
              className="text-xs transition-opacity hover:opacity-75"
              style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
            >
              Telegram ★
            </a>
            <a
              href={SUPPORT_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs transition-opacity hover:opacity-75"
              style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
            >
              GitHub ★
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
