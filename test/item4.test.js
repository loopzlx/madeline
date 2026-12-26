const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
let fails = 0;
function ok(name, cond){ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++; }

ok('fmtRunTime 格式', run(`fmtRunTime(61.23)`) === '01:01.23');
ok('Run 默认成绩为空', run(`Run.best.bestTime===null && Run.best.bestGoldenTime===null`) === true);

// 计时
run(`
  world.solids.length = 0; world.solids.push({kind:'floor',x:0,y:228,w:427,h:12});
  player.reset(60, 228); player.onGround = true;
  Run.resetAttempt(); Run.update(1/60);
`);
ok('进入关卡后计时开始', run(`Run.running===true && Run.time>0`) === true);
run(`Run.update(1.5);`);
ok('计时累加', run(`Math.abs(Run.time - 1.516666) < 0.02`) === true);

// 金草莓拾取
run(`
  Run.resetAttempt();
  player.reset(Run.golden.x, Run.golden.y + 10); player.onGround = true;
  Run.update(1/60);
`);
ok('碰到金草莓 → 携带中', run(`Run.golden.state==='carried'`) === true);

// 收齐普通草莓 → 完成 + 存档
run(`
  Run.time = 12.34;
  for (const st of straw.list) st.taken = true;
  straw.got = straw.total;
  Run.update(1/60);
`);
ok('带金草莓收齐 → finished + golden saved', run(`Run.finished===true && Run.golden.state==='saved'`) === true);
ok('记录写入 localStorage', run(`JSON.parse(localStorage.getItem('madeline.web.records.v1')).bestGoldenTime !== null`) === true);
ok('最佳时间比本轮略小（完成帧不计时）', run(`Run.best.bestTime <= 12.36 && Run.best.bestGoldenTime === Run.best.bestTime`) === true);

// 死亡：金草莓丢失 + 本轮重置
run(`
  Run.resetAttempt();
  player.reset(60, 228); player.onGround = true;
  Run.golden.state = 'carried'; Run.time = 5; Run.running = true;
  var deaths0 = Run.deaths;
  playerDie(player, 0, -1);
`);
ok('带金草莓死亡 → 丢失 / 计时清零 / 草莓重置 / 死亡+1', run(`Run.golden.state==='lost' && Run.time===0 && straw.got===0 && Run.deaths===deaths0+1`) === true);
ok('重生后金草莓回到待取', run(`player.dead=false; player.respawning=false; Run.update(1/60); Run.golden.state`) === 'idle');

// 重开清空本轮
run(`Run.resetAttempt();`);
ok('resetAttempt 清空计时/完成/金草莓', run(`Run.time===0 && Run.finished===false && Run.golden.state==='idle' && straw.got===0`) === true);

// 清除成绩按钮逻辑
run(`Run.best = {bestTime:1,bestGoldenTime:1,runs:2,totalDeaths:3}; Run.save();`);
run(`localStorage.removeItem('madeline.web.records.v1'); Run.best = {bestTime:null,bestGoldenTime:null,runs:0,totalDeaths:0}; Run.save();`);
ok('清除成绩后存档为空值', run(`JSON.parse(localStorage.getItem('madeline.web.records.v1')).bestTime===null`) === true);

console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
process.exit(fails ? 1 : 0);
