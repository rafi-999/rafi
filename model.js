// The original GLB is remeshed with a larger bevel for the chrome reflections.
// rs.glb holds its indexed, quantized position and normal attributes.
const asset = file => new URL(file,import.meta.url)
const fetchAsset=async(file,kind='text')=>{
  const reply=await fetch(asset(file))
  if(!reply.ok)throw Error(file)
  return reply[kind]()
}
const tau = Math.PI*2
const cap = (v,min,max)=>Math.max(min, Math.min(v,max))
const baseAngle=.34
async function createScene(gl){
  const [source,vertex,fragment]=await Promise.all([
    fetchAsset('assets/rs.glb','arrayBuffer'),fetchAsset('rs.vert'),fetchAsset('rs.frag')
  ])
  const program=gl.createProgram()
  for(const [type,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,code)
    gl.compileShader(shader)
    if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader))
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program))
  gl.useProgram(program)
  const header = new DataView(source)
  if(header.getUint32(0,true)!==0x46546c67)throw Error('GLB')
  const size=header.getUint32(12,true)
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(source,20,size)))
  const prim=json.meshes[0].primitives[0]
  function load(id,attr){
    const a=json.accessors[id], view=json.bufferViews[a.bufferView]
    const bytes = new Uint8Array(source,size+28+(view.byteOffset||0),view.byteLength)
    const buffer=gl.createBuffer()
    gl.bindBuffer(view.target,buffer)
    gl.bufferData(view.target,bytes,gl.STATIC_DRAW)
    if(attr){
      const location=gl.getAttribLocation(program,attr)
      gl.enableVertexAttribArray(location)
      gl.vertexAttribPointer(location,3,a.componentType,a.normalized,view.byteStride,a.byteOffset||0)
    }
    return a
  }
  load(prim.attributes.POSITION,'position')
  load(prim.attributes.NORMAL,'normal')
  const indices=load(prim.indices)
  const angles=gl.getUniformLocation(program,'angles')
  gl.enable(gl.DEPTH_TEST)
  gl.clearColor(0,0,0,0)
  const zoom=gl.getUniformLocation(program,'zoom')
  return (y,x,z)=>{
    // Limit only extreme drag angles so the signature stays inside its canvas.
    const a=Math.cos(x),b=Math.sin(x),c=Math.cos(y),d=Math.sin(y),e=Math.cos(z),f=Math.sin(z)
    let scale=.82
    for(const i of [-.951,.951])for(const j of [-.943,.943])for(const k of [-.098,.098]){
      const h=c*k-d*i, u=c*i+d*k, v=a*j-b*h
      const limit=Math.max(Math.abs(u*e-v*f),Math.abs(u*f+v*e))
      scale=Math.min(scale,.976*(1-.127*(h*a+b*j))/limit)
    }
    gl.uniform1f(zoom,scale)
    gl.viewport(0,0,gl.canvas.width,gl.canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)
    gl.uniform3f(angles,y,x,z)
    gl.drawElements(gl.TRIANGLES,indices.count,indices.componentType,0)
  }
}

// Rendered on this same mesh and shader, for browsers where WebGL is disabled.
function createTurns(canvas,refresh){
  const ctx=canvas.getContext('2d')
  const sheets=[]
  function prepare(){
    for(let part=0;part<3;part++){
      const img=new Image()
      img.decoding='async'
      img.onload=refresh
      img.src=asset('assets/turn-0-'+part+'.webp')
      sheets.push(img)
    }
  }
  let last=-1
  function draw(y){
    const frame=((Math.round((y-baseAngle)*48/tau)%48)+48)%48
    if(!frame||!ctx){last=-1;return false}
    const part=Math.floor(frame/16)
    const tile=frame%16
    const img=sheets[part]
    if(!img?.naturalWidth)return false
    if(last===frame)return true
    const w=img.naturalWidth/4
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,tile%4*w,Math.floor(tile/4)*w,w,w,0,0,canvas.width,canvas.height)
    last=frame
    return true
  }
  canvas.width=canvas.height=576
  return {draw,prepare}
}

