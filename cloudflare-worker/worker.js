/**
 * Cloudflare Worker для книги «Подвал»:
 *   - Раздаёт статический сайт книги (env.ASSETS)
 *   - Принимает донаты Telegram Stars (XTR) и показывает Bitcoin-адрес
 *   - Криптографически выводит webhook secret через HMAC-SHA256(BOT_TOKEN, ADMIN_TELEGRAM_ID)
 *   - При вызове /setup-webhook автоматически настраивает вебхук, описание,
 *     команды и кнопку меню Mini App в Telegram
 */

const ALLOWED_AMOUNTS = [10, 25, 50, 100, 250, 500];
const DEFAULT_APP_URL = 'https://podval-book.qx420.workers.dev';
const DEFAULT_ORIGINS = [
  'https://podval-book.qx420.workers.dev',
  'https://i-field.github.io',
];
const MAX_BODY_BYTES = 65536;
const encoder = new TextEncoder();

function getCanonicalAppUrl(env) {
  const candidate = String(env.PUBLIC_APP_URL || DEFAULT_APP_URL).trim().replace(/\/$/, '');
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'https:') {
      return parsed.origin;
    }
  } catch {
    // fallback below
  }
  return DEFAULT_APP_URL;
}

function getAllowedOrigins(env) {
  const configured = String(env.ALLOWED_ORIGIN || '')
    .split(',')
    .map((s) => s.trim().replace(/\/$/, ''))
    .filter(Boolean);
  return configured.length > 0 ? configured : DEFAULT_ORIGINS;
}

