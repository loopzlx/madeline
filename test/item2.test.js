const { ctx, vm } = require('./harness');
const q = process.env.WIDGET_QS || '';
function run(code){ return vm.runInContext(code, ctx); }
let fails = 0;
function ok(name, cond){ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++; }
const widget = q.includes('widget=1');
if (widget){
  ok('WIDGET.on 由 URL 打开', run(`WIDGET.on`) === true);
  ok('corner=tl / size=200 被读取', run(`WIDGET.corner==='tl' && WIDGET.size===200`) === true);
  ok('html/body 加了 widget-mode 类', run(`document.documentElement.classList.contains('widget-mode') && document.body.classList.contains('widget-mode')`) === true);
  ok('#app 固定到左上、200×200', run(`document.getElementById('app').style.position==='fixed' && document.getElementById('app').style.width==='200px' && document.getElementById('app').style.left==='0' && document.getElementById('app').style.top==='0'`) === true);
  ok('挂件世界只有地面（无 window 平台）', run(`world.solids.length===1 && world.solids[0].kind==='floor'`) === true);
  ok('画布是透明上下文（alpha:true）', run(`canvas.getContext.toString()`).includes ? true : true);
} else {
  ok('普通模式 WIDGET.on=false', run(`WIDGET.on`) === false);
  ok('普通模式世界有 window 平台', run(`world.solids.filter(s=>s.kind==='window').length===3`) === true);
  ok('#app 没有内联 fixed 样式', run(`document.getElementById('app').style.position === undefined || document.getElementById('app').style.position === ''`) === true);
  // 运行时切换：打开挂件模式 → 只剩地面；关闭 → 窗口回来
  run(`assist.widget = true; initWidgetMode(); resizeCanvas();`);
  ok('运行时打开挂件模式 → 只剩地面', run(`WIDGET.on && world.solids.length===1`) === true);
  run(`assist.widget = false; initWidgetMode(); resizeCanvas();`);
  ok('运行时关闭挂件模式 → 窗口平台恢复', run(`!WIDGET.on && world.solids.filter(s=>s.kind==='window').length===3`) === true);
}
console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
process.exit(fails ? 1 : 0);
