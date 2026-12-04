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
