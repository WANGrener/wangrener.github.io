(() => {
  const key='blog.vista'
  const html=document.documentElement
  function read(){
    try{return localStorage.getItem(key)==='2'?'2':'1'}
    catch{return html.dataset.vista||'1'}
  }
  html.dataset.vista=read()
  document.addEventListener('DOMContentLoaded',()=>{
    const controls=document.querySelector('.vista-choice')
    if(!controls)return
    controls.hidden=false
    function apply(value){
      html.dataset.vista=value
      for(const button of controls.querySelectorAll('button')){
        button.setAttribute('aria-pressed',String(button.value===value))
      }
    }
    apply(read())
    renderGlass()
    controls.addEventListener('click',e=>{
      const button=e.target.closest('button')
      if(!button)return
      const change=()=>apply(button.value)
      if(html.dataset.vista===button.value)return
      if(document.startViewTransition&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        document.startViewTransition(change)
      }else change()
      try{localStorage.setItem(key,button.value)}catch{}
    })
    window.addEventListener('pageshow',()=>apply(read()))
    window.addEventListener('storage',e=>{if(e.key===key||e.key===null)apply(read())})
  })
  function renderGlass(){
  const svg=document.querySelector('.idea-chart-wrap svg')
  if(!svg)return
  const colors=['#64be14','#009cec','#fc8b17','#9168de','#f9c719','#ee5989','#05bdad']
  const create=(tag,attrs)=>{
    const el=document.createElementNS(svg.namespaceURI,tag)
    for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
    return el
  }
  const defs=create('defs',{})
  defs.dataset.glass='true'
  svg.prepend(defs)
  // Shade each segment using the same radius as the original SVG. Preserve hit areas.
  const bands=[[0,-.32],[.06,-.1],[.16,.25],[.38,.08],[.56,-.12],[.58,.25],[.8,.54],[.88,.78],[.94,.35],[1,-.24]]
  svg.querySelectorAll('.ring-slice').forEach((arc,i)=>{
    const id='glass-'+i
    const g=create('radialGradient',{id,cx:120,cy:120,r:105,gradientUnits:'userSpaceOnUse'})
    const c=colors[i%colors.length].slice(1).match(/../g).map(x=>parseInt(x,16))
    for(const [p,a] of bands){
      const rgb=c.map(k=>Math.round(a<0?k*(1+a):k+(255-k)*a))
      g.append(create('stop',{offset:(73+p*32)/105,'stop-color':'rgb('+rgb.join(',')+')'}))
    }
    defs.append(g)
    arc.style.setProperty('--glass-fill','url(#'+id+')')
  })
  }
})()

;
document.addEventListener('DOMContentLoaded',()=>{
  // Keep search independent of the translucent header's clipping and stacking context.
  const overlay=document.querySelector('.search-pop-overlay')
  if(overlay){
    document.body.append(overlay)
    const input=overlay.querySelector('input')
    input.placeholder='搜索文章'
    input.setAttribute('aria-label','搜索文章')
    const close=overlay.querySelector('.popup-btn-close')
    close.setAttribute('aria-label','关闭搜索')
    close.tabIndex=0
    close.onkeydown=e=>{if(e.key==='Enter'||e.key===' ')close.click()}
  }
  const sidebar=document.querySelector('.sidebar')
  const trigger=document.querySelector('.sidebar-toggle')
  const topButton=document.querySelector('.back-to-top')
  if(sidebar&&trigger){
    const opener=document.createElement('button')
    opener.className='open-panel'
    opener.setAttribute('aria-label',sidebar.querySelector('.post-toc .nav')?'文章目录和站点概览':'站点概览')
    opener.innerHTML='<i class="fa fa-list-ul" aria-hidden="true"></i>'
    const close=document.createElement('button')
    close.className='close-panel'
    close.setAttribute('aria-label','关闭侧栏')
    close.textContent='×'
    sidebar.prepend(close)
    document.querySelector('.site-nav-toggle').append(opener)
    opener.onclick=()=>{trigger.click();close.focus({preventScroll:true})}
    close.onclick=()=>{trigger.click();opener.focus({preventScroll:true})}
    document.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&document.body.classList.contains('sidebar-active'))close.click()
    })
  }
  if(topButton){
    const footer=document.querySelector('.footer-inner')
    const mq=matchMedia('(max-width:991px)')
    const place=()=>mq.matches?footer.prepend(topButton):document.body.append(topButton)
    place()
    mq.addEventListener('change',place)
    topButton.tabIndex=0
    topButton.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();topButton.click()}}
  }
  for(const figure of document.querySelectorAll('figure.highlight')){
    const lang=[...figure.classList].find(x=>x!=='highlight')
    if(lang&&!figure.querySelector('figcaption'))figure.dataset.lang=lang==='bash'?'Bash':lang
  }
})
