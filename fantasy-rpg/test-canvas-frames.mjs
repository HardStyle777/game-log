// Observe inside the browser so driver latency cannot alias the sprite cycle.
export function observeCanvasFrames(locator,count,{timeout=2200}={}) {
  return locator.evaluate((canvas,{count,timeout})=>new Promise(resolve=>{
    const observed=new Set(),deadline=performance.now()+timeout;
    function sample(now){
      observed.add(canvas.toDataURL());
      if(observed.size>=count||now>=deadline)resolve(observed.size);
      else requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  }),{count,timeout});
}
