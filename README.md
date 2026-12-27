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

## Донаты в Telegram Stars (Cloudflare Worker + Бот)

В папке [`cloudflare-worker/`](cloudflare-worker/) лежит готовый бесплатный обработчик для приёма **Telegram Stars (`XTR`)** без своего сервера:

1. Создайте бота в **@BotFather** (`/newbot`) и сохраните `BOT_TOKEN`.
2. Установите Cloudflare Wrangler и задеплойте воркер:
   ```bash
   cd cloudflare-worker
   npx wrangler login
   npx wrangler secret put BOT_TOKEN
   npx wrangler secret put WEBHOOK_SECRET   # любая длинная случайная строка
   npx wrangler deploy
   ```
3. Привяжите вебхук к боту (подставьте ваш токен, URL воркера и `WEBHOOK_SECRET`):
   ```bash
   curl -X POST "https://api.telegram.org/bot<BOT_TOKEN>/setWebhook" \
     -H "Content-Type: application/json" \
     -d '{"url":"https://<YOUR_WORKER>.workers.dev/webhook","secret_token":"<WEBHOOK_SECRET>"}'
   ```
4. Вставьте URL воркера в `starsWorkerUrl` в файле [`src/config/support.ts`](src/config/support.ts) (и при желании прямую ссылку на бота в `telegramStarsUrl`).

После этого на обложке и в конце книги автоматически появятся кнопки **10 / 25 / 50 / 100 ★**, которые создают официальный счёт Telegram Stars прямо из браузера, а сам бот принимает `/start` и `/donate`.

## Локальный запуск

```bash
npm install
npm run dev
npm run build
```

## Поддержать проект

Если книга понравилась — поставьте репозиторию звезду ⭐ на GitHub.
