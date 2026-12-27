// Paddle (card / PayPal checkout, Merchant of Record) reviews the site before it lets us sell:
// terms, refund policy and privacy notice must be public, linked from the navigation, and say
// specific things. Losing any of these gets the domain rejected.
// https://developer.paddle.com/embedded-billing-partner-skills/.well-known/skills/draft-seller-policies/SKILL.md
const test = require('node:test')
const assert = require('node:assert/strict')
const { readFileSync } = require('node:fs')
const { resolve } = require('node:path')

const read = (rel) => readFileSync(resolve(__dirname, '..', rel), 'utf8')

test('the terms name the seller and disclose Paddle as Merchant of Record', () => {
  const en = read('en/terms.html')
  assert.match(en, /sole proprietor trading as <strong>AMEFYS<\/strong>/)
  assert.match(en, /conducted by our online reseller Paddle\.com\. Paddle\.com is the Merchant of Record/)
  assert.match(read('terms.html'), /Paddle\.com 是这些订单的登记商户（Merchant of Record）/)
})

test('the refund window for card and PayPal orders is 14 days, with no "final sale" wording', () => {
  const en = read('en/refund.html')
  assert.match(en, /full refund within 14 days of any charge/)
  assert.match(en, /paddle\.net/)
  for (const page of [en, read('en/terms.html'), read('en/pro.html')]) {
    assert.doesNotMatch(page, /all sales (are )?final|no refunds/i)
  }
  assert.match(read('refund.html'), /每次扣款后 14 天内都可以申请全额退款/)
})

test('the privacy notice names Paddle as a recipient, on the global edition only', () => {
  const html = read('privacy.html')
  const row = html.indexOf('<td>Paddle（paddle.com）</td>')
  assert.ok(row > 0)
  // Inside the global table, which ends before the cn template starts.
  assert.ok(row < html.indexOf('<template data-edition="cn">\n      <table class="pv-table">'))
})

test('the price on the site is the one in the Paddle catalogue', () => {
  assert.match(read('en/pro.html'), /US\$3\.00<\/span><span class="per">per month/)
  assert.match(read('en/terms.html'), /US\$3\.00 per month/)
})

test('both homepages link the three policies and a contact from their footer', () => {
  const zh = read('index.html')
  for (const href of ['terms.html', 'privacy.html', 'refund.html']) assert.ok(zh.includes(`<a href="${href}">`), href)
  const en = read('en/index.html')
  for (const href of ['pro.html', 'terms.html', 'refund.html', '../privacy.html']) assert.ok(en.includes(`<a href="${href}">`), href)
})

test('Paddle wording stays off amefys.cn: every mention sits in a global-only block', () => {
  // scripts/cn/mirror-site.ts (amefys repo) drops data-edition="global" elements; en/ is not mirrored.
  for (const rel of ['terms.html', 'refund.html', 'pro.html']) {
    const cn = read(rel)
      .replace(/<(div|section|p|span|details)\b[^>]*\sdata-edition="global"[^>]*>[\s\S]*?<\/\1>/g, '')
    assert.doesNotMatch(cn, /Paddle|PayPal/, rel)
  }
})
