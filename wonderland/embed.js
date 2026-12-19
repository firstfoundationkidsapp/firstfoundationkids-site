/* Isolated homepage frame: does not change the legacy site's router or game scripts. */
(()=>{const frame=document.getElementById('ffk-world-map-frame');if(!frame)return;
const onMessage=e=>{if(e.origin!==location.origin||e.source!==frame.contentWindow||e.data?.type!=='ffk-frontpage-height')return;let h=Number(e.data.height);if(Number.isFinite(h)&&h>=350&&h<8000)frame.style.height=Math.ceil(h+4)+'px'};addEventListener('message',onMessage);
if('IntersectionObserver'in window){let observer=new IntersectionObserver(entries=>{if(entries.length)frame.contentWindow?.postMessage({type:'ffk-frontpage-visible',visible:entries[0].isIntersecting},location.origin)},{rootMargin:'150px'});observer.observe(frame)}})();
