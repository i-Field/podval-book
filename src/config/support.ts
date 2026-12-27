export const SUPPORT_CONFIG = {
  /**
   * Ссылка на репозиторий GitHub для поддержки звёздами (Star).
   */
  githubRepoUrl: 'https://github.com/i-field/podval-book',

  /**
   * URL вашего Cloudflare Worker (из папки cloudflare-worker/) для прямой
   * оплаты Telegram Stars с сайта, например:
   * 'https://podval-stars-worker.<subdomain>.workers.dev'
   */
  starsWorkerUrl: '',

  /**
   * Либо простая прямая ссылка на Telegram-бота / Tribute / пост с реакциями-звёздами:
   * например, 'https://t.me/your_podval_bot?start=donate'
   */
  telegramStarsUrl: '',

  /**
   * Опциональный адрес холодного кошелька (BTC) в духе книги.
   */
  bitcoinAddress: ''
};