export function initModel({reduced}){
  const surface=document.getElementById('model')
  let canvas=document.getElementById('stage')
  const root=surface.parentElement
  let visible=true,queued=0,renderGL,turns,gl
  let last=0,rotate=0,tilt=0
  let drag=null,release=0,time=0,spin=null,hiddenTimer,hasDragged=false
  function request(){
    if(!queued&&visible&&!document.hidden)queued=requestAnimationFrame(frame)
  }
  function setSize(){
    if(!gl)return
    const w=surface.clientWidth
    const pixel=Math.round(Math.min(1600,w*Math.min(2.5,Math.max(1.4,window.devicePixelRatio||1))))
    if(pixel && canvas.width!==pixel){canvas.width=canvas.height=pixel;request()}
  }
  function fallback(){
    if(turns)return
    surface.classList.remove('ready')
    if(gl){
      const old=canvas
      canvas=old.cloneNode(false)
      old.replaceWith(canvas)
      gl=null;renderGL=null
    }
    turns=createTurns(canvas,request)
    turns.prepare()
    request()
  }
  async function boot(){
    try{
      gl=canvas.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:true,depth:true,powerPreference:'low-power'})
      if(!gl)return fallback()
      canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback()},{once:true})
      setSize()
      const draw=await createScene(gl)
      if(gl&&!turns)renderGL=draw
      request()
    }catch{fallback()}
  }
  function frame(now){
    queued=0
    if(!visible||document.hidden)return
    const dt=Math.min(Math.max(1,(now-last)||16),50)/1000
    last=now
    if(spin){
      const t=cap((now-spin.at)/spin.duration,0,1)
      const k=1-Math.pow(1-t,3)
      rotate=spin.from+(spin.to-spin.from)*k
      if(t>=1){spin=null;rotate=0;release=0}
    }else if(!drag){
      if(Math.abs(release)>.001){
        rotate+=release*dt
        release*=Math.exp(-5.6*dt)
      }
      if(now>time){
        rotate%=tau
        if(rotate>Math.PI)rotate-=tau
        if(rotate< -Math.PI)rotate+=tau
        rotate*=Math.exp(-4.9*dt)
        if(Math.abs(rotate)<.001)rotate=release=0
      }
    }
    if(!drag){
      tilt*=Math.exp(-9*dt)
      if(Math.abs(tilt)<.001)tilt=0
    }
    if(renderGL){
      renderGL(baseAngle+rotate,-.17+tilt,-.078)
      if(!gl.isContextLost())surface.classList.add('ready')
    }else if(turns){
      const drawn=turns.draw(baseAngle+rotate)
      surface.classList.toggle('ready',drawn)
    }
    const settling=!drag&&(Math.abs(release)>.001||(rotate!==0&&time!==Infinity)||tilt!==0)
    if(spin||settling)request()
  }
  function notice(){
    root.classList.add('touched')
    clearTimeout(hiddenTimer)
    hiddenTimer=setTimeout(()=>root.classList.remove('touched'),3700)
  }
  function turn(sign=1){
    notice()
    if(reduced.matches){
      rotate=(rotate+sign*tau/8)%tau
      time=Infinity
      request()
      return
    }
    spin={from:rotate,to:(sign>0?Math.floor(rotate/tau)+1:Math.ceil(rotate/tau)-1)*tau,at:performance.now(),duration:1220}
    request()
  }
  surface.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0||drag)return
    spin=null;hasDragged=false;release=0
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,start:rotate,prev:e.clientX,at:performance.now()}
    surface.setPointerCapture(e.pointerId)
    request()
  })
  surface.addEventListener('pointermove',e=>{
    if(!drag||e.pointerId!==drag.id)return
    const dx=e.clientX-drag.x,dy=e.clientY-drag.y
    if(!hasDragged && Math.abs(dx)<5 && Math.abs(dy)<6)return
    hasDragged=true
    root.classList.add('touched')
    const now=performance.now()
    const speed=tau/(surface.clientWidth*.89)
    rotate=drag.start+dx*speed
    tilt=cap(dy/surface.clientHeight*1.4,-.60,.65)
    release=cap(1000*speed*(e.clientX-drag.prev)/Math.max(now-drag.at,8),-7.5,7.5)
    drag.prev=e.clientX;drag.at=now
    request()
  })
  function drop(e){
    if(!drag||drag.id!==e.pointerId)return
    const cancelled=e.type!=='pointerup'
    if(cancelled||performance.now()-drag.at>90||reduced.matches)release=0
    if(hasDragged)notice()
    drag=null;time=reduced.matches?Infinity:performance.now()+660
    request()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])surface.addEventListener(event,drop)
  surface.addEventListener('click',e=>{
    if(e.detail===0||!hasDragged)turn()
    hasDragged=false
  })
  surface.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
      e.preventDefault()
      turn(e.key==='ArrowRight'?1:-1)
    }else if(e.key==='Home'){
      e.preventDefault()
      rotate=release=0;spin=null;request()
    }
  })
  new ResizeObserver(setSize).observe(surface)
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;request()}).observe(surface)
  document.addEventListener('visibilitychange',request)
  reduced.addEventListener('change',()=>{time=0;request()})
  boot()
}
