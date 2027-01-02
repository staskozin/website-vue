import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { once } from 'node:events'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { createServer, request } from 'node:http'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium, webkit } from 'playwright'
import { ANALYTICS_CONSENT_VERSION } from '../../shared/analytics.ts'

const videos = ['a', 'b', 'c'].map(title => ({
  file: title + '.mp4', title, tags: ['test'], description: 'Описание',
}))

// Тестовая коллекция доступна и Nitro, и браузеру под тем же адресом, что на сайте.
async function startSite(t) {
  const dir = mkdtempSync(join(tmpdir(), 'sorach-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const file = join(dir, 'clip.mp4')
  execFileSync('ffmpeg', [
    '-loglevel', 'error', '-f', 'lavfi', '-i', 'color=c=blue:s=320x180:d=10',
    '-f', 'lavfi', '-i', 'anullsrc', '-shortest', '-c:a', 'aac', '-c:v', 'libx264', '-movflags', '+faststart', file,
  ])
  const clip = readFileSync(file)
  const cover = readFileSync('public/images/sorach/cover.jpg')
  let nuxt
  const server = createServer((req, res) => {
    if (!req.url.startsWith('/sorach-media/')) {
      const proxy = request(nuxt + req.url, { headers: req.headers, method: req.method }, response => {
        res.writeHead(response.statusCode, response.headers)
        response.pipe(res)
      })
      proxy.on('error', () => res.writeHead(502).end())
      return req.pipe(proxy)
    }
    if (req.url.endsWith('videos.json')) {
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(videos))
    }
    if (!req.url.endsWith('.mp4')) return res.writeHead(200, { 'Content-Type': 'image/jpeg' }).end(cover)

    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/)
    const start = Number(range?.[1] || 0)
    const end = Math.min(Number(range?.[2] || clip.length - 1), clip.length - 1)
    if (range) res.setHeader('Content-Range', `bytes ${start}-${end}/${clip.length}`)
    res.writeHead(range ? 206 : 200, {
      'Content-Type': 'video/mp4', 'Accept-Ranges': 'bytes', 'Content-Length': end - start + 1,
    }).end(clip.subarray(start, end + 1))
  })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  t.after(() => server.close())
  const origin = 'http://127.0.0.1:' + server.address().port
  const child = spawn(process.execPath, ['.output/server/index.mjs'], {
    env: {
      ...process.env, NITRO_HOST: '127.0.0.1', NITRO_PORT: '0',
      NUXT_SORACH_MEDIA_ORIGIN: origin, CONSENT_LOG_PATH: join(dir, 'consents.jsonl'),
    },
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  t.after(() => child.kill())
  for await (const chunk of child.stdout) {
    const url = String(chunk).match(/Listening on (http:\/\/127\.0\.0\.1:\d+)/)
    if (url) {
      nuxt = url[1]
      return origin
    }
  }
  throw new Error('Nuxt did not start')
}

async function waitForClip(page, name) {
  await page.waitForFunction(name => {
    const video = document.querySelector('video')
    return video?.src.endsWith('/' + name + '.mp4') && !video.paused && video.currentTime > 0 && video.readyState >= 2
  }, name)
}

async function enter(page, path) {
  await page.goto(path)
  await page.getByRole('button', { name: 'Мне есть 18, хочу смотреть' }).click()
  await page.getByRole('button', { name: 'Отказаться' }).click()
}

test('Сорач', { timeout: 120_000 }, async t => {
  const baseURL = await startSite(t)
  for (const engine of [chromium, webkit]) {
    const browser = await engine.launch()
    t.after(() => browser.close())
    const check = (title, run) => t.test(engine.name() + ' / ' + title, async t => {
      const page = await browser.newPage({ baseURL })
      t.after(() => page.close())
      page.setDefaultTimeout(8000)
      const errors = []
      page.on('pageerror', error => errors.push(error.message))
      await page.route('https://mc.yandex.ru/**', route => route.fulfill({ body: '' }))
      await run(page)
      assert.deepEqual(errors, [])
    })

    await check('прямая ссылка, первый вход, пауза и звук', async page => {
      await page.goto('/sorach/b')
      await page.locator('.disclaimer').waitFor()
      assert.equal(await page.locator('video, .feed-preview, .cover-link').count(), 0)
      assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), 'Сорач — b')
      assert.equal(await page.locator('meta[name="twitter:title"]').getAttribute('content'), 'Сорач — b')
      assert.match(await page.locator('meta[property="og:image"]').getAttribute('content'), /\/b\.jpg$/)
      await page.locator('.disclaimer button').click()
      await page.locator('.decline').click()
      await waitForClip(page, 'b')
      await page.getByRole('button', { name: 'Описание ролика' }).click()
      assert.equal(await page.locator('video').evaluate(v => v.paused), true)
      await page.keyboard.press('Escape')
      await waitForClip(page, 'b')
      await page.evaluate(() => {
        window.originalVideo = document.querySelector('video')
        window.originalVideo.volume = 0.3
        window.originalVideo.muted = true
      })
      await page.keyboard.press('ArrowDown')
      await page.waitForFunction(() => !location.pathname.endsWith('/b') && document.querySelector('video').readyState >= 2)
      assert.equal(await page.locator('video').evaluate(v =>
        v === window.originalVideo && v.muted && Math.abs(v.volume - 0.3) < 0.001), true)
    })

    await check('возврат в избранное после удаления текущего ролика', async page => {
      await page.addInitScript(() => localStorage.setItem('sorach:liked', '["a.mp4","b.mp4","c.mp4"]'))
      await enter(page, '/sorach/catalog?liked=1')
      await page.locator('[data-file="b.mp4"]').click()
      await waitForClip(page, 'b')
      await page.getByRole('button', { name: 'Избранное' }).click()
      await page.keyboard.press('ArrowDown')
      await waitForClip(page, 'c')
      await page.keyboard.press('ArrowUp')
      await waitForClip(page, 'b')
      await page.getByRole('link', { name: 'Каталог' }).click()
      await page.waitForURL('**/catalog?liked=1')
      await page.locator('[data-file="c.mp4"]').waitFor()
      assert.deepEqual(await page.locator('[data-file]').evaluateAll(els => els.map(el => el.dataset.file)),
        ['a.mp4', 'c.mp4'])
    })

    await check('обложка при изменении истории во время свайпа', async page => {
      await enter(page, '/sorach/a')
      await waitForClip(page, 'a')
      const next = await page.evaluate(async () => {
        const target = document.querySelector('[data-feed-play]')
        const touch = (type, y) => {
          const finger = { identifier: 1, clientX: 100, clientY: y }
          target.dispatchEvent(Object.assign(new Event(type, { bubbles: true, cancelable: true }), {
            touches: type === 'touchend' ? [] : [finger], changedTouches: [finger],
          }))
        }
        touch('touchstart', 400)
        touch('touchmove', 250)
        const name = document.querySelector('.feed-preview img').src.split('/').pop().split('.')[0]
        localStorage.setItem('sorach:watched', JSON.stringify(['a.mp4', name + '.mp4']))
        window.dispatchEvent(new StorageEvent('storage', { key: 'sorach:watched' }))
        await new Promise(requestAnimationFrame)
        touch('touchend', 250)
        return name
      })
      await waitForClip(page, next)
    })

    await check('перемотка на паузе и копирование ссылки на текущий ролик', async page => {
      await page.addInitScript(() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: { writeText: async url => { window.copied = url } },
        })
      })
      await enter(page, '/sorach/catalog?tags=test')
      await page.locator('[data-file="a.mp4"]').click()
      await waitForClip(page, 'a')
      await page.keyboard.press('ArrowDown')
      await waitForClip(page, 'b')
      await page.locator('.feed-overlay:empty').waitFor({ state: 'attached' })
      await page.getByRole('button', { name: 'Пауза' }).click()
      const seek = page.getByRole('slider', { name: 'Перемотка' })
      await seek.press('Home')
      await seek.press('ArrowRight')
      await page.waitForFunction(() => {
        const v = document.querySelector('video')
        return v.paused && !v.seeking && Math.abs(v.currentTime - 5) < 0.1
      })
      await page.getByRole('button', { name: 'Скопировать ссылку' }).click()
      await page.getByText('Ссылка скопирована').waitFor()
      assert.equal(await page.evaluate(() => window.copied), baseURL + '/sorach/b')
    })

    await check('громкость и избранное при отключённом localStorage', async page => {
      await page.addInitScript(() => {
        Object.defineProperty(window, 'localStorage', { get() { throw new DOMException('Blocked', 'SecurityError') } })
      })
      await enter(page, '/sorach/catalog')
      await page.locator('[data-file="a.mp4"]').click()
      await waitForClip(page, 'a')
      await page.getByRole('button', { name: 'Избранное' }).click()
      await page.locator('video').evaluate(video => { video.volume = 0.2 })
      await page.keyboard.press('ArrowDown')
      await waitForClip(page, 'b')
      assert.ok(Math.abs(await page.locator('video').evaluate(v => v.volume) - 0.2) < 0.001)
      await page.goBack()
      await page.getByLabel('Только избранное').check()
      await page.locator('[data-file="a.mp4"]').waitFor()
      await page.locator('[data-file="b.mp4"]').waitFor({ state: 'detached' })
    })

    await check('стрелки поверх кадра скрываются при бездействии и возвращаются на паузе', async page => {
      await page.setViewportSize({ width: 820, height: 1000 })
      await enter(page, '/sorach/b')
      await waitForClip(page, 'b')
      const nav = page.locator('.feed-nav[data-overlay]')
      await nav.waitFor()
      const arrows = await nav.boundingBox()
      const top = await page.locator('.clip-tools').boundingBox()
      const actions = await page.locator('.sp-actions').boundingBox()
      assert.ok(arrows.y > top.y + top.height && arrows.y + arrows.height < actions.y)
      assert.ok(Math.abs(arrows.x - actions.x) < 1)
      await page.mouse.move(1, 1)
      await page.waitForFunction(() => getComputedStyle(document.querySelector('.feed-nav')).opacity === '0')
      await page.keyboard.press('Space')
      await page.waitForFunction(() => document.querySelector('video').paused &&
        getComputedStyle(document.querySelector('.feed-nav')).opacity === '1')
    })

    await check('запоздалый отказ play() не останавливает следующий ролик', async page => {
      await page.addInitScript(() => {
        const play = HTMLMediaElement.prototype.play
        HTMLMediaElement.prototype.play = function () {
          if (this.src.endsWith('/a.mp4')) return new Promise((_, reject) => { window.rejectPlay = reject })
          return play.call(this)
        }
      })
      await enter(page, '/sorach/catalog')
      await page.locator('[data-file="a.mp4"]').click()
      await page.waitForFunction(() => !!window.rejectPlay)
      await page.keyboard.press('ArrowDown')
      await waitForClip(page, 'b')
      await page.evaluate(() => window.rejectPlay(new DOMException('Old clip', 'NotSupportedError')))
      await waitForClip(page, 'b')
      assert.deepEqual(await page.evaluate(() => JSON.parse(localStorage.getItem('sorach:watched'))), ['b.mp4'])
    })

    await check('один запрос согласия и одна инициализация при смене layout', async page => {
      const pending = Promise.withResolvers()
      await page.route('**/api/consent', route => pending.resolve(route))
      await page.goto('/')
      await page.getByRole('button', { name: 'Согласен' }).click()
      const request = await pending.promise
      await page.locator('a[href="/sorach"]').first().click()
      await page.locator('.disclaimer button').click()
      await page.locator('.decline').waitFor()
      assert.equal(await page.locator('.decline').isDisabled(), true)
      await request.fulfill({ json: { consentVersion: ANALYTICS_CONSENT_VERSION } })
      await page.locator('.consent-banner').waitFor({ state: 'hidden' })
      await page.getByRole('link', { name: 'Главная' }).click()
      await page.waitForURL(baseURL + '/')
      await page.waitForFunction(() => window.ym?.a?.some(([, action, url]) => action === 'hit' && url === location.origin + '/'))
      assert.equal(await page.evaluate(() => window.ym.a.filter(([, action]) => action === 'init').length), 1)
    })
  }
})
