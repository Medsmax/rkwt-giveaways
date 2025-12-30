Розыгрыши РКВТ — Telegram Mini App (TMA) + Backend (Node.js) + SplashScreen (1:1)

Структура:
  /backend  — Express + Prisma + Telegram Bot API (polling) + Admin panel
  /frontend — React/Vite Mini App (со SplashScreen по картинке)

──────────────────────────────────────────────────────────────────────────────
1) Подготовка Telegram-бота
──────────────────────────────────────────────────────────────────────────────
1) Создайте бота через @BotFather и получите BOT_TOKEN.
2) У бота должен быть username (например rkwt_giveaways_bot) — он нужен для реф-ссылки.
3) Добавьте бота в каналы/супергруппы, где хотите проверять подписку.
   Важно: для приватных каналов чаще всего нужно добавить бота админом,
   иначе getChatMember может не видеть статус пользователя.

──────────────────────────────────────────────────────────────────────────────
2) Локальный запуск (проверка перед деплоем)
──────────────────────────────────────────────────────────────────────────────
Backend:
  cd backend
  cp .env.example .env
  npm i
  npx prisma generate
  # SQLite для локального запуска:
  npx prisma db push
  npm run dev

Frontend:
  cd frontend
  cp .env.example .env
  npm i
  npm run dev

В .env фронта:
  VITE_BACKEND_URL=http://localhost:10000
  VITE_BOT_USERNAME=YOUR_BOT_USERNAME

──────────────────────────────────────────────────────────────────────────────
3) Деплой на Render.com (рекомендации, чтобы без ошибок)
──────────────────────────────────────────────────────────────────────────────
ВАЖНО ПРО БД:
- SQLite на Render без диска = данные могут пропадать при рестарте/деплое.
- Рекомендуется Render Postgres (надёжно), а Prisma сама подхватит DATABASE_URL.
Ниже — два варианта: “быстро” (SQLite) и “правильно” (Postgres).

──────────────────────────────────────────────────────────────────────────────
3.1) Вариант A (РЕКОМЕНДУЕТСЯ): Render Postgres + Backend Web Service
──────────────────────────────────────────────────────────────────────────────
A) Создайте базу Render Postgres:
- Render → New → PostgreSQL
- После создания скопируйте “Internal Database URL” или обычный DATABASE_URL

B) Backend (Web Service):
- Render → New → Web Service → подключите репозиторий
- Root Directory: backend
- Build Command:
    npm install && npx prisma generate && npx prisma migrate deploy
  (Если миграций ещё нет, можно заменить на: npx prisma db push)
- Start Command:
    npm start

Environment Variables (backend):
  BOT_TOKEN=...
  ADMIN_SECRET=... (любой длинный секрет)
  DATABASE_URL=postgresql://...
  WEBAPP_URL=https://YOUR-FRONTEND.onrender.com
  BACKEND_PUBLIC_URL=https://YOUR-BACKEND.onrender.com

Совет:
- Если используете Free tier и сервис “засыпает”, бот на polling будет работать нестабильно.
  Для стабильности нужен план без сна (или вынести бота на отдельный always-on процесс).

──────────────────────────────────────────────────────────────────────────────
3.2) Вариант B (быстро, но НЕ рекомендовано): SQLite в Web Service
──────────────────────────────────────────────────────────────────────────────
Backend (Web Service):
- Root Directory: backend
- Build Command:
    npm install && npx prisma generate && npx prisma db push
- Start Command:
    npm start

Environment Variables:
  DATABASE_URL=file:./dev.db
  BOT_TOKEN=...
  ADMIN_SECRET=...
  WEBAPP_URL=...
  BACKEND_PUBLIC_URL=...

Минус: данные могут сбрасываться при рестартах. Если хотите сохранять SQLite —
нужен Persistent Disk и путь вида file:/var/data/dev.db (и монтирование диска).

──────────────────────────────────────────────────────────────────────────────
3.3) Frontend (Static Site)
──────────────────────────────────────────────────────────────────────────────
- Render → New → Static Site → подключите репозиторий
- Root Directory: frontend
- Build Command:
    npm install && npm run build
- Publish Directory:
    dist

Environment Variables (frontend):
  VITE_BACKEND_URL=https://YOUR-BACKEND.onrender.com
  VITE_BOT_USERNAME=YOUR_BOT_USERNAME

После деплоя фронта:
- Скопируйте URL фронта и вставьте его в backend переменную WEBAPP_URL
- Перезапустите backend (Manual Deploy / Restart) чтобы бот отдавал правильную кнопку.

──────────────────────────────────────────────────────────────────────────────
4) Админ-панель
──────────────────────────────────────────────────────────────────────────────
Открыть:
  https://YOUR-BACKEND.onrender.com/admin

Ввести ADMIN_SECRET, затем:
- задать startAt и endAt (ISO строки, например 2026-01-01T00:00:00Z)
- указать каналы JSON:
  [
    {"id":"@channel1","title":"Канал 1","url":"https://t.me/channel1"},
    {"id":"@channel2","title":"Канал 2","url":"https://t.me/channel2"}
  ]
- “Сохранить”
- “Запустить”
- “Провести розыгрыш” — выберет победителя (взвешенно по количеству билетов) и уведомит всех.

──────────────────────────────────────────────────────────────────────────────
5) Рефералы / дополнительные билеты
──────────────────────────────────────────────────────────────────────────────
После вступления в розыгрыш участнику показывается ссылка:
  https://t.me/<bot_username>?startapp=ref_<tgId>

Новый пользователь, открывший Mini App по этой ссылке и вступивший впервые,
начисляет пригласившему +1 билет.

──────────────────────────────────────────────────────────────────────────────
6) SplashScreen (1:1)
──────────────────────────────────────────────────────────────────────────────
Во frontend добавлен SplashScreen:
- src/assets/splash.jpg
- src/ui/SplashScreen.jsx
- логика в src/App.jsx: splash появляется первым экраном и плавно исчезает после /api/state

──────────────────────────────────────────────────────────────────────────────
7) Частые ошибки и как избежать
──────────────────────────────────────────────────────────────────────────────
1) NOT_SUBSCRIBED хотя вы подписаны:
   - бот не имеет доступа к участникам канала (особенно приватного) → добавьте бота админом.
2) BAD_HASH / NO_INIT_DATA:
   - открывайте mini app только из Telegram кнопки WebApp (а не напрямую в браузере).
3) CORS / запросы на backend не проходят:
   - убедитесь, что VITE_BACKEND_URL указан правильно и backend реально доступен.
4) На Render бот “молчит”:
   - сервис может засыпать на бесплатном тарифе (polling требует всегда живой процесс).

Готово.
