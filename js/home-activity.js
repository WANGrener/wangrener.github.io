(() => {
  const root = document.querySelector('#home-activity')
  const find = s => root.querySelector(s)
  const types = ['文章','学习','思考','日常']
  const grid = find('.days'), detail = find('.detail'), year = find('.year')
  const readout = find('.day-readout'), track = find('.timeline')
  const [prev,next] = year.querySelectorAll('button')
  const format = new Intl.DateTimeFormat('zh-CN',{month:'long',day:'numeric',weekday:'short',timeZone:'UTC'})
  const stamp = date => format.format(new Date(date)).replace('周',' 周')
  const make = (tag,text) => {
    const el = document.createElement(tag)
    el.textContent = text
    return el
  }
  // Keep journal text out of the calendar index. Load the public notes on first use.
  let notes
  function getNotes(){
    if(!notes) notes=fetch('/idea/data.json').then(r=>r.json()).then(({ideas})=>
      new Map(ideas.map(note=>[note.id,note.body]))
    ).catch(()=>{notes=null;return new Map()})
    return notes
  }
  function entry(item){
    const row=make('a','')
    row.href=item.url
    const label=make('span',item.type)
    label.className='kind k'+types.indexOf(item.type)
    const text=make('span',item.label)
    text.className='entry-text'
    row.append(label,text)
    if(item.type==='文章'){
      row.className='article-entry'
    }else{
      const id=decodeURIComponent(row.hash.slice(1))
      getNotes().then(data=>{
        const body=data.get(id)
        if(!body)return
        text.textContent=body.replace(/^#+\s+/gm,'').replace(/^>\s?/gm,'').replace(/\n{2,}/g,'\n').trim()
      })
    }
    return row
  }
  function calendar(log){
    const years=[...new Set(Object.keys(log).map(date=>Number(date.slice(0,4))))].sort()
    let at=years.length-1, selected
    function close(){
      selected?.setAttribute('aria-expanded','false')
      selected=null
      detail.hidden=true
      detail.replaceChildren()
    }
    function open(button){
      close()
      selected=button
      const date=button.dataset.date, items=log[date]
      button.setAttribute('aria-expanded','true')
      const head=make('div',''), dismiss=make('button','×')
      dismiss.setAttribute('aria-label','收起当天记录')
      dismiss.onclick=()=>{button.focus({preventScroll:true});close()}
      head.append(make('b',stamp(date)),make('span',items.length+' 条记录'),dismiss)
      detail.append(head,...items.map(entry))
      detail.hidden=false
      if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
        detail.animate([{opacity:.25,translate:'0 -5px'},{opacity:1,translate:'0 0'}],{duration:210,easing:'ease-out'})
    }
    function draw(dateToShow){
      close()
      readout.textContent=''
      const y=years[at]
      year.querySelector('b').textContent=y
      prev.disabled=at===0
      next.disabled=at===years.length-1
      const start=Date.UTC(y,0,1), length=(Date.UTC(y+1,0,1)-start)/86400000
      const offset=(new Date(start).getUTCDay()+6)%7
      grid.style.setProperty('--weeks',Math.ceil((length+offset)/7))
      let html=''
      for(let i=0;i<length;i++){
        const d=new Date(start+i*86400000),date=d.toISOString().slice(0,10),items=log[date]
        const col=1+Math.floor((i+offset)/7),row=2+(i+offset)%7
        if(d.getUTCDate()===1)html+='<span style="grid-area:1 / '+col+' / 2 / span 2">'+(d.getUTCMonth()+1)+'月</span>'
        const pos='grid-area:'+row+' / '+col
        if(!items){html+='<i style="'+pos+'"></i>';continue}
        const kinds=types.filter(t=>items.some(item=>item.type===t))
        const bands=kinds.map((t,k)=>{
          // Equal areas on the diagonal, including the two triangular end caps.
          const stop=v=>50*(v<=.5?Math.sqrt(2*v):2-Math.sqrt(2-2*v))
          return 'var(--c'+types.indexOf(t)+') '+stop(k/kinds.length)+'% '+stop((k+1)/kinds.length)+'%'
        })
        const fill=bands.length===1?'var(--c'+types.indexOf(kinds[0])+')':'linear-gradient(135deg,'+bands.join(',')+')'
        html+='<button style="'+pos+';--fill:'+fill+'" data-date="'+date+'" aria-label="'+date+' '+kinds.join('、')+' '+items.length+' 条记录" aria-controls="day-detail" aria-expanded="false"></button>'
      }
      grid.innerHTML=html
      const target=dateToShow&&grid.querySelector('[data-date="'+dateToShow+'"]')
      const anchor=target||grid.querySelector('button:last-of-type')
      track.scrollLeft=Math.max(0,anchor.offsetLeft-track.clientWidth*(target ? .5 : .85))
      if(target)open(target)
    }
    prev.onclick=()=>{at--;draw()}
    next.onclick=()=>{at++;draw()}
    find('.key').innerHTML=types.map((t,i)=>'<span><i class="k'+i+'"></i>'+t+'</span>').join('')+'<span><i></i>无记录</span>'
    grid.onclick=e=>{
      const button=e.target.closest('[data-date]')
      if(button)button===selected?close():open(button)
    }
    grid.onpointerover=grid.onfocusin=e=>{
      const date=e.target.dataset.date
      readout.textContent=date?stamp(date)+' · '+log[date].length+' 条':''
    }
    grid.onpointerleave=grid.onfocusout=()=>{readout.textContent=''}
    root.onkeydown=e=>{if(e.key==='Escape'&&selected){selected.focus({preventScroll:true});close()}}
    function showDate(){
      const day=location.hash.match(/^#day-(\d{4}-\d{2}-\d{2})$/)?.[1]
      if(day&&log[day]){at=years.indexOf(Number(day.slice(0,4)));draw(day)}
      else draw()
    }
    showDate()
    window.addEventListener('hashchange',showDate)
  }
  fetch('/home-activity.json').then(r=>r.json()).then(({log})=>{
    root.hidden=false
    calendar(log)
  }).catch(error=>{root.hidden=true;console.error(error)})
})()