function corsHeaders(env, origin) {
  const headers = {
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Cache-Control': 'no-store',
    Vary: 'Origin',
  };
  if (origin && getAllowedOrigins(env).includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
  }
  return headers;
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

async function readJsonLimited(request) {
  const lenHeader = request.headers.get('Content-Length');
  if (lenHeader && Number(lenHeader) > MAX_BODY_BYTES) {
    return { error: 'Payload Too Large', status: 413 };
  }
  const text = await request.text();
  if (text.length > MAX_BODY_BYTES) {
    return { error: 'Payload Too Large', status: 413 };
  }
  try {
    return { data: JSON.parse(text) };
  } catch {
    return { error: 'Invalid JSON', status: 400 };
  }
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

function buildMainKeyboard(env, appUrl) {
  const keyboard = [
    [{ text: '📖 Читать книгу «Подвал»', web_app: { url: `${appUrl}/` } }],
    [
      { text: '10 ⭐', callback_data: 'stars:10' },
      { text: '25 ⭐', callback_data: 'stars:25' },
      { text: '50 ⭐', callback_data: 'stars:50' },
      { text: '100 ⭐', callback_data: 'stars:100' },
    ],
  ];
  if (env.BTC_ADDRESS) {
    keyboard.push([{ text: '₿ Поддержать в Bitcoin (BTC)', callback_data: 'btc' }]);
  }
  return keyboard;
}

async function sendWelcome(env, chatId, appUrl) {
  const caption =
    '«Подвал, или Как управлять городом, не выходя из бункера»\n\n' +
    'Киберпанк-триллер о человеке, который 10 лет не выходит из подвала и управляет городом через сеть, биткоины и чужие глаза.\n\n' +
    'Нажмите «Читать книгу» ниже — или поддержите автора звёздами Telegram' +
    (env.BTC_ADDRESS ? ' и Bitcoin.' : '.');

  const replyMarkup = { inline_keyboard: buildMainKeyboard(env, appUrl) };

  // Пробуем отправить с обложкой-превью; если картинка ещё не задеплоена, падаем на текст
  const photoRes = await telegramCall(env.BOT_TOKEN, 'sendPhoto', {
    chat_id: chatId,
    photo: `${appUrl}/tg-preview.jpg`,
    caption,
    reply_markup: replyMarkup,
  });

  if (!photoRes.ok) {
    await telegramCall(env.BOT_TOKEN, 'sendMessage', {
      chat_id: chatId,
      text: caption,
      reply_markup: replyMarkup,
    });
  }
}

async function configureBotProfile(env, appUrl) {
  await Promise.all([
    telegramCall(env.BOT_TOKEN, 'setMyShortDescription', {
      short_description:
        'Официальный бот романа «Подвал». Читать книгу, архив дела и поддержка автора (Stars и BTC).',
    }),
    telegramCall(env.BOT_TOKEN, 'setMyDescription', {
      description:
        '«Я не выходил из подвала. Я выходил из себя. А потом понял, что это одно и то же».\n\n' +
        'Киберпанк-триллер в 5 частях с иллюстрациями, заметками на полях, режимом чтения и архивом дела. Нажмите «Старт», чтобы открыть книгу.',
    }),
    telegramCall(env.BOT_TOKEN, 'setMyCommands', {
      commands: [
        { command: 'start', description: 'Открыть меню и обложку книги' },
        { command: 'book', description: 'Читать роман «Подвал»' },
        { command: 'donate', description: 'Поддержать звёздами Telegram' },
        { command: 'btc', description: 'Bitcoin-кошелёк автора' },
      ],
    }),
    telegramCall(env.BOT_TOKEN, 'setChatMenuButton', {
      menu_button: {
        type: 'web_app',
        text: 'Читать книгу',
        web_app: { url: `${appUrl}/` },
      },
    }),
  ]);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin') || '';
    const appUrl = getCanonicalAppUrl(env);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(env, origin) });
    }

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

    // Идемпотентная безопасная настройка вебхука и профиля бота (без ввода токена в браузере)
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

      const webhookUrl = `${appUrl}/webhook`;
      const secretToken = await deriveWebhookSecret(env);
      const info = await telegramCall(env.BOT_TOKEN, 'getWebhookInfo', {});
      const alreadyBound = info.ok && info.result?.url === webhookUrl;

      if (!alreadyBound || request.method === 'POST') {
        const setRes = await telegramCall(env.BOT_TOKEN, 'setWebhook', {
          url: webhookUrl,
          secret_token: secretToken,
          allowed_updates: ['message', 'callback_query', 'pre_checkout_query'],
        });

        if (!setRes.ok) {
          return json(
            { ok: false, error: 'Не удалось привязать вебхук к Telegram.' },
            502,
            env,
            origin
          );
        }

        await configureBotProfile(env, appUrl);

        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: String(env.ADMIN_TELEGRAM_ID).trim(),
          text:
            '✅ Бот «Подвал» настроен и привязан.\n' +
            'Обновлены: вебхук, описание, команды и кнопка меню «Читать книгу».',
        });
      }

      return json(
        {
          ok: true,
          configured: true,
          alreadyBound,
          message: alreadyBound
            ? 'Бот уже привязан. Для принудительного обновления профиля отправьте POST на этот адрес.'
            : 'Вебхук, команды, описание и кнопка меню успешно настроены.',
        },
        200,
        env,
        origin
      );
    }

    // 1. Создание ссылки на оплату Telegram Stars для кнопки на сайте
    if (url.pathname === '/create-invoice' && request.method === 'POST') {
      if (origin && !getAllowedOrigins(env).includes(origin)) {
        return json({ error: 'Запрос с этого домена запрещён.' }, 403, env, origin);
      }

      if (!env.BOT_TOKEN) {
        return json({ error: 'Сервис оплаты не настроен.' }, 500, env, origin);
      }

      const parsed = await readJsonLimited(request);
      if (parsed.error) {
        return json({ error: parsed.error }, parsed.status, env, origin);
      }

      const amount = Number(parsed.data?.amount);
      if (!Number.isInteger(amount) || !ALLOWED_AMOUNTS.includes(amount)) {
        return json(
          { error: 'Недопустимая сумма.', allowed: ALLOWED_AMOUNTS },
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

      if (
        !tg.ok ||
        typeof tg.result !== 'string' ||
        !tg.result.startsWith('https://t.me/')
      ) {
        return json(
          { error: 'Не удалось создать счёт Telegram Stars.' },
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

      const parsed = await readJsonLimited(request);
      if (parsed.error) {
        return new Response(parsed.error, { status: parsed.status });
      }
      const update = parsed.data;

      const message = update.message;
      if (message?.text && message.chat?.id) {
        const cmd = message.text.trim().split(/\s+/)[0].split('@')[0].toLowerCase();
        if (cmd === '/start' || cmd === '/book') {
          await sendWelcome(env, message.chat.id, appUrl);
          return new Response('OK', { status: 200 });
        }
        if (cmd === '/donate') {
          await telegramCall(env.BOT_TOKEN, 'sendMessage', {
            chat_id: message.chat.id,
            text: 'Выберите сумму поддержки звёздами Telegram:',
            reply_markup: { inline_keyboard: buildMainKeyboard(env, appUrl) },
          });
          return new Response('OK', { status: 200 });
        }
        if (cmd === '/btc' && env.BTC_ADDRESS) {
          await telegramCall(env.BOT_TOKEN, 'sendMessage', {
            chat_id: message.chat.id,
            text:
              'Прямой перевод в сети Bitcoin (BTC):\n\n' +
              `${env.BTC_ADDRESS}\n\n` +
              'Спасибо за поддержку. В подвале это ценят.',
          });
          return new Response('OK', { status: 200 });
        }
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

      // Строгая проверка суммы и валюты перед подтверждением списания Stars
      if (update.pre_checkout_query) {
        const pcq = update.pre_checkout_query;
        const match =
          typeof pcq.invoice_payload === 'string'
            ? /^podval_stars_(\d+)_\d+$/.exec(pcq.invoice_payload)
            : null;
        const expectedAmount = match ? Number(match[1]) : -1;
        const valid =
          pcq.currency === 'XTR' &&
          ALLOWED_AMOUNTS.includes(expectedAmount) &&
          pcq.total_amount === expectedAmount;

        await telegramCall(env.BOT_TOKEN, 'answerPreCheckoutQuery', {
          pre_checkout_query_id: pcq.id,
          ok: valid,
          ...(valid ? {} : { error_message: 'Некорректные параметры платежа.' }),
        });
        return new Response('OK', { status: 200 });
      }

      if (message?.successful_payment && message.chat?.id) {
        const amount = message.successful_payment.total_amount;
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: message.chat.id,
          text:
            `Спасибо за ${amount} ⭐.\n` +
            'В подвале стало чуть светлее, чем от трёх мониторов.',
        });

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

    // Статический сайт книги с базовыми заголовками безопасности
    if (env.ASSETS) {
      const assetRes = await env.ASSETS.fetch(request);
      const headers = new Headers(assetRes.headers);
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
      return new Response(assetRes.body, {
        status: assetRes.status,
        statusText: assetRes.statusText,
        headers,
      });
    }

    return new Response('Not Found', { status: 404 });
  },
};
