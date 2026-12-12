(function(){"use strict";let l;const s=o=>self.postMessage({id:0,progress:o});async function f(o){const e=await fetch(o,{cache:"no-cache"});if(!e.ok)throw new Error("공통 도전 파일을 불러올 수 없습니다.");const n=Number(e.headers.get("content-length"))||0;if(!e.body)return new Uint8Array(await e.arrayBuffer());const i=e.body.getReader(),a=[];let t=0,c=0;for(;;){const{done:d,value:h}=await i.read();if(d)break;a.push(h),t+=h.length,t-c>=256*1024&&(c=t,s({stage:"download",loaded:t,total:n}))}const r=new Uint8Array(t);let p=0;for(const d of a)r.set(d,p),p+=d.length;return s({stage:"download",loaded:t,total:n}),r}async function g(o){const e=new URL("runtime/",o).href,n=new URL("pyodide.mjs",e).href;s({stage:"download",loaded:0});const i=import(n).then(r=>r.loadPyodide({indexURL:e})),a=f(new URL("orbital-engine.zip?pack=11",e)).then(r=>(s({stage:"runtime"}),r)),[t,c]=await Promise.all([i,a]);return t.unpackArchive(c,"zip",{extractDir:"/orbital"}),s({stage:"questions"}),t.runPython(`
import sys
sys.path.insert(0, '/orbital')
from app.challenge import dispatch, get_pack
get_pack()
dispatch
`)}self.addEventListener("message",async o=>{const{id:e,base:n,payload:i}=o.data;try{l??=g(n).catch(t=>{throw l=void 0,t});const a=await l;self.postMessage({id:e,...JSON.parse(a(i))})}catch(a){console.error(a),self.postMessage({id:e,error:"작전 엔진을 실행하지 못했습니다. 다시 시도해 주세요."})}})})();
