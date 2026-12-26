const { ctx, vm } = require('./harness');
function run(code){ return vm.runInContext(code, ctx); }
let fails = 0;
function ok(name, cond){ console.log((cond?'PASS':'FAIL')+' '+name); if(!cond) fails++; }

// ---- 合成一个最小 FMOD Studio bank（RIFF/FEV + FMT + EVTB + TLNB + WAIB + WAV + STDT + SND）----
function u32(v){ const b=Buffer.alloc(4); b.writeUInt32LE(v>>>0); return b; }
function i32(v){ const b=Buffer.alloc(4); b.writeInt32LE(v|0); return b; }
function u16(v){ const b=Buffer.alloc(2); b.writeUInt16LE(v&0xffff); return b; }
function guid(a,b,c,d){ return Buffer.concat([u32(a),u32(b),u32(c),u32(d)]); }
function chunk(id, payload){
  const head = Buffer.concat([Buffer.from(id, 'latin1'), u32(payload.length)]);
  return Buffer.concat([head, payload]);
}
function elemList(elems){
  // x16 count = count<<1, u16 payload size, then elements
  return Buffer.concat([u16(elems.length << 1), u16(0), ...elems]);
}
function versionedList(elems){
  return Buffer.concat([u16(elems.length << 1), ...elems.map(e => Buffer.concat([u16(e.length), e]))]);
}
const eventG = guid(1,2,3,4), timelineG = guid(5,6,7,8), waibG = guid(9,10,11,12), wavG = guid(13,14,15,16);
// FMT
const fmt = chunk('FMT ', Buffer.concat([i32(0x46), i32(0)]));
// EVTB：BaseGuid, SnapshotGuid, TimelineGuid + 其余填充
const evtb = chunk('EVTB', Buffer.concat([eventG, guid(0,0,0,0), timelineG, Buffer.alloc(64)]));
// TLNB：BaseGuid, LegacyGuid(version<0x6d), TriggerBoxes, TimeLockedTriggerBoxes
const trig = elemList([Buffer.concat([waibG, u32(0), u32(100)])]);
const tl = chunk('TLNB', Buffer.concat([timelineG, guid(0,0,0,0), trig, elemList([])]));
// WAIB：BaseGuid, WaveformResourceGuid（version>=0x46 没有 LegacyLoadingMode）
const waib = chunk('WAIB', Buffer.concat([waibG, wavG]));
// WAV ：BaseGuid, u16, SoundBankIndex, SubsoundIndex
const wav = chunk('WAV ', Buffer.concat([wavG, u16(0), i32(0), i32(0)]));
// STDT：24-bit radix tree，1 个节点 -> "event:/char/madeline/jump"
const pathStr = 'event:/char/madeline/jump';
const blob = Buffer.concat([Buffer.from(pathStr, 'utf8'), Buffer.from([0])]);
const nodes = elemList([Buffer.concat([u32(0), u32(0)])]);           // StringOffset=0
const guids = elemList([eventG]);
const stdtPayload = Buffer.concat([
  u32(1),                                                           // StringTable_RadixTree_24Bit
  nodes, guids, u16(blob.length), blob,
  u16(1), Buffer.from([0,0,0]),                                     // LeafIndices[0]=0
  u16(1), Buffer.from([0xff,0xff,0xff]),                            // ParentIndices[0]=sentinel
]);
const stdt = chunk('STDT', stdtPayload);
// SND：一个最小 FSB5 头（0x3c 字节，尺寸全 0）
const fsb5 = Buffer.alloc(0x3c); fsb5.write('FSB5', 0, 'latin1'); fsb5.writeUInt32LE(1, 4);
const snd = chunk('SND ', Buffer.concat([Buffer.alloc(2), fsb5]));
const body = Buffer.concat([fmt, evtb, tl, waib, wav, stdt, snd]);
const bank = Buffer.concat([Buffer.from('RIFF','latin1'), u32(4 + body.length), Buffer.from('FEV ','latin1'), body]);

ctx.__bank = bank.buffer.slice(bank.byteOffset, bank.byteOffset + bank.byteLength);
const parsed = run(`BankParse.parse(__bank)`);
ok('识别 RIFF/FEV 与 FMT 版本 0x46', parsed && parsed.version === 0x46);
ok('EVTB 事件 1 条、时间线 1 条', parsed && parsed.counts.events === 1 && parsed.counts.timelines === 1);
ok('STDT 基数树解出事件路径', parsed && parsed.events[0].name === 'event:/char/madeline/jump');
ok('事件 → TLNB 触发盒 → WAIB → WAV → (bankIndex,subIndex)', parsed && parsed.events[0].samples.join(',') === '0:0');
ok('SND 里切出内嵌 FSB5（60 字节）', parsed && parsed.fsb5s.length === 1 && parsed.fsb5s[0].length === 0x3c);
ok('事件路径经 SFX_EVENTS 认领为 jump', run(`SfxLib.keyFor('event:/char/madeline/jump')`) === 'jump');

