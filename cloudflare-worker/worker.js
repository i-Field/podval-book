/**
 * Cloudflare Worker для приёма донатов Telegram Stars (XTR) к книге «Подвал».
 *
 * Переменные окружения (задаются через `wrangler secret put` и `wrangler.toml`):
 *   - BOT_TOKEN       (secret): токен бота от @BotFather
 *   - WEBHOOK_SECRET  (secret): случайная строка для проверки X-Telegram-Bot-Api-Secret-Token
 *   - ALLOWED_ORIGIN  (var):    например, https://i-field.github.io
 */

const ALLOWED_AMOUNTS = [10, 25, 50, 100, 250, 500];
const DEFAULT_ORIGIN = 'https://i-field.github.io';

function corsHeaders(env, origin) {
  const allowed = (env.ALLOWED_ORIGIN || DEFAULT_ORIGIN).replace(/\/$/, '');
  const isAllowed = origin === allowed;
  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : allowed,
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Vary': 'Origin',
  };
}

function json(data, status, env, origin) {
  return new Response(JSON.stringify(data), {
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

    if (url.pathname === '/health' && request.method === 'GET') {
      return json({ ok: true, service: 'podval-stars-worker' }, 200, env, origin);
    }

    // 1. Создание ссылки на оплату Telegram Stars для кнопки на сайте
    if (url.pathname === '/create-invoice' && request.method === 'POST') {
      if (!env.BOT_TOKEN) {
        return json({ error: 'BOT_TOKEN is not configured' }, 500, env, origin);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: 'Invalid JSON body' }, 400, env, origin);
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

    // 2. Вебхук Telegram-бота
    if (url.pathname === '/webhook' && request.method === 'POST') {
      if (!env.BOT_TOKEN || !env.WEBHOOK_SECRET) {
        return new Response('Misconfigured', { status: 500 });
      }

      const secretHeader = request.headers.get('X-Telegram-Bot-Api-Secret-Token') || '';
      if (!timingSafeEqual(secretHeader, env.WEBHOOK_SECRET)) {
        return new Response('Forbidden', { status: 403 });
      }

      let update;
      try {
        update = await request.json();
      } catch {
        return new Response('Bad Request', { status: 400 });
      }

      // Команды /start и /donate
      const message = update.message;
      if (message?.text && /^\/(start|donate)\b/i.test(message.text.trim())) {
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: message.chat.id,
          text:
            '«Подвал, или Как управлять городом, не выходя из бункера».\n\n' +
            'Если книга понравилась, можно поддержать автора звёздами Telegram:',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '10 ⭐', callback_data: 'stars:10' },
                { text: '25 ⭐', callback_data: 'stars:25' },
                { text: '50 ⭐', callback_data: 'stars:50' },
                { text: '100 ⭐', callback_data: 'stars:100' },
              ],
            ],
          },
        });
        return new Response('OK', { status: 200 });
      }

      // Нажатие на кнопку с суммой звёзд
      const cq = update.callback_query;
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

      // Подтверждение перед списанием звёзд (обязательно для Telegram Stars)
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

      // Благодарность после успешного доната
      if (message?.successful_payment) {
        const amount = message.successful_payment.total_amount;
        await telegramCall(env.BOT_TOKEN, 'sendMessage', {
          chat_id: message.chat.id,
          text:
            `Спасибо за ${amount} ⭐.\n` +
            'В подвале стало чуть светлее, чем от трёх мониторов.',
        });
        return new Response('OK', { status: 200 });
      }

      return new Response('OK', { status: 200 });
    }

    return new Response('Not Found', { status: 404 });
  },
};
