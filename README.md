# Подвал, или Как управлять городом, не выходя из бункера

> «Я не выходил из подвала. Я выходил из себя. А потом понял, что это одно и то же».

Интерактивное цифровое издание романа-антиутопии: пять частей, десять глав и эпилог с иллюстрациями, заметками на полях, вставками переписок и архивом дела.

**Читать онлайн:** https://i-field.github.io/podval-book/

## Почему был белый экран и как починить за 20 секунд

Сейчас GitHub Pages отдаёт сырой `index.html` из ветки `main` со строкой `<script type="module" src="/src/main.tsx">`, который браузер не умеет запускать без сборки Vite.

Чтобы сайт заработал:

1. Откройте репозиторий на GitHub → **Settings** → **Pages**.
2. В разделе **Build and deployment → Source** переключите с *Deploy from a branch* на **GitHub Actions**.
3. Перейдите во вкладку **Actions** → выберите **Deploy to GitHub Pages** → нажмите **Run workflow** (или просто сделайте любой `push` в `main`).
4. Через минуту обновите https://i-field.github.io/podval-book/.

В `vite.config.ts` уже стоит `base: './'`, а все иллюстрации импортируются как модули.

## Донаты в Telegram Stars и Bitcoin (единый Cloudflare Worker)

Корневой файл [`wrangler.toml`](wrangler.toml) объединяет **сайт книги** (`./dist`) и **серверную часть бота** (`cloudflare-worker/worker.js`) на одном адресе `https://podval-book.qx420.workers.dev/`.

В Cloudflare (**Settings → Variables and Secrets**) добавьте всего **2 секрета**:
- `BOT_TOKEN` (**Secret**) — токен бота от **@BotFather**
- `ADMIN_TELEGRAM_ID` (**Secret**) — ваш числовой Telegram ID (узнать у **@userinfobot**)

(`ALLOWED_ORIGIN` и `BTC_ADDRESS` уже прописаны в `wrangler.toml`.)

Секрет вебхука вычисляется автоматически через **HMAC-SHA256(BOT_TOKEN, ADMIN_TELEGRAM_ID)** — ничего вручную придумывать и вводить токен в браузере не нужно.

После деплоя просто один раз откройте в браузере:
```
https://podval-book.qx420.workers.dev/setup-webhook
```
Воркер сам безопасно привяжет вебхук, пришлёт вам подтверждение в Telegram и начнёт присылать уведомления о каждом новом донате в Stars.

## Локальный запуск

```bash
npm install
npm run dev
npm run build
```

## Поддержать проект

Если книга понравилась — поставьте репозиторию звезду ⭐ на GitHub.
