(() => {
  const map=document.getElementById('topic-map')
  const tree=map.querySelector('.map-tree')
  const hub=tree.querySelector('.map-center')
  const svg=tree.querySelector('svg')
  const tools=map.querySelector('.map-tools [role=group]')
  const buttons=tools.querySelectorAll('button')
  const direct=(node,selector)=>node.querySelectorAll(':scope > '+selector)
  function branch(node){
    const children=Array.from(direct(node,'.map-children > .map-node'),branch)
    const el=node.querySelector('.map-label')
    el.dataset.short=el.querySelector('span').textContent
    return {el,children,tags:JSON.parse(el.dataset.tags||'[]'),
      leaves:children.reduce((s,c)=>s+c.leaves,0)||1,
      depth:Math.max(0,...children.map(c=>c.depth+1))}
  }
  const roots=Array.from(direct(tree,'.map-node'),branch)
  const nodes=[],edges=[],byElement=new Map()
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const viewport=document.createElement('div')
  viewport.className='map-window'
  tree.before(viewport)
  viewport.append(tree)
  const zoom=document.createElement('div')
  zoom.className='map-zoom'
  zoom.innerHTML='<button aria-label="缩小">−</button><button aria-label="重置视图" title="重置视图">100%</button><button aria-label="放大">+</button>'
  map.querySelector('.map-key').append(zoom)
  let scale=1,tx=0,ty=0,drag=null
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  function paint(){
    const dx=viewport.clientWidth*(1-scale),dy=viewport.clientHeight*(1-scale)
    tx=scale<=1?dx/2:clamp(tx,dx,0)
    ty=scale<=1?dy/2:clamp(ty,dy,0)
    tree.style.transform='translate('+tx+'px,'+ty+'px) scale('+scale+')'
    zoom.children[1].textContent=Math.round(scale*100)+'%'
    zoom.children[0].disabled=scale<=.7
    zoom.children[2].disabled=scale>=2.5
    viewport.classList.toggle('magnified',scale>1)
  }
  function magnify(value,x=viewport.clientWidth/2,y=viewport.clientHeight/2){
    const next=clamp(value,.7,2.5)
    tx=x-(x-tx)*next/scale
    ty=y-(y-ty)*next/scale
    scale=next
    paint()
  }
  zoom.children[0].onclick=()=>magnify(scale/1.25)
  zoom.children[1].onclick=()=>magnify(1)
  zoom.children[2].onclick=()=>magnify(scale*1.25)
  viewport.addEventListener('wheel',e=>{
    if(!map.classList.contains('is-map')||drag||!e.deltaY)return
    const dy=e.deltaY*(e.deltaMode?16:1)
    if((dy>0&&scale<=.7)||(dy<0&&scale>=2.5))return
    e.preventDefault()
    const rect=viewport.getBoundingClientRect()
    magnify(scale*Math.exp(-clamp(dy,-120,120)*.002),e.clientX-rect.left,e.clientY-rect.top)
  },{passive:false})
  function element(name,attrs){
    const el=document.createElementNS(svg.namespaceURI,name)
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
    svg.append(el)
    return el
  }
  function place(node,x,y){
    node.x=node.homeX=x;node.y=node.homeY=y
    byElement.set(node.el,node)
    node.el.style.setProperty('--x',x+'px')
    node.el.style.setProperty('--y',y+'px')
    nodes.push(node)
  }
  function trace({a,b,line,text}){
    const mid=(a.x+b.x)/2
    if(text){
      const bend=b.x+(b.x>tree.clientWidth/2?1:-1)*38
      const y=(a.y+b.y)/2
      line.setAttribute('d',`M${a.x} ${a.y} Q${bend} ${y} ${b.x} ${b.y}`)
      text.setAttribute('x',(mid+bend)/2)
      text.setAttribute('y',y+4)
    }else{
      if(a.spine){
        a.y=b.y
        const ys=roots.map(root=>root.y)
        a.spine.setAttribute('d','M9 '+Math.min(...ys)+' V'+Math.max(...ys))
      }
      line.setAttribute('d',`M${a.x} ${a.y} C${mid} ${a.y} ${mid} ${b.y} ${b.x} ${b.y}`)
    }
  }
  function connect(a,b,tag){
    const line=element('path',{class:tag?'related':''})
    const text=tag?element('text',{'text-anchor':'middle'}):null
    if(text)text.textContent=tag
    line.style.setProperty('--tone',getComputedStyle(b.el).getPropertyValue('--tone'))
    const edge={a,b,line,text}
    if(!tag&&!a.spine){
      line.setAttribute('pathLength','1')
      line.classList.add('branch-line')
      b.el.style.setProperty('--fold-x',(a.x-b.x)*.22+'px')
      b.el.style.setProperty('--fold-y',(a.y-b.y)*.22+'px')
    }
    edges.push(edge)
    trace(edge)
  }
  function draw(){
    if(!map.classList.contains('is-map'))return
    cancelMotion()
    byElement.clear()
    const w=tree.clientWidth,compact=w<670
    map.classList.toggle('compact',compact)
    svg.replaceChildren()
    nodes.length=edges.length=0
    const gap=compact?84:88
    const height=n=>Math.max(n.leaves*gap,compact?(n.depth>1?152:96):140)
    const sides=compact?[roots]:[roots.slice(0,Math.ceil(roots.length/2)),roots.slice(Math.ceil(roots.length/2))]
    const sum=side=>side.reduce((s,n)=>s+height(n),0)
    const h=Math.max(...sides.map(sum))+24
    tree.style.height=h+'px'
    const center={el:hub,children:roots}
    place(center,w/2,h/2)
    sides.forEach((side,index)=>{
      let top=(h-sum(side))/2
      const direction=index||compact?1:-1
      for(const root of side){
        const x=compact?62:w*(index ? .66 : .34)
        const end=direction===1?w-66:66
        const step=(end-x)/Math.max(1,root.depth)
        const y=top+height(root)/2-10
        function layout(node,depth,cy){
          place(node,x+step*depth,cy)
          let offset=cy-node.leaves*gap/2
          for(const child of node.children){
            // Stagger deep categories on narrow screens to keep labels separate.
            const shift=root.depth>1&&node.children.length===1?(compact?42:32):0
            layout(child,depth+1,offset+gap*child.leaves/2+shift)
            connect(node,child)
            offset+=gap*child.leaves
          }
        }
        layout(root,0,y-(root.depth>1?(compact?42:32):0))
        if(!compact)connect(center,root)
        top+=height(root)
      }
    })
    if(compact){
      const spine=element('path',{stroke:'#9cafa8'})
      for(const node of roots)connect({spine,x:9,y:node.y,el:hub},node)
    }
    for(const [index,node] of nodes.entries()){
      if(!node.tags?.length)continue
      for(const other of nodes.slice(index+1)){
        const tag=node.tags.find(t=>other.tags.includes(t))
        if(tag&&node.el.href!==other.el.href)connect(node,other,tag)
      }
    }

    updateBranches()
    light(null)
    magnify(1)
  }
  function updateBranches(){
    function visit(n,hidden){
      n.hidden=hidden
      n.el.classList.toggle('folded',hidden)
      n.el.inert=hidden
      if(n.children.length){
        n.el.setAttribute('role','button')
        n.el.tabIndex=0
        n.el.setAttribute('aria-expanded',String(!n.collapsed))
        n.el.removeAttribute('title')
        n.children.forEach(c=>visit(c,hidden||!!n.collapsed))
      }
    }
    roots.forEach(n=>visit(n,false))
    for(const {a,b,line,text} of edges){
      const hidden=!!(a.hidden||b.hidden)
      line.classList.toggle('folded',hidden)
      text?.classList.toggle('folded',hidden)
    }
    map.querySelector('.map-key span:last-of-type').hidden=!edges.some(e=>e.text&&!e.a.hidden&&!e.b.hidden)
  }
  function light(node){
    tree.classList.toggle('spotlight',!!node)
    for(const n of nodes)n.el.classList.toggle('selected',n===node)
  }
  const lookup=el=>byElement.get(el?.closest?.('.map-label,.map-center'))
  tree.onpointerover=e=>{
    if(!drag&&e.pointerType==='mouse'&&map.classList.contains('is-map'))light(lookup(e.target))
  }
  tree.onpointerleave=()=>{if(!drag)light(null)}
  tree.onfocusin=e=>{if(map.classList.contains('is-map'))light(lookup(e.target))}
  tree.onfocusout=()=>{if(!drag)light(null)}
  function move(n,x,y){
    n.x=x;n.y=y
    n.el.style.setProperty('--x',x+'px')
    n.el.style.setProperty('--y',y+'px')
    for(const edge of edges)if(edge.a===n||edge.b===n)trace(edge)
  }
  function spring(n){
    const start=performance.now(),dx=n.x-n.homeX,dy=n.y-n.homeY
    function tick(now){
      const t=reduced.matches?1:Math.min(1,(now-start)/420)
      const k=(1-t)**3*Math.cos(t*6)
      move(n,n.homeX+dx*k,n.homeY+dy*k)
      if(t<1)n.frame=requestAnimationFrame(tick)
    }
    tick(start)
  }
  function cancelMotion(){
    for(const n of nodes)cancelAnimationFrame(n.frame)
    drag=null
    viewport.classList.remove('dragging')
  }
  let suppress=false
  viewport.onpointerdown=e=>{
    if(!e.isPrimary||e.button!==0||!map.classList.contains('is-map'))return
    suppress=false
    const n=lookup(e.target)
    if(!n&&scale<=1){light(null);return}
    if(n)cancelAnimationFrame(n.frame)
    drag={id:e.pointerId,n,x:e.clientX,y:e.clientY,ox:n?n.x:tx,oy:n?n.y:ty}
    light(n)
  }
  viewport.ondragstart=e=>{if(map.classList.contains('is-map'))e.preventDefault()}
  viewport.onpointermove=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!drag.moved){
      if(Math.hypot(dx,dy)<6)return
      drag.moved=true
      viewport.setPointerCapture(e.pointerId)
      viewport.classList.add('dragging')
    }
    const {n,ox,oy}=drag
    if(n){
      move(n,clamp(ox+dx/scale,36,tree.clientWidth-36),clamp(oy+dy/scale,24,tree.clientHeight-46))
    }else{
      tx=ox+dx;ty=oy+dy;paint()
    }
  }
  viewport.onpointerup=viewport.onpointercancel=viewport.onlostpointercapture=e=>{
    if(!drag||drag.id!==e.pointerId)return
    const {n,moved}=drag
    drag=null
    viewport.classList.remove('dragging')
    if(n&&(n.x!==n.homeX||n.y!==n.homeY))spring(n)
    if(moved){suppress=true;light(null)}
  }
  tree.onclick=e=>{
    if(!map.classList.contains('is-map')||e.metaKey||e.ctrlKey||e.shiftKey)return
    if(suppress&&e.detail){e.preventDefault();return}
    const n=lookup(e.target)
    if(!n?.children.length||n.el===hub)return
    e.preventDefault()
    n.collapsed=!n.collapsed
    updateBranches()
    light(n)
  }
  tree.onkeydown=e=>{
    if(e.key==='Escape'){magnify(1);light(null)}
    if((e.key===' '||e.key==='Enter')&&e.target.getAttribute('role')==='button'){
      e.preventDefault()
      e.target.click()
    }
  }
  function setView(){
    const diagram=location.hash!=='#list'
    map.classList.toggle('is-map',diagram)
    for(const b of buttons)b.setAttribute('aria-pressed',String((b.dataset.mode==='map')===diagram))
    for(const el of tree.querySelectorAll('[data-tags]')){
      el.querySelector('span').textContent=diagram?el.dataset.short:el.title
    }
    if(diagram)draw()
    else{
      cancelMotion()
      light(null)
      tree.style.removeProperty('height')
      tree.style.removeProperty('transform')
      for(const {el,children} of nodes){
        el.inert=false
        if(el===hub||!children.length)continue
        el.removeAttribute('aria-expanded')
        el.removeAttribute('role')
        el.removeAttribute('tabindex')
        el.title=el.dataset.short
      }
    }
  }
  for(const button of buttons)button.onclick=()=>{
    history.replaceState(history.state,'',button.dataset.mode==='list'?'#list':location.pathname+location.search)
    setView()
  }
  tools.hidden=false
  setView()
  let width=0
  new ResizeObserver(()=>{if(width!==tree.clientWidth){width=tree.clientWidth;draw()}}).observe(tree)
  window.addEventListener('hashchange',setView)
})()
