// One first appearance per logo, including the drawing viewer and the 3D intro.
export function initSignatures(reduced) {
  const model=document.querySelector('#model')
  const dialogs=[...document.querySelectorAll('dialog')]
  const header=document.querySelector('header .rs-mark')
  const pending=new Set([model,...document.querySelectorAll('.rs-mark')])
  const visible=new Set()
  const playing=new Map()

  function revealModel(){
    if(!model.classList.contains('inking'))return
    model.classList.add('developing')
    model.classList.remove('inking')
    setTimeout(()=>model.classList.remove('developing'),520)
  }

  function finish(mark){
    const video=playing.get(mark)
    if(!video)return
    playing.delete(mark)
    video.pause()
    if(mark===model)revealModel()
    else mark.classList.remove('writing')
  }

  function playOnce(mark){
    // Retire the observer before starting playback, even if autoplay is blocked.
    pending.delete(mark)
    visible.delete(mark)
    observer.unobserve(mark)
    const video=mark.querySelector('video')
    playing.set(mark,video)
    video.muted=true
    video.playbackRate=mark===model?1.36:mark===header?1.4:1.1
    video.addEventListener('playing',()=>{
      if(playing.has(mark))mark.classList.add(mark===model?'inking':'writing')
    },{once:true})
    video.addEventListener('ended',()=>finish(mark),{once:true})
    video.addEventListener('error',()=>finish(mark),{once:true})
    if(mark===model){
      // The rest of the clip holds the completed signature. Dissolve into chrome.
      video.addEventListener('timeupdate',()=>{
        if(video.currentTime>=1.87)revealModel()
      })
    }
    video.play().catch(()=>finish(mark))
  }

  function update(){
    if(document.hidden||reduced.matches){
      for(const mark of playing.keys())finish(mark)
      return
    }
    for(const mark of visible){
      if(dialogs.every(dialog=>dialog.open===dialog.contains(mark)))playOnce(mark)
    }
  }
  const observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      const mark=entry.target
      if(!pending.has(mark))continue
      if(entry.isIntersecting&&entry.intersectionRatio>=.32)visible.add(mark)
      else visible.delete(mark)
    }
    update()
  },{threshold:.32})
  for(const mark of pending)observer.observe(mark)

  function useModel(){
    pending.delete(model)
    visible.delete(model)
    observer.unobserve(model)
    finish(model)
  }
  model.addEventListener('pointerdown',useModel)
  model.addEventListener('keydown',useModel)
  for(const dialog of dialogs)dialog.addEventListener('close',()=>{
    for(const mark of playing.keys())if(dialog.contains(mark))finish(mark)
    update()
  })
  document.addEventListener('visibilitychange',update)
  reduced.addEventListener('change',update)
}
