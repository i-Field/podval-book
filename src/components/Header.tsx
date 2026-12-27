export type AppView = 'cover' | 'toc' | 'reader' | 'archive';

interface HeaderProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onPrimaryAction: () => void;
  hasProgress: boolean;
  scrollProgress: number;
}

const NAV_ITEMS: Array<{ id: AppView; label: string }> = [
  { id: 'cover', label: 'Обложка' },
  { id: 'toc', label: 'Оглавление' },
  { id: 'archive', label: 'Архив' },
  { id: 'reader', label: 'Читать' }
];

export function Header({
  activeView,
  onNavigate,
  onPrimaryAction,
  hasProgress,
  scrollProgress
}: HeaderProps) {
  return (
    <header
      className="sticky top-0 z-40 border-b backdrop-blur-md transition-colors duration-200"
      style={{
        borderColor: 'var(--hairline)',
        backgroundColor: 'color-mix(in srgb, var(--canvas) 88%, transparent)'
      }}
    >
      {activeView === 'reader' && (
        <div
          className="h-[2px] w-full overflow-hidden"
          style={{ backgroundColor: 'transparent' }}
          aria-hidden="true"
        >
          <div
            className="h-full origin-left transition-transform duration-150"
            style={{
              backgroundColor: 'var(--accent)',
              transform: `scaleX(${Math.max(0, Math.min(1, scrollProgress))})`
            }}
          />
        </div>
      )}

      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-4 px-5 sm:gap-8 sm:px-8">
        {/* Zone 1: Single text wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('cover')}
          className="shrink-0 whitespace-nowrap font-[var(--font-display)] text-2xl font-semibold tracking-tight transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-4 cursor-pointer"
          style={{ color: 'var(--ink)' }}
        >
          Подвал
        </button>

        {/* Zone 2: Concise single-line navigation links */}
        <nav
          aria-label="Основная навигация"
          className="hidden items-center gap-6 md:flex"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className="shrink-0 whitespace-nowrap border-b py-1 font-sans text-sm transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4"
                style={{
                  color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                  borderColor: isActive ? 'var(--ink)' : 'transparent',
                  fontFamily: 'var(--font-serif)'
                }}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action */}
        <button
          type="button"
          onClick={onPrimaryAction}
          className="shrink-0 whitespace-nowrap rounded-sm px-4 py-2 text-xs font-medium tracking-wide transition-opacity hover:opacity-90 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2"
          style={{
            backgroundColor: 'var(--ink)',
            color: 'var(--canvas)',
            fontFamily: 'var(--font-mono)'
          }}
        >
          {hasProgress ? 'Продолжить' : 'Открыть книгу'}
        </button>
      </div>

      {/* Compact single-row mobile nav strip only on narrow screens */}
      <nav
        aria-label="Мобильная навигация"
        className="flex items-center justify-around border-t px-2 py-2 md:hidden"
        style={{ borderColor: 'var(--hairline)' }}
      >
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className="shrink-0 whitespace-nowrap px-2 py-1 text-xs transition-colors cursor-pointer"
              style={{
                color: isActive ? 'var(--ink)' : 'var(--ink-muted)',
                fontWeight: isActive ? 600 : 400
              }}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </header>
  );
}
