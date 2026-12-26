const fs = require('fs'), path = require('path');
const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
const base = '/root/workspace/celeste-files';
const metaBuf = fs.readFileSync(path.join(base,'Gameplay.meta'));
const dataBuf = fs.readFileSync(path.join(base,'Gameplay0.data'));
ctx.__meta = metaBuf.buffer.slice(metaBuf.byteOffset, metaBuf.byteOffset+metaBuf.byteLength);
ctx.__data = dataBuf.buffer.slice(dataBuf.byteOffset, dataBuf.byteOffset+dataBuf.byteLength);
const pages = run(`parseMeta(__meta)`);
console.log('pages', pages.length, pages.map(p=>p.name+':'+p.list.length).join(', '));
const data = run(`(() => { const d = decodeData(__data); return { w:d.width, h:d.height, bytes:d.data.length, nonzero:d.data.reduce((a,v)=>a+(v?1:0),0) }; })()`);
console.log('data', data.w, 'x', data.h, 'bytes', data.bytes, 'nonzero', data.nonzero);
const names = pages.flatMap(p=>p.list.map(s=>s.path));
console.log('total sprites', names.length);
for (const key of ['characters/player/idle00','characters/player/climb00','characters/player/jump00','characters/player/fall00','characters/player/dash00','characters/player/duck00','characters/player/climb05','characters/player/dangling00','characters/player/climbLookBack00','characters/badeline/idle00','characters/player_badeline/idle00','collectables/strawberry/normal00','collectables/strawberry/golden00','collectables/strawberry/golden','objects/spring/00','objects/crushblock/block00','particles/smoke00','characters/player/hair00','characters/player/bangs00']) {
  console.log((names.includes(key)?'OK ':'MISS'), key);
}
const sample = pages[0].list.slice(0,5).map(s=>({path:s.path,x:s.x,y:s.y,w:s.w,h:s.h,ox:s.ox,oy:s.oy,fw:s.fw,fh:s.fh}));
console.log(sample);
// 看贴图页尺寸/名字
console.log('first page meta', JSON.stringify({name:pages[0].name, n:pages[0].list.length, first:pages[0].list[0], last:pages[0].list[pages[0].list.length-1]}));
