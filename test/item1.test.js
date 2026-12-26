const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
let fails = 0;
function ok(name, cond){ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++; }

// ---- SlipCheck 用点查询、手部像素列 ----
run(`
  world.solids.push({kind:'wall', x:100, y:90, w:8, h:10, id:'t1'});
  var tp = new Player(96, 100); tp.facing = 1;
`);
ok('solidPointAt 手部列 (100,93) 在墙内', run(`solidPointAt(100,93)`) === true);
ok('solidPointAt (100,89) 在墙外', run(`solidPointAt(100,89)`) === false);
ok('climbSlipCheck 朝右：两个点只要有一个还在墙里就不打滑', run(`climbSlipCheck(tp)`) === false);
run(`world.solids[world.solids.length-1].y = 94; world.solids[world.solids.length-1].h = 6;`);
ok('climbSlipCheck 朝右：墙顶在 y=94，手列两点 (93,89) 都在墙外 → 打滑', run(`climbSlipCheck(tp)`) === true);
ok('climbSlipCheck(addY=-1)：y-8、y-12 都在墙外 → 打滑', run(`climbSlipCheck(tp,-1)`) === true);
// 墙再高 4px，SlipCheck 不再打滑
run(`world.solids[world.solids.length-1].y = 80; world.solids[world.solids.length-1].h = 20;`);
ok('climbSlipCheck 墙够高 → 不打滑', run(`climbSlipCheck(tp)`) === false);
ok('climbSlipCheck(addY=-1) 墙够高 → 不打滑', run(`climbSlipCheck(tp,-1)`) === false);
// 朝左：手在 x-5
run(`
  world.solids.push({kind:'wall', x:60, y:80, w:8, h:30, id:'t2'});
  var tl = new Player(72, 100); tl.facing = -1;   // 左边缘 68，墙右边缘 68
`);
ok('climbSlipCheck 朝左：点列是 x-5=67', run(`solidPointAt(67,93) && solidPointAt(67,89) && !climbSlipCheck(tl)`) === true);
ok('climbHopBlockedCheck 脚下 6px 有实心', run(`
  world.solids.push({kind:'wall', x:40, y:106, w:8, h:8, id:'t3'});
  var tb = new Player(44, 100); solidPointAt(tb.x, tb.y+6)
`) === true);

// ---- ClimbHop 不切状态，交给调用方；hopWaitX / vx / playFootstepOnLand ----
run(`
  world.solids.push({kind:'wall', x:100, y:0, w:8, h:200, id:'t4'});
  var hp = new Player(96, 100); hp.facing = 1; hp.state='climb'; hp.vy=-20;
`);
ok('climbHop 面前有墙 → hopWaitX 等越过台沿、不立刻给 vx', run(`climbHop(hp); hp.hopWaitX===1 && hp.hopWaitXSpeed===100 && hp.vx===0 && hp.state==='climb'`) === true);
ok('climbHop 设 playFootstepOnLand=0.5 / vy<=-120 / forceMoveX=0', run(`hp.playFootstepOnLand===0.5 && hp.vy<=-120 && hp.forceMoveX===0 && hp.forceMoveXTime>0`) === true);
run(`var hp2 = new Player(20, 100); hp2.facing = 1; hp2.state='swim'; hp2.vy=-20; climbHop(hp2);`);
ok('climbHop 面前没墙 → 立刻 vx=100，状态仍是 swim（斜向出水抓沿分支）', run(`hp2.vx===100 && hp2.state==='swim' && hp2.hopWaitX===0`) === true);

// ---- updateClimb：上爬到顶 SlipCheck → ClimbHop 并切回 normal ----
run(`
  world.solids.push({kind:'wall', x:200, y:94, w:8, h:20, id:'t5'});
  var cp = new Player(196, 100); cp.facing=1; cp.state='climb'; cp.vy=-30; cp.stamina=110; cp.climbNoMove=0; cp.ducking=false;
  PCUR = cp; input.auto = false;
`);
// 直接调用 climb 分支需要输入按住 grab + 上：用临时覆盖 input 方法
run(`
  var _g = grabHeld, _my = input.moveY;
  grabHeld = () => true; input.moveY = () => -1; input.moveX = () => 0;
  updateClimb(cp, 1/60, 0);
  grabHeld = _g; input.moveY = _my;
`);
ok('updateClimb 顶沿 SlipCheck → ClimbHop，状态 normal、hopWaitX 生效', run(`cp.state==='normal' && cp.hopWaitX===1 && cp.vy<=-120 && cp.playFootstepOnLand===0.5`) === true);

// ---- 追击者音效记录 / 回放 ----
run(`Chase.reset(); Chase.noteSound('jump'); Chase.noteSound('spring'); Chase.noteSound('dashRedR'); var sp = new Player(10,10); sp.animName='idle'; Chase.record(sp);`);
ok('Chase 只记玩家音效（spring 不算），状态里带 sounds', run(`Chase.hist[Chase.hist.length-1].sounds.join(',')==='jump,dashRedR'`) === true);
ok('Chase.record 后清空 activeSounds', run(`Chase.activeSounds.length===0`) === true);
ok('SFX_EVENTS 有 bad_* 的 Badeline 别名', run(`SFX_EVENTS.bad_jump.includes('event_char_badeline_jump') && SFX_EVENTS.bad_jump.includes('char_bad_jump') && SFX_EVENTS.bad_dashRedL.includes('char_bad_dash_red_left')`) === true);

// 回放：构造追击者，把 lastSoundState 设成前一个状态，确认消费新状态时调用 playChaser
run(`
  var calls=[]; var _pc = Sfx.playChaser; Sfx.playChaser = (n)=>calls.push(n);
  var bc = new BadelineChaser(0,0,10,10);
  bc.intro=false; bc.following=true; bc.collidable=false; bc.followBehindTime=1.55;
  Chase.reset(); Chase.seed(0,0,1);
  world.time = 11.55;
  Chase.hist.push({t:10, x:20, y:20, anim:'idle', facing:1, sounds:['jump','land']});
  bc.update(1/60, new Player(500,500));
  Sfx.playChaser = _pc;
  globalThis.__calls = calls;
`);
ok('追击者消费状态时回放 jump/land（各一次）', run(`__calls.join(',')==='jump,land'`) === true);
run(`bc.update(1/60, new Player(500,500));`);
ok('同一状态不重复回放', run(`__calls.length===2`) === true);

console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
process.exit(fails ? 1 : 0);
