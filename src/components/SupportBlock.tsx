import { useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles, Star } from 'lucide-react';
import { SUPPORT_CONFIG } from '../config/support';

interface SupportBlockProps {
  compact?: boolean;
}

export function SupportBlock({ compact = false }: SupportBlockProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyBtc = () => {
    if (!SUPPORT_CONFIG.bitcoinAddress) return;
    navigator.clipboard?.writeText(SUPPORT_CONFIG.bitcoinAddress).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <section
      className={compact ? 'mt-16 border-t pt-10' : 'mt-20 border-t pt-12'}
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
        <div className="max-w-lg">
          <p
            className="text-xs tracking-wide"
            style={{ color: 'var(--accent)', fontFamily: 'var(--font-mono)' }}
          >
            Поддержать книгу
          </p>
          <h2
            className="mt-2 font-[var(--font-display)] text-2xl font-medium sm:text-3xl"
            style={{ color: 'var(--ink)' }}
          >
            Понравился «Подвал»?
          </h2>
          <p
            className="mt-2 text-sm leading-relaxed"
            style={{ color: 'var(--ink-muted)' }}
          >
            Самая простая благодарность — звезда на GitHub. Это помогает книге
            находить новых читателей без рекламы и лишних посредников.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <a
            href={SUPPORT_CONFIG.githubRepoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
            style={{
              backgroundColor: 'var(--ink)',
              color: 'var(--canvas)',
              fontFamily: 'var(--font-mono)'
            }}
          >
            <Star className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Поставить звезду на GitHub</span>
            <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
          </a>

          {SUPPORT_CONFIG.telegramStarsUrl && (
            <a
              href={SUPPORT_CONFIG.telegramStarsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Telegram Stars</span>
              <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
            </a>
          )}

          {SUPPORT_CONFIG.bitcoinAddress && (
            <button
              type="button"
              onClick={handleCopyBtc}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b pb-1 text-xs transition-opacity hover:opacity-75 cursor-pointer"
              style={{
                borderColor: 'var(--hairline)',
                color: 'var(--ink-muted)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>BTC скопирован</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Поддержать в BTC</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
