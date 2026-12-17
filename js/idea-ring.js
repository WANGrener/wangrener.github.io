(() => {
  const box = document.querySelector('.idea-chart-wrap')
  if (!box || box.dataset.ready) return
  const chart = box.closest('.idea-overview')
  const svg = box.querySelector('svg')
  const arcs = [...svg.querySelectorAll('a')]
  const links = [...chart.querySelectorAll('.idea-legend-item')]
  const counts = links.map(link => Number(link.lastElementChild.textContent))
  const total = counts.reduce((a,b) => a+b, 0)
  if (!total || links.length !== arcs.length) return

  const number = box.querySelector('strong')
  const unit = box.querySelector('.idea-chart-center span')
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const label = document.createElement('a')
  label.className = 'ring-caption'
  label.hidden = true
  const tip = document.createElement('div')
  tip.className = 'ring-tip'
  tip.textContent = '轻点色块预览，再点一次阅读'
  chart.append(tip)
  const leader = document.createElementNS(svg.namespaceURI, 'path')
  leader.setAttribute('class','ring-line')
  svg.append(leader)
  let offset = 0, current = -1, frame, touched = -1
  function countTo(target) {
    cancelAnimationFrame(frame)
    const from = Number(number.textContent)
    const start = performance.now()
    function tick(now) {
      const t = reduce.matches ? 1 : Math.min(1,Math.max(0,(now-start)/255))
      number.textContent = Math.round(target + (from-target)*(1-t)**3)
      if (t < 1) frame = requestAnimationFrame(tick)
    }
    tick(start)
  }
  function select(index) {
    if (current === index) return
    current = index
    arcs.forEach((a,i) => a.classList.toggle('lift',i === index))
    chart.classList.toggle('ring-active',index >= 0)
    label.hidden = index < 0
    if (index < 0) {
      touched = -1
      countTo(total)
      unit.textContent = '条思考'
      return
    }
    const {x,y,color} = geometry[index]
    const side = Math.sign(x) || 1
    chart.style.setProperty('--arc',color)
    const endY = 120 + y*137
    leader.setAttribute('d', 'M'+(120+x*119)+' '+(120+y*119)+' L'+(120+x*137)+' '+endY+' H'+(120+side*240))
    label.style.setProperty('--edge',side > 0 ? '149%' : '-49%')
    label.style.setProperty('--level',endY/2.4+'%')
    label.classList.toggle('left',side < 0)
    label.href = links[index].href
    label.textContent = links[index].children[1].textContent
    countTo(counts[index])
    unit.textContent = (counts[index]*100/total).toFixed(1)+'%'
    if (!reduce.matches) {
      const length = leader.getTotalLength()
      leader.animate([{strokeDasharray:length,strokeDashoffset:length},{strokeDasharray:length,strokeDashoffset:0}],{duration:260,easing:'ease-out'})
      label.animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0'}],{duration:200,delay:70,fill:'backwards'})
    }
  }
  const geometry = arcs.map((a,i) => {
    const angle = (offset+counts[i]/2)/total*2*Math.PI-Math.PI/2
    offset += counts[i]
    const x = Math.cos(angle), y = Math.sin(angle)
    const arc = a.querySelector('path')
    a.querySelector('title')?.remove()
    // Keep the original hit area in place as the visible segment lifts.
    const hit = arc.cloneNode()
    hit.setAttribute('class','ring-hit')
    a.prepend(hit)
    arc.setAttribute('class','ring-slice')
    arc.style.setProperty('--move','translate('+x*10+'px,'+y*10+'px)')
    a.addEventListener('pointerenter',e => {
      if (e.pointerType === 'mouse') { touched = -1; select(i) }
    })
    a.addEventListener('pointerdown',e => {
      if (e.pointerType !== 'mouse') {
        touched = current === i ? -1 : i
        select(i)
      } else touched = -1
    })
    a.addEventListener('focus',() => { if (a.matches(':focus-visible')) select(i) })
    a.addEventListener('touchend',e => {
      if (touched === i && e.cancelable) e.preventDefault()
    },{passive:false})
    a.addEventListener('click',e => {
      if (touched === i && e.detail) e.preventDefault()
    })
    return {x,y,color:arc.getAttribute('fill')}
  })
  box.append(label)
  svg.addEventListener('pointerleave',e => { if (e.pointerType === 'mouse') select(-1) })
  document.addEventListener('pointerdown',e => {
    if (!svg.contains(e.target) && !label.contains(e.target)) select(-1)
    if (e.target === svg) select(-1)
  })
  chart.addEventListener('focusout',e => { if (!chart.contains(e.relatedTarget)) select(-1) })
  document.addEventListener('keydown',e => { if (e.key === 'Escape') select(-1) })
  box.dataset.ready = 'true'
  chart.classList.add('ring-ready')
})()
