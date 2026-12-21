export function spaceMotion({reduced}){
  const hero=document.querySelector('.hero'),art=hero.querySelector('.art')
  const photos=[...document.querySelectorAll('.float-clip')]
  const field=hero.querySelector('.stardust'),g=field.getContext('2d')
  const stars=hero.querySelector('.glints'),orbit=hero.querySelector('.orbit')
  let queued=0,px=0,py=0,x=0,y=0,last=0,shift=0
  const cap=(n,l,h)=>Math.max(l,Math.min(h,n))
  function paint(){
    if(!g)return
    const size=Math.min(1760,Math.round(field.clientWidth*Math.min(devicePixelRatio,2)))
    if(!size)return
    field.width=field.height=size
    let seed=4221
    const rand=()=>((seed=seed*16807%2147483647)/2147483647)
    const normal=()=>rand()+rand()+rand()+rand()-2
    const colors=['#e9deff','#b198fa','#9466fc']
    g.setTransform(size/1440,0,0,size/1440,size/2,size/2)
    g.rotate(-Math.PI*21/180)
    for(let k=0;k<2;k++){
      g.save()
      if(k)g.rotate(.097)
      g.scale(1,.315)
      const halo=g.createRadialGradient(0,0,0,0,0,665)
      halo.addColorStop(.45,'#0000')
      halo.addColorStop(.74,colors[2]+'0b')
      halo.addColorStop(.867,colors[1]+'32')
      halo.addColorStop(.9,colors[2]+'0a')
      halo.addColorStop(1,'#0000')
      g.fillStyle=halo;g.globalAlpha=k?.42:.84
      g.fillRect(-665,-665,1330,1330);g.restore()
    }
    for(let i=0;i<3400;i++){
      const theta=rand()*Math.PI*2,blur=i%4===0?74:21
      const u=Math.cos(theta)*(578+normal()*blur*1.03)
      const v=Math.sin(theta)*176+normal()*blur*.68
      const r=rand()**5*1.53+.34
      g.globalAlpha=(.15+.76*rand())*(.79+.19*Math.sin(theta*7))
      g.fillStyle=colors[Math.floor(rand()*3)]
      g.beginPath();g.arc(u,v,r,0,Math.PI*2);g.fill()
    }
    g.globalAlpha=1
  }
  new ResizeObserver(paint).observe(art)
  function request(){if(!queued)queued=requestAnimationFrame(follow)}
  function follow(t){
    queued=0
    const amount=1-Math.exp(-.009*Math.min(52,t-last||16))
    last=t
    const targetX=reduced.matches?0:px,targetY=reduced.matches?0:py
    x+=(targetX-x)*amount;y+=(targetY-y)*amount
    const sway=art.clientWidth*.022,sy=reduced.matches?0:shift
    for(let i=0;i<photos.length;i++){
      const depth=[.75,-.94,1.2][i]
      photos[i].style.setProperty('--dx',x*depth*sway+'px')
      photos[i].style.setProperty('--dy',(y*depth+sy*(i-1)*.94)*sway+'px')
    }
    stars.style.translate=x*sway*.72+'px '+y*sway*.7+'px'
    orbit.style.translate=-x*sway*.32+'px '+(-y*sway*.32)+'px'
    field.style.translate=orbit.style.translate
    if(Math.abs(targetX-x)+Math.abs(targetY-y)>.003&&scrollY<hero.offsetHeight)request()
  }
  hero.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse'||reduced.matches)return
    px=(e.clientX/innerWidth-.5)*2;py=(e.clientY/innerHeight-.5)*2
    request()
  })
  hero.addEventListener('pointerleave',()=>{px=py=0;request()})
  window.addEventListener('scroll',()=>{
    const v=cap(scrollY/hero.offsetHeight,0,1)
    if(shift===v)return
    shift=v
    if(!reduced.matches)request()
  },{passive:true})
  document.querySelectorAll('.wordmark path').forEach(path=>{
    path.addEventListener('pointerenter',e=>{
      if(e.pointerType!=='mouse'||reduced.matches)return
      path.getAnimations().forEach(animation=>animation.cancel())
      path.animate([{transform:'translateY(0)'},{transform:'translateY(-6%) scale(.96,1.04)',fill:'#d9c7ff',offset:.3},{transform:'scale(1.04,.96)',offset:.63},{transform:'scale(1)'}],{duration:510,easing:'cubic-bezier(.22,.72,.33,1)'})
    })
  })
  for(const piece of document.querySelectorAll('.piece')){
    const cover=piece.querySelector('.cover')
    function clear(){piece.classList.remove('angling')}
    piece.addEventListener('pointermove',e=>{
      if(!e.isPrimary||e.pointerType!=='mouse'||reduced.matches||piece.closest('.list'))return clear()
      const rect=piece.getBoundingClientRect()
      const x=cap((e.clientX-rect.left)/rect.width,0,1),y=cap((e.clientY-rect.top)/cover.offsetHeight,0,1)
      piece.classList.add('angling')
      piece.style.setProperty('--pitch',(y-.5)*-8+'deg')
      piece.style.setProperty('--yaw',(x-.5)*8+'deg')
      piece.style.setProperty('--mx',x*100+'%')
      piece.style.setProperty('--my',y*100+'%')
    })
    piece.addEventListener('pointerleave',clear)
    piece.addEventListener('click',clear)
  }
}
export function projectViews({projects,views,pieces,reduced,onChange}){
  let running=[]
  const targets=pieces.flatMap(p=>[...p.querySelectorAll('.cover,.piece-name,.discipline,.platforms')])
  const bounds=()=>targets.map(el=>el.getBoundingClientRect())
  views.forEach((button,i)=>button.addEventListener('click',()=>{
    if(button.getAttribute('aria-pressed')==='true')return
    running.forEach(a=>a.cancel())
    running=[];projects.classList.remove('moving')
    const before=bounds()
    pieces.forEach(p=>p.classList.remove('angling'))
    views.forEach((b,k)=>b.setAttribute('aria-pressed',String(i===k)))
    projects.classList.toggle('list',i===1)
    if(!reduced.matches){
      const after=bounds()
      projects.classList.add('moving')
      targets.forEach((el,n)=>{
        const a=before[n],b=after[n]
        if(!b.height||!b.width)return
        const h=a.height/b.height,r=el.classList.contains('cover'),w=r?a.width/b.width:h
        running.push(el.animate([
          {transformOrigin:'top left',transform:'translate3d('+(a.x-b.x)+'px,'+(a.y-b.y)+'px,0) scale('+w+','+h+')',opacity:r?.82:.45},
          {transformOrigin:'top left',transform:'none',opacity:1}
        ],{duration:540,delay:Math.floor(n/4)*35,easing:'cubic-bezier(.21,.81,.2,1)',fill:'backwards'}))
      })
      if(running.length)running.at(-1).onfinish=()=>projects.classList.remove('moving')
    }
    onChange()
  }))
}
// Ease discrete wheel detents only. Trackpads, keyboards, zoom and touch stay native.
export function easeWheel(reduced){
  let target=0,raf=0,last=0
  function cancel(){cancelAnimationFrame(raf);raf=0}
  function frame(now){
    const dt=Math.max(1,Math.min(40,now-last));last=now
    const y=scrollY,dy=target-y
    if(document.querySelector('dialog[open]')||reduced.matches){cancel();return}
    const next=y+dy*(1-Math.exp(-dt*.019))
    const end=Math.abs(dy)<1.8||Math.abs(next-y)<.6
    window.scrollTo({top:end?target:next,behavior:'instant'})
    raf=end?0:requestAnimationFrame(frame)
  }
  window.addEventListener('wheel',e=>{
    if(reduced.matches||e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||!e.cancelable||
      e.deltaX||e.deltaMode===2||document.querySelector('dialog[open]')||
      e.target.closest('input,select,textarea,[contenteditable]'))return cancel()
    const dy=e.deltaY
    if(!e.deltaMode&&(!Number.isInteger(dy)||Math.abs(dy)<75))return cancel()
    const delta=e.deltaMode?dy*32:dy
    const end=Math.max(0,document.documentElement.scrollHeight-innerHeight)
    if(!raf||Math.sign(delta)!==Math.sign(target-scrollY))target=scrollY
    target=Math.max(0,Math.min(target+delta,end))
    e.preventDefault()
    if(!raf){last=performance.now()-8;raf=requestAnimationFrame(frame)}
  },{passive:false})
  for(const event of ['pointerdown','keydown','resize','hashchange','pagehide'])window.addEventListener(event,cancel,{passive:true})
}
