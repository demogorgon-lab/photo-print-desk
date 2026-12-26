const { chromium } = require('playwright');
const { pathToFileURL } = require('node:url');
const fs = require('node:fs'),
  path = require('node:path'),
  assert = require('node:assert/strict');
const url = pathToFileURL(path.resolve(__dirname, 'index.html')).href;
async function readDownload(p, button) {
  const [d] = await Promise.all([p.waitForEvent('download'), p.locator(button).click()]);
  const text = fs.readFileSync(await d.path(), 'utf8');
  await d.delete();
  return text;
}
async function test(browser, width) {
  const p = await browser.newPage({
    offline: true,
    viewport: { width, height: 960 },
    hasTouch: width < 500,
  });
  p.setDefaultTimeout(4500);
  let errors = [],
    requests = [],
    dialogs = true;
  p.on('dialog', (d) => (dialogs ? d.accept() : d.dismiss()));
  p.on('pageerror', (err) => errors.push(err.message));
  p.on('request', (req) => {
    if (!req.url().startsWith(url)) requests.push(req.url());
  });
  await p.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      value: {
        writeText: async (text) => {
          window.copied = text;
        },
      },
    }),
  );
  await p.goto(url);
  const $ = (s) => p.locator(s),
    txt = (s) => $(s).textContent(),
    has = async (s, v) =>
      assert((await txt(s)).includes(v), s + ' expected ' + v + ' found ' + (await txt(s)));
  const total = async (v) => assert.equal((await txt('#total')).replace(/\s/g, ''), v + '₽');
  const blocked = async () => {
    for (const s of ['#copy', '#json', '#csv']) assert(await $(s).isDisabled());
    assert.equal(await $('#draft').inputValue(), '');
  };
  const load = async (order) => {
    await $('#load').setInputFiles({
      name: 'order.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(order)),
    });
    await p.waitForFunction(() => !document.querySelector('#sample').disabled);
  };
  const png = async (color) =>
    Buffer.from(
      await p.evaluate((color) => {
        const c = document.createElement('canvas');
        c.width = 12;
        c.height = 8;
        const ctx = c.getContext('2d');
        ctx.fillStyle = color;
        ctx.fillRect(0, 0, 12, 8);
        return c.toDataURL().split(',')[1];
      }, color),
      'base64',
    );
  const red = await png('red'),
    blue = await png('blue');
  const photo = (name, buffer = red) => ({ name, mimeType: 'image/png', buffer });
  const pick = async (arr) => {
    await $('#photos').setInputFiles(arr);
    await p.waitForFunction(() => !document.querySelector('#sample').disabled);
  };
  const fits = async () =>
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await blocked();
  await $('#sample').click();
  await total('210,40');
  await has('#count', '4 фото · 8 отпечатков');
  await has('#lines', '119,40');
  await has('#lines', '91,00');
  await $('#copy').click();
  assert.equal(await p.evaluate(() => window.copied), await $('#draft').inputValue());
  await fits();
  const sample = JSON.parse(await readDownload(p, '#json'));
  if (process.env.UPDATE_EXAMPLES === 'yes') {
    fs.writeFileSync(path.resolve(__dirname, 'example.json'), JSON.stringify(sample, null, 2) + '\n');
    await p.screenshot({
      path: path.resolve(__dirname, 'docs', 'order-' + width + '.png'),
      fullPage: true,
    });
  } else assert.deepEqual(sample, JSON.parse(fs.readFileSync(path.resolve(__dirname, 'example.json'))));
  const csv = await readDownload(p, '#csv');
  assert(csv.startsWith('\ufeff'));
  assert.equal(csv.trimEnd().split('\r\n').length, 6);
  assert.equal(csv.match(/bridge.jpg/g).length, 2);
  const first = $('.copies').first();
  for (const s of ['0', '-1', '1.5', '2,5', '1000', '1e2', '', 'abc']) {
    await first.fill(s);
    await blocked();
  }
  await first.fill('1');
  const ids = $('.numbers').first();
  for (const s of ['2, 02', '1-3, 3', '4-1', '0', '5', '1-9999']) {
    await ids.fill(s);
    await blocked();
  }
  await ids.fill('1-3');
  await $('.format select').last().selectOption({ index: 0 });
  await blocked();
  await $('.format select').last().selectOption({ index: 2 });
  await total('210,40');
  await $('#rate summary').click();
  const price = $('.price').first().locator('input').last();
  for (const s of ['', '0', '-2', '0.001', '1e3']) {
    await price.fill(s);
    await blocked();
  }
  await price.fill('20.01');
  await total('211,06');
  await $('.price').nth(1).locator('input').first().fill('15x10');
  await blocked();
  await $('.price').nth(1).locator('input').first().fill('18х13');
  await total('211,06');
  await $('.group .remove').last().click();
  await total('120,06');
  await $('#list .remove').first().click();
  await total('100,05');
  await $('#reset').click();
  await blocked();
  assert.equal(await price.inputValue(), '20.01');
  await load(sample);
  await total('210,40');
  for (const mutate of [
    (o) => (o.version = 3),
    (o) => (o.photos[0].name = '../lost.png'),
    (o) => (o.photos[0].name = 'PARK.JPG'),
    (o) => (o.groups[0].rate = 9),
    (o) => (o.groups[0].copies = '0'),
    (o) => (o.photos[0].hash = 'wrong'),
    (o) => (o.prices[0][1] = '2.333'),
    (o) => (o.groups[1].ids = '1'),
  ]) {
    const o = structuredClone(sample);
    mutate(o);
    await load(o);
    await has('#feedback', 'JSON не принят');
    await total('210,40');
  }
  dialogs = false;
  await $('#reset').click();
  await total('210,40');
  dialogs = true;
  await $('#reset').click();
  const other = await p.evaluate(() => {
    const c = document.createElement('canvas');
    c.width = 8;
    c.height = 8;
    return ['image/webp', 'image/jpeg'].map((t) => c.toDataURL(t).split(',')[1]);
  });
  await pick(
    other.map((b, i) => ({
      name: i ? 'lake.jpg' : 'park.webp',
      mimeType: i ? 'image/jpeg' : 'image/webp',
      buffer: Buffer.from(b, 'base64'),
    })),
  );
  await total('39,80');
  await $('#reset').click();
  await pick([photo('first.png'), photo('second.png', blue)]);
  await has('#count', '2 фото · 2 отпечатков');
  await total('39,80');
  assert.equal(await $('#list canvas').count(), 2);
  await pick([
    photo('first.png'),
    photo('alias.png'),
    photo('first.png', blue),
    photo('bad.png', Buffer.from('bad')),
  ]);
  await has('#notice', 'Уже добавлен');
  await has('#notice', 'Такие же байты');
  await has('#notice', 'Конфликт имени');
  await has('#notice', 'расширению');
  await blocked();
  await $('#ack').click();
  await total('39,80');
  await $('#add').click();
  await blocked();
  await $('.numbers').last().fill('01');
  await blocked();
  await $('.format select').last().selectOption({ index: 2 });
  await total('85,30');
  const saved = JSON.parse(await readDownload(p, '#json'));
  assert(saved.photos.every((f) => f.hash.length === 64));
  assert(!JSON.stringify(saved).includes(red.toString('base64')));
  await load(saved);
  await total('85,30');
  await has('#noticeFiles', 'вкладке: 2');
  await pick([photo('first.png', blue)]);
  await has('#notice', 'Конфликт имени');
  await blocked();
  await $('#ack').click();
  await pick([photo('first.png'), photo('second.png', blue)]);
  assert(await $('#noticeFiles').isHidden());
  assert.deepEqual(JSON.parse(await readDownload(p, '#json')), saved);
  await $('#reset').click();
  await $('#manual summary').click();
  await $('#names').fill('=1+1.png\nfamily,"lake";day.jpg\n<img onerror=alert()>.png');
  await $('#append').click();
  await $('#note').fill('@test');
  const escaped = await readDownload(p, '#csv');
  assert(escaped.includes("'=1+1.png"));
  assert(escaped.includes('"family,""lake"";day.jpg"'));
  assert(escaped.includes("'@test"));
  assert.equal(await $('img').count(), 0);
  await total('59,70');
  await fits();
  await $('#reset').click();
  await $('#manual summary').click();
  await $('#names').fill(Array.from({ length: 500 }, (_, i) => 'test' + i + '.jpg').join('\n'));
  await $('#append').click();
  await $('.copies').first().fill('999');
  await $('#rate summary').click();
  await price.fill('99999,99');
  await total('49949995005,00');
  await fits();
  await p.reload();
  await blocked();
  assert.equal(await $('#list .file').count(), 0);
  assert.deepEqual(requests, []);
  assert.deepEqual(errors, []);
  console.log('PASS', width, 'offline, order, rates, bounds, files, duplicates, import, CSV, reset');
  await p.close();
}
(async () => {
  const b = await chromium.launch({ channel: 'chrome' });
  try {
    for (const width of [1280, 390]) await test(b, width);
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
