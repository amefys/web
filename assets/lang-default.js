// amefys.com opens in English (2026-12-27): a first-time visitor to the Chinese homepage is
// sent to /en/. Loaded synchronously in <head> by index.html and en/index.html only — deeper
// Chinese pages are linked on purpose (the app's "refund policy" link must stay on the Chinese
// policy), and amefys.cn drops this tag (data-edition="global").
// Stays on the Chinese page when the visitor picked Chinese before, is already browsing the
// site, or is a search engine (so the Chinese homepage keeps its place in the index).
(function () {
  var KEY = 'amefys.lang'
  // A click on a language link is the visitor's choice; remember it.
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('.lang-switch a, .ft-legal a')
    if (!a) return
    var text = a.textContent || ''
    var lang = /中文/.test(text) ? 'zh' : /^(EN|English)$/.test(text.trim()) ? 'en' : null
    if (lang) try { localStorage.setItem(KEY, lang) } catch (_) {}
  })
  if ((document.documentElement.lang || '').indexOf('zh') !== 0) return
  var en = document.querySelector('link[rel="alternate"][hreflang="en"]')
  if (!en) return
  var chosen = null
  try { chosen = localStorage.getItem(KEY) } catch (_) {}
  if (chosen === 'zh') return
  if (/bot|spider|crawl|slurp/i.test(navigator.userAgent || '')) return
  var ref = document.referrer || ''
  if (ref.indexOf(location.origin + '/') === 0) return
  location.replace(en.href + location.search + location.hash)
})()
