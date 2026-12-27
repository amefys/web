// amefys.com opens in English: assets/lang-default.js sends a first-time visitor of the Chinese
// homepage to /en/, and leaves everyone else where they are.
const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')
const vm = require('node:vm')

const read = (rel) => readFileSync(resolve(__dirname, '..', rel), 'utf8')
const SRC = read('assets/lang-default.js')

function visit({ lang = 'zh', chosen = null, ua = 'Mozilla/5.0 Chrome', referrer = '', hash = '' } = {}) {
  const store = new Map(chosen ? [['amefys.lang', chosen]] : [])
  let went = null
  let onClick = null
  vm.runInNewContext(SRC, {
    document: {
      documentElement: { lang },
      referrer,
      querySelector: () => ({ href: 'https://amefys.com/en/' }),
      addEventListener: (_, fn) => (onClick = fn)
    },
    navigator: { userAgent: ua },
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    location: { origin: 'https://amefys.com', search: '', hash, replace: (u) => (went = u) }
  })
  const click = (text) => onClick({ target: { closest: () => ({ textContent: text }) } })
  return { went, click, store }
}

test('a first-time visitor lands on the English homepage, keeping the #anchor', () => {
  assert.equal(visit().went, 'https://amefys.com/en/')
  assert.equal(visit({ hash: '#download' }).went, 'https://amefys.com/en/#download')
})

test('nobody else is moved', () => {
  assert.equal(visit({ chosen: 'zh' }).went, null, 'picked Chinese before')
  assert.equal(visit({ ua: 'Mozilla/5.0 (compatible; Baiduspider/2.0)' }).went, null, 'search engine')
  assert.equal(visit({ ua: 'Googlebot/2.1' }).went, null, 'search engine')
  assert.equal(visit({ referrer: 'https://amefys.com/heroes/' }).went, null, 'already browsing the site')
  assert.equal(visit({ lang: 'en' }).went, null, 'already on the English page')
})

test('clicking a language link is remembered', () => {
  const en = visit({ lang: 'en' })
  en.click('中文')
  assert.equal(en.store.get('amefys.lang'), 'zh')
  en.click('中文 / Simplified')
  assert.equal(en.store.get('amefys.lang'), 'zh')
  const zh = visit({ chosen: 'zh' })
  zh.click('EN')
  assert.equal(zh.store.get('amefys.lang'), 'en')
  zh.click('隐私政策')
  assert.equal(zh.store.get('amefys.lang'), 'en', 'other footer links change nothing')
})

test('only the two homepages load it, and amefys.cn drops it', () => {
  assert.ok(read('index.html').includes('<script src="/assets/lang-default.js?v=1" data-edition="global"></script>'))
  assert.ok(read('en/index.html').includes('<script src="/assets/lang-default.js?v=1"></script>'))
  for (const rel of ['refund.html', 'pro.html', 'terms.html', 'privacy.html', 'account.html']) {
    assert.ok(!read(rel).includes('lang-default.js'), rel)
  }
  for (const rel of ['index.html', 'en/index.html']) {
    assert.ok(read(rel).includes('<link rel="alternate" hreflang="x-default" href="https://amefys.com/en/">'), rel)
  }
})
