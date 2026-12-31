// npm run phone -- <url>: uses the app the way a thumb would, in a phone-size browser slowed to a quarter
// speed, and says what feels wrong: slow taps, a lost scroll position, a broken Back, sideways scrolling.
// It also opens each tab in a tall tablet window, where a tab bar can end up floating under short content.
// It only follows links to the app's own pages, never buttons or forms, so it changes nothing.
// Saturday keeps this file up to date; don't edit it.
import { chromium } from 'playwright'

const [url] = process.argv.slice(2)
if (!url) {
  console.error('usage: npm run phone -- <url>')
  process.exit(2)
}
const LINKS = 5
const SLOW_MS = 400
const problems = []
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
})
const page = await browser.newPage({
  viewport: { width: 375, height: 700 },
  hasTouch: true,
  isMobile: true,
})
page.on('pageerror', (e) => problems.push(`error: ${e.message}`))
const slow = await page.context().newCDPSession(page)
await slow.send('Emulation.setCPUThrottlingRate', { rate: 4 })

// The screen in front: the app's own (Navigator) or the whole page.
const front = () =>
  document.querySelector('[data-screen]:not([inert])') ??
  document.scrollingElement
const scrollTop = () => page.evaluate(`(${front})().scrollTop`)
const sideways = (where) =>
  page
    .evaluate(
      `(() => { const el = (${front})(); return el.scrollWidth > el.clientWidth + 1 || document.documentElement.scrollWidth > innerWidth })()`
    )
    .then((bad) => bad && problems.push(`${where}: scrolls sideways`))
const path = () => page.evaluate(() => location.pathname + location.search)

await page.goto(url, { waitUntil: 'networkidle' })
const home = await path()
await sideways(home)
const links = await page.evaluate(
  `(() => { const seen = new Set(); return [...(${front})().querySelectorAll('a[href]')].filter((a) => {
    const u = new URL(a.href)
    if (u.origin !== location.origin || u.pathname.startsWith('/_saturday') || a.target || a.hasAttribute('download')) return false
    if (u.pathname + u.search === location.pathname + location.search || seen.has(u.href) || !a.checkVisibility()) return false
    return seen.add(u.href)
  }).map((a) => a.getAttribute('href')) })()`
)
// Spread down the page, so going back to a scrolled list gets tried too.
const step = Math.max(1, Math.floor(links.length / LINKS))
const tries = links.filter((_, i) => i % step === 0).slice(0, LINKS)
for (const href of tries) {
  const link = page
    .locator(`a[href=${JSON.stringify(href)}]`)
    .filter({ visible: true })
    .first()
  try {
    await link.scrollIntoViewIfNeeded({ timeout: 3000 })
    const before = await scrollTop()
    // From the tap to the next painted frame in which the address or the screen changed.
    await page.evaluate(() => {
      window.__tap = null
      const from = location.href
      const screens = () => document.querySelectorAll('[data-screen]').length
      const had = screens()
      addEventListener(
        'click',
        () => {
          const t = performance.now()
          const look = () =>
            location.href !== from || screens() !== had
              ? requestAnimationFrame(
                  () => (window.__tap = performance.now() - t)
                )
              : requestAnimationFrame(look)
          look()
        },
        { capture: true, once: true }
      )
    })
    await link.tap({ timeout: 3000 })
    await page.waitForFunction(
      (h) => location.pathname + location.search !== h,
      home,
      {
        timeout: 5000,
      }
    )
    await page.waitForTimeout(700)
    // Undefined after a full page load, which has its own timing.
    const ms = await page.evaluate(() => window.__tap)
    if (ms > SLOW_MS)
      problems.push(
        `${href}: ${Math.round(ms)} ms from the tap to a change on screen`
      )
    await sideways(href)
    await page.goBack({ timeout: 5000 })
    await page.waitForTimeout(500)
    if ((await path()) !== home) {
      problems.push(`${href}: Back went to ${await path()}, not ${home}`)
      await page.goto(url, { waitUntil: 'networkidle' })
      continue
    }
    const after = await scrollTop()
    if (Math.abs(after - before) > 4)
      problems.push(
        `${href}: Back lost the scroll position (${Math.round(before)} became ${Math.round(after)})`
      )
    console.log(
      `${href}  ${ms ? `${Math.round(ms)} ms` : 'page load'}, and back`
    )
  } catch (e) {
    problems.push(`${href}: ${e.message.split('\n')[0]}`)
    await page.goto(url, { waitUntil: 'networkidle' })
  }
}

const tall = await browser.newPage({ viewport: { width: 880, height: 1600 } })
await tall.goto(url, { waitUntil: 'networkidle' })
const tabs = await tall.evaluate(() =>
  [...document.querySelectorAll('.sat-tabbar a[href]')]
    .map((a) => a.href)
    .filter((h) => new URL(h).origin === location.origin)
)
for (const tab of new Set([tall.url(), ...tabs])) {
  try {
    await tall.goto(tab, { waitUntil: 'networkidle' })
    await tall.waitForTimeout(300)
    const gap = await tall.evaluate(() => {
      const bar = [...document.querySelectorAll('.sat-tabbar')].find((b) =>
        b.checkVisibility()
      )
      return bar
        ? Math.round(innerHeight - bar.getBoundingClientRect().bottom)
        : 0
    })
    if (Math.abs(gap) > 1) {
      const { pathname, search, hash } = new URL(tab)
      problems.push(
        `${pathname + search + hash}: the tab bar is ${gap} px off the bottom of a tall window; put it directly in <body>, last`
      )
    }
  } catch (e) {
    problems.push(`${tab}: ${e.message.split('\n')[0]}`)
  }
}
await browser.close()
if (!links.length) console.log('No links to follow on this page.')
for (const p of problems) console.log(`✗ ${p}`)
console.log(problems.length ? 'phone check failed' : 'phone check passed')
process.exit(problems.length ? 1 : 0)
