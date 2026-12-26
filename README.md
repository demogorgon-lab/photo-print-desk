# Photo Print Desk

**Один снимок в двух размерах, без двойного учёта.** Соберите тираж по файлам, проверьте цены и передайте оператору список на печать. Работает в одном HTML без установки и сети.

**Offline photo print orders.** Group photos by size and quantity, catch duplicates and export a print list. [English guide](#english)

[Пример заказа / Sample order](example.json) · [Мобильный экран / Mobile view](docs/order-390.png)

![Четыре снимка, два формата, восемь отпечатков. Sample order for eight prints.](docs/order-1280.png)

## Начало работы

Скачайте [index.html](index.html) через Download raw file или распакуйте ZIP. Откройте файл в современном браузере с JavaScript. Встроенный просмотрщик мессенджера может показать исходный текст.

**Нажмите «Пример»** или откройте [example.json](example.json) через «Открыть JSON». В примере только вымышленные имена. Кадр № 2 нужен в двух форматах, а № 4 печатается трижды.

| Номера | Формат, см | Копий каждого | Отпечатков | Цена, ₽ | Сумма, ₽ |
| --- | --- | ---: | ---: | ---: | ---: |
| 1–3 | 10×15 | 1 | 3 | 19,90 | 59,70 |
| 4 | 10×15 | 3 | 3 | 19,90 | 59,70 |
| 2 | 15×21 | 2 | 2 | 45,50 | 91,00 |
| **4 снимка** | | | **8** | | **210,40** |

Попробуйте изменить последнюю строку на 10×15. Выгрузка остановится, потому что № 2 уже есть в этом формате.

## Заказ в салоне

1. Выберите **Новый заказ**. Нажмите **Выбрать фото** или введите имена с расширениями по одному в строке. Номер слева присваивает программа. Он не зависит от цифр в имени файла. Проверьте соответствие перед печатью.
2. Раскройте **Прайс**. Замените примерные размеры и цены на свои. Доступны четыре изменяемые позиции. Укажите цену в рублях с точностью до копейки. Размеры 10×15 и 15×10 обозначают один формат. Изменение тарифа затрагивает все связанные группы.
3. Новые снимки попадают в первую пустую группу либо в новую строку. В поле **Номера фото** допустимы отдельные номера и диапазоны, например `1-3, 5`. Для второго размера добавьте группу. Для дополнительных копий того же размера измените тираж. Чтобы разделить группу, сначала отредактируйте диапазон. Крестик рядом с фото убирает его из всех групп после подтверждения. Остальные номера сохраняются.
4. Сверьте число файлов, отпечатков и сумму. Для выгрузки все файлы должны входить хотя бы в одну группу. Проверьте список пропусков, если он появился. Пожелания относятся ко всему заказу. Тип бумаги и дополнительные услуги не меняют цену.
5. Скопируйте текст или скачайте CSV. Если браузер запретил доступ к буферу, скопируйте выделенный текст вручную. Самостоятельно приложите оригиналы. Для продолжения сохраните JSON. Кнопка **Новый заказ** сохраняет прайс в этой вкладке. Пример и импорт заменяют его значениями из соответствующего заказа.

## Что именно проверяется

- Выбранные JPEG, PNG и WebP читаются по одному. Проверяются сигнатура, декодирование и SHA-256 исходных байтов. Картинка в списке служит для опознания кадра. Она не показывает кадрирование, разрешение печати или цветопередачу.
- Одинаковые байты под другим именем пропускаются. Если это дополнительные экземпляры, укажите количество копий. Разные байты с одним именем требуют переименования одного из исходников. Сравнение имён игнорирует регистр и учитывает нормализацию Unicode NFC. Пересохранённые изображения и файлы с изменёнными метаданными могут отличаться побайтно даже при одинаковом виде.
- Ручной ввод проверяет только имена. После импорта JSON снимки помечены как непроверенные в текущей вкладке. Выберите исходники заново с прежними именами, чтобы сверить сохранённые хеши. Если хеша не было, первый выбор устанавливает его. Для сверки нужны Web Crypto и createImageBitmap.
- До 500 снимков в заказе, 40 МиБ на файл, 60 групп, 1–999 копий на снимок в группе. Цена от 0,01 до 99 999,99 ₽. Арифметика ведётся в целых копейках. Максимум 180 символов в имени и 160 в примечании. Большие изображения могут превысить доступную память телефона.

## Хранение и обмен

Программа не отправляет изображения, не вызывает облачные сервисы и не записывает заказ в хранилище браузера. До явного экспорта заказ и миниатюры находятся в памяти вкладки. При закрытии или обновлении страницы несохранённый заказ теряется. Контролируйте, куда попадают скачанные файлы и текст буфера обмена.

- **CSV** содержит по одной строке на пару «снимок и размер». Кодировка UTF-8 с BOM, разделитель точка с запятой, десятичная запятая. В полях с началом, похожим на формулу, добавляется апостроф. При импорте в таблицу задайте для имён и пожеланий тип «текст». Для итогов суммируйте столбцы «Копии» и «Сумма руб.».
- **JSON** сохраняет имена, контрольные суммы при наличии, группы, цены и примечание. В JSON нет изображений, миниатюр или путей к файлам. Хеши позволяют сопоставить одинаковые файлы. Учитывайте это при передаче. Импорт поддерживает только собственный JSON версии 1. Итоги пересчитываются. CSV предназначен для выгрузки.
- Программа не принимает оплату, не управляет принтером и не подтверждает передачу заказа салону.

## English

Download [index.html](index.html) or extract the ZIP and open the file in a modern browser. No server, npm installation or internet connection is required. The interface is in Russian. Select **Пример** to try four fictional filenames, eight prints and two formats for a total of RUB 210.40 at sample rates.

1. Choose **Новый заказ** for a fresh order. **Выбрать фото** selects local JPEG, PNG or WebP files. **Ввести имена** accepts filenames with extensions, one per line. Use the assigned numbers next to each file.
2. Set your four sizes and RUB prices under **Прайс**. Enter numbers such as `1-3, 5`, choose a size and set copies per photo. **Добавить группу** creates another group. Use another row for the same photo at a different size. Change the quantity for extra copies at the same size. A new order keeps the current rates. Loading a sample or JSON replaces them.
3. Review skipped files. Exact byte duplicates are detected using SHA-256. Rename different files with matching names. Re-encoded images can have different hashes. A preview is for identification only. There is no print-quality or crop check.
4. **Скопировать заказ** copies the text. **Скачать CSV** saves one row per photo and size, encoded in UTF-8 with a BOM, semicolons and decimal commas. Import filenames and notes as text. **Сохранить JSON** saves the order. **Открыть JSON** reopens it. Select the originals again to verify them. Name-only entries have no byte-level verification until a file is selected.
5. Up to 500 photos, 40 MiB each, 60 groups and 1–999 copies per photo per group. Totals use integer kopecks. Uploaded files are never sent anywhere by the app. Closing or refreshing the tab loses unsaved work. Exports contain names and notes. JSON may also include file hashes. No export includes images. Supply originals separately.

## Проверка / Tests

Node.js 22+ and an installed Google Chrome are required only for the test suite. Playwright 1.64.1 is a development dependency. No third-party library is bundled in the HTML.

```sh
npm ci --ignore-scripts
npm test
```

Тесты открывают index.html с диска в Chrome без сети при ширине 390 и 1280 пикселей. Изображения создаются в памяти из одноцветных прямоугольников. Проверяются дубли, стоимость, правки, импорт, CSV, очистка и предельные значения. Буфер обмена в тесте подменён. Личные файлы не нужны.

Tests use generated images, an isolated clipboard stub and offline browser contexts. They cover totals, duplicate handling, edits, invalid input, CSV, JSON round trips and reset.

## Лицензия / License

Авторский код доступен по [лицензии MIT](LICENSE). The original code is available under the [MIT License](LICENSE).
