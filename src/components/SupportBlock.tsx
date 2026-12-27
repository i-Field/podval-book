import { useState } from 'react';
import { Check, Copy, ExternalLink, Sparkles, Star } from 'lucide-react';
import { SUPPORT_CONFIG } from '../config/support';

interface SupportBlockProps {
  compact?: boolean;
  onOpenTelegramUrl?: (url: string) => boolean;
}

const STAR_PRESETS = [10, 25, 50, 100];

export function SupportBlock({ compact = false, onOpenTelegramUrl }: SupportBlockProps) {
  const [copied, setCopied] = useState(false);
  const [selectedStars, setSelectedStars] = useState<number>(25);
  const [isCreatingInvoice, setIsCreatingInvoice] = useState(false);
  const [invoiceError, setInvoiceError] = useState<string | null>(null);
  const [invoiceUrl, setInvoiceUrl] = useState<string | null>(null);
  const [thanked, setThanked] = useState(false);

  const handleCopyBtc = () => {
    if (!SUPPORT_CONFIG.bitcoinAddress) return;
    navigator.clipboard?.writeText(SUPPORT_CONFIG.bitcoinAddress).catch(() => {});
    setCopied(true);
    setThanked(true);
    window.setTimeout(() => setCopied(false), 2200);
  };

  const handleTelegramLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    url: string
  ) => {
    setThanked(true);
    if (onOpenTelegramUrl && onOpenTelegramUrl(url)) {
      e.preventDefault();
    }
  };

  const handleCreateStarsInvoice = async () => {
    if (!SUPPORT_CONFIG.starsWorkerUrl) return;
    setIsCreatingInvoice(true);
    setInvoiceError(null);
    setInvoiceUrl(null);

    try {
      const endpoint = `${SUPPORT_CONFIG.starsWorkerUrl.replace(/\/$/, '')}/create-invoice`;
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount: selectedStars }),
      });
      const data = (await res.json()) as { invoiceUrl?: string; error?: string };
      if (
        !res.ok ||
        typeof data.invoiceUrl !== 'string' ||
        !data.invoiceUrl.startsWith('https://t.me/')
      ) {
        throw new Error(data.error || 'Не удалось создать счёт.');
      }
      setInvoiceUrl(data.invoiceUrl);
    } catch (err) {
      setInvoiceError(
        err instanceof Error ? err.message : 'Ошибка соединения с сервером оплаты.'
      );
    } finally {
      setIsCreatingInvoice(false);
    }
  };

  return (
    <section
      className={compact ? 'mt-12 border-t pt-10' : 'mt-20 border-t pt-12'}
      style={{ borderColor: 'var(--hairline)' }}
    >
      <div className="flex flex-col justify-between gap-8 lg:flex-row lg:items-start">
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
            Можно поставить звезду на GitHub, отправить Telegram Stars или
            пополнить холодный кошелёк автора напрямую — как в самой книге.
          </p>
          {thanked && (
            <p
              className="mt-3 font-[var(--font-serif)] text-xs italic"
              style={{ color: 'var(--accent)' }}
            >
              Спасибо, что заглянули поддержать книгу — в подвале стало чуть светлее.
            </p>
          )}
        </div>

        <div className="flex flex-col gap-4 lg:items-end">
          <div className="flex flex-wrap items-center gap-4">
            <a
              href={SUPPORT_CONFIG.githubRepoUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setThanked(true)}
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
                onClick={(e) =>
                  handleTelegramLinkClick(e, SUPPORT_CONFIG.telegramStarsUrl)
                }
                className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2"
                style={{
                  borderColor: 'var(--accent)',
                  color: 'var(--accent)',
                  fontFamily: 'var(--font-mono)'
                }}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>@podval_book_bot ★</span>
                <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
              </a>
            )}
          </div>

          {SUPPORT_CONFIG.starsWorkerUrl && (
            <div className="flex flex-wrap items-center gap-3">
              <div
                className="inline-flex items-center rounded-sm border p-1"
                style={{
                  borderColor: 'var(--hairline)',
                  backgroundColor: 'var(--surface)'
                }}
              >
                {STAR_PRESETS.map((amount) => {
                  const active = selectedStars === amount;
                  return (
                    <button
                      key={amount}
                      type="button"
                      onClick={() => {
                        setSelectedStars(amount);
                        setInvoiceUrl(null);
                        setInvoiceError(null);
                      }}
                      className="shrink-0 whitespace-nowrap rounded-sm px-2.5 py-1 text-xs tabular-nums transition-colors cursor-pointer"
                      style={{
                        backgroundColor: active ? 'var(--ink)' : 'transparent',
                        color: active ? 'var(--canvas)' : 'var(--ink-muted)',
                        fontFamily: 'var(--font-mono)'
                      }}
                    >
                      {amount} ★
                    </button>
                  );
                })}
              </div>

              {invoiceUrl ? (
                <a
                  href={invoiceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={(e) => handleTelegramLinkClick(e, invoiceUrl)}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-80"
                  style={{
                    borderColor: 'var(--accent)',
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Оплатить {selectedStars} ★ в Telegram</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              ) : (
                <button
                  type="button"
                  disabled={isCreatingInvoice}
                  onClick={handleCreateStarsInvoice}
                  className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50 cursor-pointer"
                  style={{
                    borderColor: 'var(--accent)',
                    color: 'var(--accent)',
                    fontFamily: 'var(--font-mono)'
                  }}
                >
                  <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {isCreatingInvoice
                      ? 'Готовим счёт…'
                      : `Подарить ${selectedStars} ★`}
                  </span>
                </button>
              )}

              {invoiceError && (
                <p
                  className="w-full text-xs lg:text-right"
                  style={{ color: 'var(--ink-muted)', fontFamily: 'var(--font-mono)' }}
                >
                  {invoiceError}
                </p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Direct Bitcoin Cold Wallet Strip */}
      {SUPPORT_CONFIG.bitcoinAddress && (
        <div
          className="mt-8 flex flex-col justify-between gap-4 rounded-sm border p-5 sm:flex-row sm:items-center"
          style={{
            borderColor: 'var(--hairline)',
            backgroundColor: 'var(--surface)'
          }}
        >
          <div className="min-w-0">
            <p
              className="text-xs tracking-wide"
              style={{ color: 'var(--ink-subtle)', fontFamily: 'var(--font-mono)' }}
            >
              Прямой перевод · Сеть Bitcoin (BTC)
            </p>
            <p
              className="mt-1.5 break-all text-xs sm:text-sm"
              style={{ color: 'var(--ink)', fontFamily: 'var(--font-mono)' }}
            >
              {SUPPORT_CONFIG.bitcoinAddress}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={handleCopyBtc}
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-sm border px-4 py-2 text-xs font-medium transition-opacity hover:opacity-80 cursor-pointer"
              style={{
                borderColor: 'var(--hairline)',
                backgroundColor: 'var(--canvas)',
                color: 'var(--ink)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" style={{ color: 'var(--accent)' }} aria-hidden="true" />
                  <span>Скопировано</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Скопировать адрес</span>
                </>
              )}
            </button>

            <a
              href={`bitcoin:${SUPPORT_CONFIG.bitcoinAddress}`}
              onClick={() => setThanked(true)}
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b pb-1 text-xs transition-opacity hover:opacity-75"
              style={{
                borderColor: 'var(--accent)',
                color: 'var(--accent)',
                fontFamily: 'var(--font-mono)'
              }}
            >
              <span>Открыть кошелёк</span>
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          </div>
        </div>
      )}
    </section>
  );
}
