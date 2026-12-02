(function(){"use strict";let n;async function s(r){const e=new URL("runtime/",r).href,a=new URL("pyodide.mjs",e).href,[i,t]=await Promise.all([import(a),fetch(new URL("orbital-engine.zip?bank=7&catalog=17&review=1&seed=1&expedition=2&combatHelp=1",e),{cache:"no-cache"})]);if(!t.ok)throw new Error("공통 도전 파일을 불러올 수 없습니다.");const o=await i.loadPyodide({indexURL:e});return o.unpackArchive(new Uint8Array(await t.arrayBuffer()),"zip",{extractDir:"/orbital"}),o.runPython(`
import sys
sys.path.insert(0, '/orbital')
from app.challenge import dispatch
dispatch
`)}self.addEventListener("message",async r=>{const{id:e,base:a,payload:i}=r.data;try{n??=s(a);const t=await n;self.postMessage({id:e,...JSON.parse(t(i))})}catch(t){console.error(t),self.postMessage({id:e,error:"브라우저 도전판을 실행하지 못했습니다. 페이지를 다시 열어 주세요."})}})})();
