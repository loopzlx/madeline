const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
const zips = ['/root/workspace/celeste-files/celeste-sfx.zip','/root/workspace/celeste-files/new_content.zip'];
for (const z of zips){
  const list = JSON.parse(execFileSync('python3', ['-c', `import zipfile,json;print(json.dumps([n for n in zipfile.ZipFile(${JSON.stringify(z)}).namelist() if not n.endswith('/')]))`]).toString());
  const un = [], ok = [];
  for (const n of list){
    const base = path.basename(n);
    const id = run(`SfxLib.keyFor(${JSON.stringify(base)})`);
    (id ? ok : un).push([n, id]);
  }
  console.log('\n', path.basename(z), 'files', list.length, 'claimed', ok.length, 'unclaimed', un.length);
  if (un.length) console.log('  unclaimed sample:', un.slice(0,30).map(x=>path.basename(x[0])).join(', '));
  const byId = {};
  for (const [n,id] of ok) (byId[id] = byId[id] || []).push(path.basename(n));
  console.log('  ids:', Object.keys(byId).sort().join(', '));
}
