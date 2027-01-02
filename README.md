# Мой сайт

https://staskozin.ru

Переписал с Next на Nuxt.

[Старая версия](https://github.com/staskozin/website)

## Скриншоты

### Главная страница
[![Главная страница сайта](readme/main.png)](https://staskozin.ru)

### Интерактивный рецепт риса
[![Интерактивный рецепт риса](readme/rice-calculator.png)](https://staskozin.ru/rice-calculator)

## Локальный запуск

Для Nuxt 4 используйте Node.js 26, как в Docker. Установите зависимости командой
`npm ci`. Перед запуском задайте в `.env` абсолютный путь `CONSENT_LOG_PATH`
к локальному журналу согласий. Пример есть в `.env.example`.

Команда `npm run typecheck` проверяет типы приложения и сервера.

TypeScript закреплён на 6.0.3, пока `vue-tsc` требует модуль
`typescript/lib/tsc`, удалённый в TypeScript 7. При обновлении Nitro проверьте,
можно ли убрать `overrides` для `tar` и `minimatch` без предупреждений `npm audit`.

## Коллекция Сорача

В локальном `.env` задайте абсолютный путь `SORACH_MEDIA_DIR`, например
`SORACH_MEDIA_DIR=D:/sorach`. С `npm run dev` коллекция доступна по адресу
`/sorach-media/`, а страница просмотра — по адресу `/sorach`.

Коллекция хранится отдельно от проекта и Docker-образа. В её корне лежит
`videos.json`, где `file` — относительный путь к MP4 и `tags` — массив
тегов. Поля `title` и `description` необязательны. JPEG и WebP обложки
хранятся рядом с MP4 и отличаются только расширением. Имена роликов без
расширений должны быть уникальны, имя `catalog` зарезервировано.
Обновлять ролики и список можно без пересборки приложения.

На сервере разместите коллекцию в `/srv/sorach` и подключите её к
контейнеру Caddy через bind mount `/srv/sorach:/srv/sorach:ro`. В примере
для Docker Compose Caddy обслуживает `https://staskozin.ru` и передаёт
запросы приложения в Nuxt на `website:3000`. Журнал согласий и доступ
к Nuxt настройте по [AGENTS.md](AGENTS.md).

```caddyfile
staskozin.ru {
  encode gzip

  handle_path /sorach-media/* {
    root * /srv/sorach
    file_server
  }

  handle {
    reverse_proxy website:3000
  }
}
```

Nuxt получает список и проверяет наличие JPEG для превью через Caddy.
По умолчанию для этого используется `https://staskozin.ru`. Если в Caddy
отдельно настроен внутренний адрес, который обслуживает `/sorach-media/`,
задайте его в окружении Nuxt через `NUXT_SORACH_MEDIA_ORIGIN`. Например,
`http://caddy` подходит при наличии отдельного HTTP-слушателя для имени
`caddy`. Для публикации на другом домене задайте
`NUXT_PUBLIC_SORACH_SITE_ORIGIN` с публичным адресом сайта для метатегов.

## Команды

### `dev`
Запускает приложение в режиме разработки.
```sh
npm run dev
# nuxt dev
```

### `build`
Собирает приложение.
```sh
npm run build
# nuxt build
```

### Проверки Сорача

`npm test` запускает модульные тесты. Они также выполняются при сборке
Docker-образа. После запуска контейнера CI проверяет HTTP-ответы ленты и каталога.

Для браузерных тестов нужны FFmpeg с libx264 в PATH и браузеры Playwright.
Тесты поднимают локальную копию собранного сайта с временной коллекцией и
подменяют запросы согласия и Метрики.

```sh
npx playwright install chromium webkit
npm run build
npm run test:e2e
```

## Шрифты

Исходные вариативные TTF IBM Plex Sans хранятся в `fonts/`, а сайт загружает
полные WOFF2 для прямого и курсивного начертаний из `assets/fonts/`.
Полный текст SIL OFL 1.1 приведён на [странице лицензии](pages/legal/font-license.vue)
и доступен на сайте по адресу `/legal/font-license`.

Чтобы обновить шрифты, замените соответствующие TTF в `fonts/`. Команды
запускаются из корня проекта после установки npm-зависимостей.

```sh
npm run fonts:generate
npm run fonts:check
```

Скрипт генерирует WOFF2 и CSS. После распаковки он сравнивает таблицы
OpenType с исходником и проверяет контуры, компоненты и хинтинг глифов.
Сохраните в репозитории обновлённые TTF, WOFF2 и `assets/fonts/fonts.css`.
Обычная сборка Nuxt использует готовые файлы.
Vite добавляет хеш содержимого в имена WOFF2, а Nitro отдаёт их с годовым
сроком кеширования.
