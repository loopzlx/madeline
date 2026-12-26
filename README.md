# Madeline 网页挂件 · 原型

把 [solstice23/desk-madeline](https://github.com/solstice23/desk-madeline)（C# / WinForms / Direct2D，27k 行）
的核心搬进浏览器的一版垂直切片：**读你本机 Celeste 的图集，跑原版数值的物理**。

单文件，无构建、无依赖、无素材。

## 怎么用

1. 用 Chrome / Edge 打开 `index.html`（`file://` 即可）。
2. 点「选择 Celeste 文件夹」，选到
   `…/steamapps/common/Celeste/Content/Graphics/Atlases`（选 `Celeste` 根目录也行，会自己找）；
   也可以直接点「替换资产」选 `Gameplay.data` + `Gameplay.meta`（PS4/PS5 双文件）。
3. 她出现在地面。三张「窗口」可以拖着当平台。

没有游戏也能点「无资产预览」：用代码画的剪影跑同一套物理，只是没有原版精灵。

## 操作

| 动作 | 默认键 | 说明 |
|---|---|---|
| 移动 | `A` / `D`（或 ← →） | |
| 蹲 | `S` / ↓ | 判定框 11 → 6 |
| 跳 | `C` / `Space` | **只认按下的那一下**（0.08s 缓冲），按住不会连跳 |
| 抓 | `Z` / `Shift` | 按住贴墙即上墙（攀爬）；旁边有 Theo 水晶时按住就抱起来，松开手扔出去（往下按是放下） |
| 蹲冲 Demo | `V` / 小键盘 `0` | 一键 Demodash：直接蹲姿水平冲（判定 6px），方向按当前左右输入，没输入就朝面向；手机用右下角 `DEMO` 钮 |
| 冲 | `X` / `J` | 方向键决定冲刺方向；按住可连冲（有体力时） |

键位可在「按键设置」里改，存在 `localStorage` 的 `madeline.web.controls.v1`。

## 已实现

| 模块 | 状态 |
|---|---|
| 图集读取 | ✅ Monocle `.meta`（version / packer / page / sprite 矩形与偏移）+ `.data`（页级 RLE：`len, alpha, [b,g,r]`）；也认解包散图 `Atlases/<Atlas>/<path>.png` |
| 判定框 / 移动 | ✅ 站立 8×11、下蹲 8×6；`Actor.MoveH/MoveV` 的子像素累积 + 逐像素步进，取整按 `MidpointRounding.ToEven`（.5 取偶，不是四舍五入） |
| 重力 / 跑动 | ✅ MaxRun 90 / RunAccel 1000 / RunReduce 400 / AirMult 0.65 / MaxFall 160 / FastMaxFall 240 / Gravity 900 / HalfGravThreshold 40 |
| 跳跃 | ✅ JumpSpeed −105、VarJumpTime 0.2、JumpGraceTime 0.1、JumpHBoost 40 |
| 墙跳 | ✅ 130 h / −105 v、0.16s 强制方向；贴墙下滑计时 1.2s |
| 冲刺 | ✅ 240 / 0.15s / 收尾 160（向上 ×0.75）/ 冷却 0.2 / 地面回充 0.1；`BeginDash` 起手 `Freeze(0.05)`（3 帧），aim 在冻结之后才采样 |
| 冲刺保速 | ✅ `ApplyDashAim`：冲刺方向与冲刺前的速度同向、且原来更快，就保留原速度（冲刺不会让人变慢） |
| 冲刺取消 | ✅ super 260 / −105、hyper 325 / −52.5（蹲冲刺起跳 ×1.25、y ×0.5）、air-dash 撞墙墙跳 |
| SuperWallJump | ✅ 上冲撞墙 170 / −160，`varJump = 0.25`（不是 0.2），**不设 forceMove**（可以立刻转向） |
| Wavedash | ✅ 下斜冲刺落地：`DashDir` 转水平、`Speed.X *= 1.2`、进入蹲姿、冲刺继续；落地帧按跳就是 hyper |
| Ultra（低摩擦滑行） | ✅ 下斜冲刺砸地后蹲姿滑行：冲刺结束那帧起 0.15s（≈9 帧）用 100 的低摩擦代替 DuckFriction 500 |
| Demodash | ✅ 手搓：冲刺前按下 ↓、冻结的 3 帧内松开 → 蹲姿出场但方向仍按松手后的方向取（`ducking` 不变、`DashDir` 取新输入）；也有一键版 `V`（`demoDash()`：跳过采样，直接蹲姿水平冲，等价于手搓成功） |
| 撞墙回速 | ✅ 水平冲刺撞墙记下原速度，`WallSpeedRetentionTime 0.06`（≈4 帧）内离墙一格就还回去（corner boost） |
| `dashAttackTimer` | ✅ `BeginDash` 置 0.3；落地 / 撞墙 / 撞顶 / 起跳 / 超跳 / 墙跳都清零 |
| 转角修正 | ✅ 上行蹭角横移 1–4px |
| 输入缓冲 | ✅ Jump / Dash 都是 0.08s，与 `VirtualButton` 一致 |
| 按住即输出 | ✅ **dash / grab** 按住期间每帧都尝试触发（体力回来就再冲、贴墙就被抓住）；**jump 不在此列**。开关是文件顶部的 `HOLD_FIRE` |
| 攀爬 | ✅ `StClimb` 简化版：按住 grab 贴墙，上 / 下 −45 / +80（`ClimbAccel 900` 逼近），体力 110（上爬 45.45/s、静止 10/s）；**上升中不能重新抓墙**（原版 `ClimbCheck` 要求 `Speed.Y >= 0`）；上墙 0.1s 内不能上下爬（`climbNoMoveTimer`）；到顶 `ClimbHop` −120 |
| 爬跳 / Wallboost | ✅ 爬跳就是一次普通跳（上 −105、水平 `JumpHBoost 40` × 输入方向），体力 −27.5；不按方向时开 0.2s `wallBoost` 窗口——期间往墙外拉 → 换成 130 并**把爬跳的体力还回来**；按着墙外方向再按跳 → 直接是墙跳 |
| 动画 | ✅ idle / runSlow / runFast / jumpSlow / jumpFast / fall / dash / duck / climb（00-03 上、04-07 静、08-11 下）；**蹲着冲刺播 `duck`**（照 `UpdateSprite`：`DashAttacking && Ducking → "duck"`），残影抓帧同理；`skid` 已留表位但真图集里没有帧，自动退回 `dash` |
| 冲刺残影 | ✅ 冲刺时每 ~1.7 帧存一份「身体精灵 + 当时头发节点」快照，0.24s 内叠加发光淡出；起冲再喷一圈速度线 |
| 收集物 | ✅ 用图集里的草莓精灵，碰撞收集并计数 |
| 触屏按键大小 | ✅ 每个键单独调（60%–180%，「小 / 大」按钮），跟位置、显示开关一起存 `localStorage`；缩放用 `transform: scale`，缩放中心不动，不会把别的键挤走 |
| 触屏按键自定义 | ✅ 每键可单独显示 / 隐藏（方向盘、跳、冲、抓、蹲冲）；「编辑位置」后直接在画面上拖动按键改位置，坐标按画面宽高的比例存（`touchCfg.pos`），「位置复位」还原；和键位一起存 `localStorage`，刷新还在。手机上键位提示条自动隐藏，不再压 HUD |
| Theo 水晶 | ✅ 照 `TheoCrystal.cs` 移植：8×10 判定、落地自己往台边滑（目标 ±20 / 800 加速）、空中重力 400/800、摩擦 175/350、落地上限 200；撞墙 ×−0.4、落地速 >140 反弹 ×−0.6；抱起来跑速降到 70（`Holdable.SlowRun`），投掷 `Release(Facing,0)` → 速度 200、y 补 −0.4、0.1s 无重力，投掷瞬间她自己 −80 后坐；持有中不能冲、不能爬、不能爬跳（原版 `Holding == null` 的闸门） |
| Seeker | ✅ 照 `Seeker.cs` 移植状态机：Idle → Spotted（0.6s 失忆）→ Attack（0.3s 蓄力、−60 后撤、再 180→260 加速、每帧最多转 0.61 rad）→ Skidding → Stunned；被踩头 → 缩成蛋 Regen（1.0 / 1.2 / 1.7 / 1.85s 四段，最后一下冲击波把人弹开）；撞墙 100 以上会晕；精灵走 `predator` + `rebirth` 全套动画；碰到你会死 |
| 死亡 / 重生 | ✅ 碰到 Seeker 死亡：演 `death_h` 15 帧，0.85s 后在出生点复活，同时把道具复位（原版是重开房间） |
| 弹簧 Spring | ✅ 照 `Celeste.Spring` + `Player.SuperBounce` 全文搬：16×6 判定（贴 BottomCenter，四向）；黄 **185** / 红 **220** / 紫 **185（水平）**；`SuperBounce` 里 `Speed.X=0`、`varJump=0.2`、回冲刺与体力、`dashAttack/gliderBoost` 清零、`wallSlideTimer=1.2`；只从弹簧外侧压上来才触发（上弹簧要 `Speed.Y>=0`）；帧 `objects/spring/02` 是静止（完整伸展），00→01→02 是压扁再弹开的 0.22s 序列；图集是灰白，红/紫用 multiply 上色，黄保留原色 |
| 刺 Spikes | ✅ 8px 网格单元，四向；判定是贴面的 **8×3** Hitbox（`up: y+5..y+8`）；碰到即 `Die`（辅助无敌时不死）；渲染是图集里「`danger/spikes/outline_*` 黑轮廓层 + `default_*` 白本体层」两层叠（outline 大 1px，画的时候让 0.5px 对齐） |
| 飞行羽毛 | 已按原版 `Player.StarFlyUpdate` 原文重写（数值见下）：变身停住 → 250 冲向输入方向；飞行中方向按 **5.585 rad/s** 转、速度 **91（松手）/ 140 / 190（对齐后 lerp）**；计时 **2s**，到点 → Normal（↑给 −100、水平限 140、AutoJump .2）；飞行中可直接 dash / 抓墙爬 / 着地跳 |
| 头发 | ✅ 图集里没有头发帧（`hair00` 是 1×1 白点）。照 `PlayerHairSim` 与 `PetWindow.DrawHairPlan` 实现：4 节点（双冲刺 5 个）、每段最长 3px、每步下移 2 / 背向 0.5、`Approach(64·dt)`；颜色 `AC3232` / 冲刺耗尽 `44B7FF` / 两段 `FF6DEF`，冲刺瞬间闪白 0.1s；画在身体后面 |

### 头发怎么长在头上

原生 Celeste 里 `Sprites.xml` 带每帧的 hair offset，图集里没有这份数据。这里的做法是从**当前帧精灵的像素**
里找出最上面那段肤色连通块（脸），把发根放在头颅顶部中线；换姿势、换皮肤都能长对位置，常量 `HAIR_RAISE` 微调。

## 与原版的差距（有意留白）

- **音频**：FMOD `.bank` 是私有容器，JS 端没解析；这一版静音。
- **桌面专属**：窗口枚举、点击穿透、置顶、托盘、多显示器吸附、XInput —— 浏览器没有对应 API。
  这里换成了「页面里的窗口卡片当平台」。
- **实体 / 机关**：Kevin、弹簧、泡泡、DreamBlock 还没移植（Puffer / Bumper / 果冻 已移植）。
- **Seeker 寻路**：原版用 A* 沿节点巡逻，这里只做直线追踪（`FindPath` 那套没搬），
  所以隔着平台时它会贴着挡路的东西磨。
- **皮肤 / 台词 / 菜单**：没做。
- **手感细节**：`ClimbHop` 的斜向 hop / 抓边角 hop 分支、`OnDashCollide` 的回弹分支、Elytra 等还没接。
- **低摩擦滑行**：原版 `Player.cs` 里 `lowFrictionStopTimer` 只留了注释，desk-madeline 本身没实现；
  这里按 wiki 口径补成「蹲地滑行 0.15s 用 100 摩擦」，属于近似。

## 复刻程度（对照 `Player.cs`）

粗算，按「手感优先级」加权（角色本体重、实体/音频轻）：

| 模块 | 完成度 | 说明 |
|---|---|---|
| Actor / 碰撞 / 位移 | ~100% | 子像素累积、逐像素步进、ToEven 取整、`OverlapsHitboxAt` |
| Normal 状态 | ~90% | 跑 / 跳 / 蹲 / 墙滑 / 转角修正都在；缺 `push` / `edge` / `edgeBack` / `lookUp` 这些 idle 变体帧、`OnSquish` 挤压、`LaunchedBoostCheck`（弹簧果冻回速） |
| Dash 状态 | ~95% | `BeginDash` 全量（含 `beforeDashSpeed`、`dashAttackTimer 0.3`、0.05 冻结、`ApplyDashAim` 保速）；缺 `OnDashCollide` 的回弹细分支 |
| Climb 状态 | ~75% | 上 / 下 / 静三段、体力 110、爬跳 + wallboost、`ClimbHop` 到顶；缺 `climbLookBack` / `dangling` / 抓边角 hop |
| Swim / Dream / Boost / Holdable / Elytra | 0% | 未移植（`Player.cs` 里这些是整块独立状态） |
| 表现层 | ~78% | 头发、冲刺残影、速度线、草莓、蹲姿/蹲冲换帧都在；原版 40+ 精灵动画只做了 9 组 |
| 实体 / 机关 | ~72% | 已有 Theo 水晶、Seeker、羽毛飞行（含 8px 判定）、Bumper、Puffer、果冻；缺 Kevin / 弹簧 / 泡泡 / DreamBlock |
| 音频 | 0% | FMOD `.bank` 未解析，静音 |

一句话：**角色本体 ≈ 90%（你按键摸到的都是原版数值），实体 ≈ 70%，整机 ≈ 70%**——差的主要是音频、关卡、其余实体与状态机。

## 死亡 / 复活：逐行对 `Player.cs`

原来那版「转 2.3rad + 放大 1.45 + 22 颗头发粒子 + 闪白」是我自己编的，**已删掉**，现在完全照 `Player.Die` / `PlayerDeadBody` / `Player.IntroRespawn`：

| 阶段 | 时长 | 做了什么 |
|---|---|---|
| PreDeath | 0.05s 冻结 + 0.5s | 只在「有方向的死」时走（被 Seeker 撞）。`deadside/00·01`、`deadup`、`deaddown` 帧沿 `deathDirection` 飞出 24px（ease = 1−(1−p)³），`scale 1.5→1.0`，`rotation = floor(ease·4)·2π`（每 25% 转满一圈），帧号每 0.1s 在 `00/01` 之间换；**头发**跟着身体平移，`00` 帧刷白、`01` 帧刷发色 |
| DeathEffect | 0.834s | 8 块 `characters/player/hair00` 绕中心散开：半径 `cubeOut·24`、`scale` 先 0.5+e 到 1.5 再三方收缩、颜色每 10% 在发色/白之间跳、每块先画四向 1px 黑描边 —— 和 `PetWindow.DrawDeathEffect` 一致 |
| BeginRespawn | 65% 处 | 位置从死亡点插值到出生点，特效 `Percent` 反向 1→0，0.6s |
| 落地收尾 | — | `SpriteScale = 1.5 / 0.5` 压扁后平滑回 1，头发 `Reset`，道具（Theo / Seeker / 羽毛 / 弹球）复位 |

顺带清掉两处「假」的东西：死亡不再闪白（原版没有），也不再喷自制的头发粒子。

## 本轮（三）Cateline 改用**原 mod 素材**

用户给的 `cateline-010.zip` 里只有三张图：`Graphics/Atlases/Gameplay/cateline/catbangs00..02.png`（各 10×10），
加上 `Cateline.dll`（hook 了 `PlayerHair.GetHairTexture`，带 `EnableBangs` / `EnableTail` / `tailNodes`）。

- 三帧 PNG 已按内容裁边后 **base64 内嵌进 HTML**，注册成图集里的 `cateline/catbangs00..02`（元数据对齐 `bangs00..02`：`fw/fh 10`、`ox 1`、`oy 0`）
- `Hair.bangs()` 在 Cateline 模式下返回 `cateline/catbangs0N`，**发根那一节直接换成 mod 的猫耳刘海**，颜色仍走原版 multiply 上色
- 手上原先那对"程序化三角猫耳"已删除（原 mod 里没有手绘耳朵，耳朵就是 bangs 贴图本身）
- **尾巴**：用 `dnfile` + `dncil` 把 `Cateline.dll` 反编译后逐条还原（不再是我自己编的物理链）：
  - `tailNodes` = `List<Vector2>`，固定 **8 个**；`tailScale = (0.3, 0.3)`；`tailTexture = characters/player/hair00`
  - `Player_Update` hook：`node0 = 精灵位置 + (0, -2·Scale.Y) + HairOffset·(1, Facing) + (0, -1)`；
    之后每节 `target = 上一节 + (-Facing·step, 0) + (0, offY)`，用 `Calc.Approach(..., (1 - i/8·0.5)·32·dt)` 追，
    段长超过 **2px** 就钳到 2；当 `i == Count/2` 时 `step = 1.5 + 0.5·sin(Wave)`、`offY = -1 + 0.5·sin(Wave)`
    —— 所以尾巴前 4 节是斜向后上的直线，后 4 节才开始左右摆（猫尾尖的甩动）
  - `PlayerHair.Render` hook：先给 8 个节点各画 **四向 1px 黑描边**（scale **0.4**），
    再按根→梢顺序画本体（同一张贴图、统一 scale **0.3**、颜色 `GetHairColor(i % HairCount)`）
  - 因为节点间距只有 1.5~2px，整数吸附会把尾巴断成一串点，所以尾节点用浮点坐标绘制
  - 尾块尺寸用 dll 原值：`SCALE 0.3`（`tailScale = (0.3,0.3)`，8×0.3 = 2.4px/块）、描边 `0.4`；
    原版画在 320×180 低分辨率缓冲上点采样，所以位置和尺寸都**取整到像素**，出来就是原版那种 2~3px 的硬边小方块
  - 形状按 mod 实机截图（GameBanana 1000×645 原图，角色区 7× 放大逐块量）改成 **J 形钩**：
    `CURVE_Y = [0.8, 0.6, 0.2, -0.3, -0.8, -1.2, -1.5]` —— 根部先平，中段压平，越靠尾尖上扬越急；
    段长钳 2px、步长 1.4px，节点之间留 1px 描边缝，能看出是一节一节的方块
  - **根部与角度按 mod 实机截图校准**：IL 里 node0 用的是 `RenderPosition`（精灵锚点，不是脚底），
    换算到网页版"脚底中心"坐标后尾巴根在**腰部**（脚底上方 6px），每节上抬 0.4px（近水平），
    从第 4 节起再加 0.25px 上扬（截图里尾尖是钩起来的）；`Tail.ROOT_Y` / `Tail.OFF_Y` 就是这两个可调常量
  - `Player_Added` 里原版把 8 个节点全丢到 `Position + (-Facing·200, 200)`，靠 `Approach` 追回来（出场时尾巴"飞进来"）；网页版直接初始化到身体位置

## 本轮（四）羽毛：判定框也换成原版 `starFlyHitbox`

之前只改了运动数值，判定框还是站姿的 8×11 —— 于是"羽毛能钻小缝"这个核心特性一直是假的。

- `curHitH()`：`state === "starfly"` 时返回 **8**（原版 `StarFlyBegin: Collider = starFlyHitbox`，`Hitbox(8,8,-4,-10)`）
- 新增 `returnFromStarFly()`（原版 `StarFlyReturnToNormalHitbox`）：退出飞行先按新旧底差 **抬高 2px**，还卡就**强制蹲姿**，都不行才留在原地
- 计时结束、着地跳、墙跳、飞行中按冲刺，四处退出点全部走这个函数
- 飞行时头发 **7 股**（`StarFlyCoroutine: Sprite.HairCount = 7`），姿态用 `bangs01`

实测：站立进不去的 9px 缝，飞行状态从 x=132 一路穿到 183；飞行速度 154、判定 8、头发 7 股。

## 本轮（一）羽毛 bug 修复：换成原版 `StarFlyUpdate`

之前那版是「按手感补」的近似，问题一堆，这次按反编译源码逐条对齐：

| 之前（错） | 现在（原版） |
| --- | --- |
| 八方向加速到 100，松手**减速到 0 悬停** | 松手不再悬停：继续沿 `starFlyLastDir` 飞，速度收到 **91**（原版就是这个数） |
| 按住方向直接对着目标速度逼近 | 方向按 **5.5850534 rad/s（≈320°/s）** 旋转（`RotateTowards`），速度目标 **140**，方向对齐（dot ≥ 0.45）后 lerp 到 **190** |
| 没有变身阶段 | 捡到后先 `startStarFly` 4 帧 + 0.1s：速度 `Approach(0, 1000/s)`，然后 `速度 = 输入方向 × 250`，`RefillDash` + `RefillStamina` |
| 按跳就取消飞行 | 跳只在**着地**或**贴墙**时成立（`Jump(true,true)` / `WallJump`），空中按跳什么都不发生 |
| 飞行中不能冲刺 / 不能爬 | `CanDash → StartDash`；按住抓贴墙 → 直接进 `StClimb` |
| 没有时限 | `starFlyTimer = 2s`，到点回 Normal：↑ 给 −100、正向 vy 清零、`|vx|` 限 140、`varJumpTimer .2` |
| 落地就结束 | 落地**不**结束（原版飞行可以贴地滑行，直到 2 秒到点） |
| 拾取判定 8×10，1.5s 自动复活 | 拾取才生效（`StartStarFly` 返回 false 就不消耗）；收到后消失，等玩家飞走并离开这一格 **0.35s** 才回来 |

视觉也换回原版动画链：`startStarFly00..03` → `starFly00`（单帧循环），全程带光晕。

## 本轮（二）Glider 果冻，照 `Glider.cs`

| 项 | 实现 |
| --- | --- |
| 形状 | 8×10，`Pos` 是底部中心；`idle0..9 / held0 / fall0..2 / fallLoop0..1` |
| 自由状态 | 落地时朝空地边溜（±20）、空中 `Speed.X` 摩擦 40（刚扔出 0.5s 是 10）、重力 100（下落快了变 200）朝 **30** 收；撞墙 `Speed.X *= -1` + 压扁 0.8/1.2 |
| 被拿 | 玩家**下落上限变 40**（↓120 / ↑24，`FastMaxAccel` 逼近），空中跑速上限砍到 **108**，果冻随移动方向倾斜（地面 ±40°、空中 ±60°） |
| 展开 | `!onGround && vy > 20` → `fall → fallLoop`，起手压 1.5/0.6；按 ↓ 拉长 0.7/1.4、↑ 压扁 1.2/0.8 |
| 扔 / 放 | 按跳扔：`force=(朝向, 0)` → 速度 100，纯水平再补 **−0.4** 上飘，玩家后坐 −80；按 ↓ 是放下 |
| 果冻 boost | 抓着它做 wall jump / super wall jump 后 0.55s 内，竖直速度被压到 **−240·|dir.y|**（原版 `gliderBoostTimer`） |
| 死亡 | 死时自动放手，`resetEntitiesAfterDeath` 把它送回出生点 |

## 本轮（五）弹簧 + 刺：把「基础机关」补上

desk-madeline 的源码里**没有** Spring / Spikes（`grep Spring` 在 `PetWindow.cs`、`Player.cs` 都是 0 命中），所以这两样只能照 Celeste 原版写，`Player.SuperBounce` 用你 wiki 里那份反编译原文：

```
Speed.X = 0; varJumpTimer = 0.2; varJumpSpeed = Speed.Y = -185;
RefillDash(); RefillStamina(); dashAttackTimer = 0; gliderBoostTimer = 0;
wallSlideTimer = 1.2; StateMachine.State = 0; jumpGraceTimer = 0;
Collider = normalHitbox; MoveV(fromY - Bottom);
```

- **弹簧**：判定 16×6，挂在 BottomCenter，四种朝向。黄 −185、红 −220（红弹簧弹得更高）、紫 185 水平推出。触发条件照原版「只从弹簧外侧压上来」：上弹簧要 `Speed.Y >= 0`、左弹簧要 `Speed.X <= 0`…… 否则从背面蹭过去不会弹。踩下去当场压扁（帧 00→01）再弹开，0.22s 后回静止帧 02。图集帧本身是灰白，红/紫走 `multiply` 上色，黄保持原色（原图就是橙黄）。
- **刺**：8px 网格一格一根，判定只有贴面 **8×3**（不是整格），所以贴着刺边走过去不会死，脚尖插进 3px 才死。渲染按原版两层叠：先 `outline_*`（黑轮廓，比本体大 1px）再 `default_*`（白色本体）。
- **摆放**：设置 →「道具」里 `放 弹簧 / 放 红弹簧 / 放 紫弹簧 / 放 刺`，刺的方向用旁边的下拉选（上/下/左/右）。弹簧会落在最近的地面上（`groundYAt`），紫弹簧自动挂到腰高，不然一半埋进地板；同一个位置连点不会叠在一起，会往右挪 18px。
- **持久化**：摆好的弹簧/刺存在 `madeline.web.ents.v1`，刷新还在；「清空道具」一起清掉（顺带修了以前清空道具漏清弹球/河豚/果冻的 bug）。

## 上一轮（Puffer 河豚，照 `Puffer.cs` 逐段搬）

《告别》章节那只河豚。判定 `Hitbox(12,10,-6,-5)`；玩家触摸判定 `Hitbox(14,12,-7,-7..+5)`。

| 行为 | 实现 |
| --- | --- |
| 游动 | 沿 anchor 正弦：x ±3px、y ±2px，频率 0.5；`MoveH/MoveV` 是自带的按像素推进 + `ToEven` 取整（不是玩家的位移函数），撞墙反弹 `hitSpeed *= -0.8`，落地先试两侧滚下再去 `-0.2` 反弹 |
| 踩头 | `player.Pos.Y > lastSpeed.Y + 3` → `Player.Bounce(它背)`：竖直 −140、补冲刺、体力满、`varJump .2`、压扁 0.6/1.4；它自己 `scale 1.2/0.8` 往下 200，`hitSpeed` 每帧 −320 归零后回 idle |
| 引爆 | 侧面/下方接触、或玩家中心在它下方 32px 内且有视线（`Blocked`）→ 40px 内 `ExplodeLaunch(snapUp:false, sidesOnly:true)`，把玩家沿地面掀开 280 |
| 离开 | `GotoGone`：2.5s 不见，最后 0.5s 沿二次贝塞尔（中点外推 24px）游回出生点，回来时 `cantExplode .5` 并且放 `recover` |
| 观察弧 | 原版 `AggroArc` 的 28 道弧——半径 32，角度 `Map(i/28+drift, -π/30, 3.2463126)` 再叠上弹跳的 20° 摆动，按和她方向的夹角做 `CubeOut` 淡入，两端是短线 |
| 眼睛 | 只有 `alerted` 才长的那一个像素，朝她看；被踩时 `eyeSpin` 转两圈 |
| 描边 | `Outlined`：除 `hidden`、`explode` 前两帧、`recover` 前四帧之外都有四向黑描边 |

动画帧率全部 0.08s（`recover` 0.05s），`alert→alerted→unalert→idle`、`explode→hidden` 按原版链式切换。
**和原版唯一的偏差**：原版把「踩头」判成 `player.Pos.Y > lastSpeed.Y + 3`，而网页版玩家不会被它挡住、会直接穿过它的背，
所以补了一条 `vy > 0 且脚在背附近` 的等价条件；否则永远走不到弹起那一支。

## 上一轮（Bumper 弹球）

照 `Celeste.Bumper` / `Bumper.cs`：`Circle(12)` 判定（不是 Solid，谁也站不上）、自己按正弦飘（x±3px、y±2px，频率 0.44、周期 8π）、命中后 0.6s 冷却（`Idle00..33` → `34..42` 定格 → `42..44` 复活回循环）、
命中方向走 `Player.ExplodeLaunch(Pos, snapUp:false)`：方向 = 玩家中心−球心，速度 280，`vy ≤ 50` 时补到 −150 并开 `autoJump`，水平 1.2 倍 boost，`refillDash` + 体力回满 + `dashCooldown 0.2`，然后进 **`StLaunch` 状态**（竖直 160 靠拢：上升 450/s、下落 225/s；水平 200/s 衰减；速度 < 220 回 Normal）。设置 → 道具 → 「放 弹球」。

## 本轮新增（死亡 / 编辑器 / Cateline / 辅助异变 / 斜向蹲冲）

- **死亡动画**：`death_h00..14` 播放期把角色做「旋转 + 放大 + 淡出」（`rot = dir·u·2.3`、`scale = 1+0.45·min(1,u·1.6)`），
  同时 `spawnHairBurst()` 喷 26 颗**当前发色**的头发粒子，`world.flash = 0.18` 全屏闪白；
  0.85s 后在出生点复活，并播 `characters/player/wakeUp/00..14`（0.45s 醒转，期间不受控、会落地）。
- **关卡编辑器**：设置 →「开始编辑」后，画面拖动 = 画一块实心方块（8px 网格，`snap8`），
  单击已有方块 = 删掉；`撤销一块` / `清空自设方块`；存 `localStorage['madeline.web.level.v1']`，刷新还在；
  退出后她照样会撞、踩、爬这些方块（走的是同一个 `world.solids` / `collideAt` 通路）。
- **Cateline 皮肤**：纯程序化画（不依赖额外素材）——两只带描边的三角猫耳 + 内耳、一条 S 形尾巴，
  颜色实时取 `Hair.color(player)`，所以冲刺耗尽变蓝、二段冲刺变粉时耳朵尾巴一起变。
- **辅助模式**：游戏速度 50–100%（主循环 `step = FIXED × assist.speed`）、无敌（被碰只会 −120 上弹）、
  空中冲刺 +0..+3（`maxDashes = 1 + airDashes`）、攀爬不耗体力。
- **异变**：无限冲刺（每帧补满，冻结帧里也补）、冲刺速度 ×0.5–2.0（`dashSpeed()`）、重力 ×0–2.0（`gravMult`）、Cateline。
- **蹲冲支持斜向**：`demoDash()` 改为读八向 `input.aim()`，`dashDir = aim`、`vx/vy = aim × dashSpeed()`，
  地面强制 `ducking`（判定 6px）——所以能斜着钻进一格缝；八个方向实测 `vx=170, vy=−170`（240×0.707）。
- 全部设置与按键/触屏配置一起存在 `madeline.web.controls.v1`，一次 `saveControls()` 落盘。

## 本轮（六）把 Claude 版还原得更好的部分并回来：Sprites.xml 真动画表 / 每帧发根 / 残影重写

Claude 那版把「角色本体」做得更贴近原版，这一轮把它的做法全部并入主文件（实体、猫尾、辅助、编辑器、死亡动画、按键自定义等一概保留），并把它列出的四个未完成项全部补完、用真实资源实测：

| Claude 列的未完成项 | 现在的做法（照 desk-madeline / Monocle） |
| --- | --- |
| ① `Sprites.xml` 读了没实测 | 选文件时 `accept` 已加 `.xml`；`buildAtlases` 里认 `(^|/)Sprites.xml$` 并调用 `parseSpritesXml`。真文件实测：**71 个动画 · 337 帧头发数据 · 跳过 3 个图集里缺帧的动画**（日志会打印这一行）。只给了 `SpritesGui.xml`（里面没有 `<player>`）时不会报错，只提示一句。没给就继续用内置近似表 |
| ② 下蹲时尾巴尖在脚边卷一小截 | 去掉了原来按动画名硬改发根高度的 `capY` 补丁；`duck` 帧直接读 `<Frames path="duck" hair="0,3">`，发根 = `Pos + (0,−9·Scale.Y+3)`、发根以下按 `PlayerHairSim`（段长 ≤3、每段 (0,2)、趋近 64/s）自然垂到脚边——这就是原版蹲姿头发拖在地上的样子 |
| ③ 下蹲碰撞盒仍是 8×11 | 本文件早已是原版 `duckHitbox 8×6 (−4,−6)`（`curHitH()`：蹲 6 / 羽毛飞行 8 / 站 11），`h` getter 同步。蹲下能钻 7px 矮缝 |
| ④ 残影轮廓比身体大一圈 | 不再「身体 + 贴图近似」。照 `PetWindow.CaptureDashTrail / BakeDashTrailMask`：起手瞬间把**当前帧**的头发（`PlayerHair.Render`：四向 1px 黑描边 + 发梢→发根填色）和身体画进 64×64 离屏画布，只取 alpha 压成单色剪影；颜色 `wasDashB ? AC3232 : 44B7FF`；寿命 1s、透明度 `0.75·(1−age)³`；一次冲刺拍三张（0 / 0.08 / 0.15s）。另外补上了原先没有的 **SlashFx 斜杠**（`effects/slash/00-03`，4×0.1s，绕 `Pos.Y−5.5` 旋转，沿冲刺方向 8px/s，恰好朝左 π 保持原图朝向） |

**新的动画系统（照 `desk-madeline/Player.cs` 的 `OrigUpdateSprite` 与 `SpriteBank.cs`）**

- `ANIM_DEFS`：内置近似表打底，`Sprites.xml` 同名一律覆盖（帧表 / 每帧停顿 `delay` / `Anim` `Loop` / `goto`），并补上只有 XML 才有的 `idleA/B/C`、`lookUp`、`push`、`edge`、`edgeBack`、`dangling`、`climbPush/Pull/LookBack`、`wallslide`、`skid`(=flip 第 8 帧)、`flip`、`runStumble`、`launch`、`slide` 等；动画 id 不分大小写（`climbUp` → `climbup`），帧名按 Monocle `SubtextureAt`（帧 0 先试裸名，再逐位补零）。
- 播放器：`Sprite.Play`（同一段再点不重播，`LastAnimationID` 跟着变成自己）、`Sprite.Update`（每固定帧最多走一帧；播完有 `goto` 就接过去；`Loop` 没有 goto 就接自己；两者都没有就停在最后一帧并清空当前动画，下一帧再由选择器重挑——`fallSlow/lookUp` 的原版行为）。
- 选择顺序与 desk 逐行对应：`dashAttack>0` 段（刹地 skid / 蹲 duck / dash）→ 攀爬（`lastClimbMove<0` climbUp、`>0` wallslide、悬空 dangling、反拉 climbLookBackStart、其余 wallslide）→ 蹲 duck → 地面（push → edge / edgeBack / lookUp / idle → skid / flip → runSlow / runFast）→ 离地（wallslide → jumpSlow/jumpFast → fallFast / fallSlow）。`p.moveX`、`p.lastClimbMove`、`p.fastJump` 都按原版在相应位置记录。
- 画面缩放：`squashX/squashY`（蹲 1.4×0.6、起跳 0.6×1.4）现在真的作用在身体和发根上（`Hair.scaleX/scaleY`）。

**头发（`Hair`）**

- 发根：有 `Sprites.xml` 用每帧 `hair="x,y[:bangs]"`：`root = (round(Pos.X) + Facing·x, floor(Pos.Y − 9·Scale.Y + y))`；表里没有的帧或标了 `x` 的帧**不画头发**（`wakeUp`、`sleep` 这类头发画在帧里的姿势）。
- 刘海序号按每帧 `:bangs` 取 `bangs00-02`（Cateline 开启时换 `cateline/catbangs00-02`）。
- `Player.UpdateHair` 参数：`Dashes > 1` 时 `StepPerSegment = (sin(t·2)·0.7 − Facing·3, sin(t))`、趋近 90、ySine 1（双冲头发飘起来）；默认 `(0,2)`、0.5、64；头发股数 双冲 5 / 羽毛 7 / 其余 4，节点只增不减。
- 没给 `Sprites.xml` 时退回「从脸像素反推发根 + `HAIR_RAISE`」，其余照旧。

**顺手修的**：草莓待机帧原来取 `normal00-11`，其中 `07-11` 是碰到后消失（蓝白鬼影 / 粉条）的帧，会周期性闪出「粉色残影」；改为只取 `normal00-06`。

## 本轮（七）地面斜下冲 = 原版 DashCoroutine 顺序

对照 wiki 里反编译的 `Player.DashCoroutine` / `DashUpdate` / `UpdateSprite` 原文，发现「站在地上斜下冲」我方顺序与原版不同，已重排：

- **转换时机**：原版在 `DashCoroutine` 里——方向落定的**同一时刻、`SlashFx.Burst` 与 `CreateTrail` 之前**——就做 ultra 转换：`DashDir.X = Sign(X); DashDir.Y = 0; Speed.Y = 0; Speed.X *= 1.2; Ducking = true`（条件 `onGround && DashDir.X≠0 && DashDir.Y>0 && Speed.Y>0`）。我方原来等移动时 `onCollideV` 落地才转，导致斜杠方向/锚点/首张残影都按转换前算。现抽出 `groundUltraConvert(p)`，在 `updateDash` 采样完瞄准（以及 `demoDash` 斜下冲）立刻调用，再生成特效；`onCollideV` 的空中下斜冲落地分支复用同一函数。
- **斜杠方向**：用转换后的 `DashDir.Angle()` → 水平 0°（朝左 π），不再是 45°。
- **斜杠锚点**：原版 `SlashFx.Burst(base.Center, …)` 取**当前碰撞盒中心**：蹲姿 `Pos.Y−3`、站立 `Pos.Y−5.5`、starFly `Pos.Y−4`。
- **残影**：首张在转换之后拍（蹲姿 + 蹲姿发根 `0,3`）；张数按原版：普通冲刺 3 张（0 / 0.08 / 0.15s）。
- 冲刺全程动画为 `duck`，结束 `vx=160` 接 0.15s 低摩擦滑行——与原版 `UpdateSprite` 的 `else if (this.Ducking) Play("duck")` 一致；同时复核了 `UpdateSprite` 全文，`pickAnim` 的地面/空中分支（push/edge/edgeBack/lookUp/idle、skid(>90)/flip、runSlow(<45)/runFast、wallslide、jumpSlow/jumpFast、fallFast(vy≥160)）逐条对齐。

## 本轮（八）爬墙尘烟 + 汗水精灵 · ExtendedVariantMode 异变 · StaminaMeter 体力条 · 运动逻辑复查

### 1. 爬墙 / 贴墙尘烟（原版 Player.CreateWallSlideParticles + Dust.Burst）
- 粒子改用原版贴图 `particles/smoke0..3`（白、GravY=4、寿命 0.3–0.5s、Size 5.6±1.6、速度 5–15、ScaleOut），半透明叠画。
- 触发点照原版：① 普通状态**贴墙下滑**，只在 `wallSlideTimer / 1.2 > 0.65` 那段（`OnInterval(0.01)` 每 0.01s 1 粒）；② **攀爬向下**（`MoveY==1 && !onGround`）每帧同样节拍。位置 `(Pos.X + Facing·5, Pos.Y − 1.5)`，方向 −π/2。
- WallJump/跳跃/落地/爆炸/爬跳的扬尘也统一改走 `emitDust()`（同样的 Dust 粒子族）。

### 2. 汗水精灵 `player_sweat`（照 desk Player.cs + Sprites.xml）
- 接入 `idle / climb(0,1→climbLoop) / climbLoop(2-7) / still / jump(→idle) / danger` 六个动画，`climb` 帧是原版 1px 汗珠；绘制锚点 `(anchorX−16sx, anchorY−32sy)` 32×32、随 Facing 翻转。
- 状态机照 desk：上墙 `idle`；上爬 `climb`；爬到顶/打滑 `ClimbHop` 回 `idle`；空中静止 `still`；体力 ≤20 `danger`；爬跳（非地面）`jump` 且 0.4s 后回 `idle`；wallBoost 成功回 `idle`。

### 3. 运动逻辑复查后修正（对齐 wiki 反编译 Player.cs / desk Player.cs）
- `ClimbSlipSpeed` 120 → **30**；新增 `climbSlipCheck`（TopRight 上一格 + 再上 4px 两处无墙才算打滑）；`climbHop` 用原版值：`vy=min(vy,−120)`、`vx=Facing·100`、`lowFrictionStop=0.15`、`forceMoveX=0, forceMoveXTime=0.2`、`fastJump=false`；`lastClimbMove` 在 SlipCheck 覆盖前记（打滑算静挂 10/s）。
- `forceMoveXTime>0` 时完全由 `forceMoveX` 接管 moveX（0 也要压住 0.2s）。
- `doWallJump`：补 `lowFrictionStop=0.15`；只有 `moveX≠0`（或持慢落物 0.26s）才锁 `forceMoveX`，中性跳不锁、可立刻反向。
- `updateClimb` 重写：禁上下爬位、上爬防顶/打滑→ClimbHop、下爬尘、刹速、体力按 `lastClimbMove`、汗水状态机；`ClimbJump` 空中才扣体力与播 jump 汗。

### 4. ExtendedVariantMode（43 项，设置面板「拓展异变」）
- 移动/冲刺/跳跃：gravity、fallSpeed、jumpHeight、jumpDuration、speedX、wallJumpH、stamina、dashSpeed、dashCount、dashLength、dashTimerMult、disableDashCooldown、cornerCorrection、friction、airFriction、coyoteTime、ultraMult、explodeLaunchSpeed、disableSuperBoosts、wallSlidingSpeed、forceDuckOnGround、invertDashes、disableWallJumping、disableNeutralJumping、disableClimbJumping、invertGrab、dashDirection（全向/禁斜/仅斜，按 aim 判定）、noFreezeFrames、everyJumpIsUltra、jumpCount + resetJumpCountOnGround + refillJumpsOnDashRefill、dontRefillDashOnGround、dontRefillStaminaOnGround、invertH、invertV。
- 攀爬：climbUpSpeed、climbDownSpeed、climbUpDrain、climbHoldDrain、climbJumpCost、disableClimbUpDown（禁上/禁下）。
- 显示/其他：dashTrailAllTheTime、alwaysInvisible、displayDashCount、displaySpeedometer（横向/纵向/合速度）、infDash（仍走原「无限冲刺」开关）；参数全部写入 localStorage。
- 未做：UpsideDown、BounceEverywhere、HorizontalSpringBounceDuration、HyperdashSpeed（标注在 README 限制里）。

### 5. StaminaMeter mod（SSM240/StaminaMeter 源码逐行搬）
- 状态机：`cur = showMore ? stamina : min(stamina,110)`；`draw = Approach(draw, cur, 250·dt)`；`draw≠110 && !dead → timer=0.75`，否则递减；`timer>0` 才显示。
- 小条（玩家头顶/脚下，96×12 + 1px 描边，低体力刻度 x+192/11）；大条（300×35 + 2px 描边，低体力刻度 x+300·20/110，6 个固定位置）；色 `#00ff00` / `<20` 时 `#ff0000`，深色 = 与黑 50% 混合；`draw>cur` 时深色长条垫底、否则深色短条垫底——与 mod `Render()` 完全一致。两档默认都关（与 mod 默认值相同），在「按键设置 → 体力条」开启。

## 本轮（九）冲刺后滑行修复 · 无限屏幕边缘 EdgeWrap · desk 菜单其余功能

### 1. 「冲刺之后还会滑行一段」的根因与修复
- 根因：地面蹲姿摩擦错误地走了 `lowFrictionStop` 分支（写成 100），而原版 `Player.NormalUpdate`：
  `if (Ducking && onGround) Speed.X = Calc.Approach(Speed.X, 0, 500f * dt)` **恒 500**；
  `lowFrictionStopTimer` 只服务于原版辅助模式 `Assists.LowFriction`（`num *= 0.3f`，num = 地面 1 / 空中 0.65）。
- 修复：删掉误用的 `K.LowFriction=100`；蹲地一律 `approach(vx, 0, 500·dt)`；新增辅助开关「低摩擦（原版 Assist.LowFriction）」：
  只在 lowFrictionStop > 0 的 0.15s 窗口里把非蹲姿摩擦系数 ×0.3。
- 实测：地面蹲冲（ultra）后 160 → 0：修复前约 48px，修复后与前 9 帧 500 摩擦 + 之后一致，全程约 22px（与原版同）。
  **注意**：普通地面冲刺收尾走 `RunReduce(400)`，本来就会滑约 22px（160→0），这是原版手感，不是 bug。

### 2. 无限屏幕边缘（设置 → 环境 / 行为 → 无限屏幕边缘；desk `EdgeWrap` / 原版 `SpaceController`）
- 选项：关闭 / 左右无限（水平）/ 上下无限（垂直）/ 水平和垂直（`assist.edgeWrap` 0–3）。
- 规则逐行照 `PetWindow.ApplyEdgeWrap` + `WrapAcross`：
  - 左右：判定盒（8 宽）完全越过左/右边缘 4px 才触发——右出（左缘 > W+4）→ `high = −4`；左出（右缘 < −4）→ `low = W+4`。
  - 上下：从顶飞出（底边 < −4）→ `top = H+12`（从屏幕下方升回）；从底掉出（顶边 > H+12）→ `bottom = −4`（从屏幕上方落回）；
    高度跟 `CurrentHitHeight`（蹲 6 / 站 11 / 星飞 8）。
  - `WrapAcross` 的 `line` 判定也搬了：横向包裹只在身体中线落在屏幕纵向范围内时判；纵向包裹只在 X 落在屏幕横向范围内时判。
  - 落点后 `Player.WrapBy`：位置平移、头发节点一起平移、手持物（Theo/水母）一起搬、冲刺残影一起搬。
  - 没开的轴保留原来的边界墙；**上下无限开启时屏幕底部那块实心地面不再阻挡**（desk 被包裹的轴不生成屏幕外沿的 OffScreen 实心墙），所以可以从底边掉出去。

### 3. desk 菜单里可搬的其它功能（设置 → 环境 / 行为）
- **抓取模式**（`GrabMode.cs`）：按住（Hold，默认）/ 反转（Invert）/ 切换（Toggle，按一下抓再按放；读在帧首、翻转在帧末，重生与切换模式时清锁存）。异变 `invertGrab` 仍优先。
- **超级冲刺 Super Dashing**：冲刺时长 0.30s（原 0.15）、攻击窗口 +0.15；冲刺中速度方向在瞄准方向 ±(0.99…) 之间时以 `DashCurveRate = 240°/s` 转向、速度大小不变、`DashDir` 按握向重算；撞到东西后不再转向；冲刺中冷却好了再按冲刺 → 直接重新 BeginDash。
- **粒子特效** 开关（关掉后尘烟/冲刺爆发/爬墙尘都不出）。
- **冻结帧** 开关（冲刺起手 0.05s 冻结；异变 noFreezeFrames 仍叠加生效）。
- **重生反转动画** 开关（开 = 死亡特效从死亡处飞回出生点，关 = 只在出生点上方 5px 原地收缩）。
- **碰撞箱** 叠加（desk `Hitboxes`）：所有实心矩形红空心、玩家判定框 Lime（蹲 6 / 站 11）。
- **重置位置** 按钮：回到出生点（清残影/粒子/按键/抓取锁存）。
- 仍未搬：GrabbyIcon 头顶手套图标（没有 HUD/grab 贴图）、自定义头发三色（Look → HairColors）。

## 本轮（十）音效 · 梦境块/梦境冲刺 · 绿红泡泡 Booster · Kevin 压碎块 · 手柄 · 自主行动 · 外观细项

### 1. WebAudio 音效（设置 → 声音）
- 全部用 WebAudio 现场合成（振荡器 + 滤波噪声），不依赖任何外部音频文件：跳跃、蹬墙、冲刺、死亡、重生、落地、弹簧(黄/红/紫)、拾取、投掷、羽毛、草莓、弹球、河豚、河豚爆、进/出梦境块/梦境反弹、绿泡、红泡、绿泡重生、Kevin 蓄力/移动/撞停、抓取，共 26 个音。
- 设置里可关总开关、调音量（0–1）；打开音效开关时会播一声拾取做试听。浏览器要求首次点击/按键后音频上下文才解锁，页面已在首次 `pointerdown`/`keydown` 时自动 `resume`。

### 2. DreamBlock 梦境块 + DreamDash（设置 → 道具 → 梦境块）
- 实心块，黑底星点闪烁+白描边。冲刺中（`dashAttack>0`）撞上即可进入梦境冲刺：贴块 1–4px 内的转角自动修正（照 `Player.TryEnterDreamDash`），速度 = `dashDir * dashSpeed`，体力回满、清攻击窗口与转向。
- 块内无碰撞移动，`dreamCanEnd` 0.1s 内不可出块；到达块的边界且前方不是实心则出块：水平出块给 0.1s 土狼时间并自动起跳判定、回满冲刺、体力回满、0.16s 出块动画（`dreamDashOut`）。
- 出块时正对实心墙→直接抓住（梦抓）；按跳可提前解除并起跳（梦跳）；出块位置被实心堵死 → 无敌时反弹并取反速度，否则死亡（`DreamDie`）。
- 动画用 Sprites.xml 的 `dreamDashIn / dreamDashLoop / dreamDashOut`。

### 3. 泡泡 Booster 绿/红（设置 → 道具 → 绿泡泡 / 红泡泡）
- 20×20 判定框；被吃后 2.5s 重生，重生时播「appear」帧、吃时播「pop」帧；离得近播 inside 帧。
- 绿泡：朝瞄准方向（8 向）；没瞄准则沿当前速度方向或朝向，速度 = `dashSpeed`，回满冲刺与体力。
- 红泡：只有身上还有冲刺（`dashes>0`）才吃，吃完扣光冲刺并进 `DashCooldown`；没冲刺时不吃。
- 吃掉时状态清为 normal、清 varJump/土狼/蹲姿、给 0.75/1.25 的挤压拉伸。

### 4. Kevin 压碎块 CrushBlock（设置 → 道具 → 压碎块）
- 数字照 desk `KevinWindows.cs`：蓄力 0.4s → 以 500/秒² 加速、上限 240 冲出 → 撞到别的实心或出屏 → 停顿 0.4s → 以 160 加速、上限 60 退回原位 → 多点位时每点停 0.2s，全部回完变回 idle。
- 冲刺中（`dashAttack>0`）角色判定框碰到它的外扩 1.5px 就触发，方向取冲刺主轴；冲出去/退回途中压到玩家即 `PlayerDie`（方向取块的运动方向）。
- 带眼睛与眉毛、每 3.2s 眨一次眼。

### 5. 手感/外观（设置 → 外观 / 操作）
- **画面缩放** 0.75–1.5。
- **猫耳刘海 CatBangs / 猫尾 CatTail** 可分开开关（不再绑定整个 Cateline 皮肤）。
- **自定义头发三色**（HairColors）：勾选后 0 冲 / 1 冲 / 2 冲 三档颜色用十六进制自定义（默认取原版 44b7ff / ac3232 / ff6def）。
- **头顶抓取手套 GrabbyIcon**：抓取模式为「按住」且正按着抓时，头顶出现手绘小手套（没有 HUD/grab 贴图，手绘）；Show 变化时重启 Wiggler（周期 0.3Hz、0.1s），缩放 1+Value×0.2，照 `GrabMode.cs`。
- **手柄**（默认开）：方向键/左摇杆移动，A 跳、X/B 冲刺、RB/RT/LB/LT 抓、Y 演示蹲冲，死区 0.4。
- **空闲自主行动 Autonomy**（默认关）：空闲 2s 后玛德琳自己左右走、偶尔跳/冲/蹲；一旦有键盘/鼠标/触屏输入立刻让出控制。**是简化版**，不是 desk `IdleDirector` 的完整招式动作库（不做爬墙/抓握/连招等）。

### 6. 道具面板与存档
- 「道具」一栏新增 梦境块 / 绿泡泡 / 红泡泡 / 压碎块 四个按钮，点击在玛德琳面前生成。
- 编辑器的保存/读档会把梦境块、泡泡、压碎块一并存进 localStorage（`dreams / booster / kevin` 字段）。

### 7. 桌面壳功能：浏览器做不了，如实说明
- AlwaysOnTop、开机启动、真正贴桌面窗口（抓取 WindowsAre）、全屏应用避让、未聚焦响应、IgnoreMaximizedWindows、EdgeWrap 单屏、自动更新、托盘、主题、语言切换、SkinModHelper 换皮目录、Elytra 翅膀（依赖 CommunalHelper 素材）。
- 音效为 WebAudio 合成近似，不是原版 FMOD 采样。

## 本轮（十一）凯文 CrushBlock 换原版皮肤 + 机制照 vanilla 还原 · 原版音效导入

### 1. 凯文（Kevin / CrushBlock）：原版皮肤
- 不再手绘方块和手绘眼睛：全部改用 Gameplay 图集 `objects/crushblock/*`：
  - 方块 `block00–block03`（边框灯：无 / 左右 / 上下 / 四边全亮），按 32×32 原尺寸铺；
  - 脸 `crushblock_face`（Sprites.xml 定义）：待机 `idle_face` 循环；蓄力 `hurt03–hurt12` → `idle`；
    冲撞按方向 `hit_left / hit_right / hit_up / hit_down` 循环；撞停 `hit00–hit02`；朝前那一面叠 `lit_top|bottom|left|right` 脉动边条灯。
- 标准尺寸改为原版 4×4 格 = **32×32**（生成、存档默认值同步）。
- 没加载素材的剪影模式下仍退回深色方块。

### 2. 凯文机制：照 desk `KevinWindows.cs`（vanilla `CrushBlock`）逐条还原
- **触发 = 冲刺真撞到面**（`Player.OnDashCollide`）：`attackDir = −她撞来的方向`；`CanActivate` 为假或方向与 `crushDir` 相同时返回 NormalCollision（普通撞墙）；
  否则蓄力并把玩家弹开 —— 新增 `Player.Rebound`：水平 `Speed.X = direction * 120, Speed.Y = −120`（`direction = −sign(Speed.X)`），竖直 `Rebound()`（`Speed.X = 0, Speed.Y = −120`），`varJumpTimer = .15、autoJump、dashAttack = 0、gliderBoost = 0、wallSlideTimer = WallSlideTime、wallBoost = 0、forceMoveX = 0、State = Normal`。照 desk `Player.cs` 的 `Rebound()` 一行不差。
- **蓄力 0.4s**：每 0.04s 取 −1..1 的整像素抖动；结束时 `CanActivate` 恢复 —— 半路被从另一面再冲一下会**掉头**。
- **路点栈**：同向或反向的第二次蓄力**不叠新路点**（照 vanilla `Attack`）；其余追加。
- **前冲**：`CrushSpeed 240 / CrushAccel 500`，子像素累积逐像素走；撞到除自己外的实心或屏幕边 → Impact；
  撞角有 `MoveHCheck` 的 **±1..4px 侧滑**；蓄力开头就压在身下的实心先豁免（脱开即止）。
- **Impact**：0.4s 停顿 + 0.4s 抖动；0.5s 后收掉移动循环音；`crushDir` 清零。
- **返回**：`ReturnSpeed 60 / ReturnAccel 160`，沿路点栈一路走回起点（不看碰撞直接穿回）；到每个途经点抖 0.2s、停 0.2s；最后一段停完播 rest。
- **压人**：前冲 / 返回途中压到玩家 → `PlayerDie(crushDir)`（蓄力、停顿、休息时不压人）。
- **粒子**：激活爆发（朝前那面，数量 `(面长/8)*4+2`）、移动时每 0.02s 沿面后掠尘、撞停时沿 8px 格探 1px 成对爆发。
- **音效名**（照原版 FMOD 事件）：`crushblock_activate / crushblock_move_loop / crushblock_impact / crushblock_return_loop / crushblock_rest / crushblock_rest_waypoint`，
  前冲与返回是真正的循环音（`Sfx.startLoop / stopLoop`），没导入原版音频时用低通噪声合成循环兜底。

### 3. 原版音效：导入原始音频文件（设置 → 声音 → 原版音效）
- 浏览器播不了 Celeste 的 FMOD Studio `.bank`，所以照 desk 的思路（「没有原版 bank 就不出声」的反面）：**把原版音频文件导进来替换合成音**。
- 设置 → 声音 → 「原版音效」可多选 `.ogg / .wav / .mp3 / .flac`；文件名写成音效名或原版事件名即可自动对号：
  `jump.ogg`、`dash_red_right.ogg`、`event_char_madeline_death.ogg`、`crushblock_activate.ogg`、`crushblock_return_loop.ogg`、
  `event:/char/madeline/jump` 这种带路径的也认（取末段）。凯文 6 个事件名都在映射表里。
- 解码成 `AudioBuffer` 后存进 IndexedDB（库名 `madeline_web_sfx`），下次打开点一下页面自动恢复；「清除」一键删掉。
- 播放优先级：有原版采样播原版 → 否则走 WebAudio 合成音；循环音（凯文前冲/返回）有原版就循环原版。
- 本次新增音效名：`kevinRest`（crushblock_rest）、`kevinRestWaypoint`（crushblock_rest_waypoint）、`kevinReturn`（crushblock_return_loop）。

### 4. 测试
- 新增 `x11.py`（Rebound 数值与时机、蓄力中拒绝二次、蓄力结束后掉头且不叠路点、撞边 Impact、返回归位 100,40、双路点两次停顿后归位、脸部动画与绘制不报错、40 个文件名映射）、`x12.py`（导入 3 个 wav → 认领 / 播放 / 重载恢复 / 清除）。
- 回归 `syntax / v14 / t70 / t73 / t74 / t75 / v15 / x1 / x3 / x5 / x8 / y1 / x9 / x10` 全过。

## 本轮（十二）凯文显示与压人机制照原版 `CrushBlock.cs` 重写 · 本地 FMOD `.fsb / .fsb5` 音效直接导入

上一轮（十一）的凯文是照 desk `KevinWindows.cs` 大意写的，逐行对照原版反编译 `Celeste/CrushBlock.cs` 后发现显示和机制都有不少出入（用户反馈的「很多bug，显示也不对」），本轮整块重写。

### 1. 凯文显示：照原版构造 + `Render()` 逐条搬
- **方块是 8×8 瓦片拼的，不是整张 `block03` 贴上去**：`idle = atlasSubtextures[3]`（= `block03`，四边蓝灯那张 32×32）按 8px 切成 16 格；
  四角固定 `(0,0)/(3,0)/(0,3)/(3,3)`；上/下边中间列 `tx` 随机 1/2、左/右边中间行 `ty` 随机 1/2（构造时定死）；
  每个边框瓦片再拿**纯黑剪影**副本向外偏 1px 画一遍当描边；内部是 `Draw.Rect(X+2, Y+2, W-4, H-4, #62222b)` 的纯色填充。
  任意 8 的倍数尺寸（48 宽等）都按原版 `Width/8-1` 的行列数排。
- **边灯 `lit_left / lit_right / lit_top / lit_bottom`**：原版只在 `Attack()` 打开、`Impact()` 时 `TurnOffImages` 灭掉 —— **整面常亮、不脉动**（上一轮用 sin 脉动是错的）。
  按 `GetSubtexture(0, ty*8, 8, 8)`（横面）/ `(tx*8, 0, 8, 8)`（竖面）逐格裁切叠在对应的边格上。
- **脸部动画状态机**：`idle` 循环 `idle_face`(0.08)；冲刺撞上 → `hit`（`hit00→01→02`，0.08）→ `OnLastFrame("hit")` → 切 `nextFaceDirection`
  （`hit_left / hit_right / hit_up / hit_down` 各两帧循环，0.08）；`Impact` → `hurt`（`hurt03–12`，0.08）→ `goto idle`；返程归位 → `idle`。
  `Sprite.Play` 同 id 不重播。上一轮蓄力/撞停播反了。
- **脸朝玩家偏 1px**：`crushDir == 0` 时 `face.Position = (W,H)/2`，若 `CollideCheck<Player>(Position + (-1,0))` → `face.X -= 1`；否则 `(+1,0)` → `+=1`；否则 `(0,-1)` → `face.Y -= 1`。
- **抖动**照 `Platform.Shake`：每 0.04s 在 `{-1,-1,0,1,1}` 里各取一个整像素偏移，只作用在绘制（`Render` 里 `Position += Shake`）。

### 2. 凯文机制：压人不再「碰到就死」，改为推挤 + `Player.OnSquish`
- 前冲 / 回程每挪 1px 照 `Solid.MoveHExact / MoveVExact`：把压在块里的玩家**顺着推 1px**（贴着她的边推着走）；回程穿实心时同样会推人（原版 `Solid` 回归后仍带着 collider）。
- 她被别的实心挡住推不动 → `Player.OnSquish`：① 不是蹲/爬 → 先蹲下（8×6 命中盒），蹲下就不卡 → 活；② `TrySquishWiggle(3,5)`（x=0..3、y=0..5 四象限找空位）→ 活；③ 都不行才 `Die(Vector2.Zero)` —— **普通死亡、没有方向性**（上一轮直接 `PlayerDie(crushDir)` 是错的）。
- `MoveHCheck / MoveVCheck` 侧滑语义修正：撞角 ±1..4px 侧滑**成功时这一帧剩余位移作废、不算撞**；水平撞屏幕左右边、垂直撞屏幕顶边才算撞；`MoveV` 不查底边（`checkBottom:false`），掉到 `Bounds.Bottom + 32` 以下 `RemoveSelf`（本页里是移除该凯文）。
- 蓄力起点的实心豁免修好（上一轮 `graceFresh` 被提前清掉导致豁免从没生效）；`Attack` 期间只有前冲那一段会 refresh。
- `Impact`：先 `P_Impact` → `crushblock_impact` → 抖 0.4s → 收 move_loop（0.5s 后移除；期间再 Attack 起新循环不会误停）→ `crushDir = 0` → 灭灯 → `face "hurt"` → 起 return_loop → 停 0.4s。
- 返程到点后：到终点 `face "idle"` + 停 return_loop + `crushblock_rest`（0.1s 内到多个点只播一次）/ 中间点播 `crushblock_rest_waypoint`，抖 0.2s 停 0.2s。
- **粒子照 `ParticleTypes.cs` 861–905 + Monocle `Particle.cs`**：
  - `P_Activate`：`particles/rect` 色 `#5fcde4`/白 Blink 闪、SameAsDirection（旋转=速度方向）、Size 0.5±0.2、Late 淡出（`min(1, remain/0.25)`）、Life 0.5–1.1、速度 60–100 ×0.2；数量 `(边/8)*4+2`，从朝前那面中心沿面随机。
  - `P_Crushing`：色 `#ff66e2`/`#68fcff`、速度 30–50 ×0.4、重力 (0,+10)、Life 0.5–1.2；每 0.02s 1 粒，喷在**背面**（+X 冲 → `Left+1` 喷向左，依此类推）。
  - `P_Impact`（Dust 子类）：`smoke0–3` 白烟、Life 0.8–1.6、速度 8–12、Size 1.2±0.5、加速度 (0,4)、方向 ±0.5、随机旋转、ScaleOut（`1-(1-t)^3`）、不淡出；在撞面外侧 1px 按 `Top+4+n*8`（或 `Left+4+n*8`）逐格探实心，探到就在该点 ±2px 各喷 1 粒。
  - 粒子系统扩展支持 `krect`（Blink / Late / SameAsDirection / 加速度 / SpeedMultiplier^dt）与 `kdust`（旋转缩放烟雾）。
- `Player.Rebound` 补上 `lowFrictionStopTimer = 0.15`、`launched = false`。
- 循环音 `Sfx.startLoop` 修成「先停旧再起新」：原版每次 Attack 都新起一条 `move_loop`（旧的那条自己结束）。

### 3. 本地 FMOD 音效：`.fsb / .fsb5` 采样包可直接导入（设置 → 声音 → 原版音效）
- 回答「能不能用本地已解包好的 fmod 文件」：**能**。除原来的 `.ogg/.wav/.mp3/.flac`，现在直接选 FMOD 采样包 `.fsb / .fsb5`（FMOD `.bank` 用解包工具拆出来的就是这些）：
  逐样本解出来 → 按样本名认领成 jump / dash / crushblock_activate …（认原名、带 `event:` 前缀的、带路径的）→ 和普通音频一样进 `AudioBuffer` + IndexedDB。
  支持 PCM8/16/32/float、IMA-ADPCM、Vorbis 编码的 FSB5（别的编码、FSB4 会报「解码失败」）。
- 解析解码用开源库 `@tootallnate/fsb5`（MIT）的 ESM 构建：**首次用到时从 CDN 懒加载**（`fastly.jsdelivr.net` → `cdn.jsdelivr.net` → `unpkg.com` 三个源依次试；JS ~10KB，Vorbis 样本另需 161 条共享 setup 表 ~600KB，
  因为 FSB5 文件里只存 setup 的 CRC32）。断网时 `.fsb` 没法解，会提示原因，普通音频不受影响。
- 新增「选文件夹」按钮（选 Celeste 解包目录，递归认领）与**拖拽**：把文件或文件夹直接拖进设置面板。
- 仍然做不到的：FMOD Studio `.bank` 本体（事件→采样 ↔ 参数映射在 bank 里，浏览器没有现成解析器）—— 需要先解包成 `.fsb` 或 `.ogg/.wav`。
- 说明：本机没有真实的 Celeste 解包 `.fsb`，只用自己按格式合成的 FSB5（PCM16，3 个样本：crushblock_activate / jump / 一个对不上号的）验证过解析→解码→认领→播放链路；Vorbis/ADPCM 分支沿用库代码，未在真实 bank 上验证。

### 4. 测试
- 新增 `z5.py`（瓦片布局/角/边随机、四方向蓄力与脸部序列、冲→撞→返→归位、推人、贴墙挤死）、`z7.py`（逐帧推人轨迹）、`z8.py`（真实素材九格实机拼图 → `madeline-web-凯文原版皮肤.png`）、`z9.py`（脸偏移四向、撞墙 P_Impact 位置/速度、impact 0.417s、hurt→idle、二次冲刺拒绝、路点不叠）、`z11.py`（FSB5 导入认领播放）、`z12/z13/z14.py`（lit 四方向贴图几何）。
- 回归 `syntax / v14 / t70 / t73 / t74 / t75 / v15 / x1 / x3 / x5 / x8 / y1 / x9 / x10 / x11 / x12 / y2–y7` 全过（`x11.py` 的 A 段现在表现为「被推着走、不再一碰就死」）。

## 本轮（十三）性能优化 + 渲染精度设置 · 音效怎么用原版

### 1. 先测量再加优化（Playwright 剖析）
在真实素材（Gameplay.meta/data + Sprites.xml，1280×800 @2x / 2560×1600）下，用 Chromium 4 倍 CPU 降速 + 同负载（持续按键、每 40ms 撒尘、触发凯文）测帧间隔，逐函数计时定位热点：
`drawParticles`、`drawStrawberries`、`drawTrails`、`drawPlayer`（大量 `save/translate/restore` 与每帧字符串拼接 + 图集查找）、`updateHud`（每帧重写 `innerHTML`）、`draw()` 里每帧 `getBoundingClientRect()`。

### 2. 实际改动
- **HUD 不再每帧重建 `innerHTML`**：固定 4 个节点（`<b>`+3 个 `<span>`），只在文本变化时写 `textContent`（原来每帧 HTML 解析 + 重排，字节一致：`GROUND  体力 110  速度 0,0 …` 和旧版逐字相同，只有 fps 数字在变）。
- **去掉 `draw()` 每帧 `canvas.getBoundingClientRect()`**（强制同步布局；算出来的 dpr 本来就没用）。
- **`drawSprite()` 快路径**：不翻转、不缩放时直接 `drawImage`，省掉 `save/translate/restore`。
- **`drawTrails()`**：残影不再逐个 `save/restore`；斜杠恰好朝左（π）时不走旋转变换；粒子循环里不再每帧 `sprite("particles/smoke"+idx)` 拼字符串查表（`smokeSprites()` 缓存 4 张，图集变化才重建）。
- **`drawStrawberries()`**：7 帧待机名在初始化时缓存成精灵数组（`strawberrySprites()`），每帧只做 1 次取模 + N 次 `drawImage`。
- **`frame()` 防死亡螺旋**：一帧内固定步被 `guard<5` 截断后，把剩余 `acc` 清 0（原来会越欠越多，卡一下以后越来越卡）。
- **新增设置：外观 / 操作 → 渲染精度**（`assist.pixelRatio`，0 自动 ≤2× / 1× / 1.5× / 2×），改完立即 `resizeCanvas()` 生效并存档。2× 屏实测从 2560×1328 切到 1280×664，画布像素少 75%，同一场景 fps 从 45 回到 60。
- 试过又回退的方案（附实测）：背景点阵改成 `createPattern` 平铺在大画布上反而慢一个数量级（`draw()` 37ms vs 12ms）；预渲染点阵再放大 `drawImage` 也慢于原来逐点 `fillRect` —— 所以点阵保持原写法，并在代码里留了注释免得以后又踩。
- 实测（同一 4× 降速负载）：旧版平均帧间隔 25.8–28.0ms，新版循环点阵版 20.6–21.4ms；2K 不降速下旧版 3 个 >25ms 慢帧，新版 0 个、稳定 60fps。回归 `syntax / v14 / t70 / t73 / t74 / t75 / v15 / x1 / x3 / x5 / x8 / y1 / x9 / x10 / x11 / x12 / y1–y7 / z5 / z7 / z9 / z14 / z15` 全过、无 JS 报错。
- **复盘修 bug（十三·修）**：`drawSprite()` 快路径把 `dx/dy` 改成了绝对坐标，却仍保留了慢路径的 `translate(bx,by)` —— 结果所有「翻转 / 缩放」的绘制（朝左走、起跳挤压、落地挤压、死亡球……）都被画到 `(2x, 2y)` 的屏幕外，表现为朝左时身体消失、只剩头发。已改回相对偏移（快路径自己加 `bx/by`），并新增受控像素对比测试 `z27.py`：待机 / 翻转 / 下蹲 / 翻转下蹲 / 挤压 / 负向挤压 / 斜杠（π 与斜向）/ 残影 / 尘 / 凯文粒子 / Cateline 翻转 / 死亡球 / 死亡翻转 / PreDeath 共 15 个状态与上一版逐像素 0 差异；脚本化 10 秒按键序列逐帧位置/速度/体力 0 差异。

### 3. 「游戏音效怎么办」
- 页面里现在有两层：**合成兜底**（内置 WebAudio，离线可用，覆盖 28 个事件（另有 kevinReturn 循环）：jump/walljump/dash/death/respawn/land/spring×3/pickup/throw/feather/strawberry/bumper/bounce/puffer/dream×3/boost×3/kevin×6/grab）+ **原版采样**（设置 → 声音 → 原版音效 导入，存在本机 IndexedDB，导入过的优先播）。
- 原版音效来源：Celeste 安装目录 `Content/Audio/` 下的 FMOD Studio `.bank`，玛德琳的事件名就是 `event:/char/madeline/jump`、`dash_red_left`、`landing`、`grab_letgo` 这种（与本页别名表对得上）。浏览器不能直接读 `.bank`，要先解包：Windows 可用 FMOD Bank Tools / fsbext 拆出 `.fsb`，再把 `.fsb` 转成 `.ogg/.wav`（或直接用 `python-fsb5`）；解出来后在设置里选文件/选文件夹/拖进设置面板都行，文件名带事件名或音效名即可自动认领（`crushblock_activate`、`event_char_madeline_death` …）。
- 手机上：设置 → 声音 → 原版音效 → 选文件（可多选，支持 .ogg/.wav/.mp3/.flac/.fsb/.fsb5），从文件管理器里挑解包好的音频即可；Android Chrome 的「选文件夹」也能用。
- 想让我代劳：把 `Content/Audio` 的 `.bank` 或解包后的文件/压缩包发上来，我在云主机上解包、按事件名重命名、把缺少的别名补进 `SFX_EVENTS`（甚至可把整套音效打成 `celeste-sfx.zip` 给你一次导入）。
- 仍然做不到：直接解析 FMOD `.bank` 本体（事件↔采样映射 + 参数表是 FMOD 私有格式）；`.fsb/.fsb5` 的 FSB5 解析依赖 CDN 懒加载开源库，首次使用需联网一次。

## 本轮（十四）原版音效：不随页面分发，由你本机导入（兼容原版工程原始文件名）

用户把原版 Celeste 的 FMOD Studio 工程音频（`character.zip` / `game.zip` / `new_content.zip`，解压后 3680 个 `.ogg`）传上来核对。原版音频是 Celeste（Maddy Makes Games / Extremely OK Games）的版权素材，**页面与 CDN 都不内置、不托管任何原版采样**（此前一版曾把 37 个 `.ogg` 托管到 CDN 并在页面里自动下载，已撤回：`ORIG_SFX` 置空、index.html 里不再有任何原版音频 URL）。做法与游戏素材 / `Sprites.xml` 一致：页面只带「导入」入口，文件由用户本机提供，解码后只存在本机浏览器 IndexedDB，不上传。

- **原版工程文件不用改名就能认领**：`SFX_EVENTS` 别名表补齐了 FMOD Studio 工程里的真实文件名，`keyFor()` 支持 `*` 通配：
  - `char_mad_jump` / `char_mad_jump_wall_left|right` / `char_mad_jump_super|superwall|superslide`、`char_mad_dash_red|pink_left|right`、`char_mad_death`、`char_mad_revive`
  - `main_foley/char_mad_land_*`（所有表面落地采样）、`main_foley/char_mad_grab_*`、`char_mad_grab_letgo_*`、`char_mad_duck_*`、`char_mad_climb_ledge_*`、`char_mad_wallslide_general`
  - `char_mad_crystaltheo_lift_*` / `char_mad_crystaltheo_throw_*`、`char_mad_dreamblock_enter_*|exit_*`、`char_mad_jump_dreamblock`
  - `game_gen_spring`、`game_gen_strawberry_red_get_*` / `game_gen_strawberry_touch`、`game_06_feather_get`、`game_06_pinballbumper_hit_*`
  - `game_10_puffer_boop` / `game_10_puffer_splode_*`、`game_04_greenbooster_enter|dash|reappear`、`game_05_redbooster_enter|dash|reappear`
  - `game_06_crushblock_activate|impact|rest|rest_waypoint|return_loop|move_var*_loop`
  - 用法：设置 → 声音 → 原版音效 →「选文件夹」，直接选解压出来的 `character/`、`game/`、`new_content/`（整包 3680 个文件里只有对应事件会被认领，其余跳过），或拖进设置面板；也可以只挑需要的 `.ogg` 多选。实测原始文件名 `char_mad_jump.ogg / char_mad_land_04_snow_02.ogg / game_gen_spring.ogg / char_mad_grab_01_metalgirder_01.ogg` 4/4 认领成功。
- **事件表与合成兜底**：事件从 29 个扩到 37 个（新增 `walljumpL`、`jumpSuper`、`jumpSuperWall`、`jumpSuperSlide`、`duck`、`grabLetgo`、`climbLedge`、`wallslide`），全部配了 WebAudio 合成兜底音。已接线：`doWallJump` 按墙在左/右播 `walljump` / `walljumpL`；`doSuperJump` → `jumpSuper`；`doSuperWallJump` → `jumpSuperWall`；地面开始下蹲 → `duck`。`grabLetgo / climbLedge / jumpSuperSlide / wallslide` 等后续接入触发点。
- 回归：`z27.py`（15 状态像素 0 差异）、`z26.py`（10 秒脚本按键 40 步状态一致）、导入/清除流程验证全过、无 JS 报错。

## 本轮（十五）另一个我（Badeline 追击者）· 果冻反抓墙 · 角色皮肤 · 方块材质 · 多 sprite 银行

本轮照原版 `_src/Celeste`（`BadelineOldsite.cs` / `Player.cs` / `PlayerSprite.cs` / `Sprites.xml` / `Gameplay.meta`）补上四块：

- **Sprites.xml 多 sprite 银行解析**：`parseSpritesXml` 以前只读 `<player>`，现在按 `<Sprites>` 下的子节点逐套解析：`player`（71 个动画）、`badeline`（39 个）、`player_badeline` 与 `player_no_backpack`（`copy="player"` 的银行：动画帧整表换成自己的贴图前缀、缺帧退回原帧；并**继承被拷贝银行的每帧头发偏移/刘海序号**再重映射到自己的帧名）。每套银行各自带 `hair` 元数据（`characters/badeline/idle00 → {0,-2,bangs:0}` 等），`SPR.banks` 存银行表、`SPR.hair` 合并全部帧（玩家 + 皮肤 + Badeline 共 1111 帧）。`SPR.info` 会显示「4 套角色银行」。
- **另一个我（Badeline 追击者）** —— 逐行对照 `BadelineOldsite.cs`：
  - 造型：`PlayerSprite(PlayerSpriteMode.Badeline)` → 真正的 **`badeline` 银行**（`characters/badeline/*`：idle / walk / runSlow / runFast / dash / dreamDash* / jumpSlow / fallSlow / duck / edge / sleep / faint / flip / spin / hug / **laugh** / angry / boost …），紫发 `#9b3fb5`、`characters/badeline/bangs0X + hair00` 贴图 + 该银行自己的每帧头发偏移（没有载入 Sprites.xml 时退回 `characters/player_badeline/*` 整套帧）。
  - 轨迹：`Chase.hist` 每个固定步记录 `{t, x, y, animName, facing}`（保留 3.6s）；`Chase.at(t-1.55s)` 取 1.55s + 0.4s×index(0) 前那一刻的 `Player.GetChasePosition`。
  - 入场（`StartChasingRoutine`）：在身后现身 → 0.5s PopIntoExistance（缩放 0→1）→ `fallSlow` → `TweenToPlayer` 1.45s CubeIn 缓动到「生成那一刻玩家所在位置」→ 变可碰撞、开始追击。重生后直接从出生点开始追，不重播入场。
  - 追击：`Calc.Approach(Position, chaserState.Position, 500*dt)`；玩家当前动画与追击者不同且存在 → `Play(anim, restart:true)`；朝向跟随 `chaserState.Facing`；每帧推进自己的动画帧表（含 `goto` 链）。
  - 判死：碰撞盒 `Hitbox(6,6,-3,-7)`（每帧按玩家站/蹲高度判断），碰到 → `Player.Die((player.Position - this.Position).SafeNormalize())`；无敌模式不判死。
  - 玩家死亡 / 重生中：`Play("laugh")` + `Hovering`（X = sin(t)·4，Y = sin(2t)·4，`hoverTimer += dt*2`），重生完恢复 `fallSlow` 再追。
  - 开关：异变「其他 → 另一个我（Badeline 追击）」（`evar.otherSelf`，`onEvarChanged` 时即时生成/移除）；按键设置 → 道具 → **「放 另一个我」**（`spawnEnt("otherSelf")`）随时召唤；重置 / 清空道具 / 换地图都会清理，不写入存档。
- **果冻反抓墙** —— `updateDream()` 出块段照 `Player.cs::DreamDashUpdate` 重写：
  ```
  if (Jump.Pressed && DashDir.X != 0) { dreamJump=true; Jump(); }
  else if (DashDir.Y >= 0 || DashDir.X != 0) {
      if (DashDir.X > 0 && CollideCheck<Solid>(Position - UnitX*5)) MoveHExact(-5);
      else if (DashDir.X < 0 && CollideCheck<Solid>(Position + UnitX*5)) MoveHExact(5);
      ClimbCheck(-1,0) / ClimbCheck(1,0) → 左右 2px 处有实心（含世界边界 ClimbBoundsCheck）
      if (Input.GrabCheck && ((moveX==1 && flag2) || (moveX==-1 && flag))) { Facing=moveX; 进入 climb; }
  }
  ```
  冲出梦境块那一帧**按住抓 + 方向朝着墙**就直接上墙（`enterClimb`：state=climb、水平速度清零、竖直 ×0.2、0.1s 内不能上下爬、体力回满、补回冲刺），不再落进普通状态。原先的 `dreamExitWall` + `moveX===-exitDir` 特判已移除（`dreamExitWall` 函数保留未用）。实测：贴地竖墙 20px，右侧抓+→ = `climb / facing 1`，不抓 = `normal`，抓但没按方向 = `normal`，纯竖直上冲不触发；z42 逐帧记录 `51→57（嵌 1px）→校正 56,227 → climb`。
- **角色皮肤**（设置 → 辅助模式 →「角色皮肤」`#aSkin`，`assist.playerSkin`）：`Madeline（原版红发）` / `Badeline（镜子里的紫发，MadelineAsBadeline → characters/player_badeline/*，固定紫发 #9b3fb5）` / `Madeline 无背包（characters/player_no_backpack/*）`。`applySkin()` 重建动画表（每帧走 `skinFrame` 换前缀、缺帧自动退回 `characters/player/*`）、刷新当前动画与头发；死亡帧 `deadside/deadup/deaddown`、刘海 `bangs0X`、头发 `hair00` 同步走皮肤。实测：切皮肤后 `player.frameName = characters/player_badeline/idle03`、`Hair.bangs = characters/player_badeline/bangs00`、`Hair.hasHair = true`（copy 银行已继承头发元数据）。
- **方块材质**（设置 → 辅助模式 →「方块材质」`#aTheme`，`assist.solidTheme`）：`0 极简黑砖（默认，原窗口卡片，保证像素回归不变）` / `1 泥土+草边` / `2 雪地` / `3 木板+木纹` / `4 金属梁+斜撑+铆钉` / `5 神庙石砖（错缝）` / `6 水晶（紫底亮面）`。`_themeCanvas(theme,w,h,floor)` 用 8px 程序化瓦片 + 确定性哈希（`_hash2`）只画一次到离屏 canvas，按 `主题|宽|高|是否地面` 缓存；`drawSolids()` 在 `solidTheme>0` 时对 `floor` / 窗口卡片 `drawImage` 贴图（只改外观，不改碰撞；梦境块/凯文/编辑框仍走原样）。切换主题清 `_themeCache`。
- 回归：`syntax.py` 无报错；`z27.py` 15 状态逐像素 **0 差异**；`z26.py` 10s 按键 40 步状态 **一致**；`z44/z45` 实机：4 套银行加载、追击者入场→跟随→追赶中播 `runSlow/runFast`、追上后 `player.dead / hovering / anim=laugh / characters/badeline/laugh05`、重生后恢复追击、皮肤三套与材质六种无报错。

## 本轮（十六）偷体力（wallBoost 体力返还）核对 · 临时内置原版素材（开发用，定稿后删）

- **偷体力（爬跳转墙跳返体力 / wallBoost）**：页面里本来就有，本轮照原版 `Player.cs` 逐行核对并补了一处偏差：
  - 原版：`ClimbJump()` 空中 `Stamina -= 27.5`；`moveX == 0` 时 `wallBoostDir = -Facing; wallBoostTimer = 0.2`；`Player.Update` 里若 `wallBoostTimer > 0` 且 `moveX == wallBoostDir` → `Speed.X = 130 * moveX; Stamina += 27.5; wallBoostTimer = 0`。
  - 修正：返还时原来写了 `Math.min(maxStamina(), …)` 封顶，原版是**无条件 +27.5**。去掉封顶后地面爬跳（落地爬跳原版不扣体力）再拉反方向 → 体力 110 → **137.5**（overclock），与韩文 wiki 的「攀爬跳取消 / overclocking」一致。
  - 确定性实测：空中贴墙 `climb` → 中性爬跳 `stam 82.5 / vy −105 / wallBoostTimer 0.2 / wallBoostDir −1` → 下一帧按墙外方向 `stam 110 / vx −125.7（130 经空气阻力）/ timer 0`；不按方向 3 帧后仍 82.5；超过 0.2s 再按方向不返还（82.0）；地面爬跳 → 137.5。
  - 其它宽容机制同时在位：土狼时间 0.1s（`jumpGrace`，可被 CoyoteTime 异变缩放）、跳跃/冲刺缓冲 0.08s、上行转角修正 4px（`UpwardCornerCorrection`）、`climbHop`（到顶/打滑翻上）、撞墙回速（`wallSpeedRetention`）、super wall jump 角度检测、`super/hyper/wallbounce`、果冻反抓墙（见十五）。
- **临时内置原版素材（TEMP_DEV，定稿后整段删除）**：按用户要求，开发/验收阶段先把原版素材随页面托管，省去每次手动选文件：
  - `index.html` 里新增一段带醒目标记的 `/* ==== TEMP_DEV_ASSETS_START … TEMP_DEV_ASSETS_END ==== */`：`TEMP_DEV_SFX_URLS`（37 个原版 ogg 事件）、`TEMP_DEV_GAME_URLS`（`Gameplay0.data` / `Gameplay.meta` / `Sprites.xml`）；`tempDevBoot()` 启动后 fetch 这三个文件 → 走原来的 `loadFromFileList → enterWorld`，并触发 `SfxLib.restore()` 解码 37 个内置音效（`refreshUi` 会显示「内置原版音效 37/37 个（临时测试用，定稿前删除）」）。
  - 实测：file:// 打开 9 秒内自动进入世界（`ready=true`，6824 精灵，4 套 sprite 银行，73 动画），`SfxLib.origLoaded=37 / origErr=0`，无 JS 报错；手动再选文件仍可覆盖，行为不变。
  - **定稿时怎么删**：删掉 `TEMP_DEV_ASSETS_START…END` 整段 + 脚本末尾 `if (typeof tempDevBoot === "function") setTimeout(tempDevBoot, 60);` 一行即可（`refreshUi` 里 `this.origLoaded ? …` 文案是通用的，可留可删）。上传到平台托管的文件无法在服务端逐个删除，但页面不再引用即等同撤下（与十四轮做法一致）。
  - 顺带修了一个重载问题：再次载入图集（`buildAtlases` 会 new 新的 `Atlas` 实例）后，原先 `CAT_BANGS_READY` 仍为 true 导致猫耳刘海仍指向旧 Atlas 而显示成普通刘海；现在记录 `CAT_BANGS_ATLAS`，图集实例变了就重装（`draw()` 里也按实例比对）。
- 回归：`syntax.py` 无报错；`z27.py` 15 状态逐像素 **0 差异**；`z26.py` 10s 按键 40 步状态 **一致**；`z47/z48/z51` 临时素材自动载入 + 音效 37/37 + 偷体力各分支全通过。

## 本轮（十七）逐项对照 Player.cs：又补回的一批原版机制

把 `/home/user/_src/Celeste/Player.cs`（7044 行）按 `Update → NormalUpdate → ClimbUpdate → DashUpdate → Bounce/Launch/DreamDash/StarFly → OnCollideH/V → PickupCoroutine → UpdateSprite` 顺序过了一遍，逐条对照本页实现。**已在本页、核对无误**的：土狼 0.1s、跳跃/冲刺 0.08s 缓冲、转身/蹲跳/爬跳/墙跳/超级墙跳（`|X|<=0.2 && Y<=-0.75`）、上顶角修正 4px、`superWallJump` 的 gliderBoost 0.55 与 `(-90°)`、wavedash（`groundUltraConvert`）、撞墙回速 0.06s、`DashCoroutine` 八方向 + 精度取整、果冻反抓墙、`DreamDash` 结束跳跃/抓墙/加速、`StarFly` 飞行速度 240/160、梦块/泡泡/Kevin/河豚/草莓的玩家侧回调。**本轮新补的差异**（全部照原版代码逐行搬，非凭印象）：

- **打嗝辅助（Hiccups）**：照 `Update()` + `HiccupJump()`。异变面板 → 其他 → 「打嗝 Hiccups（辅助模式）」。1.2~1.8s 随机一次、蹲着计时减半；Normal/Dash 分支：`vx` 每次逼近 0 减少 40；`vy > -60` 时给 `vy=-60, varJumpSpeed=-60, varJump=.15, AutoJump=true, AutoJumpTimer=0`，土狼时间 >0 时改成 0.6；Climb 分支：回 Normal、`vy=-60`、`vx=130×−facing`；StarFly 速度旋转 ±40°；DreamDash ±10°；Launch 只播汗。
- **AutoJump / AutoJumpTimer 体系**：原来 NormalUpdate 末尾每帧写 `p.autoJump=false`（原版没有）——导致 Bounce 的 `.2 varJump` 续跳从来没生效。现在：Update 里 `AutoJumpTimer>0` 才倒计时到期清 AutoJump；`Bounce` 给 `AutoJumpTimer=0.1`、`SuperBounce/SideBounce/ExplodeLaunch/hyper/super/爬跳/墙跳` 写 `AutoJump/AutoJumpTimer=0`；`doClimbJump` 同样清 `autoJump/gliderBoost/wallBoost`。
- **贴墙滑（NormalUpdate 原版条件）**：
  - 条件补齐 `moveX==0 && 按着 grab` 也算贴墙；**持物时不贴墙**（原来拿着 Theo/果冻贴墙也会滑）；`wallSlideDir` 新字段：只在「上一帧确实在贴墙滑」时扣 `wallSlideTimer`（原来只要离地就扣，没贴墙白耗时间）；
  - 贴墙时不再强行 `vx=0`（原版速度照常累积，只是被墙挡住）。
- **手持果冻（SlowFall）细节**：`NormalUpdate` 重力 `×0.5`；`holdCannotDuck`：手持 SlowFall 时空中按 ↓ → 落地那一下不会自动蹲（防误蹲）；踩地松开 ↓ 清除；`Drop` 不再受这影响；**手持物时不走普通蹲/站分支**（原版蹲/站代码在 `Holding == null` 分支里）。
- **2px 台沿辅助抓**：`ClimbCheck(facing,0)` 改回原版 2px（原来写 3px）；新增 `ClimbCheck(facing,-1/-2)` 抬头 1~2px 抓沿（不撞头时直接抬 1~2px 上墙）。
- **攀爬（ClimbUpdate 重写）**：
  - `ClimbBegin`：`vx=0`（原来每帧塞 30）、还没贴死墙时最多往墙挪 2px（`Position += UnitX*Facing`）、`autoJump=false`、`climbNoMove=0.1`、`wallSlideTimer=1.2`；
  - 顺序改回 跳 → 冲刺 → 松手 → 1px 前方实心检查（原来冲刺在跳前面）；
  - 上爬遇顶：`CollideCheck(Position - UnitY)` 时刹停并 `flag=true`（原版）；`SlipCheck` 打滑 → `ClimbHop`；
  - 下爬在地上目标速度 0；空中蹭墙尘；`lastClimbMove` 先记未打滑的目标速度再 `flag && slip → 30`（打滑按静挂扣 10/s）；
  - 体力耗尽：只回 Normal（不再强塞 `vy=max(vy,30)`）。
- **ClimbHop + hopWaitX**：原版 `ClimbHop` 发现面前 1px 还贴着实心时**不立刻给水平 100**，而是记 `hopWaitX/hopWaitXSpeed`；`Update()` 每帧检查：反方向拉或 `vy>0` → 取消；否则身体越过台沿（`!CollideCheck(Pos+UnitX*hopWaitX)`）→ `lowFrictionStopTimer=.15`、`Speed.X=hopWaitXSpeed`。实测不再顶在台沿上，而是自动翻上平台顶（x=282,y=150,onGround）。
- **`lowFrictionStopTimer` 语义修正**：原版是 `Assists.LowFriction && lowFrictionStopTimer <= 0f` 时才对地面 ×0.35 / 空中 ×0.5 —— 计时器 >0 是「**暂停**低摩擦辅助」，原来写反了（>0 才 ×0.3）。同时加上 WallJump 里原版的 `lowFrictionStopTimer = 0.15`、计时器不再因冲刺状态暂停。
- **PickupCoroutine（State 8）真正还原**：拾取瞬间记录旧 `vx,vy,varJump` 并清零，0.16s 内 Speed 强制 0、不走任何状态逻辑（原来这 0.16s 还在受重力/输入影响）；到点 `finishPickup`：还原旧速度、`vy=min(vy,0)`；持 SlowFall 时：若 `gliderBoostTimer>0 && gliderBoostDir.y<0` → 直接压到 `-240×|dir.y|`（果冻加速），否则上升速度至少 -105；在地上按 ↓ → `holdCannotDuck=true`。DashUpdate 与 LaunchUpdate 中途按 grab 也能接住。
- **gliderBoost 归属修正**：WallJump 原版是 `gliderBoostTimer = 0`（原来误写成 0.55 + 斜向向量，导致空手墙跳也带果冻加速）；`DashBegin` 补 `gliderBoostTimer=0.55`；`DashCoroutine` 补 `gliderBoostDir = DashDir`；`SuperJump` 补 `gliderBoostDir`（super `-45°`、hyper `-29°`）与 `launched`。
- **冲刺贴墙：ClimbJump 分支**：原版 `DashUpdate` 在贴墙 + 面朝墙 + 按抓 + 有体力 + 空手时是 `ClimbJump()`（不蹬开、只 `vy=-105` + `wallBoostTimer=.2` 窗口），原来一律 `WallJump` 蹬开。
- **ExplodeLaunch 首帧方向窗口（弹射超冲）**：原版水平弹开后 `explodeLaunchBoostTimer=0.01s`、`explodeLaunchBoostSpeed=1.2×`；`Update()` 里若下一帧按住弹开方向 → `Speed.X = 1.2×`。启动帧已按方向则当场 ×1.2。已在 `explodeLaunch`/`updatePlayer` 实现并测：首帧按住 → −336；首帧没按、冻结中按 → −336；全程没按 → −280。
- **OnCollideH / OnCollideV 补齐**：第一行清 `canCurveDash`；撞墙/撞顶/落地清 `gliderBoostTimer`；落地按速度压扁 `Sprite.Scale`（X→1.6 / Y→0.4）；从 50px 以上高速落地且 |vx|≥90 → 一帧 `runStumble`（`highestAirY` 新字段）。
- **快速下落拉伸**：`↓ && Speed.Y ≥ 160` 时 `Sprite.Scale` 按速度从 1 拉到 X→0.5 / Y→1.5（`fastFallAmt`，渲染在平滑之后覆盖）。
- **动画补齐（UpdateSprite）**：`pickup`（State 8）、`idle_carry`、`runSlow_carry`、`jumpSlow_carry`、`fallSlow_carry`、`runStumble`；`push` 仅空手；空中 `fallFast` 阈值改回原版 `Speed.Y>=160`（原来用 `maxFall`）；持物时不播 `wallslide`。
- **StarFly 抓墙**：照 `StarFlyUpdate`：没往左拉且右边 `ClimbCheck` → 面朝右抓；否则没往右拉且左边成立 → 面朝左抓（不再要求 `stamina>0`，体力为 0 由 ClimbUpdate 自己退回 Normal）。
- **reset() 清理**：新增字段都在 `Player.reset()` 归零（含 `autoJump/autoJumpTimer/hopWaitX/wallSlideDir/holdCannotDuck/landStumble/explodeLaunchBoost*/pickupT`），避免死亡重生后残留。

### 测试
- 新增 `z53.py`（29 项确定性断言：打嗝 4 态、贴墙滑 4 项、ClimbHop/hopWaitX/自动翻上墙顶、体力耗尽、拾取冻结/还原/果冻 -240、冲刺 ClimbJump、墙跳不给 gliderBoost、hyper/super 的 `gliderBoostDir`、落地压扁、fastFallAmt、LowFriction 暂停语义、holdCannotDuck、ExplodeLaunch 三种按法）。
- 回归：`syntax.py` 无报错；`z26.py` 40 步状态一致；`z27.py` 15 状态 **0 差异**；`z44/z45`（另一个我）、`z47/z51`（临时素材 + 偷体力 + 反抓墙）全过；实机截图：贴墙滑（`wallslide` 动画 + 尘）。

### 对照后判断「本页没有对应实体 / 关卡专用」而不做的（如实列出）
- `Swim*` 水域、`WindMove` 风、`LiftBoost` 移动平台/升降台、`ClimbBlocker`、`WallBooster`、`DreamBlock` 的移动块碰撞（本页均为静态实体）；
- 关卡剧情状态：`FlingBird*`、`CassetteFly*`、`Attract*`、`Dummy*`、`TempleFall*`、`ReflectionFall*`、`Intro*`、`BirdDashTutorial*`、`Theo/Crystal` 之外的 `FinalBossPushLaunch`、`BadelineBoostLaunch`、`SummitLaunch*`、`HitSquash*`（配合 CrushBlock 撞击专用动画）、`launchApproachX`、`onCollideH/V` 的 `Hit` 回调（无对应 Hitbox 实体）；
- `AddChaserStateSound`：原版「另一个我」回放你跳跃/落地/冲刺时的音效（`SFX.MadelineToBadelineSound` 映射到 Badeline 专属事件）——**本轮（十八）已补**；
- `WallJumpCheck` 里上冲贴尖刺墙时 `num=5` 的特例（依赖原版 Spike 追踪器精确位置，收益很小，留作已知差异）。

## 本轮（十八）README「下一步」1：ClimbHop 点判定 / 手部对齐 / 另一个我回放音效

- **ClimbHop 不再自己切状态**：照原版 `Player.ClimbHop()`，状态由调用方决定——`ClimbUpdate` 翻上沿后回 Normal；`SwimUpdate` 斜向出水抓沿时留在 `StSwim`（之前网页版 `climbHop` 一律 `state="normal"`，游泳抓沿会提前离开水面状态）。
- **SlipCheck 改成原版像素点查询**：新增 `solidPointAt(x,y)`（`Scene.CollideCheck<Solid>(point)`）；`climbSlipCheck(p, addY)` 按 `TopRight` / `TopLeft - UnitX` 的手部列，查 `+4px` 与再 `-4px` 两个点，**两个点都空**才算打滑（之前用整块 8×11 判定盒、位置也偏 1px，ledge 会判早/判晚）。
- **ClimbHopBlockedCheck**：脚下 6px 有点实心时，上爬不翻沿（照原版 `CollideCheck<Solid>(Position - UnitY*6)`；草莓籽 follower / LedgeBlocker 本页没有）。
- **顶头检查**同样改成 `solidPointAt(Position - UnitY)` 的点查询。
- **ClimbHop 落地音**：新增 `playFootstepOnLand=0.5`，`ClimbHop` 后第一次落地播 `footstep` 而不是 `landing`；`Update` 每帧递减，落地清掉（`State != Climb`）。
- **另一个我回放玩家音效（AddChaserStateSound）**：`Sfx.play` 把本固定步的玩家音效记进 `Chase.activeSounds`（最多 5 个），`Chase.record` 写进该 `ChaserState.sounds`；`BadelineChaser` 消费状态时用 `Sfx.playChaser` 回放，同一个状态只回放一次。映射照原版 `SFX.MadelineToBadelineSound`：`event:/char/madeline/*` → `event:/char/badeline/*`、`char_mad_*` → `char_bad_*`，`SFX_EVENTS` 自动生成 `bad_*` 别名（导入原版音效时能认领 Badeline 采样；没有采样时用玩家合成音降调 0.86 兜底）。
- 测试：新增 `test/harness.js`（Node vm + 假 DOM/Canvas，无浏览器也能跑物理）和 `test/item1.test.js`，18 项断言全过。

## 本轮（十九）README「下一步」2：真·挂件模式

- **设置 → 外观 / 操作 → 挂件模式**：透明底、`#app` 用 `position:fixed` 钉在视口角落（左上 / 右上 / 左下 / 右下），尺寸 96–420px 可调；隐藏顶栏、提示、HUD、触屏键、toast、设置面板和加载层。
- **URL 直接进挂件**：`index.html?widget=1&corner=br&size=220`（`corner` = `tl/tr/bl/br`），方便宿主 iframe 直接嵌。
- **透明底**：Canvas 上下文改成 `alpha:true`；挂件模式每帧 `clearRect` 而不是填 `#0b0b0c`，跳过背景点阵、窗口平台、道具、草莓、粒子、体力条 / 异变 HUD、死亡闪白；只画地面 + 头发 / 角色 / 汗滴。`layoutWorld()` 在挂件模式只保留地面，窗口平台不会变成看不见的落脚点。
- **没资产也能挂**：挂件模式没有「无资产预览」按钮，没存过图集时自动用剪影模式进入世界。
- **跟随滚动 / 透明窗口**：浏览器自己不能创建透明窗口。把页面放进 iframe 后，由宿主把 iframe 设成 `position:fixed`（或 Electron / 透明 WebView 的透明窗口）即可；页面本身在 iframe 内已经固定在角落，不会随宿主页面滚动。
- 测试：`test/item2.test.js`（普通 / URL 挂件两种模式各 6 项断言）全过。

## 本轮（二十）README「下一步」3：Autonomy 完整招式库（desk IdleMoves）

- 照 desk `IdleMoves.cs` 移植了全部 **17 种 MoveKind**：`WalkTo`、`RunningJump`、`ClimbUp`、`ClimbOverLip`、`NeutralHop`、`ChimneyKick`、`UpDashGrab`、`Wallbounce`、`Super`、`Hyper`、`Wavedash`、`DropOff`、`Settle`、`WallLadder`、`DiagDashGrab`、`Ultra`、`DashAcross`；每招的 `Frame()` 逐帧输入和 `Done()` 结束条件都按原表搬，辅助判定 `NearWall / HangingFaceAhead / StepAhead / WallSpansAbove` 也照原版几何写。
- 网页版适配：`input` 新增 `aimOverride`（对应 desk `PetInput.AimX/AimY`，Hyper 才能「按住下 + 水平瞄准」）；`p.wavedashCount` 在 `groundUltraConvert()` 里自增（Ultra 链用）；`jump/dash` 的按下沿走 `input.jPressed / input.dPressed`，不再把 `p.jumpBuffer` 每帧回灌（否则缓冲永不过期）。
- 导演部分仍是简化版：从 17 招里按「地面 / 贴墙 / 空中 / 有冲刺」权重随机挑一个，做完再挑；没有搬 desk `IdleDirector` 的活动预算、幽灵预演、道具 / 窗口互动。真输入、死亡 / 重生会清掉当前招式。
- 测试：`test/item3.test.js`（17 招各一帧关键输入、3 个 Done 抽查、Super 经 `updateAutonomy → input → updatePlayer` 真的触发冲刺、20 秒自动行动无异常）全过。

## 本轮（二十一）README「下一步」4：金草莓 / 计时器 / 成绩存档

- **计时器**：进入关卡 / 重生后第一帧开始计时，HUD 显示 `mm:ss.cc`；收齐 3 颗普通草莓即完成并停表。
- **金草莓**：固定放在右下角地面；碰到后进入「携带中」（画在角色头顶）。带着它收齐 3 颗普通草莓才算金草莓完成；带着它死亡 → 本轮金草莓丢失，重生后重新出现。
- **本轮重置**：死亡会重置本轮普通草莓、计时与金草莓（`Run.onDeath()`）；「重开」按钮 / 重新进入世界也会重置（`placePlayer → Run.resetAttempt()`）。
- **成绩存档**：localStorage `madeline.web.records.v1` 存 `{ bestTime, bestGoldenTime, runs, totalDeaths }`；设置 → 高级 → 「成绩 / 计时」可看最佳时间、金草莓最佳、完成 / 死亡次数，并可「清除成绩」。
- **金草莓贴图**：优先用 `collectables/strawberry/golden00..06`；没有图集时用程序化金色果实 + 绿叶兜底。音效新增 `golden` 事件（导入原版时认 `game_gen_strawberry_golden_get*` 等文件名）。
- 测试：`test/item4.test.js`（计时累加、金草莓拾取 / 携带 / 完成存档、带金草莓死亡丢失、重生后回待取、清除成绩）全过。

## 本轮（二十二）README「下一步」5：FMOD Studio `.bank` 本体直接解析

- 新增 `BankParse`（纯 JS，不依赖额外 CDN）：RIFF/FEV 递归 chunk 遍历 → `FMT ` 版本、`SND ` 内嵌 FSB5、`EVTB` 事件、`TLNB` 时间线、`WAIB` 波形乐器、`WAV ` 资源、`MUIB/SPIB + PLST` 多乐器 / 播放列表、`STDT` 24-bit 基数树事件路径。
- **事件 → 采样映射**：事件 `BaseGuid` → `TimelineGuid` → `TLNB` 的 TriggerBoxes / TimeLockedTriggerBoxes → `WAIB`（或 MUIB/SPIB → PLST 里的子乐器）→ `WAV ` 的 `(SoundBankIndex, SubsoundIndex)` → 内嵌 FSB5 的第 N 个采样。`EventTriggeredInstruments`（bank 版本 ≥ 0x83）未搬，Celeste 的 1.10 bank 用不到。
- **导入**：音效选择框 / 文件夹 / ZIP 现在认 `.bank`（RIFF/FEV）；同一批里的 `.strings.bank` 会先读 `STDT` 事件路径，再给主 bank 的事件对名。事件路径经 `SFX_EVENTS`（`event_char_madeline_jump` 等）认领；没有 strings bank 或事件名对不上时，退回按 FSB5 采样名认领。
- **限制**：SND 里不是明文 FSB5 的加密 bank 跳过并计数（`bankEncrypted`）；只支持 24-bit 基数树 STDT；没有做 bank 里 `STDT` 32-bit 变体。
- 测试：`test/item5.test.js` 用合成 bank（RIFF/FEV + FMT + EVTB + TLNB + WAIB + WAV + STDT + SND）验证版本、事件路径、事件→`(0,0)` 采样映射、FSB5 切片和采样名兜底，8 项断言全过。

## 本轮（二十三）原版文件导入适配（用真实 Celeste 文件核对）

用用户提供的 `Gameplay.meta` + `Gameplay0.data`（4096×4096，6824 个精灵）、`celeste-sfx.zip`（37 个事件音效）、`new_content.zip`（485 个第 9 章采样）逐项核对：

- **图集**：`buildAtlases` 对真实 `Gameplay.meta` + `Gameplay0.data` 端到端通过 —— 1 页、6824 精灵、`decodeData` 出 4096×4096 RGBA（约 1790 万非零字节）；`characters/player/*`（含 `duck`、`climb00..14`、`dangling*`）、`characters/badeline/*`、`characters/player_badeline/*`、`collectables/strawberry/*`、`objects/*`、`particles/smoke0..3` 路径都对得上。
- **金草莓贴图路径修正**：原版图集是 `collectables/goldberry/idle00..11` + `collectables/goldberry/wings00..09`，之前写的 `collectables/strawberry/golden00..06` 根本不存在（会一直用程序化兜底）。现在 `goldenSprites()` 读 `collectables/goldberry/idle*`，`drawGoldenBerry()` 先画 `wings*` 再画果实；旧命名 `strawberry/golden*` 保留为兜底。
- **音效认领**：`celeste-sfx.zip` 37/37 全部认领。`new_content.zip` 里页面用得上的果冻 / 金草莓事件补进 `SFX_EVENTS`：`gliderPickup`（`game_10_glider_platform_dissipate_*`）、`gliderDrop`（`char_mad_glider_drop_*`）、`gliderEngage`、`gliderLand`、`gliderWallbounceL/R`、`gliderEmancipate`、`screenentryGolden/Gran/Lowgrav`、`bounceBoost`、`golden`（`game_10_strawberry_gold_detach`）。认领数 186 → 201；其余 284 个是环境音 / 旁白 / 剧情音，页面没有对应实体，不认领。
- **果冻音效接线**（照原版 `Glider.cs`）：展开时 `glider_engage`、撞墙 `glider_wallbounce_left/right`、落地 `glider_land`、垂直放下 `glider_drop`；`PickupCoroutine` 里原来的 `dreamBounce` 近似换成 `gliderPickup`（`glider_platform_dissipate`）。没导入采样时走新增的合成兜底。
- 测试脚本：`test/real-assets.test.js`（meta/data 解析与路径核对）、`test/real-import.test.js`（真实文件走 `buildAtlases` 端到端）、`test/sound-map.test.js`（两个音效包逐文件认领统计）。

## 已知限制

- 需要 File System Access API：桌面 Chrome / Edge。Safari、Firefox 只能「文件夹上传」或拖文件；
  手机端浏览器不能选目录，只能用剪影模式或拖入文件。
- `.meta` / `.data` 解析按 Monocle 格式实现，只在真实 `Gameplay`（单页 4096×4096、6824 个精灵）上完整跑过。
- 素材不随页面分发，任何情况下都要用户自己提供游戏文件。

## 下一步

1. ~~`ClimbHop` 的斜向分支、贴墙时手部像素对齐；「另一个我」回放玩家音效（AddChaserStateSound）。~~ ✅ 本轮（十八）
2. ~~真·挂件模式：`position:fixed` 角落、透明底、跟随滚动（需宿主提供透明背景窗口）。~~ ✅ 本轮（十九）
3. ~~Autonomy 完整招式库（照 desk `IdleDirector`）。~~ ✅ 本轮（二十，招式库完整；导演仍是简化版）
4. ~~金草莓 / 计时器 / 成绩存档。~~ ✅ 本轮（二十一）
5. ~~FMOD Studio `.bank` 本体直接解析（现在可以喂解包出来的 `.fsb / .fsb5` 或 ogg/wav；`.bank` 里事件与采样的映射表还没做）。~~ ✅ 本轮（二十二，明文 bank；加密 bank 不支持）

## 合并版说明（我这边的整合）

- 基于豆包第二版整合；已删除其中 `TEMP_DEV_ASSETS` 临时段（指向 media.doubao.com 的原版素材与音效链接），页面不再托管或请求任何原版素材，素材由用户本机导入。豆包第三、四版新增的实体（升降台、刷新水晶、BBost、触发开关、移动平台、NPC、飞鸟、风、演示地图）**没有**并入。
- **ZIP 导入**：「替换资产」、拖拽区、原版音效的选择框 / 文件夹 / 拖拽都可以直接给 `.zip`（内部可有任意层文件夹）。游戏文件打包 `Gameplay.meta`、`Gameplay0.data`、`Sprites.xml`；音效打包 `.ogg/.wav/.mp3/.fsb` 等，按文件名认领。用浏览器自带的 `DecompressionStream("deflate-raw")` 解压；不支持加密 ZIP。
- **设置面板分页**：操作 / 道具 / 玩法 / 外观 / 声音 / 高级 六个标签页，标签条与「完成」按钮吸顶 / 吸底，长说明折叠成「ⓘ 说明」，道具按钮排成网格，手机上全屏；上次停留的标签会记住。
- **红 / 绿泡泡重写**：进泡 → 吸附泡心 → 0.25s 自动或按冲刺出泡；绿＝免费冲刺，红＝沿瞄准方向匀速直飞到撞实心为止；泡里 Madeline 隐藏；1s 后重生。
- Seeker 补上 `DesktopPathfinder` 与 Patrol 巡逻；idle 小动作 idleA/B/C；push 灰尘；`N` 键午睡；游泳（Water / SwimUpdate，手感版）。

### 音效导入（ZIP）修正
- 同一事件的多个采样（`char_mad_jump_01/02/03` 等）现在全部保留，播放时随机挑一个；之前后导入的会覆盖前面的，只剩一个。
- 文件名带变体后缀（`_01`、`_var2`、`_a`）时去掉后缀再认领一次。
- 解码并行 6 路，导入过程显示进度「导入中 n/total」，不再卡住页面。
- 结果会列出对不上号 / 解码失败的文件名（前 8 个，完整列表在浏览器控制台），Safari 解不了 .ogg 时给出提示。
- ZIP：支持 ZIP64、zip 里再套一层 zip、GBK 文件名；IndexedDB 按完整路径保存，不同文件夹里的同名文件不再互相覆盖。

### 脚步 / 抓墙音效与地面类型
- 新增事件 `footstep`（char_mad_foot_*）与 `handhold`（char_mad_handhold_*），随跑步/走路/攀爬动画帧触发。
- 音效包含多种地面（drygrass、wetgrass、moon、glitch…）时，「声音」页出现“地面类型”下拉框；默认自动优先 drygrass。
- 冲刺、蹬墙跳、弹簧等音效在基础 character / game 音效库里，需一并导入。

### 移植自 desk-madline-for-macOS 的道具（设置 → 道具）
Refill / 双冲刺水晶、云 / 粉云（单向平台）、崩塌平台、触碰开关 + 机关门（开关全触发后门升起）、Cassette 四色块（按节拍轮换）、Core 冷热开关 + 弹跳块、水晶之心（冲刺撞碎、普通接触弹开）、灰尘兔（碰到即死）、移动块 ×4（可踩上去操控方向）、交换块（冲刺触发）、拉链移动块 ×3。
- 实心块会带着站在上面 / 贴着攀爬的玩家走，并带起跳加成（Player.LiftBoost）。
- 摆放位置存本地；「清空道具」会一起清掉。
- 没导入对应音效时用合成音，导入原版音效包后优先用原版。
- 新增：用鼠标/手指按住 Madeline 拖起来再扔出去（位移超过 4px 才算拖，投掷速度 ×0.6，最大 400）。
- 没做：点击表情（需要 Portraits 图集）、手柄震动、macOS 窗口地形与菜单栏。

### 合并音效包 celeste-sfx-all.zip
你整理的 celeste-sfx（37 个）+ 原游戏 character / game 音效库里页面用得上的 645 个，共 682 个，12 MB。「声音」页一次导入即可，全部认领。
双冲刺水晶的 pinkdiamond 音效来自 new_content/game，已并入（共 688 个）。

### 冲刺 / 超级跳音效
- 冲刺音按原版选：普通冲刺 dash_red，两段冲刺（粉发）dash_pink；方向 X<=0 用 left，否则 right。
- 超级跳：先播普通 jump，直冲后起跳 = jump_super，蹲冲后起跳（hyper）= jump_superslide。

### 本次更新（保存资产 / 连发 / 平台惯性 / 还原性核对）
- 导入图集后会存进浏览器（IndexedDB），下次打开自动载入；「设置 → 高级」里有"忘掉已保存的图集资产"。音效本来就会保存。
- 按住冲刺键不再连发，和原版一样要重新按（缓冲 0.08s 照旧）。
- 从移动平台（拉链块等）上起跳 / 墙跳 / 超级跳 / 松手 / 从攀爬里冲刺，会带上平台速度（Player.LiftBoost：X ±250、Y 只取向上且 ≥ -130，离开后 0.16s 内有效）。
- 对照 macOS 版 Player.cs / Player.Booster.cs 逐段核对：
  · 游泳重写成原版数值（浮到水面 -60、水下上限 60、出水可抓墙、水里冲刺不扣次数、每帧回满冲刺、SwimJump/Rise 检查）。
  · 红泡泡冲刺补上：冲刺可取消成普通冲刺；地面跳 = super/hyper；上冲撞墙 = super wall jump；墙跳 / 爬跳；撞到东西进入 0.1s 的 HitSquash（X 速度 800/s 衰减，可跳 / 冲 / 抓）。
  · 道具拾取判定改用 hurtbox（判定盒底边上提 2px）。
- 其余常数（跑跳冲刺攀爬数值）逐项核对一致。

## 多实例
羽毛 / 弹射球 / 河豚 / 滑翔伞现在可以重复点击生成多个（之前只能有一个），重置与清空道具会一并处理，滑翔伞可拾取任意一个。
