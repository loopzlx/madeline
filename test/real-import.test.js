const fs = require('fs');
const { ctx, vm } = require('./harness');
const meta = fs.readFileSync('/root/workspace/celeste-files/Gameplay.meta');
const data = fs.readFileSync('/root/workspace/celeste-files/Gameplay0.data');
ctx.__items = [
  { path: 'Gameplay.meta', file: { arrayBuffer: async () => meta.buffer.slice(meta.byteOffset, meta.byteOffset + meta.byteLength) } },
  { path: 'Gameplay0.data', file: { arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength) } },
];
(async () => {
  try {
    const r = await vm.runInContext(`buildAtlases(__items, '真实原版文件', (m,t)=>{ globalThis.__log=(globalThis.__log||[]); __log.push(t+':'+m); })`, ctx);
    console.log('buildAtlases returned', r);
    console.log('log', vm.runInContext(`__log`, ctx));
    console.log('atlas', vm.runInContext(`(() => { const a=ASSETS.atlases.get('Gameplay'); return a ? {sprites:a.sprites.size, pages:a.pages.size, hasDuck:!!a.get('characters/player/duck'), hasGold:!!a.get('collectables/goldberry/idle00'), hasClimb:!!a.get('characters/player/climb00')} : null; })()`, ctx));
  } catch(e) { console.error('IMPORT ERROR', e.stack || e); process.exit(1); }
})();
