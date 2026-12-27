(()=>{
const host=document.querySelector('#graph-lab'),root=host.attachShadow({mode:'open'})
root.append(document.querySelector('#graph-template').content.cloneNode(true))
const {notes,posts}=JSON.parse(document.querySelector('#graph-data').textContent)
const $=s=>root.querySelector(s),field=$('#field'),world=$('#world'),range=$('input'),sheet=$('aside'),list=$('#list'),site=''
const data=[
['daily','身体与日常','p',95,80,60,50],
['action','行动与习惯','p',256,122,175,65],
['self','心态与自我认识','p',112,247,61,155],
['life','人生与价值观','p',244,355,164,218],
['relationships','关系与相处','p',72,408,48,246],
['future','未来与独立','p',390,442,278,235],
['growth','个人成长','y',350,251,168,143],
['learning','学习与求知','p',464,79,286,60],
['8','2026 年度总结','b',387,145,219,203],
['1','2025 年度总结','b',514,324,286,155],
['learn','学习方法','y',593,165,225,310],
['6','Study Keys','g',742,75,107,316],
['ai','AI','y',761,214,65,395],
['5','Gemini Side Chat','g',926,112,78,477],
['tools','软件工具','y',933,263,166,408],
['7','Discord 设置','b',1055,182,82,552],
['0','Markdown 练习','b',646,410,303,377],
['blog','博客搭建','y',799,352,260,462],
['3','Hello World','b',955,440,221,556],
['2','第一篇博客','b',1040,345,314,535],
['4','test on macbook','b',792,474,314,299]]
const links='daily:action daily:self self:action self:growth self:life relationships:self relationships:life life:growth life:future future:1 action:growth action:learning growth:learning growth:1 growth:8 8:1 8:learning learning:learn learning:1 learn:1 learn:6 learn:ai learn:0 6:ai 6:tools ai:5 ai:tools 5:tools tools:7 tools:blog 0:blog 1:blog blog:3 blog:2 blog:4 2:3'.split(' ').map(s=>s.split(':'))
const dates=[...new Set([...notes.map(n=>n[1]),...posts.filter(Boolean).map(p=>p[0])])].sort()
const start=Date.parse('2025-01-01'),step=d=>(Date.parse(d)-start)/86400000
range.max=step(dates.at(-1));range.value=range.max;range.min=0
let filter='',active='',local=false,zoom=1,x=0,y=0,timer,mobile,shown,day
const nodes=new Map(),adj=id=>links.filter(pair=>pair.includes(id)).map(pair=>pair.find(k=>k!==id))
for(const [id,name,type,X,Y,u,v] of data){
 let el=document.createElement('button');el.className='node '+type;el.innerHTML='<i class="orb" style="font-style:normal"></i><span>'+name+'</span>'
 world.append(el);nodes.set(id,{id,name,type,el,X,Y,u,v})
 el.onclick=e=>{if(!moved||!e.detail)select(id)}
}
for(const pair of links){pair.path=document.createElementNS('http://www.w3.org/2000/svg','path');pair.path.setAttribute('class','edge');$('#edges').append(pair.path)}
function layout(){
 mobile=host.clientWidth<=680
 for(const n of nodes.values()){
 n.x=n.ox=(mobile?n.u/360:n.X/1120)*field.clientWidth
 n.y=n.oy=(mobile?n.v/605:n.Y/540)*(field.clientHeight-38)
 n.vx=n.vy=0
 }
 render()
}
function paint(){
 world.style.transform='translate('+x+'px,'+y+'px) scale('+zoom+')'
 for(const n of nodes.values()){n.el.style.left=n.x+'px';n.el.style.top=n.y+'px'}
 for(const pair of links){
 const a=nodes.get(pair[0]),b=nodes.get(pair[1]),p=pair.path
 p.setAttribute('d','M'+a.x+' '+a.y+' Q'+((a.x+b.x)/2+(b.y-a.y)*.09)+' '+((a.y+b.y)/2-(b.x-a.x)*.09)+' '+b.x+' '+b.y)
 p.setAttribute('stroke',a.type==='p'?'#9875c0':b.type==='g'||a.type==='g'?'#319d95':'#438ab5')
 p.style.display=pair.every(k=>shown.has(k))?'':'none'
 p.style.opacity=active?(pair.includes(active)?'.6':'.12'):'.5'
 }}
function render(){
 day=new Date(start+range.value*86400000).toISOString().slice(0,10);$('time').textContent=day.replaceAll('-','.')
 shown=new Set()
 for(const n of nodes.values()){
 if(n.type==='y')continue
 if(n.type==='p'){n.items=notes.filter(r=>r[0]===n.id&&r[1]<=day);if(!n.items.length)continue}
 else if(!posts[n.id]||posts[n.id][0]>day)continue
 if(!filter||filter===n.type)shown.add(n.id)
 }
 for(const n of nodes.values())if(n.type==='y'&&adj(n.id).some(k=>shown.has(k)))shown.add(n.id)
 if(local)shown=new Set([...shown].filter(k=>k===active||adj(active).includes(k)))
 if(!shown.has(active)){active='';local=false}
 for(const n of nodes.values()){
 const e=n.el,show=shown.has(n.id),fresh=e.style.display==='none'
 e.style.display=show?'':'none';if(!show)continue
 e.classList.toggle('dim',!!active&&n.id!==active);e.classList.toggle('active',n.id===active)
 let size=n.type==='p'?32+Math.sqrt(n.items.length)*3.8:n.type==='y'?39+adj(n.id).filter(k=>shown.has(k)).length*3:n.type==='g'?42:31
 e.style.setProperty('--s',size*(mobile?.64:1)+'px');e.firstChild.textContent=n.type==='p'?n.items.length:''
 if(fresh&&!matchMedia('(prefers-reduced-motion:reduce)').matches)e.firstChild.animate([{transform:'scale(.1)'},{transform:'scale(1.1)'},{transform:'scale(1)'}],350)
 }
 root.querySelectorAll('nav button').forEach(b=>b.setAttribute('aria-pressed',b.value===filter))
 for(const bar of $('#bars').children)bar.style.opacity=bar.dataset.date<=day?1:.15
 sheet.hidden=!active;paint()
}
function select(id){
 pause();active=id;local=false;render()
 if(!id){world.style.translate='';return}
 world.style.translate='';if(mobile){world.style.translate='0 '+Math.min(0,field.clientHeight*.42-nodes.get(id).y*zoom-y)+'px'}
 let n=nodes.get(id);$('strong').textContent=n.name+(n.type==='p'?' · '+n.items.length:'')
 $('#scope').textContent='只看直接关联';$('#scope').hidden=!adj(id).some(k=>shown.has(k))
 list.replaceChildren()
 const add=(title,url,date)=>{let a=document.createElement('a'),s=document.createElement('small');a.href=site+url;a.target='_blank';a.rel='noopener';s.textContent=date;a.append(s,title+' ↗');list.append(a)}
 if(n.type==='p')for(const [,d,title,url] of n.items)add(title,url,d)
 else if(n.type!=='y'){const [d,title,url]=posts[id];add(title,url,d);if(n.type==='g')add(n.name,'/projects/#'+(id==='6'?'study-keys':'gemini-side-chat'),'Project')}
 else for(const k of adj(id).filter(k=>shown.has(k))){const b=document.createElement('button');b.textContent=nodes.get(k).name;b.onclick=()=>select(k);list.append(b)}
 sheet.scrollTop=0
 sheet.style.left=!mobile&&n.x*zoom+x>field.clientWidth*.58?'14px':'auto'
}
$('#scope').onclick=()=>{local=!local;$('#scope').textContent=local?'恢复完整视图':'只看直接关联';render()}
$('#close').onclick=()=>select('')
for(const [key,label] of [['','全部'],['b','文章'],['g','Projects'],['p','札记']]){
 const b=document.createElement('button');b.value=key;b.innerHTML=(key?'<i class="orb '+key+'"></i>':'')+label;b.onclick=()=>{filter=key;reset()};$('nav').append(b)
}
for(let i=0;i<47;i++){
 let date=(2025+Math.floor(i/24))+'-'+String(Math.floor(i/2)%12+1).padStart(2,'0')+(i%2?'-16':'-01')
 let count=[...notes.map(n=>n[1]),...posts.filter(Boolean).map(n=>n[0])].filter(d=>d.slice(0,7)===date.slice(0,7)&&(Number(d.slice(8))>=16)===(i%2===1)).length
 const bar=document.createElement('i');bar.dataset.date=date;bar.style.height=Math.min(100,7+Math.sqrt(count)*18)+'%';bar.title=date+' 起半个月 · '+count+' 条';$('#bars').append(bar)
}
function pause(){clearInterval(timer);timer=null;$('#play').textContent='▶';$('#play').setAttribute('aria-label','播放时间轴')}
$('#play').onclick=()=>{
 if(timer)return pause()
 select('');filter='';if(range.value===range.max)range.value=step(dates[0]);render()
 $('#play').textContent='Ⅱ';$('#play').setAttribute('aria-label','暂停')
 timer=setInterval(()=>{range.value=Math.min(+range.max,+range.value+5);render();if(range.value===range.max)pause()},95)
}
range.oninput=()=>select('')
function reset(){zoom=1;x=y=0;select('');layout()}
$('#home').onclick=()=>{filter='';reset()}
function scale(f,cx=field.clientWidth/2,cy=field.clientHeight/2){
 let z=Math.min(3,Math.max(.6,zoom*f));x=cx-(cx-x)*z/zoom;y=cy-(cy-y)*z/zoom;zoom=z;paint()
}
$('#minus').onclick=()=>scale(.8);$('#plus').onclick=()=>scale(1.25)
field.onwheel=e=>{e.preventDefault();const r=field.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0015),e.clientX-r.left,e.clientY-r.top)}
let drag,moved=false,raf,pts=new Map()
function spring(){
 let more=false
 for(const n of nodes.values())if(n!==drag?.n){
 for(const k of ['x','y']){let diff=n['o'+k]-n[k];let v=n['v'+k]=(n['v'+k]+diff*.09)*.78;n[k]+=v;if(Math.abs(v)+Math.abs(diff)>.15)more=true}
 }
 paint();raf=more?requestAnimationFrame(spring):0
}
field.onpointerdown=e=>{
 pts.set(e.pointerId,e);moved=pts.size>1
 const n=[...nodes.values()].find(n=>n.el.contains(e.target));drag={n,x:e.clientX,y:e.clientY}
 e.target.setPointerCapture(e.pointerId)
}
field.onpointermove=e=>{
 if(!pts.has(e.pointerId)||!drag)return
 if(pts.size===2){
 let a=[...pts.values()].find(t=>t.pointerId!==e.pointerId),b=pts.get(e.pointerId),r=field.getBoundingClientRect()
 const dist=t=>Math.hypot(t.clientX-a.clientX,t.clientY-a.clientY)
 scale(dist(e)/Math.max(1,dist(b)),(a.clientX+e.clientX)/2-r.left,(a.clientY+e.clientY)/2-r.top);pts.set(e.pointerId,e);return
 }
 let dx=e.clientX-drag.x,dy=e.clientY-drag.y
 if(!moved&&Math.hypot(dx,dy)<5)return
 moved=true;drag.x=e.clientX;drag.y=e.clientY
 if(drag.n){drag.n.x+=dx/zoom;drag.n.y+=dy/zoom}
 else{x+=dx;y+=dy}paint()
}
field.onpointerup=field.onpointercancel=e=>{pts.delete(e.pointerId);drag=null;if(!raf)spring()}
field.onclick=e=>{if(!moved&&!e.target.closest('button'))select('')}
const full=$('#full'),anchor=document.createComment('graph position')
host.before(anchor)
function theme(){host.classList.toggle('crystal',document.documentElement.dataset.vista==='2')}
theme()
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-vista']})
function update(){
 const on=document.fullscreenElement===host||host.classList.contains('expanded')
 full.setAttribute('aria-pressed',on)
 full.title=on?'Exit Fullscreen':'Fullscreen'
 full.setAttribute('aria-label',full.querySelector('span').textContent=on?'退出全屏':'全屏')
 full.querySelector('path').setAttribute('d',on?'M3 9H9V3M15 3V9H21M21 15H15V21M9 21V15H3':'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15')
}
function fallback(){
 if(host.classList.toggle('expanded'))document.body.append(host)
 else anchor.after(host)
 update();full.focus({preventScroll:true})
}
full.onclick=async()=>{
 if(host.classList.contains('expanded'))return fallback()
 if(document.fullscreenElement===host)return document.exitFullscreen()
 if(document.fullscreenEnabled&&host.requestFullscreen){
 try{await host.requestFullscreen();return}catch{}
 }
 fallback()
}
document.addEventListener('fullscreenchange',update)
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||document.body.classList.contains('search-active'))return
 if(host.classList.contains('expanded'))fallback()
 else if(!document.fullscreenElement)select('')
})
new ResizeObserver(()=>{
 const current=active,wasLocal=local
 zoom=1;x=y=0;layout()
 if(current){select(current);local=wasLocal;render()}
}).observe(field)
layout()

})()