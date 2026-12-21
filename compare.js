export function createCompare(dialog,reduced){
  const canvas=dialog.querySelector('.ink'),ctx=canvas.getContext('2d')
  const control=dialog.querySelector('.contours')
  const divider=dialog.querySelector('.splitter'),range=divider.querySelector('input')
  const labels=dialog.querySelector('.compare-labels')
  const cache=new Map()
  let work=null,ticket=0,enabled=false,active=false,percent=.5,job=null
  let from=0,width=0,left=0,imageWidth=1,slide=0
  function cut(value){
    percent=Math.max(0,Math.min(1,value))
    const reveal=Math.min(1,Math.max(0,(from+percent*width-left)/imageWidth))
    canvas.style.clipPath='inset(0 '+(100*(1-reveal))+'% 0 0)'
    divider.style.setProperty('--cut',percent*100+'%')
    range.value=String(percent*100)
  }
  function position(w,h,W,H,x,y){
    const top=(h-H)*.5+y
    left=(w-W)*.5+x;imageWidth=W
    from=Math.max(0,left);width=Math.min(w,left+W)-from
    const a=Math.max(0,top),height=Math.min(h,top+H)-a
    Object.assign(divider.style,{left:from+'px',top:a+'px',width:width+'px',height:height+'px'})
    Object.assign(labels.style,{left:from+9+'px',top:a+10+'px',width:width-18+'px'})
    if(active)cut(percent)
  }
  function disable(){
    ticket++
    enabled=active=false;cancelAnimationFrame(slide)
    divider.hidden=labels.hidden=true
    control.removeAttribute('aria-busy')
    control.setAttribute('aria-pressed','false')
    canvas.classList.remove('on')
  }
  function display(image,animate){
    canvas.width=image.width;canvas.height=image.height
    ctx.putImageData(image,0,0)
    active=true;control.removeAttribute('aria-busy')
    divider.hidden=labels.hidden=false
    canvas.classList.add('on')
    cancelAnimationFrame(slide)
    if(reduced.matches||!animate){cut(.5);return}
    const start=performance.now()
    function sweep(now){
      const p=Math.min(1,(now-start)/650)
      cut(.5*(1-(1-p)**3))
      if(p<1)slide=requestAnimationFrame(sweep)
    }
    cut(0);slide=requestAnimationFrame(sweep)
  }
  function fail(){
    disable()
    control.disabled=true
    control.title='Die Konturansicht ist in diesem Browser nicht verfügbar.'
  }
  async function compare(art,animate=true){
    disable()
    enabled=true;control.setAttribute('aria-pressed','true')
    const id=++ticket
    if(cache.has(art.src)){display(cache.get(art.src),animate);return}
    control.setAttribute('aria-busy','true')
    try{
      if(!work){
        work=new Worker(new URL('contour-worker.js',import.meta.url))
        work.onerror=fail
        work.onmessage=({data})=>{
          if(data.id!==ticket||!enabled)return
          cache.set(job.src,data.image)
          display(data.image,job.animate)
        }
      }
      await art.decode()
      if(id!==ticket||!enabled)return
      const ratio=Math.min(1,1680/Math.max(art.naturalWidth,art.naturalHeight))
      const c=document.createElement('canvas')
      c.width=Math.round(art.naturalWidth*ratio)
      c.height=Math.round(art.naturalHeight*ratio)
      const context=c.getContext('2d')
      context.drawImage(art,0,0,c.width,c.height)
      const image=context.getImageData(0,0,c.width,c.height)
      job={src:art.src,animate}
      work.postMessage({id,image},[image.data.buffer])
    }catch{if(id===ticket)fail()}
  }
  range.addEventListener('input',()=>{cancelAnimationFrame(slide);cut(Number(range.value)/100)})
  range.addEventListener('pointerdown',()=>cancelAnimationFrame(slide))
  function scrub(x){cancelAnimationFrame(slide);cut((x-from)/Math.max(1,width))}
  return {control,position,disable,compare,scrub,enabled:()=>enabled,near:x=>active&&Math.abs(x-from-width*percent)<29}
}
