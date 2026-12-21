import {easeWheel,projectViews,spaceMotion} from './motion.js'
import {initGallery} from './gallery.js'
import {initSignatures} from './signatures.js'
import {initModel} from './model.js'
const $=s=>document.querySelector(s)
const $$=s=>[...document.querySelectorAll(s)]
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
const ease='cubic-bezier(.2,.77,.24,1)'
const zurich=new Intl.DateTimeFormat('de-CH',{timeZone:'Europe/Zurich',hourCycle:'h23',hour:'2-digit',minute:'2-digit',second:'2-digit'})
function tick(){
  const now=new Date()
  const clock=$('#clock')
  clock.textContent=zurich.format(now)
  clock.dateTime=now.toISOString()
}
tick()
setInterval(tick,1000)
$('#year').textContent=new Date().toLocaleDateString('de-CH',{year:'numeric',timeZone:'Europe/Zurich'})

const nav=$$('nav a')
const hero=$('.hero'),head=$('.head')
const sections=nav.map(el=>document.querySelector(el.hash))
// Keep bookmarks to the old projects section useful.
if(location.hash==='#projekte')location.replace('#videos')
const waypoint=$('.waypoint'),reading=$('.reading')
let current=0
function dot(){
  const link=nav[current]
  waypoint.style.opacity=link.offsetWidth?1:0
  waypoint.style.transform='translateX('+link.offsetLeft+'px)'
}
new ResizeObserver(dot).observe($('nav'))
dot()
function sectionChange(){
  const height=document.documentElement.scrollHeight-innerHeight
  reading.style.transform='scaleX('+Math.max(0,Math.min(1,scrollY/Math.max(1,height)))+')'
  head.classList.toggle('stuck',scrollY>42)
  let active=sections.findLastIndex(section=>section.getBoundingClientRect().top<=innerHeight*.38)
  if(scrollY+innerHeight>document.documentElement.scrollHeight-6)active=sections.length-1
  if(current===active||active<0)return
  current=active;dot()
  nav.forEach((el,i)=>{if(i===current)el.setAttribute('aria-current','location');else el.removeAttribute('aria-current')})
}
window.addEventListener('scroll',sectionChange,{passive:true})
window.addEventListener('resize',sectionChange)
sectionChange()

// A tiny fixed-seed star field gives the logo depth without a running canvas loop.
function dust(){
  const c=$('#dust'),g=c.getContext('2d')
  if(!g)return
  const w=hero.clientWidth,h=hero.clientHeight,dpr=Math.min(window.devicePixelRatio||1,2)
  c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)
  g.scale(dpr,dpr)
  let seed=93133
  const rand=()=>{seed=(seed*16807)%2147483647;return seed/2147483647}
  const count=w*h/2950
  for(let i=0;i<count;i++){
    let x=rand()*w,y=rand()*h,rad=rand()**3*.92+.26
    if(x<w*.48 && y>h*.18 && y<h*.8 && rand()>.3)continue
    let f=x/w>.48?1:.68
    if(w<740)f=y/h>.44?1:.45
    g.globalAlpha=(rand()*.68+.12)*f
    g.beginPath()
    g.arc(x,y,rad,0,Math.PI*2)
    g.fillStyle=rand()>.44?'#e3dbff':'#b4a8dd'
    g.fill()
  }
}
new ResizeObserver(dust).observe(hero)
dust()

initModel({reduced})
const star=$('.burst')
star.addEventListener('click',()=>{
  if(reduced.matches){
    const before=star.style.color
    star.style.color='#fff'
    setTimeout(()=>{star.style.color=before},700)
    return
  }
  const box=star.getBoundingClientRect()
  star.animate([{rotate:'0deg'},{rotate:'225deg'}],{duration:850,easing:ease})
  for(let i=0;i<26;i++){
    const dot=document.createElementNS('http://www.w3.org/2000/svg','svg')
    const s=7+Math.random()*19
    Object.assign(dot.style,{left:box.left+box.width/2-s/2+'px',top:box.top+box.height/2-s/2+'px',width:s+'px',height:s+'px',color:['#b892ff','#ffffff','#9270ff'][i%3]})
    dot.setAttribute('class','particle');dot.setAttribute('aria-hidden','true')
    dot.innerHTML=i%3?'<use href="#spark"/>':'<use href="#asterisk"/>'
    document.body.append(dot)
    const angle=i/26*Math.PI*2,rad=(.07+.19*Math.random())*Math.min(innerWidth,900)
    const x=rad*Math.cos(angle),y=rad*Math.sin(angle)
    dot.animate([
      {transform:'scale(.1)',opacity:.1},
      {transform:'translate('+x*.7+'px,'+y*.7+'px) rotate(45deg)',opacity:1,offset:.31},
      {transform:'translate('+x+'px,'+(y+40)+'px) rotate(140deg) scale(0)',opacity:0}
    ],{duration:800+Math.random()*870,easing:'cubic-bezier(.12,.56,.26,1)',fill:'forwards'}).onfinish=()=>dot.remove()
  }
})

const projects=$('.projects'),pieces=$$('.piece')
const views=$$('.views button')
projectViews({projects,views,pieces,reduced,onChange:sectionChange})
spaceMotion({reduced})
easeWheel(reduced)
initSignatures(reduced)
initGallery({reduced})
if(!reduced.matches){
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries)if(entry.isIntersecting){
      const el=entry.target
      observer.unobserve(el)
      el.animate([{transform:'translateY(30px)',opacity:.2},{transform:'none',opacity:1}],{duration:760,delay:el.classList.contains('piece')?pieces.indexOf(el)*75:0,easing:ease,fill:'backwards'})
    }
  },{threshold:.09})
  $$('.piece,.about .bio,.signature').forEach(el=>observer.observe(el))
  if(scrollY<12){
    $$('.hello,.title-line,.role,.actions').forEach((el,i)=>el.animate([{translate:'0 18px',opacity:0},{translate:'0 0',opacity:1}],{duration:680,delay:60+i*66,easing:ease,fill:'backwards'}))
    $$('.float-clip span').forEach((photo,i)=>photo.animate([{transform:'scale(.62) translateY(15%)',opacity:0},{transform:'scale(1) translateY(0)',opacity:1}],{delay:310+i*100,duration:700,easing:ease,fill:'backwards'}))
    $('.art').animate([{scale:'.91',opacity:.2},{scale:'1',opacity:1}],{duration:940,easing:ease})
  }
}
