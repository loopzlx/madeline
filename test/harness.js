// 无浏览器的最小运行环境：把 index.html 里的脚本跑起来，用来做确定性逻辑测试。
const fs = require('fs'), vm = require('vm'), path = require('path');
const html = fs.readFileSync(path.join(__dirname, '..', 'index.html'), 'utf8');
const m = html.match(/<script>\n([\s\S]*)\n<\/script>/);
if (!m) throw new Error('no script');
const src = m[1];

function fakeCtx(){
  const noop = () => {};
  const target = {};
  return new Proxy(target, {
    get(t, k){
      if (k in t) return t[k];
      if (k === 'measureText') return () => ({ width: 0 });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: noop });
      if (k === 'getImageData') return (x,y,w,h) => ({ data: new Uint8ClampedArray(Math.max(1,w*h*4)), width:w, height:h });
      if (k === 'createImageData') return (w,h) => ({ data: new Uint8ClampedArray(Math.max(1,w*h*4)), width:w, height:h });
      if (k === 'canvas') return { width: 1280, height: 720 };
      return noop;
    },
    set(t, k, v){ t[k] = v; return true; }
  });
}
function fakeCanvas(){
  const c = { width: 1280, height: 720, style: {}, getContext: () => fakeCtx(), addEventListener: ()=>{}, getBoundingClientRect: () => ({left:0,top:0,width:1280,height:720}), setAttribute(){}, appendChild(){} };
  return c;
}
function makeEl(id){
  const el = {
    id, value: '0', checked: false, textContent: '', innerHTML: '', style: { setProperty(){}, getPropertyValue(){ return ''; }, removeProperty(){}, cssText: '' }, dataset: {},
    classList: (()=>{ const cs = new Set(); return { add(c){cs.add(c)}, remove(c){cs.delete(c)}, contains(c){ return cs.has(c); }, toggle(c, force){ const on = force === undefined ? !cs.has(c) : !!force; if (on) cs.add(c); else cs.delete(c); return on; } }; })(),
    children: [], childNodes: [], firstChild: null, parentNode: null,
    addEventListener(){}, removeEventListener(){}, appendChild(){}, removeChild(){}, insertBefore(){}, replaceChild(){}, remove(){}, cloneNode(){ return makeEl('clone'); }, contains(){ return false; }, getElementsByClassName(){ return []; }, getElementsByTagName(){ return []; }, nextSibling: null, previousSibling: null, firstElementChild: null, lastElementChild: null, offsetWidth: 100, offsetHeight: 100,
    setAttribute(){}, getAttribute(){ return null; }, hasAttribute(){ return false; },
    querySelector(){ return makeEl('q'); }, querySelectorAll(){ return []; },
    getBoundingClientRect(){ return {left:0,top:0,width:1280,height:720}; },
    focus(){}, blur(){}, click(){}, scrollIntoView(){},
  };
  if (id && /canvas|stage/i.test(id)) return Object.assign(fakeCanvas(), el);
  return el;
}
const els = new Map();
const document = {
  body: makeEl('body'), documentElement: makeEl('html'),
  getElementById(id){ if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); },
  querySelector(sel){ if (/canvas|stage/i.test(sel)) return makeEl('stage'); return makeEl(sel); },
  querySelectorAll(){ return []; },
  createElement(tag){ return /canvas/i.test(tag) ? makeEl('canvas') : makeEl(tag); },
  addEventListener(){}, removeEventListener(){},
  hidden: false, visibilityState: 'visible',
};
const store = new Map();
const localStorage = {
  getItem(k){ return store.has(k) ? store.get(k) : null; },
  setItem(k, v){ store.set(k, String(v)); }, removeItem(k){ store.delete(k); }, clear(){ store.clear(); },
};
const ctx = {
  console, document, localStorage,
  window: null, self: null, globalThis: null,
  performance: { now: () => 0 },
  location: { search: process.env.WIDGET_QS || '', href: 'file:///index.html' + (process.env.WIDGET_QS || '') },
  URLSearchParams,
  requestAnimationFrame: () => 0, cancelAnimationFrame(){},
  setTimeout, clearTimeout, setInterval, clearInterval,
  ResizeObserver: class { constructor(cb){} observe(){} disconnect(){} },
  Image: class { constructor(){ this.width=32; this.height=32; } },
  ImageData: class { constructor(w, h, data){ this.width=w; this.height=h; this.data=data || new Uint8ClampedArray(Math.max(1,w*h*4)); } },
  DOMParser: class { parseFromString(){ throw new Error('no xml in test'); } },
  navigator: { userAgent: 'node', maxTouchPoints: 0, getGamepads: () => [] },
  addEventListener(){}, removeEventListener(){},
  devicePixelRatio: 1, innerWidth: 1280, innerHeight: 720,
  matchMedia: () => ({ matches: false, addEventListener(){} }),
  getComputedStyle: () => ({ display: 'none', visibility: 'visible', getPropertyValue(){ return ''; } }),
  indexedDB: undefined,
  OffscreenCanvas: class { constructor(w,h){ this.width=w; this.height=h; } getContext(){ return fakeCtx(); } },
  Blob, FileReader: class {}, URL: { createObjectURL(){ return 'blob:x'; }, revokeObjectURL(){} },
  TextDecoder, TextEncoder, Uint8Array, Uint8ClampedArray, ArrayBuffer, DataView,
  DecompressionStream: undefined, structuredClone,
};
ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
vm.createContext(ctx);
try {
  vm.runInContext(src, ctx, { filename: 'app.js', timeout: 20000 });
} catch (e) {
  console.error('BOOT ERROR:', e && e.stack || e);
  process.exit(1);
}
console.log('BOOT OK');
// 把测试入口暴露出来
const api = vm.runInContext(`({ player, world, K, Chase, Sfx, SfxLib, updatePlayer, updateClimb, climbHop, climbSlipCheck, climbHopBlockedCheck, solidPointAt, enterClimb, updateSwim, BadelineChaser, SfxLib, resizeCanvas, draw })`, ctx);
module.exports = { ctx, api, vm };