// 采样名认领兜底
ok('采样名 char_mad_jump_01 认领为 jump', run(`SfxLib.keyFor('char_mad_jump_01')`) === 'jump');

// 非 bank 数据返回 null
{ const nb = Buffer.from('not a bank file'); ctx.__notbank = nb.buffer.slice(nb.byteOffset, nb.byteOffset + nb.byteLength); }
ok('非 bank 返回 null', run(`BankParse.parse(__notbank)`) === null);


// ---- addBankParsed 接线：假 FSB5 解码库 + 假 AudioContext ----
// 构造一个可解析的最小 PCM16 FSB5（1 采样，名字 char_mad_jump_01）
const fsb = Buffer.alloc(81);
fsb.write('FSB5', 0, 'latin1'); fsb.writeUInt32LE(1, 4); fsb.writeUInt32LE(1, 8);
fsb.writeUInt32LE(8, 12); fsb.writeUInt32LE(9, 16); fsb.writeUInt32LE(4, 20); fsb.writeUInt32LE(2, 24);
fsb.writeUInt32LE(16, 60); fsb.writeUInt32LE(8, 64);
fsb.writeUInt32LE(4, 68); fsb.write('char_mad_jump_01\0', 72, 'latin1'); fsb.writeInt16LE(1000, 77);
ctx.__fsb = fsb.buffer.slice(fsb.byteOffset, fsb.byteOffset + fsb.byteLength);
const parsed2 = run(`(() => { const b = BankParse._extractFsb5(new Uint8Array(__fsb)); return { n:b.length, len:b[0] && b[0].length }; })()`);
ok('_extractFsb5 切出完整 FSB5（81 字节）', parsed2.n === 1 && parsed2.len === 81);

run(`
  Sfx.ctx = { state:'running', currentTime:0, sampleRate:44100,
    destination:{}, master:null,
    createGain(){ return { gain:{ value:0 }, connect(){}, }; },
    createBuffer(n){ return { getChannelData(){ return new Float32Array(n); } }; },
    decodeAudioData(bytes, ok){ ok({ fake:true, bytes }); },
  };
  Sfx.master = { gain:{ value:0.6 }, connect(){} };
  SfxLib._fsbLib = {
    SOUND_FORMAT:{ VORBIS:15 },
    parseFsb5(bytes){ return { header:{ mode:2 }, samples:[{ name:'char_mad_jump_01' }] }; },
    async decodeSampleToBlob(smp, mode, vorbis){ return { blob: new Blob([new Uint8Array([1,2,3,4])]), extension:'wav' }; },
  };
  SfxLib.buffers = {}; SfxLib.vars = {}; SfxLib.names = {};
`);
run(`(async () => {
  globalThis.__st = { ok:0, bad:0, unknown:0, bank:0, bankEvents:0, bankSamples:0, bankEncrypted:0 };
  await SfxLib.addBankParsed('test.bank', { events:[{ name:'event:/char/madeline/jump', samples:['0:0'] }], fsb5s:[new Uint8Array(__fsb)] }, __st);
})()`);
// 上面是 async，等一个微任务
setTimeout(() => {
  ok('addBankParsed 按事件路径认领到 jump', run(`SfxLib.vars.jump && SfxLib.vars.jump.length===1 && __st.bankSamples===1 && __st.bankEvents===1`) === true);
  // 回退：没有事件表时按采样名认领
  run(`SfxLib.buffers={}; SfxLib.vars={}; SfxLib.names={}; globalThis.__st2={ok:0,bad:0,unknown:0,bank:0,bankEvents:0,bankSamples:0,bankEncrypted:0};`);
  run(`(async () => { await SfxLib.addBankParsed('test2.bank', { events:[], fsb5s:[new Uint8Array(__fsb)] }, __st2); })()`);
  setTimeout(() => {
    ok('addBankParsed 无事件表时按采样名认领', run(`SfxLib.vars.jump && SfxLib.vars.jump.length===1 && __st2.bankSamples===1`) === true);
    console.log(fails ? `\n${fails} FAILED` : '\nALL PASS');
    process.exit(fails ? 1 : 0);
  }, 50);
}, 50);

