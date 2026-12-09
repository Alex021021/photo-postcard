import fs from 'node:fs'
import path from 'node:path'
import puppeteer from 'puppeteer-core'

const outDir = path.resolve('docs/screenshots')
fs.mkdirSync(outDir, { recursive: true })
const downloadDir = path.resolve('docs/screenshots/downloads')
fs.rmSync(downloadDir, { recursive: true, force: true })
fs.mkdirSync(downloadDir, { recursive: true })

const browser = await puppeteer.launch({
  executablePath: '/opt/google/chrome/chrome',
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage'],
})
const page = await browser.newPage()
await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 })
const client = await page.createCDPSession()
await client.send('Browser.setDownloadBehavior', {
  behavior: 'allow',
  downloadPath: downloadDir,
  eventsEnabled: true,
})
page.on('console', (msg) => {
  if (msg.type() === 'error') console.log('PAGE', msg.text())
})
page.on('pageerror', (err) => console.log('PAGEERROR', err.message))

await page.goto('http://127.0.0.1:5173/', { waitUntil: 'networkidle0' })
await page.waitForFunction(() => document.fonts.check('500 32px "Noto Serif SC"'))
await page.click('[data-testid="load-landscape"]')
await page.waitForSelector('[data-testid="postcard-preview"]')
await page.click('[data-testid="preset-morning"]')
await new Promise((r) => setTimeout(r, 400))
await page.screenshot({ path: path.join(outDir, 'ui-zh.png') })

await page.evaluate(() => {
  document.querySelector('[data-poem-id="xing-yuan"]')?.scrollIntoView({ block: 'center' })
})
await new Promise((r) => setTimeout(r, 200))
await page.screenshot({ path: path.join(outDir, 'ui-words.png') })

await page.click('[data-testid="lang-en"]')
await new Promise((r) => setTimeout(r, 200))
await page.evaluate(() => document.querySelector('.panel')?.scrollTo(0, 0))
await page.screenshot({ path: path.join(outDir, 'ui-en.png') })
await page.click('[data-testid="lang-zh"]')

await page.click('[data-testid="download-jpg"]')
const hero = await waitForDownload(downloadDir, '.jpg')
fs.copyFileSync(hero, path.join(outDir, 'postcard-example.jpg'))

for (const lang of ['ko', 'ja']) {
  const box = await page.$(`input[data-lang="${lang}"]`)
  const checked = await box.evaluate((el) => el.checked)
  if (!checked) await box.click()
}
await new Promise((r) => setTimeout(r, 300))
await page.screenshot({ path: path.join(outDir, 'ui-four-languages.png') })
await page.click('[data-testid="download-jpg"]')
const multi = await waitForDownload(downloadDir, '.jpg', [path.basename(hero)])
fs.copyFileSync(multi, path.join(outDir, 'postcard-languages.jpg'))

const fonts = await page.evaluate(() => ({
  sc: document.fonts.check('500 48px "Noto Serif SC"'),
  jp: document.fonts.check('500 48px "Noto Serif JP"'),
  kr: document.fonts.check('400 48px "Noto Sans KR"'),
  brush: document.fonts.check('400 48px "Ma Shan Zheng"'),
}))
console.log('fonts', fonts)
await browser.close()

async function waitForDownload(dir, ext, ignore = []) {
  const start = Date.now()
  while (Date.now() - start < 20000) {
    const files = fs.readdirSync(dir).filter((name) => name.endsWith(ext) && !name.endsWith('.crdownload') && !ignore.includes(name))
    if (files.length) return path.join(dir, files[0])
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('download timed out')
}
