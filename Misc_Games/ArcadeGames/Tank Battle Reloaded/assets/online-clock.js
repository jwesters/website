/* Adaptive background wake-up; no high-frequency idle polling. */
let timer=null,rate=0;function schedule(ms){ms=Math.max(40,Number(ms)||250);if(ms===rate&&timer!==null)return;if(timer!==null)clearInterval(timer);rate=ms;timer=setInterval(()=>postMessage('tick'),rate)}
self.onmessage=e=>schedule(e.data.interval);schedule(250);
