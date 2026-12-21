// Generate the viewing filter off the main thread. Local means use an integral image.
self.onmessage=({data:{id,image}})=>{
  const {width:w,height:h,data:p}=image,stride=w+1
  const luma=new Float32Array(w*h),sum=new Float64Array((w+1)*(h+1))
  for(let y=0,t=0;y<h;y++){
    let row=0
    for(let x=0;x<w;x++,t++){
      const i=t*4
      const value=Math.sqrt(255*(.24*p[i]+.68*p[i+1]+.08*p[i+2]+12))-55
      luma[t]=value;row+=value
      const q=(y+1)*stride+x+1
      sum[q]=sum[q-stride]+row
    }
  }
  function avg(x,y,r){
    const l=Math.max(0,x-r),a=Math.max(0,y-r),b=Math.min(w,x+r+1),c=Math.min(h,y+r+1)
    return (sum[c*stride+b]-sum[a*stride+b]-sum[c*stride+l]+sum[a*stride+l])/((c-a)*(b-l))
  }
  let seed=4815
  for(let y=0,t=0;y<h;y++){
    for(let x=0;x<w;x++,t++){
      const tone=luma[t],local=avg(x,y,3),broad=avg(x,y,10)
      const edge=Math.max(0,local-tone)*.75+Math.max(0,broad-tone)*.28
      const value=Math.min(1,Math.max(0,edge-2.6)*4.25/(38+.22*local))
      const texture=((seed=(seed*16807)%2147483647)/2147483647-.5)*6
      const shade=texture+Math.min(1,value**.76*1.04)*218+Math.max(0,196-tone)*.067
      const i=t*4
      p[i]=249-shade;p[i+1]=247-shade;p[i+2]=252-shade*.95;p[i+3]=255
    }
  }
  self.postMessage({id,image},[p.buffer])
}
