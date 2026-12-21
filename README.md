# W-SMP Web

Сайт рейтинга W-SMP (GitHub Pages, домен site.w-smp.in). Без сборки: ES-модули.

```
index.html, 404.html      оболочка (404.html — копия index.html для путей вида /player/Ник)
src/main.js               запуск, тема, язык, поиск
src/router.js             роутер по путям (History API)
src/api.js                запросы к API: таймаут, повтор, кэш
src/i18n.js, src/i18n/    8 языков: ru, en, fr, de, es, bg, zh, ar (RTL)
src/ui.js                 общие компоненты (значок уровня, график Elo, кольцо)
src/pages/                home, rating, player, season, match, static (как играть, статус, правила, 404)
src/styles/               tokens.css (темы), main.css
```

API: `window.WSMP_API` или https://api.w-smp.in (воркер Cloudflare, папка worker/ в основном проекте).
При правке `index.html` не забудь скопировать его в `404.html` и поднять `?v=` у стилей и скрипта.
