/**
 * Cloudflare Worker для книги «Подвал»:
 *   - Раздаёт статический сайт книги (env.ASSETS, если подключена папка dist)
 *   - Принимает донаты Telegram Stars (XTR) и показывает Bitcoin-адрес
 *   - Криптографически выводит webhook secret через HMAC-SHA256(BOT_TOKEN, ADMIN_TELEGRAM_ID)
 *     — не нужно вводить BOT_TOKEN в браузере или придумывать отдельный секрет!
 *
 * Переменные окружения в Cloudflare → Settings → Variables and Secrets:
 *   - BOT_TOKEN          (Secret): токен бота от @BotFather
 *   - ADMIN_TELEGRAM_ID  (Secret или Text): ваш числовой Telegram ID (узнать можно у @userinfobot)
 *   - BTC_ADDRESS        (Text):   bc1qq2qqt3yx62w6fhu8wskxmdy33pkuvw0uc0nxgv
 *   - ALLOWED_ORIGIN     (Text):   https://podval-book.qx420.workers.dev,https://i-field.github.io
 */

const ALLOWED_AMOUNTS = [10, 25, 50, 100, 250, 500];
const DEFAULT_ORIGINS = [
  'https://podval-book.qx420.workers.dev',
  'https://i-field.github.io',
];
const encoder = new TextEncoder();

function resolveAllowedOrigin(env, origin) {
  const configured = (env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  const allowList = configured.length > 0 ? configured : DEFAULT_ORIGINS;
  return allowList.includes(origin) ? origin : allowList[0];
}

function corsHeaders(env, origin) {
  return {
    'Access-Control-Allow-Origin': resolveAllowedOrigin(env, origin),
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    Vary: 'Origin',
  };
}

function json(data, status, env, origin) {
  return new Response(JSON.stringify(data, null, 2), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(env, origin),
    },
  });
}

async function telegramCall(token, method, payload) {
  const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

function timingSafeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) {
    return false;
  }
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Криптографическая привязка секрета вебхука к BOT_TOKEN и ADMIN_TELEGRAM_ID.
 * Возвращает 64-символьную hex-строку, допустимую для Telegram secret_token.
 */
