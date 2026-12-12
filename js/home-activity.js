(() => {
  const root = document.querySelector('#home-activity')
  const find = s => root.querySelector(s)
  const types = ['学习','项目','思考','日常','兴趣']
  const grid = find('.days'), detail = find('.detail'), year = find('.year')
  const [prev,next] = year.querySelectorAll('button')

  function calendar(log){
    const years = [...new Set(Object.keys(log).map(date=>Number(date.slice(0,4))))].sort()
    let at = years.length-1
    function draw(){
      const y=years[at]
      year.querySelector('b').textContent=y
      prev.disabled=at===0
      next.disabled=at===years.length-1
      detail.hidden=true
      const start=Date.UTC(y,0,1), length=(Date.UTC(y+1,0,1)-start)/86400000
      const offset=(new Date(start).getUTCDay()+6)%7
      grid.style.setProperty('--weeks',Math.ceil((length+offset)/7))
      let html=''
      for(let i=0;i<length;i++){
        const d=new Date(start+i*86400000),date=d.toISOString().slice(0,10),items=log[date]
        const col=1+Math.floor((i+offset)/7),row=2+(i+offset)%7
        if(d.getUTCDate()===1)html+='<span style="grid-area:1 / '+col+' / 2 / span 2">'+(d.getUTCMonth()+1)+'月</span>'
        const pos='style="grid-area:'+row+' / '+col+'"'
        if(!items){html+='<i '+pos+'></i>';continue}
        const counts=types.map(t=>items.filter(a=>a.type===t).length)
        const k=counts.indexOf(Math.max(...counts))
        html+='<button '+pos+' class="k'+k+'" data-date="'+date+'" title="'+date+'" aria-label="'+date+' '+types[k]+'" aria-expanded="false"></button>'
      }
      grid.innerHTML=html
      const track=find('.timeline')
      track.scrollLeft=Math.max(0,grid.querySelector('button:last-of-type').offsetLeft-track.clientWidth+48)
    }
    prev.onclick=()=>{at--;draw()}
    next.onclick=()=>{at++;draw()}
    const used=Object.values(log).flat().map(a=>a.type)
    find('.key').innerHTML=types.map((t,i)=>used.includes(t)?'<span><i class="k'+i+'"></i>'+t+'</span>':'').join('')+'<span><i></i>无记录</span>'
    grid.onclick=e=>{
      const button=e.target.closest('[data-date]')
      if(!button)return
      const was=button.getAttribute('aria-expanded')==='true'
      grid.querySelector('[aria-expanded=true]')?.setAttribute('aria-expanded','false')
      detail.hidden=was
      if(was)return
      const date=button.dataset.date
      button.setAttribute('aria-expanded','true')
      const dateText=document.createElement('b')
      dateText.textContent=date.replaceAll('-','.')
      detail.replaceChildren(dateText)
      const seen=new Map()
      for(const item of log[date]){
        const index=(seen.get(item.label)||0)+1
        seen.set(item.label,index)
        const link=document.createElement('a'),dot=document.createElement('i')
        dot.className='k'+types.indexOf(item.type)
        link.href=item.url
        link.append(dot,item.label+(index>1?' '+index:''))
        detail.append(link)
      }
    }
    draw()
  }

  fetch('/home-activity.json').then(r=>r.json()).then(({log})=>{
    root.hidden=false
    calendar(log)
  }).catch(error=>{root.hidden=true;console.error(error)})
})()
