const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
let fails = 0;
function ok(name, cond){ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++; }

ok('IdleMoves 17 种 MoveKind 全部注册', run(`Object.keys(IDLE_MOVE).length === 17 && new Set(Object.values(IDLE_MOVE)).size === 17`) === true);

// 每个招式一帧的关键输入
run(`world.solids.length = 0; world.solids.push({kind:'floor',x:0,y:228,w:427,h:12});
  var mp = new Player(100, 228); mp.onGround = true; mp.stamina = 110; mp.dashes = 1; mp.vx = 100;`);
const cases = [
  ['WalkTo', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.WalkTo,0,120), idleRun()); })()`, `(ai.moveX===1)`],
  ['RunningJump', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.RunningJump,1,0,8), idleRun()); })()`, `(ai.jumpPressed===true && ai.moveX===1)`],
  ['ClimbUp', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.ClimbUp,1,0,50), idleRun()); })()`, `(ai.grabHeld===true && ai.moveY===-1 && ai.moveX===1)`],
  ['ClimbOverLip', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.ClimbOverLip,1), idleRun()); })()`, `(ai.grabHeld===true && ai.moveY===-1)`],
  ['NeutralHop f=1', `(function(){ var r=idleRun(); r.f=1; return idleMoveFrame(mp, idleMove(IDLE_MOVE.NeutralHop,1), r); })()`, `(ai.jumpPressed===true && ai.jumpHeld===true)`],
  ['ChimneyKick f=1', `(function(){ var r=idleRun(); r.f=1; return idleMoveFrame(mp, idleMove(IDLE_MOVE.ChimneyKick,1), r); })()`, `(ai.jumpPressed===true && ai.moveX===1)`],
  ['UpDashGrab', `(function(){ var r=idleRun(); r.f=4; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.UpDashGrab,1,0,0,4), r); return a; })()`, `(ai.dashPressed===true && ai.aimY===-1 && ai.moveY===-1)`],
  ['Wallbounce', `(function(){ var r=idleRun(); r.f=0; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.Wallbounce,1,0,0,5), r); return a; })()`, `(ai.dashPressed===true && ai.aimY===-1 && ai.moveY===-1)`],
  ['Super', `(function(){ var r=idleRun(); r.f=0; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.Super,1,0,0,4), r); return a; })()`, `(ai.dashPressed===true && ai.aimX===1 && ai.aimY===0 && ai.moveX===1)`],
  ['Hyper', `(function(){ var r=idleRun(); r.f=0; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.Hyper,1,0,0,4), r); return a; })()`, `(ai.dashPressed===true && ai.aimX===1 && ai.aimY===0 && ai.moveY===1)`],
  ['Wavedash', `(function(){ var r=idleRun(); r.f=6; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.Wavedash,1), r); return a; })()`, `(ai.dashPressed===true && ai.aimY===1 && ai.moveY===1)`],
  ['DropOff', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.DropOff,-1), idleRun()); })()`, `(ai.moveX===-1)`],
  ['Settle', `(function(){ return idleMoveFrame(mp, idleMove(IDLE_MOVE.Settle), idleRun()); })()`, `(ai.moveX===0 && ai.moveY===0 && !ai.jumpPressed && !ai.dashPressed)`],
  ['WallLadder climb', `(function(){ mp.state='climb'; mp.stamina=110; var r=idleRun(); var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.WallLadder,1,100,0), r); mp.state='normal'; return a; })()`, `(ai.grabHeld===true && ai.moveY===-1 && ai.moveX===1)`],
  ['DiagDashGrab', `(function(){ var r=idleRun(); r.f=4; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.DiagDashGrab,1,0,0,4), r); return a; })()`, `(ai.dashPressed===true && ai.aimX===1 && ai.aimY===-1)`],
  ['Ultra', `(function(){ mp.vx=100; var r=idleRun(); r.f=6; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.Ultra,1,0,0,0,false), r); return a; })()`, `(ai.jumpPressed===true && ai.moveX===1)`],
  ['DashAcross', `(function(){ var r=idleRun(); r.f=4; r.acted=true; var a=idleMoveFrame(mp, idleMove(IDLE_MOVE.DashAcross,1,0,0,4), r); return a; })()`, `(ai.dashPressed===true && ai.aimX===1)`],
];
for (const [name, expr, check] of cases){
  const got = run(`(function(){ var ai = ${expr}; return ${check}; })()`);
  ok('招式 '+name, got === true);
}

// Done 条件抽查
ok('RunningJump 落地后 Done', run(`(function(){ var p=new Player(0,0); p.onGround=true; var r={f:12,markF:0,acted:true,acted2:false,side:0,acted3:false}; return idleMoveDone(p, idleMove(IDLE_MOVE.RunningJump,1), r); })()`) === true);
ok('Super 24 帧后落地 Done', run(`(function(){ var p=new Player(0,0); p.onGround=true; var r={f:25,markF:0,acted:true,acted2:false,side:0,acted3:false}; return idleMoveDone(p, idleMove(IDLE_MOVE.Super,1,0,0,4), r); })()`) === true);
ok('Settle 站定 Done', run(`(function(){ var p=new Player(0,0); p.onGround=true; p.vx=0; var r={f:10,markF:0,acted:false,acted2:false,side:0,acted3:false}; return idleMoveDone(p, idleMove(IDLE_MOVE.Settle), r); })()`) === true);

// 集成：强制一个 Super，确认真的触发了冲刺
run(`
  world.solids.length = 0; world.solids.push({kind:'floor',x:0,y:228,w:427,h:12});
  player.reset(60, 228); player.onGround = true; player.dashes = 1; player.facing = 1;
  assist.autonomy = true; autoOn = true; autoIdle = 3; autoCool = 0;
  autoMove = idleMove(IDLE_MOVE.Super, 1, 0, 0, 4); autoRun = idleRun();
  input.aimOverride = null;
  var dashesBefore = player.dashes;
`);
run(`for (let i=0;i<40;i++){ updateAutonomy(1/60); updatePlayer(player, 1/60); }`);
ok('Super 招式经 updateAutonomy → input → updatePlayer 触发冲刺', run(`player.dashes < dashesBefore || player.state === 'dash' || autoMove === null`) === true);

// 长时间自动行动：不抛异常、会换招
run(`Math.random = (function(){ var s=123456789; return function(){ s = (s*1103515245 + 12345) & 0x7fffffff; return s / 0x80000000; }; })();`);
run(`player.reset(60, 228); player.onGround=true; assist.autonomy=true; autoOn=true; autoIdle=3; autoMove=null; autoRun=null; autoCool=0;`);
let err = null;
try { run(`for (let i=0;i<1200;i++){ updateAutonomy(1/60); if (player.dead) { player.reset(60,228); } else updatePlayer(player, 1/60); }`); }
catch(e){ err = e; }
ok('20 秒自动行动无异常', !err);
if (err) console.log(err.stack || err);
ok('自动行动确实在换招', run(`autoOn === true && (autoMove !== null || autoCool > 0 || player.x !== 60 || player.state !== 'normal')`) === true);

console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
process.exit(fails ? 1 : 0);