async function deriveWebhookSecret(env) {
  if (env.WEBHOOK_SECRET && String(env.WEBHOOK_SECRET).trim().length >= 16) {
    return String(env.WEBHOOK_SECRET).trim();
  }
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(String(env.BOT_TOKEN)),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const context = `podval-webhook-v1:${String(env.ADMIN_TELEGRAM_ID || 'public')}`;
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(context));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function invoicePayloadForAmount(amount) {
  return {
    title: 'Поддержать книгу «Подвал»',
    description: `Добровольная благодарность автору романа (${amount} Telegram Stars).`,
    payload: `podval_stars_${amount}_${Date.now()}`,
    provider_token: '',
    currency: 'XTR',
    prices: [{ label: `Поддержка · ${amount} ⭐`, amount }],
  };
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, origin) });
    }

    // Проверка состояния воркера (без раскрытия секретов)
    if (url.pathname === '/health' && request.method === 'GET') {
      return json(
        {
          ok: true,
          service: 'podval-stars-worker',
          botConfigured: Boolean(env.BOT_TOKEN),
          adminIdConfigured: Boolean(env.ADMIN_TELEGRAM_ID),
          btcConfigured: Boolean(env.BTC_ADDRESS),
        },
        200,
        env,
        origin
      );
    }

    // Безопасная привязка вебхука без ввода BOT_TOKEN в браузере:
    // воркер сам подписывает secret_token через HMAC-SHA256 и регистрирует свой /webhook
    if (
      url.pathname === '/setup-webhook' &&
      (request.method === 'GET' || request.method === 'POST')
    ) {
      if (!env.BOT_TOKEN || !env.ADMIN_TELEGRAM_ID) {
        return json(
          {
            ok: false,
            error:
              'Добавьте в Cloudflare → Settings → Variables and Secrets значения BOT_TOKEN и ADMIN_TELEGRAM_ID.',
          },
          400,
          env,
          origin
        );
      }

      const webhookUrl = `${url.origin}/webhook`;
      const secretToken = await deriveWebhookSecret(env);

      // Проверяем текущую привязку, чтобы не спамить Telegram API
      const info = await telegramCall(env.BOT_TOKEN, 'getWebhookInfo', {});
      const alreadyBound = info.ok && info.result?.url === webhookUrl;

      const setRes = await telegramCall(env.BOT_TOKEN, 'setWebhook', {
        url: webhookUrl,
        secret_token: secretToken,
        allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
      });

      if (!setRes.ok) {
        return json(
          { ok: false, error: setRes.description || 'Telegram отклонил привязку вебхука' },
          502,
          env,
          origin
        );
      }

      if (!alreadyBound) {
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: String(env.ADMIN_TELEGRAM_ID).trim(),
          text:
            '✅ Вебхук книги «Подвал» успешно привязан.\n' +
            `Адрес: ${webhookUrl}\n` +
            'Защита: HMAC-SHA256 (BOT_TOKEN + ADMIN_TELEGRAM_ID).',
        });
      }

      return json(
        {
          ok: true,
          webhookUrl,
          security: 'HMAC-SHA256(BOT_TOKEN, ADMIN_TELEGRAM_ID)',
          alreadyBound,
          message: 'Вебхук успешно привязан к боту и вашему Telegram ID.',
        },
        200,
        env,
        origin
      );
    }

    // 1. Создание ссылки на оплату Telegram Stars для кнопки на сайте
    if (url.pathname === '/create-invoice' && request.method === 'POST') {
      if (!env.BOT_TOKEN) {
        return json({ error: 'BOT_TOKEN не задан в настройках воркера' }, 500, env, origin);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Некорректный JSON' }, 400, env, origin);
      }

      const amount = Number(body?.amount);
      if (!Number.isInteger(amount) || !ALLOWED_AMOUNTS.includes(amount)) {
        return json(
          { error: 'Недопустимая сумма', allowed: ALLOWED_AMOUNTS },
          400,
          env,
          origin
        );
      }

      const tg = await telegramCall(
        env.BOT_TOKEN,
        'createInvoiceLink',
        invoicePayloadForAmount(amount)
      );

      if (!tg.ok || !tg.result) {
        return json(
          { error: tg.description || 'Не удалось создать счёт Telegram Stars' },
          502,
          env,
          origin
        );
      }

      return json({ invoiceUrl: tg.result, amount }, 200, env, origin);
    }

    // 2. Вебхук Telegram-бота (проверяется криптографический HMAC-секрет)
    if (url.pathname === '/webhook' && request.method === 'POST') {
      if (!env.BOT_TOKEN) {
        return new Response('Misconfigured', { status: 500 });
      }

      const expectedSecret = await deriveWebhookSecret(env);
      const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
      if (!timingSafeEqual(secretHeader, expectedSecret)) {
        return new Response('Forbidden', { status: 403 });
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return new Response('Bad Request', { status: 400 });
      }

      const message = update.message;
      if (message?.text && /^\/(start|donate|btc)\b/i.test(message.text.trim())) {
        const btcAddress = env.BTC_ADDRESS || '';
        const keyboard = [
          [
            { text: '10 ⭐', callback_data: 'stars:10' },
            { text: '25 ⭐', callback_data: 'stars:25' },
            { text: '50 ⭐', callback_data: 'stars:50' },
            { text: '100 ⭐', callback_data: 'stars:100' },
          ],
        ];
        if (btcAddress) {
          keyboard.push([{ text: '₿ Поддержать в Bitcoin (BTC)', callback_data: 'btc' }]);
        }
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: message.chat.id,
          text:
            '«Подвал, или Как управлять городом, не выходя из бункера».\n\n' +
            'Если книга понравилась, можно поддержать автора звёздами Telegram' +
            (btcAddress ? ' или прямым переводом в Bitcoin:' : ':'),
          reply_markup: { inline_keyboard: keyboard },
        });
        return new Response('OK', { status: 200 });
      }

      const cq = update.callback_query;
      if (cq?.data === 'btc') {
        await telegramCall(env.BOT_TOKEN, 'answerCallbackQuery', {
          callback_query_id: cq.id,
        });
        if (env.BTC_ADDRESS && cq.message?.chat?.id) {
          await telegramCall(env.BOT_TOKEN, 'sendMessage', {
            chat_id: cq.message.chat.id,
            text:
              'Прямой перевод в сети Bitcoin (BTC):\n\n' +
              `${env.BTC_ADDRESS}\n\n` +
              'Спасибо за поддержку. В подвале это ценят.',
          });
        }
        return new Response('OK', { status: 200 });
      }

      if (cq?.data?.startsWith('stars:')) {
        const amount = Number(cq.data.split(':')[1]);
        await telegramCall(env.BOT_TOKEN, 'answerCallbackQuery', {
          callback_query_id: cq.id,
        });
        if (ALLOWED_AMOUNTS.includes(amount) && cq.message?.chat?.id) {
          await telegramCall(env.BOT_TOKEN, 'sendInvoice', {
            chat_id: cq.message.chat.id,
            ...invoicePayloadForAmount(amount),
          });
        }
        return new Response('OK', { status: 200 });
      }

      if (update.pre_checkout_query) {
        const pcq = update.pre_checkout_query;
        const valid =
          pcq.currency === 'XTR' &&
          typeof pcq.invoice_payload === 'string' &&
          pcq.invoice_payload.startsWith('podval_stars_');

        await telegramCall(env.BOT_TOKEN, 'answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: valid,
          ...(valid ? {} : { error_message: 'Некорректный платёж.' }),
        });
        return new Response('OK', { status: 200 });
      }

      if (message?.successful_payment) {
        const amount = message.successful_payment.total_amount;
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: message.chat.id,
          text:
            `Спасибо за ${amount} ⭐.\n` +
            'В подвале стало чуть светлее, чем от трёх мониторов.',
        });

        // Уведомление автору на ADMIN_TELEGRAM_ID
        if (env.ADMIN_TELEGRAM_ID) {
          const fromUser = message.from?.username
            ? `@${message.from.username}`
            : message.from?.first_name || 'читатель';
          await telegramCall(env.BOT_TOKEN, 'sendMessage', {
            chat_id: String(env.ADMIN_TELEGRAM_ID).trim(),
            text: `⭐ Новый донат для «Подвала»: ${amount} Telegram Stars от ${fromUser}.`,
          });
        }
        return new Response('OK', { status: 200 });
      }

      return new Response('OK', { status: 200 });
    }

    // Статический сайт книги (если запущен как единый Worker с Static Assets)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response('Not Found', { status: 404 });
  },
};
