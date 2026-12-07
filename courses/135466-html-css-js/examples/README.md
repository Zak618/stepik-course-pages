# Интерактивные примеры

122 теоретических шага, 181 вариант. Каждый показывает собственный код и настоящий результат его выполнения.

| Папка | Назначение |
| --- | --- |
| `catalog/html.mjs` | HTML, ссылки, изображения и формы |
| `catalog/css.mjs` | Селекторы, оформление, адаптивность и анимации |
| `catalog/javascript.mjs` | Основы JavaScript и вывод в консоль |
| `catalog/browser.mjs` | DOM, события, перетаскивание и ввод |
| `runtime/` | Общий редактор и изолированная песочница |
| `assets/` | Собственные изображения и страница для проверки ссылок |
| `pages/`, `data/` | Результат сборки, не редактировать вручную |
| `onclick/` | Согласованный первоначальный макет |

Идентификатор в имени страницы совпадает с ID шага Stepik. Привязки к урокам находятся в `manifest.json`.

## Работа с примерами

```sh
node scripts/html-css-js/audit.mjs --baseline
node scripts/html-css-js/build.mjs
node scripts/html-css-js/preview.mjs
```

Локальный каталог доступен по адресу <http://localhost:8850/all>.

Правьте соответствующую запись в `catalog/`, затем пересобирайте страницы. Полные тексты уроков, задания, снимки и ключи остаются только в закрытых локальных файлах.

## Проверка

Нужны Google Chrome и Playwright Core. При необходимости задайте `PLAYWRIGHT_MODULE`.

```sh
node scripts/html-css-js/native.mjs --columns
node scripts/html-css-js/check-all.mjs --measure
node scripts/html-css-js/build.mjs
node scripts/html-css-js/check-all.mjs
node scripts/html-css-js/build.mjs
node scripts/html-css-js/check-behavior.mjs
node scripts/html-css-js/native.mjs
node scripts/html-css-js/publish.mjs --check
```

Сначала публикуются только статические файлы GitHub Pages. Затем `publish.mjs --apply` проверяет их контрольные суммы и обновляет существующие текстовые шаги. Итог проверяют `publish.mjs --verify` и `native.mjs --live`.

Публикация сохраняет ID, позиции, баллы, задания, ссылки и теорию вне заменяемых примеров. Исправления пояснений перечислены в `scripts/html-css-js/corrections.mjs`. Перед записью сохраняется журнал. Если запрос оборвался, следующий запуск сначала читает состояние Stepik.

## Подписи в тексте Stepik

Правила в `scripts/html-css-js/captions.mjs` убирают отдельные строки «Пример:» и лишние значки, сохраняют смысловые подзаголовки и не заменяют это слово в объяснениях или коде. Общая сборка применяет те же правила, поэтому подписи не возвращаются.

Отдельное обновление подписей не меняет интерактивные страницы.

```sh
node scripts/html-css-js/publish-captions.mjs --snapshot
node scripts/html-css-js/check-captions.mjs
node scripts/html-css-js/check-caption-browser.mjs
node scripts/html-css-js/publish-captions.mjs --apply
node scripts/html-css-js/check-caption-browser.mjs --live
```

## Песочница

Код выполняется в отдельном непривилегированном iframe без доступа к родительской странице и сетевым запросам. Формы не отправляют данные. Для ссылок и скачивания разрешения включены только там, где это тема примера.

В трёх примерах перетаскивания общий слой совместимости преобразует указатель и касания в `DragEvent` с `DataTransfer`. Код примера получает те же свойства событий и сам принимает либо отклоняет перенос. Это позволяет сохранить изоляцию iframe и пользоваться примерами без мыши. Для якорей учитывается особенность адресов `srcdoc`.

Анимации останавливаются вне экрана и учитывают настройку уменьшенного движения. Кнопка запуска позволяет явно включить учебную анимацию. Проверка буфера обмена использует искусственные события и не меняет системный буфер автора.

Первичные справочники для проверки поведения [change](https://developer.mozilla.org/en-US/docs/Web/API/HTMLElement/change_event), [input](https://developer.mozilla.org/en-US/docs/Web/API/Element/input_event), [drag and drop](https://developer.mozilla.org/en-US/docs/Web/API/HTML_Drag_and_Drop_API), [copy](https://developer.mozilla.org/en-US/docs/Web/API/Element/copy_event).
