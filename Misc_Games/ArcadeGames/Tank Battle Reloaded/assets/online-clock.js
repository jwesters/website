/* Independent background clock; browser/OS suspension can still stop a tab. */
setInterval(()=>postMessage('tick'),40);
