import {createCompare} from './compare.js'
const clamp=(value,min,max)=>Math.max(min,Math.min(max,value))
const glide='cubic-bezier(.18,.87,.2,1)'
export function initGallery({reduced}){
  const dialog=document.querySelector('#detail'),find=s=>dialog.querySelector(s)
  const frame=find('.canvas-wrap'),print=find('.print')
  const image=find('#drawing'),title=find('#project-title')
  const zoom=find('.zoom'),thumbs=find('.thumbnails')
  const compare=createCompare(dialog,reduced)
  const works=[
    {name:'Juice WRLD',file:'juice-wrld',width:2048,height:1365,alt:'Juice WRLD singt in ein Mikrofon. Sein Auge leuchtet weiss.'},
    {name:'Ken Carson',file:'ken-carson',width:1448,height:2048,alt:'Ken Carson hält einen RS-Anhänger aus dem Autofenster.'},
    {name:'Playboi Carti',file:'playboi-carti',width:1448,height:2048,alt:'Playboi Carti mit erhobener Faust und einem Mikrofon in der Hand.'}
  ]
  const src=work=>'assets/drawings/'+work.file+'.webp'
  let current=0,scale=1,x=0,y=0,fittedW=0,fittedH=0,w=0,h=0
  let tx=0,ty=0,ts=1,raf=0,last=0
  let start=null,pinch=null,scrub=null,closing=false
  const pointers=new Map()
  function render(){
    print.style.transform='translate3d('+x+'px,'+y+'px,0) scale('+scale+')'
    compare.position(w,h,fittedW*scale,fittedH*scale,x,y)
  }
  function step(t){
    raf=0
    const a=1-Math.exp(-Math.min(42,t-last)*.018)
    last=t;x+=(tx-x)*a;y+=(ty-y)*a;scale+=(ts-scale)*a
    if(Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(ts-scale)*320>.08){
      render();raf=requestAnimationFrame(step)
    }else apply(false)
  }
  function apply(animate=true){
    const bx=Math.max(0,(fittedW*ts-w)*.5),by=Math.max(0,(fittedH*ts-h)*.5)
    tx=clamp(tx,-bx,bx);ty=clamp(ty,-by,by)
    if(animate&&!reduced.matches){
      if(!raf){last=performance.now();raf=requestAnimationFrame(step)}
    }else{
      cancelAnimationFrame(raf);raf=0
      scale=ts;x=tx;y=ty;render()
    }
    frame.classList.toggle('zoomed',ts>1)
    zoom.setAttribute('aria-pressed',String(ts>1))
    zoom.setAttribute('aria-label',ts>1?'Ganze Zeichnung anzeigen':'Zeichnung vergrössern')
  }
  function resize(){
    if(!dialog.open)return
    const art=works[current]
    const ratio=art.width/art.height
    w=frame.clientWidth;h=frame.clientHeight
    fittedW=Math.min(w,h*ratio);fittedH=Math.min(h,w/ratio)
    print.style.width=fittedW+'px';print.style.height=fittedH+'px'
    apply(false)
  }
  new ResizeObserver(resize).observe(frame)
  function select(n,opening=false){
    if(closing)return
    const next=(n+works.length)%works.length,old=current
    if(!opening&&next===old){adjust(1);return}
    current=next
    const work=works[current],comparison=compare.enabled()
    compare.disable()
    title.textContent=work.name
    image.alt=work.alt;image.src=src(work)
    ts=1;tx=ty=0
    start=pinch=scrub=null;pointers.clear()
    Array.from(thumbs.children).forEach((node,i)=>node.setAttribute('aria-pressed',String(i===current)))
    resize()
    if(comparison)compare.compare(image,false)
    if(!opening&&!reduced.matches){
      const dist=(current-old+works.length)%works.length===1?1:-1
      print.getAnimations().forEach(a=>a.cancel())
      print.animate([{opacity:.12,transform:'translateX('+dist*58+'px) scale(.965)'},{opacity:1,transform:'none'}],{duration:425,easing:glide})
      title.animate([{opacity:.25,transform:'translateY(6px)'},{opacity:1,transform:'none'}],{duration:360,easing:glide})
    }
  }
  function open(){
    if(dialog.open)return
    closing=false
    if(!thumbs.childElementCount){
      for(const [index,work] of works.entries()){
        const button=document.createElement('button')
        button.type='button'
        button.setAttribute('aria-label',work.name)
        const preview=new Image()
        preview.alt='';preview.src=src(work)
        button.append(preview);thumbs.append(button)
        button.addEventListener('click',()=>select(index))
      }
    }
    dialog.showModal()
    select(0,true)
    dialog.classList.add('lit')
    if(reduced.matches)return
    print.animate([{opacity:0,transform:'scale(.9)'},{opacity:1,transform:'scale(1)'}],{duration:440,easing:glide})
    for(const panel of [find('.viewer-top'),thumbs]){
      panel.animate([{opacity:0,transform:'translateY('+(panel===thumbs?18:-18)+'px)'},{opacity:1,transform:'none'}],{duration:410,delay:65,easing:glide,fill:'backwards'})
    }
  }
  function close(){
    if(closing)return
    closing=true
    cancelAnimationFrame(raf);raf=0
    dialog.classList.remove('lit')
    if(reduced.matches){dialog.close();return}
    const fade=find('.viewer').animate([{opacity:1},{opacity:0,transform:'scale(.97)'}],{duration:250,easing:glide,fill:'both'})
    const finish=()=>{dialog.close();fade.cancel()}
    fade.finished.then(finish,finish)
  }
  document.querySelector('.open-drawings').addEventListener('click',open)
  function adjust(to,px=0,py=0,animate=true){
    to=clamp(to,1,5)
    const ratio=to/ts
    tx=px-(px-tx)*ratio;ty=py-(py-ty)*ratio;ts=to
    apply(animate)
  }
  compare.control.addEventListener('click',()=>{
    if(compare.enabled())compare.disable()
    else compare.compare(image)
  })
  zoom.addEventListener('click',()=>adjust(ts>1?1:2.3))
  find('.close').addEventListener('click',close)
  dialog.addEventListener('click',e=>{if(e.target===dialog)close()})
  dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
  dialog.addEventListener('close',()=>{
    start=pinch=scrub=null;pointers.clear()
    compare.disable();image.removeAttribute('src')
  })
  dialog.addEventListener('keydown',e=>{
    if(e.metaKey||e.ctrlKey||e.altKey||closing||e.target.matches('input'))return
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault();select(current+(e.key==='ArrowRight'?1:-1))
    }else if(['+','=','-','0'].includes(e.key)){
      e.preventDefault();adjust(e.key==='0'?1:ts*(e.key==='-'?.67:1.5))
    }
  })
  const point=e=>{
    const rect=frame.getBoundingClientRect()
    return {x:e.clientX-rect.left-w/2,y:e.clientY-rect.top-h/2}
  }
  function pair(){
    const [p,q]=pointers.values()
    return {x:(p.x+q.x)/2,y:(p.y+q.y)/2,d:Math.max(1,Math.hypot(q.x-p.x,q.y-p.y))}
  }
  frame.addEventListener('pointerdown',e=>{
    if(e.target.matches('input')||e.button!==0||pointers.size>=2||closing)return
    frame.setPointerCapture(e.pointerId)
    const pt=point(e)
    pointers.set(e.pointerId,pt)
    if(pointers.size===2){pinch=pair();start=scrub=null}
    else if(compare.near(pt.x+w/2)){scrub=e.pointerId}
    else start={...pt,left:tx,top:ty,moved:false}
  })
  frame.addEventListener('pointermove',e=>{
    if(!pointers.has(e.pointerId))return
    const p=point(e);pointers.set(e.pointerId,p)
    if(scrub===e.pointerId){compare.scrub(p.x+w/2);return}
    if(pointers.size===2&&pinch){
      const now=pair()
      tx+=now.x-pinch.x;ty+=now.y-pinch.y
      adjust(ts*now.d/pinch.d,now.x,now.y,false)
      pinch=now
    }else if(start){
      const dx=p.x-start.x,dy=p.y-start.y
      if(Math.hypot(dx,dy)>6)start.moved=true
      if(ts>1){tx=start.left+dx;ty=start.top+dy;apply(false)}
    }
  })
  function up(e){
    if(!pointers.delete(e.pointerId))return
    const p=point(e)
    if(start&&e.type==='pointerup'){
      const dx=p.x-start.x,dy=p.y-start.y
      if(ts===1&&Math.abs(dx)>45&&Math.abs(dx)>1.2*Math.abs(dy)){
        select(current+(dx<0?1:-1))
      }else if(!start.moved&&Math.hypot(dx,dy)<8){
        if(ts===1&&(Math.abs(p.x)>fittedW/2||Math.abs(p.y)>fittedH/2))close()
        else adjust(ts>1?1:2.3,p.x,p.y)
      }
    }
    start=pinch=scrub=null
    if(pointers.size===1)start={...pointers.values().next().value,left:tx,top:ty,moved:true}
  }
  for(const type of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(type,up)
  frame.addEventListener('wheel',e=>{
    if(e.ctrlKey||e.metaKey||!e.deltaY||closing)return
    e.preventDefault()
    const p=point(e)
    adjust(ts*Math.exp(-clamp(e.deltaY*(e.deltaMode?14:1),-120,120)*.0025),p.x,p.y)
  },{passive:false})
}
