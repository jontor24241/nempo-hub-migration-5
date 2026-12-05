// Lowers built JavaScript syntax and adds small polyfills so old tablets and phones can run the app.
import { build, transform } from "esbuild";
import { fileURLToPath } from "node:url";

export const LEGACY_JS_TARGET = ["chrome64", "safari12", "firefox68", "edge79"];

// Bundle proven observer implementations into the browser entry, never the server graph.
let observerCode;
export async function browserPolyfills() {
  if (!observerCode) {
    const result = await build({
      absWorkingDir: fileURLToPath(new URL('../', import.meta.url)),
      stdin: { contents: `import { ResizeObserver } from '@juggle/resize-observer'; import 'intersection-observer'; if(typeof window!=='undefined'&&!window.ResizeObserver)window.ResizeObserver=ResizeObserver;`, resolveDir: fileURLToPath(new URL('../', import.meta.url)) },
      bundle: true, write: false, format: 'iife', target: LEGACY_JS_TARGET, minify: true,
    });
    observerCode = result.outputFiles?.[0]?.text ?? '';
  }
  return POLYFILLS + '\n' + observerCode;
}

export const POLYFILLS = `(function(){var g=typeof globalThis!=="undefined"?globalThis:self;if(!g.globalThis)g.globalThis=g;
function d(o,k,v){if(!o[k])Object.defineProperty(o,k,{value:v,writable:true,configurable:true})}
function at(n){n=Math.trunc(n)||0;if(n<0)n+=this.length;return n<0||n>=this.length?undefined:this[n]}
d(Array.prototype,"at",at);d(String.prototype,"at",at);
d(Array.prototype,"flat",function f(x){x=x===undefined?1:x;return this.reduce(function(a,v){return a.concat(Array.isArray(v)&&x>0?f.call(v,x-1):v)},[])});
d(Array.prototype,"flatMap",function(fn,t){return this.map(fn,t).flat()});
d(Array.prototype,"findLast",function(fn,t){for(var i=this.length-1;i>=0;i--)if(fn.call(t,this[i],i,this))return this[i]});
d(Array.prototype,"findLastIndex",function(fn,t){for(var i=this.length-1;i>=0;i--)if(fn.call(t,this[i],i,this))return i;return -1});
d(String.prototype,"replaceAll",function(s,r){return s instanceof RegExp?this.replace(s,r):this.split(s).join(typeof r==="function"?r(s):r)});
d(Object,"hasOwn",function(o,k){return Object.prototype.hasOwnProperty.call(o,k)});
d(Object,"fromEntries",function(it){var o={};Array.from(it).forEach(function(e){o[e[0]]=e[1]});return o});
if(g.crypto&&g.crypto.getRandomValues)d(g.crypto,"randomUUID",function(){var a=new Uint8Array(16);g.crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;var s=Array.from(a).map(function(v){return(v+256).toString(16).slice(1)}).join("");return s.slice(0,8)+"-"+s.slice(8,12)+"-"+s.slice(12,16)+"-"+s.slice(16,20)+"-"+s.slice(20)});
if(typeof queueMicrotask!=="function")g.queueMicrotask=function(f){Promise.resolve().then(f)};
if(!Promise.allSettled)Promise.allSettled=function(a){return Promise.all(Array.from(a).map(function(p){return Promise.resolve(p).then(function(v){return{status:"fulfilled",value:v}},function(r){return{status:"rejected",reason:r}})}))};
if(typeof structuredClone!=="function")g.structuredClone=function(v){return v===undefined?v:JSON.parse(JSON.stringify(v))};
})();`;

export async function legacyJs(code, format = "esm") {
  const out = await transform(code, { target: LEGACY_JS_TARGET, minify: true, format, charset: "utf8", supported: { "dynamic-import": true, "import-meta": true } });
  return out.code;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { readFile, writeFile } = await import("node:fs/promises");
  for (const f of process.argv.slice(2)) {
    await writeFile(f, (await browserPolyfills()) + "\n" + (await legacyJs(await readFile(f, "utf8"))));
    console.log("legacy js:", f);
  }
}
