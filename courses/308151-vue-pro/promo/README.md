# Описание Vue (pro)

[Страница курса](https://stepik.org/course/308151/promo). Обычный текст хранится в Stepik, четыре автономные анимации работают в компактных фреймах с GitHub Pages.

| Файл | Для чего |
| --- | --- |
| `content.mjs` | Текст восьми полей описания и высоты сцен |
| `art.mjs` | Компоненты, два проекта, реактивные данные и публикация |
| `scenes.css`, `scenes.js` | Оформление, движение и обновление данных |
| `scenes/` | Собранные HTML для фреймов |
| `index.html`, `preview.css` | Локальный просмотр описания |
| `course-fields.json` | Собранные значения полей Stepik |
| `publication.json` | Ссылки и результат последней публикации |

Редактируйте исходники, затем пересобирайте. Готовые HTML и JSON вручную не меняйте.

```sh
node scripts/vue-pro-promo/build.mjs
node scripts/vue-pro-promo/preview.mjs
```

Открыть <http://localhost:8849/>. Просмотр работает только на этом компьютере и не отдаёт ключи или закрытые снимки.

## Проверка и публикация

```sh
node scripts/vue-pro-promo/snapshot.mjs
node scripts/vue-pro-promo/check.mjs
node scripts/vue-pro-promo/check-native.mjs
node scripts/vue-pro-promo/publish.mjs
```

Для браузерных проверок нужен Playwright Core. При необходимости задайте `PLAYWRIGHT_MODULE` с абсолютным путём к модулю.

Сначала опубликуйте файлы этой папки в GitHub Pages. Затем

```sh
node scripts/vue-pro-promo/publish.mjs --apply
node scripts/vue-pro-promo/publish.mjs --verify
node scripts/vue-pro-promo/check-native.mjs --live
```

Публикация идёт через WEB HACKER 647088271. Меняются только краткое и большое описание, нагрузка, навыки, аудитория, требования, формат и материалы. Название, обложка, цена, доступ, сертификат, уроки и баллы не затрагиваются. Перед записью сравниваются исходный снимок, текущий курс и хеши размещённых сцен. Неоднозначную запись нельзя повторять автоматически. Запуск сверки сначала проверяет сохранённый результат.

Закрытый снимок и журнал находятся в `.local-publication/vue-pro-promo-20261204/` и в git не попадают.

Сцены запускаются сами, без кнопок. Вне экрана и на скрытой вкладке движение останавливается. Системная настройка уменьшения движения показывает статичные композиции. На телефоне два проекта автоматически сменяют друг друга. Вся информация о проектах доступна также обычным текстом.

В основе [рекомендации по анимации Vue](https://vuejs.org/guide/extras/animation), [transform и opacity](https://web.dev/articles/animations-guide) и [учёт prefers-reduced-motion](https://www.w3.org/WAI/WCAG22/Techniques/css/C39.html).
