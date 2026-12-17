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
      apply(button.value)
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
