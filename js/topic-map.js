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
  const nodes=[],edges=[]
  function element(name,attrs){
    const el=document.createElementNS(svg.namespaceURI,name)
    for(const [key,value] of Object.entries(attrs))el.setAttribute(key,value)
    svg.append(el)
    return el
  }
  function place(node,x,y){
    node.x=x;node.y=y
    node.el.style.setProperty('--x',x+'px')
    node.el.style.setProperty('--y',y+'px')
    nodes.push(node)
  }
  function connect(a,b,tag){
    let d
    if(tag){
      const bend=b.x+(b.x>tree.clientWidth/2?1:-1)*38
      d='M'+a.x+' '+a.y+' Q'+bend+' '+(a.y+b.y)/2+' '+b.x+' '+b.y
      element('text',{x:(a.x+b.x+2*bend)/4,y:(a.y+b.y)/2+4,'text-anchor':'middle'}).textContent=tag
    }else{
      const mid=(a.x+b.x)/2
      d='M'+a.x+' '+a.y+' C'+mid+' '+a.y+' '+mid+' '+b.y+' '+b.x+' '+b.y
    }
    const line=element('path',{d,class:tag?'related':''})
    line.style.setProperty('--tone',getComputedStyle(b.el).getPropertyValue('--tone'))
    edges.push({a,b,line})
  }
  function draw(){
    if(!map.classList.contains('is-map'))return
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
    const center={el:hub}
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
      element('path',{d:'M9 '+roots[0].y+' V'+roots.at(-1).y,stroke:'#9cafa8'})
      for(const node of roots)connect({x:9,y:node.y,el:hub},node)
    }
    for(const [index,node] of nodes.entries()){
      if(!node.tags?.length)continue
      for(const other of nodes.slice(index+1)){
        const tag=node.tags.find(t=>other.tags.includes(t))
        if(tag&&node.el.href!==other.el.href)connect(node,other,tag)
      }
    }
    map.querySelector('.map-key span:last-child').hidden=!edges.some(e=>e.line.classList.contains('related'))
  }
  function light(target){
    const current=target?.closest('.map-label')
    for(const n of nodes)n.el.classList.remove('lit')
    for(const {a,b,line} of edges){
      const on=current===a.el||current===b.el
      line.classList.toggle('lit',on)
      if(on){a.el.classList.add('lit');b.el.classList.add('lit')}
    }
  }
  tree.onpointerover=tree.onfocusin=e=>light(e.target)
  tree.onpointerleave=tree.onfocusout=()=>light(null)
  function setView(){
    const diagram=location.hash!=='#list'
    map.classList.toggle('is-map',diagram)
    for(const b of buttons)b.setAttribute('aria-pressed',String((b.dataset.mode==='map')===diagram))
    for(const el of tree.querySelectorAll('[data-tags]')){
      el.querySelector('span').textContent=diagram?el.dataset.short:el.title
    }
    if(diagram)draw()
    else tree.style.removeProperty('height')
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
