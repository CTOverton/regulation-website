// npm run shot -- <url> [name]: full-page screenshots at 375px and 1280px into shots/, plus any console
// Saturday keeps this file up to date; don't edit it.
// errors and failed requests. Open the PNGs to look at them.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'

const [url, name = 'page'] = process.argv.slice(2)
if (!url) {
  console.error('usage: npm run shot -- <url> [name]')
  process.exit(2)
}
mkdirSync('shots', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || undefined,
})
for (const [label, viewport] of [
  ['phone', { width: 375, height: 812 }],
  ['desktop', { width: 1280, height: 800 }],
]) {
  const page = await browser.newPage({ viewport, colorScheme: 'light' })
  const problems = []
  page.on(
    'console',
    (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`)
  )
  page.on('pageerror', (e) => problems.push(`error: ${e.message}`))
  page.on('requestfailed', (r) => problems.push(`failed: ${r.url()}`))
  page.on(
    'response',
    (r) => r.status() >= 400 && problems.push(`${r.status()}: ${r.url()}`)
  )
  await page.goto(url, { waitUntil: 'networkidle' })
  const file = `shots/${name}-${label}.png`
  await page.screenshot({ path: file, fullPage: true })
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth
  )
  console.log(`${file}${overflow ? '  (horizontal scroll!)' : ''}`)
  for (const p of problems) console.log(`  ${p}`)
  await page.close()
}
await browser.close()
