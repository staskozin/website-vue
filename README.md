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
