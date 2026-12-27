(() => {
  const panel = document.querySelector('.blog-comments')
  if (!panel) return
  const path = decodeURIComponent(location.pathname).replace(/(?:index\.html)?$/, '').replace(/\/$/, '')
  // Native GitHub conversions preserve the original authors and timestamps.
  const threads = new Map([
    ['/2026/01/04/hello-world', 18],
    ['/2026/01/01/Markdown-a­练习', 19],
    ['/2026/01/03/test-on-macbook', 20],
    ['/idea/self', 21]
  ])
  const number = threads.get(path)
  const link = panel.querySelector('a')
  if (number) link.href += '/' + number
  if (number === 21) document.getElementById('journal-2026-01-24')?.append(panel)
  const root = document.documentElement
  const theme = () => root.dataset.vista === '2' ? 'light_tritanopia' : 'light'
  const script = document.createElement('script')
  script.src = 'https://giscus.app/client.js'
  script.async = true
  script.crossOrigin = 'anonymous'
  const config = {
    repo: 'WANGrener/wangrener.github.io', 'repo-id': 'R_kgDOQxwwhw',
    category: 'General', 'category-id': 'DIC_kwDOQxwwh84DOeM2',
    mapping: number ? 'number' : 'specific', term: number || path,
    strict: '1', 'reactions-enabled': '1', 'input-position': 'top',
    theme: theme(), lang: 'zh-CN', loading: 'lazy'
  }
  for (const [key, value] of Object.entries(config)) script.setAttribute('data-' + key, value)
  const sync = () => panel.querySelector('iframe')?.contentWindow.postMessage(
    {giscus: {setConfig: {theme: theme()}}}, 'https://giscus.app')
  script.onload = () => panel.querySelector('iframe')?.addEventListener('load', sync)
  new MutationObserver(sync).observe(root, {attributes: true, attributeFilter: ['data-vista']})
  panel.querySelector('.giscus').append(script)
})()
