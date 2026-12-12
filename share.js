(function(){
'use strict';

var KEY = window.SHUNSHOU_KEY || 'shunshou.share.v1';

/* 更新了什么：想改这段文字，只改这一行就行 */
var UPDATE_NOTE = '这一版把设置分好了类，加了个网页图标，顶上那句话也能自己改了；不想要的内置分类现在也能删掉。';

/* ---------------- 配色 ---------------- */
var THEMES = {
  classic: {
    n:'鲜果', bg:'#fbf7f2', card:'#ffffff', ink:'#3a3733', ink2:'#6f665e',
    muted:'#a89e92', line:'#efe8e0', accent:'#f3b6a8', shadow:'0 2px 10px rgba(180,150,130,.12)',
    pal:[['#bfe3d2','#2f6b51'],['#f6e7a8','#8a6d2f'],['#f8cfc9','#9c5b50'],['#ddd0f2','#6b54a0'],
         ['#cfe3f5','#3f6b94'],['#f8d4e6','#9c4a82'],['#b4e6df','#1f6b63'],['#d9e6dd','#4a6b57']]
  },
  pink: {
    n:'蜜桃', bg:'#fdf7f9', card:'#ffffff', ink:'#3a2f33', ink2:'#7a6a70',
    muted:'#ab9aa1', line:'#f3e9ec', accent:'#e87fa0', shadow:'0 2px 11px rgba(200,130,150,.12)',
    pal:[['#f9c5d8','#9c3a6e'],['#fbd0bf','#9c5238'],['#ffc2bd','#a83f35'],['#e6cdf4','#6a47a8'],
         ['#cdd6f6','#44569e'],['#f7c2d8','#b13a72'],['#f3d0e2','#8a4a72'],['#e9c9e0','#7a4a6e']]
  },
  blue: {
    n:'蓝莓', bg:'#f6f9fc', card:'#ffffff', ink:'#2f3a45', ink2:'#64707c',
    muted:'#9aa6b2', line:'#e9eef4', accent:'#6aa6e0', shadow:'0 2px 10px rgba(120,150,180,.12)',
    pal:[['#cfeaf0','#2f6b78'],['#cfe0f5','#3f6b94'],['#bfe0ec','#2f6b82'],['#d3d4f4','#44509e'],
         ['#c6dcf7','#2f5f93'],['#bcd9f6','#2f6b9e'],['#cfe3f0','#3a6b8a'],['#d6e6f2','#3a5f82']]
  },
  green: {
    n:'青柠', bg:'#f3f9f3', card:'#ffffff', ink:'#2f3a33', ink2:'#5f6b5e',
    muted:'#9aa89e', line:'#e6efe6', accent:'#5bbf8a', shadow:'0 2px 10px rgba(120,160,130,.12)',
    pal:[['#d8efdf','#2f6b3f'],['#c9eccb','#2d6b3a'],['#bff0d6','#1f6b45'],['#ccead0','#356b42'],
         ['#def0d2','#4a6b38'],['#c3ecd8','#1f6b5a'],['#d5edd9','#2f6b4f'],['#e0f1d6','#4a6b32']]
  },
  night: {
    n:'暗夜', bg:'#1b1a1f', card:'#26242b', ink:'#f1ede6', ink2:'#b6afa4',
    muted:'#8b847a', line:'#34323b', accent:'#ff9c82', shadow:'0 2px 12px rgba(0,0,0,.40)',
    pal:[['#234b3a','#9fe3c2'],['#4d3f1c','#ffe1a0'],['#4a2f2c','#ffc9bc'],['#372b4c','#d9c4f6'],
         ['#213f54','#b6dcfa'],['#3a3550','#b9a7e6'],['#234341','#b4e6df'],['#3a352f','#ece3d6']]
  }
};
var THEME_ORDER = ['classic','pink','blue','green','night'];

/* 内置分类：只用来上色 + 自动归类，不影响"浮现" */
var BUILTIN = [
  {k:'buy',    n:'要买',     ci:0},
  {k:'pay',    n:'缴费',     ci:1},
  {k:'home',   n:'居家',     ci:2},
  {k:'ret',    n:'退换',     ci:3},
  {k:'health', n:'看病健康', ci:4},
  {k:'web',    n:'网页优化', ci:6},
  {k:'idle',   n:'闲得没事干', ci:7},
  {k:'todo',   n:'待整理',   ci:5}
];

var state = { items: [], cats: [], hidden:[], hello:'', view: null, theme: 'classic', lastLight: 'classic', day: '' };
var sessionSkip = [];   /* 本次会话里"换一件"跳过的，刷新即重置（不持久，免维护） */

/* ---------------- storage ---------------- */
function load(){
  try{
    var d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if(d){
      if(isArr(d.items)) state.items = d.items;
      if(isArr(d.cats))  state.cats  = d.cats;
      if(isArr(d.hidden)) state.hidden = d.hidden;
      if(typeof d.hello==='string') state.hello = d.hello;
      if(d.view) state.view = d.view;
      if(THEMES[d.theme]) state.theme = d.theme;
      if(THEMES[d.lastLight]) state.lastLight = d.lastLight;
      if(d.day) state.day = d.day;
    }
  }catch(e){}
}
function save(){
  try{ localStorage.setItem(KEY, JSON.stringify({
    v:1, view:state.view, theme:state.theme, lastLight:state.lastLight, day:state.day, hello:state.hello, cats:state.cats, hidden:state.hidden, items:state.items
  })); }catch(e){}
}
function isArr(x){ return Object.prototype.toString.call(x) === '[object Array]'; }
/* 每天打开：新一轮，把"先不浮"和"换一件"跳过的都放回来 */
function checkNewDay(){
  var n=new Date();
  var key=fmt(n.getFullYear(), n.getMonth()+1, n.getDate());
  if(state.day !== key){
    state.day = key;
    state.items.forEach(function(i){ i.quiet=false; });
    sessionSkip=[];
    save();
  }
}
function uid(){ return Date.now().toString(36) + Math.random().toString(36).slice(2,7); }

/* ---------------- 分类表（内置 + 自定义） ---------------- */
function isHidden(k){ return state.hidden.indexOf(k)>=0; }
function allCats(){ return BUILTIN.filter(function(c){ return !isHidden(c.k); }).concat(state.cats); }
function getCat(k){
  var a = allCats();
  for(var i=0;i<a.length;i++) if(a[i].k === k) return a[i];
  return BUILTIN[BUILTIN.length-1]; /* 待整理兜底，永不隐藏 */
}
function pal(ci){
  var p = THEMES[state.theme].pal;
  return p[(ci|0) % p.length];
}
function catBg(c){ return pal(c.ci)[0]; }
function catFg(c){ return pal(c.ci)[1]; }

/* ---------------- 自动归类（后台，你不用管） ---------------- */
var RULES = [
  ['health', /(看病|医院|醫院|挂号|掛號|医生|醫生|吃药|吃藥|买药|買藥|药房|藥房|药店|藥店|体检|體檢|复诊|複診|复查|複查|牙|疫苗|理疗|理療|就诊|就診|问诊|問診|皮肤|皮膚|过敏|過敏|感冒|发烧|發燒|疼痛|心理咨询|心理諮詢|健康)/],
  ['buy',  /(买|購|购|缺|没了|沒了|用完了|用完|快没了|快沒|囤)/],
  ['pay',  /(到期|续费|續費|交费|繳費|缴费|缴|繳|会员|會員|年费|月费|话费|账单|帐单|水电|物业|物業|房租|租金|宽带|寬帶|保费|充值|还款|還款|信用卡)/],
  ['home', /(回家|在家|家里|家裡|居家|电表|水表|電表|水錶|阳台|陽台|厨房|廚房|卧室|臥室|扫地|掃地|洗衣|收拾|打扫|打掃)/],
  ['ret',  /(退货|退貨|退款|售后|售後|换货|換貨|退换|退換|申请|申請|退)/],
  ['web',  /(网页|網頁|网站|網站|页面|頁面|配色|布局|按钮|按鈕|前端|样式|樣式|优化|優化|改版)/],
  ['idle', /(闲得没事干|空闲|沒事干|没事干|没事做|闲着|閒著|无聊|無聊|打发时间|打發時間|消磨|随便逛|隨便逛)/]
];
function classify(t){
  for(var i=0;i<state.cats.length;i++){
    var c = state.cats[i];
    if(c.n && c.n.length >= 2 && t.indexOf(c.n) >= 0) return c.k;
  }
  for(var j=0;j<RULES.length;j++){ if(!isHidden(RULES[j][0]) && RULES[j][1].test(t)) return RULES[j][0]; }
  return 'todo';
}

/* ---------------- 日期 ---------------- */
function pad(n){ return n<10 ? '0'+n : ''+n; }
function fmt(y,m,d){ return y+'-'+pad(m)+'-'+pad(d); }
function today0(){ var n=new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); }
function parseKey(s){ var p=String(s).split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
function dayDiff(s){ return Math.round((parseKey(s) - today0()) / 86400000); }
function extractDate(t){
  var now = new Date(), m;
  m = t.match(/(\d{4})\s*[-\/年.]\s*(\d{1,2})\s*[-\/月.]\s*(\d{1,2})/);
  if(m && +m[2]>=1 && +m[2]<=12 && +m[3]>=1 && +m[3]<=31) return fmt(+m[1], +m[2], +m[3]);
  m = t.match(/(\d{1,2})\s*月\s*(\d{1,2})\s*[号日]?/);
  if(m && +m[1]>=1 && +m[1]<=12 && +m[2]>=1 && +m[2]<=31){
    var y = now.getFullYear();
    if(new Date(y, +m[1]-1, +m[2]) < today0()) y += 1;
    return fmt(y, +m[1], +m[2]);
  }
  m = t.match(/(^|[^\d])(\d{1,2})\s*[号日](?![\d])/);
  if(m && +m[2]>=1 && +m[2]<=31){
    var yy = now.getFullYear(), mm = now.getMonth()+1;
    if(new Date(yy, mm-1, +m[2]) < today0()){ mm++; if(mm>12){ mm=1; yy++; } }
    return fmt(yy, mm, +m[2]);
  }
  if(/今天/.test(t)) return fmt(now.getFullYear(), now.getMonth()+1, now.getDate());
  if(/明天/.test(t)){ var a=new Date(today0().getTime()+86400000); return fmt(a.getFullYear(), a.getMonth()+1, a.getDate()); }
  if(/后天|後天/.test(t)){ var b=new Date(today0().getTime()+172800000); return fmt(b.getFullYear(), b.getMonth()+1, b.getDate()); }
  return null;
}
function dueText(s){ var d = parseKey(s); return (d.getMonth()+1)+'月'+d.getDate()+'日到期'; }

/* ---------------- utils ---------------- */
function $(id){ return document.getElementById(id); }
function esc(s){ return String(s).replace(/[&<>"]/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]; }); }
/* ---------------- 访问次数（免费计数，不需要服务器） ---------------- */
var VIEW_NS = window.SHUNSHOU_NS || 'daynote2026', VIEW_KEY = 'views', VIEW_COUNT = null;
function viewURL(act){ return 'https://abacus.jasoncameron.dev/'+act+'/'+VIEW_NS+'/'+VIEW_KEY; }
function hitView(){
  try{
    fetch(viewURL('hit'), {mode:'cors'}).then(function(r){ return r.ok?r.json():null; })
      .then(function(d){ if(d && typeof d.value==='number') VIEW_COUNT=d.value; }).catch(function(){});
  }catch(e){}
}
function readView(cb){
  try{
    fetch(viewURL('get'), {mode:'cors'}).then(function(r){ return r.ok?r.json():null; })
      .then(function(d){ cb(d && typeof d.value==='number' ? d.value : VIEW_COUNT); }).catch(function(){ cb(VIEW_COUNT); });
  }catch(e){ cb(VIEW_COUNT); }
}

var tTimer;
function toast(msg){
  var t=$('toast'); t.textContent=msg; t.classList.add('on');
  clearTimeout(tTimer); tTimer=setTimeout(function(){ t.classList.remove('on'); }, 1800);
}
function copyText(str, ok){
  var done=function(){ toast(ok||'已复制'); };
  function fb(){
    var ta=document.createElement('textarea');
    ta.value=str; ta.style.position='fixed'; ta.style.opacity='0';
    document.body.appendChild(ta); ta.select();
    try{ document.execCommand('copy'); done(); }catch(e){ toast('复制失败，长按选中吧'); }
    document.body.removeChild(ta);
  }
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(str).then(done, fb);
  } else fb();
}

/* ---------------- theme ---------------- */
function applyTheme(){
  var t = THEMES[state.theme], r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--card', t.card);
  r.setProperty('--ink', t.ink);
  r.setProperty('--ink2', t.ink2);
  r.setProperty('--muted', t.muted);
  r.setProperty('--line', t.line);
  r.setProperty('--accent', t.accent);
  r.setProperty('--shadow', t.shadow);
  var mt = document.querySelector('meta[name=theme-color]');
  if(mt) mt.setAttribute('content', t.bg);
}

/* ---------------- render ---------------- */
function greeting(){
  if(state.hello) return state.hello;
  var h=new Date().getHours();
  if(h<5) return '晚上好';
  if(h<11) return '早上好';
  if(h<18) return '下午好';
  return '晚上好';
}
function activeItems(){ return state.items.filter(function(i){ return !i.done && !i.dropped; }); }
function dueSoon(){ return activeItems().filter(function(i){ return i.due && dayDiff(i.due) <= 3; }); }

/* 今日浮现：所有可浮条目（含到期）纯随机浮一件；
quiet 与本次"换一件"跳过的不浮 */
function surfaceItem(){
  var pool=activeItems().filter(function(i){ return !i.quiet && sessionSkip.indexOf(i.id)<0; });
  if(!pool.length) return null;
  /* 真·随机：所有可浮条目（含到期）一视同仁随机浮，不再让到期的插队 */
  return pool[Math.floor(Math.random()*pool.length)];
}

/* 全部显示：把"先不浮"和"换一件"跳过的都放回来，回到今日浮现 */
function refloatAll(){
  state.items.forEach(function(i){ i.quiet=false; });
  sessionSkip=[];
  state.view=null;
  save(); render(); toast('都浮上来啦');
}

function render(){
  applyTheme();
  $('hello').textContent=greeting();
  $('btnFilter').textContent = state.view ? '收起' : '全部';
  $('btnFilter').className = state.view ? 'on' : '';
  var bn=$('btnNight');
  if(bn){
    bn.innerHTML = (state.theme==='night')
      ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41"/></svg>'
      : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>';
    bn.onclick=function(){
      if(state.theme==='night'){ state.theme = THEMES[state.lastLight] ? state.lastLight : 'classic'; }
      else { state.lastLight = state.theme; state.theme='night'; }
      save(); render();
    };
  }

  var main=$('list'); main.innerHTML='';

  if(state.view){
    var row=document.createElement('div'); row.className='filter';
    filterList().forEach(function(f){
      var b=document.createElement('button');
      var n=viewItems(f.k).length;
      b.innerHTML=esc(f.n)+(n?'<span class="n">'+n+'</span>':'');
      if(state.view===f.k){
        if(f.ci>=0){ b.style.background=pal(f.ci)[0]; b.style.color=pal(f.ci)[1]; }
        else { b.style.background=THEMES[state.theme].ink; b.style.color=THEMES[state.theme].bg; }
      }
      b.onclick=function(){ state.view=f.k; render(); };
      row.appendChild(b);
    });
    main.appendChild(row);
    var arr=viewItems(state.view);
    if(!arr.length) emptyBox(main,'这里还空着');
    else arr.forEach(function(it){ main.appendChild(itemNode(it)); });
    if(state.view==='all'){
      var rb=document.createElement('button'); rb.className='more-link';
      rb.textContent='把这些重新浮上去 ›';
      rb.onclick=refloatAll;
      main.appendChild(rb);
    }
    return;
  }

  /* 默认：今日浮现 */
  var surf=surfaceItem();
  var active=activeItems();
  if(!surf){
    var e=document.createElement('div'); e.className='surface empty-surface';
    if(active.length){
      e.innerHTML='<div class="lab">今日浮现</div><div class="txt">这一轮没浮出来的都收着了</div><div class="due">想看全部就点 · <button id="refloat" style="background:none;color:var(--ink2);text-decoration:underline;font-weight:600">全部显示</button></div>';
    } else {
      e.innerHTML='<div class="lab">今日浮现</div><div class="txt">暂时没什么要惦记的</div><div class="due">想到什么，往下面写就行</div>';
    }
    main.appendChild(e);
    var rf=$('refloat'); if(rf) rf.onclick=refloatAll;
    return;
  }
  main.appendChild(surfaceNode(surf));
  var rest = active.length - 1;
  if(rest>0){
    var m=document.createElement('button'); m.className='more-link';
    m.textContent='还有 '+rest+' 件记着 · 翻翻 ›';
    m.onclick=function(){ state.view='all'; render(); };
    main.appendChild(m);
  }
}

function surfaceNode(it){
  var c=getCat(it.cat), bg=catBg(c), fg=catFg(c);
  var el=document.createElement('div'); el.className='surface'; el.style.background=bg;
  var due = it.due ? dueText(it.due) : '';
  var dueN = dueSoon().length;
  el.innerHTML =
    '<div class="lab">今日浮现'+(dueN>1?' · 还有 '+(dueN-1)+' 件也快到了':'')+'</div>'+
    '<div class="row2"><button class="schk" aria-label="完成"></button>'+
    '<div class="stxt">'+esc(it.text)+(due?'<div class="sdue">'+due+'</div>':'')+'</div></div>'+
    '<div class="surf-actions">'+
      '<button class="s-ic s-swap" aria-label="换一件">'+
        '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12a9 9 0 0 1 15.5-6.3L21 7"/><path d="M21 3v4h-4"/><path d="M21 12a9 9 0 0 1-15.5 6.3L3 17"/><path d="M3 21v-4h4"/></svg></span>'+
        '<span class="cap">换一件</span>'+
      '</button>'+
      '<button class="s-ic s-quiet" aria-label="先不浮这条">'+
        '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg></span>'+
        '<span class="cap">先不浮</span>'+
      '</button>'+
      '<button class="s-ic s-drop" aria-label="不做了">'+
        '<span class="ic"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><line x1="5.6" y1="5.6" x2="18.4" y2="18.4"/></svg></span>'+
        '<span class="cap">不做了</span>'+
      '</button>'+
    '</div>';
  var chk=el.querySelector('.schk'); chk.style.borderColor=fg;
  chk.onclick=function(e){ e.stopPropagation(); it.done=true; it.doneAt=Date.now(); save(); render(); toast('搞定一件'); };
  el.querySelector('.stxt').onclick=function(){ openItemSheet(it); };
  el.querySelector('.s-swap').onclick=function(){ sessionSkip.push(it.id); render(); };
  el.querySelector('.s-quiet').onclick=function(){ it.quiet=true; save(); render(); toast('这条先不浮了'); };
  el.querySelector('.s-drop').onclick=function(){ it.dropped=true; save(); render(); toast('不做了，在「不做了」里能放回'); };
  return el;
}

function filterList(){
  var l = [{k:'all',n:'全部',ci:-1},{k:'due',n:'快到期',ci:1}];
  allCats().forEach(function(c){ l.push({k:c.k, n:c.n, ci:c.ci}); });
  l.push({k:'done', n:'已搞定', ci:-1});
  l.push({k:'drop', n:'不做了', ci:-1});
  return l;
}
function viewItems(k){
  var all=state.items;
  if(k==='done') return all.filter(function(i){ return i.done; });
  if(k==='drop') return all.filter(function(i){ return i.dropped; });
  var act=activeItems();
  if(k==='all') return act;
  if(k==='due') return act.filter(function(i){ return !!i.due; }).sort(function(a,b){ return a.due<b.due?-1:1; });
  return act.filter(function(i){ return i.cat===k; });
}

function itemNode(it){
  var c=getCat(it.cat), bg=catBg(c), fg=catFg(c);
  var el=document.createElement('div');
  el.className='item'+((it.done||it.dropped)?' is-done':'');
  el.innerHTML=
    '<button class="chk'+(it.done?' done':'')+'" aria-label="完成"></button>'+
    '<div class="body"><div class="txt">'+esc(it.text)+'</div><div class="meta">'+
      '<button class="tag" style="background:'+bg+';color:'+fg+'">'+esc(c.n)+'</button>'+
      (it.due?'<span class="due">'+dueText(it.due)+'</span>':'')+
      ((it.done||it.dropped)?'<button class="restore">'+(it.dropped?'放回':'恢复')+'</button>':'')+
    '</div></div>';
  var chk=el.querySelector('.chk');
  if(it.done){ chk.style.background=bg; chk.style.borderColor=bg; chk.style.color=fg; }
  chk.onclick=function(){ it.done=!it.done; it.doneAt=it.done?Date.now():0; save(); render(); };
  el.querySelector('.tag').onclick=function(){ openItemSheet(it); };
  var r=el.querySelector('.restore');
  if(r) r.onclick=function(){ it.done=false; it.dropped=false; save(); render(); toast('放回来了'); };
  return el;
}
function emptyBox(main,msg){
  var e=document.createElement('div'); e.className='empty';
  e.innerHTML='<b>'+esc(msg)+'</b>';
  main.appendChild(e);
}

/* ---------------- sheets ---------------- */
function openSheet(html, after){
  $('sheetBody').innerHTML=html;
  $('mask').classList.add('on'); $('sheet').classList.add('on');
  $('sheet').scrollTop=0;
  if(after) after();
}
function closeSheet(){ $('mask').classList.remove('on'); $('sheet').classList.remove('on'); }
$('mask').onclick=closeSheet;

/* 单条：只管上色 + 到期 + 删除（不强迫整理） */
function openItemSheet(it){
  var h='<h3>这条算哪类</h3><div class="chips">';
  allCats().forEach(function(c){
    h+='<button class="tag" data-cat="'+c.k+'" style="background:'+catBg(c)+';color:'+catFg(c)+'">'+esc(c.n)+'</button>';
  });
  h+='<button class="add" id="addCat">＋ 新分类</button></div>';
  h+='<div class="sec">这条（只管上色，不影响浮现）</div>';
  h+= it.due
    ? '<button class="row" id="clrDue">去掉「'+dueText(it.due)+'」<span class="cnt">›</span></button>'
    : '<button class="row" id="setDue">给它加个到期日<span class="cnt">›</span></button>';
  h+= it.quiet
    ? '<button class="row" id="unQuiet">让它在「今日浮现」里出现<span class="cnt">›</span></button>'
    : '<button class="row" id="setQuiet">先不浮：别在「今日浮现」里出现<span class="cnt">›</span></button>';
  h+= it.dropped
    ? '<button class="row" id="unDrop">不做了？把它放回来<span class="cnt">›</span></button>'
    : '<button class="row" id="setDrop">不做了：收进「不做了」<span class="cnt">›</span></button>';
  h+='<div class="btns"><button class="danger" id="delIt">永久删掉</button><button id="cl">关掉</button></div>';
  openSheet(h, function(){
    var bs=$('sheetBody').querySelectorAll('.tag[data-cat]');
    for(var i=0;i<bs.length;i++)(function(b){
      b.onclick=function(){ it.cat=b.getAttribute('data-cat'); save(); render(); closeSheet(); };
    })(bs[i]);
    $('addCat').onclick=function(){ openNewCat(it); };
    var cd=$('clrDue'); if(cd) cd.onclick=function(){ it.due=null; save(); render(); closeSheet(); };
    var sd=$('setDue'); if(sd) sd.onclick=function(){
      var s=prompt('写个日期，比如 8月25日 或 25号');
      if(s){ var d=extractDate(s); if(d){ it.due=d; save(); render(); closeSheet(); } else toast('没看懂这个日期'); }
    };
    var sq=$('setQuiet'); if(sq) sq.onclick=function(){ it.quiet=true; save(); render(); closeSheet(); toast('这条先不浮了'); };
    var uq=$('unQuiet'); if(uq) uq.onclick=function(){ it.quiet=false; save(); render(); closeSheet(); toast('好了，会再浮出来'); };
    var sd2=$('setDrop'); if(sd2) sd2.onclick=function(){ it.dropped=true; save(); render(); closeSheet(); toast('不做了，在「不做了」里能放回'); };
    var ud2=$('unDrop'); if(ud2) ud2.onclick=function(){ it.dropped=false; save(); render(); closeSheet(); toast('放回来了'); };
    $('delIt').onclick=function(){
      if(confirm('删掉「'+it.text+'」？')){
        state.items=state.items.filter(function(x){ return x.id!==it.id; });
        save(); render(); closeSheet();
      }
    };
    $('cl').onclick=closeSheet;
  });
}

/* 新建分类（只选名字 + 颜色，不上地点） */
function openNewCat(applyTo){
  var pick={ ci:6 };
  var h='<h3>新分类</h3>'+
    '<input class="ti" id="ncName" placeholder="叫什么？比如 看病、宠物、旅行" maxlength="6">'+
    '<div class="sec">什么颜色</div><div class="dots" id="ncDots"></div>'+
    '<div class="btns"><button class="main" id="ncSave">建好了</button><button id="ncCancel">算了</button></div>';
  openSheet(h, function(){
    var dots=$('ncDots');
    THEMES[state.theme].pal.forEach(function(p,i){
      var b=document.createElement('button');
      b.style.background=p[0];
      if(i===pick.ci) b.className='sel';
      b.onclick=function(){
        pick.ci=i;
        var all=dots.querySelectorAll('button');
        for(var j=0;j<all.length;j++) all[j].className='';
        b.className='sel';
      };
      dots.appendChild(b);
    });
    $('ncSave').onclick=function(){
      var n=$('ncName').value.trim();
      if(!n){ toast('先给它起个名'); return; }
      if(allCats().filter(function(c){ return c.n===n; })[0]){ toast('已经有这个分类了'); return; }
      var c={ k:'c'+uid(), n:n, ci:pick.ci };
      state.cats.push(c);
      if(applyTo) applyTo.cat=c.k;
      save(); render(); closeSheet(); toast('加好了');
    };
    $('ncCancel').onclick=function(){ applyTo ? openItemSheet(applyTo) : openCatManage(); };
    setTimeout(function(){ $('ncName').focus(); }, 260);
  });
}

/* 改分类（改名 + 换色） */
function openEditCat(c){
  var pick={ ci:c.ci };
  var h='<h3>改分类</h3>'+
    '<input class="ti" id="ecName" value="'+esc(c.n)+'" maxlength="6">'+
    '<div class="sec">换个颜色</div><div class="dots" id="ecDots"></div>'+
    '<div class="btns"><button class="main" id="ecSave">保存</button><button id="ecCancel">算了</button></div>';
  openSheet(h, function(){
    var dots=$('ecDots');
    THEMES[state.theme].pal.forEach(function(p,i){
      var b=document.createElement('button');
      b.style.background=p[0];
      if(i===pick.ci) b.className='sel';
      b.onclick=function(){
        pick.ci=i;
        var all=dots.querySelectorAll('button');
        for(var j=0;j<all.length;j++) all[j].className='';
        b.className='sel';
      };
      dots.appendChild(b);
    });
    $('ecSave').onclick=function(){
      var n=$('ecName').value.trim();
      if(!n){ toast('给它留个名字'); return; }
      if(allCats().filter(function(x){ return x.n===n && x.k!==c.k; })[0]){ toast('已经有这个分类了'); return; }
      c.n=n; c.ci=pick.ci;
      save(); render(); openCatManage(); toast('改好了');
    };
    $('ecCancel').onclick=function(){ openCatManage(); };
  });
}

/* 管理分类 */
function openCatManage(){
  var h='<h3>我的分类</h3>';
  h+='<div class="sec">自带的</div>';
  BUILTIN.forEach(function(c){
    h+='<div class="row"><span class="swatch"><i style="background:'+catBg(c)+'"></i>'+esc(c.n)+'</span>'+
       (c.k==='todo' ? '<span class="cnt">兜底 · 不能删</span>'
        : '<button class="cnt" data-hide="'+c.k+'">不用它</button>')+'</div>';
  });
  h+='<div class="sec">我加的</div>';
  if(!state.cats.length){
    h+='<div class="row"><span class="cnt">还没有，点下面加一个</span></div>';
  } else {
    state.cats.forEach(function(c){
      h+='<div class="row"><span class="swatch"><i style="background:'+catBg(c)+'"></i>'+esc(c.n)+'</span>'+
         '<span><button class="cnt" data-edit="'+c.k+'" style="margin-right:14px">改</button>'+
         '<button class="cnt" data-del="'+c.k+'">删</button></span></div>';
    });
  }
  h+='<div class="btns"><button class="main" id="cmAdd">＋ 新分类</button><button id="cmClose">好了</button></div>';
  openSheet(h, function(){
    var es=$('sheetBody').querySelectorAll('[data-edit]');
    for(var q=0;q<es.length;q++)(function(b){
      b.onclick=function(){
        var c=state.cats.filter(function(x){ return x.k===b.getAttribute('data-edit'); })[0];
        if(c) openEditCat(c);
      };
    })(es[q]);
    var hs=$('sheetBody').querySelectorAll('[data-hide]');
    for(var h0=0;h0<hs.length;h0++)(function(b){
      b.onclick=function(){
        var k=b.getAttribute('data-hide'), c=getCat(k);
        var used=state.items.filter(function(x){ return x.cat===k; }).length;
        if(!confirm('不用「'+c.n+'」这个分类了？'+(used?'它下面 '+used+' 条会挪到「待整理」。':''))) return;
        if(!isHidden(k)) state.hidden.push(k);
        state.items.forEach(function(x){ if(x.cat===k) x.cat='todo'; });
        if(state.view===k) state.view='all';

        save(); render(); openCatManage();
      };
    })(hs[h0]);
    var ds=$('sheetBody').querySelectorAll('[data-del]');
    for(var i=0;i<ds.length;i++)(function(b){
      b.onclick=function(){
        var k=b.getAttribute('data-del');
        var c=getCat(k);
        var used=state.items.filter(function(x){ return x.cat===k; }).length;
        if(!confirm('删掉分类「'+c.n+'」？'+(used?'它下面 '+used+' 条会回到「待整理」。':''))) return;
        state.cats=state.cats.filter(function(x){ return x.k!==k; });
        state.items.forEach(function(x){ if(x.cat===k) x.cat='todo'; });
        if(state.view===k) state.view='all';
        save(); render(); openCatManage();
      };
    })(ds[i]);
    $('cmAdd').onclick=function(){ openNewCat(null); };
    $('cmClose').onclick=closeSheet;
  });
}

/* 换配色 */
function openTheme(){
  var h='<h3>换个颜色</h3>';
  THEME_ORDER.forEach(function(k){
    var t=THEMES[k], sw='';
    t.pal.slice(0,5).forEach(function(p){ sw+='<i style="background:'+p[0]+'"></i>'; });
    h+='<button class="row" data-t="'+k+'"><span>'+t.n+(k===state.theme?' ·':'')+'</span><span class="swatch">'+sw+'</span></button>';
  });
  h+='<div class="btns"><button id="thClose">好了</button></div>';
  openSheet(h, function(){
    var rs=$('sheetBody').querySelectorAll('[data-t]');
    for(var i=0;i<rs.length;i++)(function(b){
      b.onclick=function(){ var k=b.getAttribute('data-t'); if(k!=='night') state.lastLight=k; state.theme=k; save(); render(); openTheme(); };
    })(rs[i]);
    $('thClose').onclick=closeSheet;
  });
}

/* 更多 */
function openMore(){
  var h='<h3>顺手</h3>'+
    '<div class="sec">顺眼一点</div>'+
      '<button class="row" id="mTheme">换个颜色<span class="cnt">'+THEMES[state.theme].n+' ›</span></button>'+
      '<button class="row" id="mHello">顶上那句话<span class="cnt">'+(state.hello?esc(state.hello):'自动')+' ›</span></button>'+
      '<button class="row" id="mCat">我的分类<span class="cnt">'+allCats().length+' 个 ›</span></button>'+
    '<div class="sec">看看</div>'+
      '<button class="row" id="mGuide">使用说明<span class="cnt">›</span></button>'+
      '<button class="row" id="mNew">小更新<span class="cnt">›</span></button>'+
      '<button class="row" id="mWish">想改点什么<span class="cnt">›</span></button>'+
    '<div class="sec">存好带上</div>'+
      '<button class="row" id="mBackup">备份<span class="cnt">›</span></button>'+
      '<button class="row" id="mHome">加到手机主屏<span class="cnt">›</span></button>'+
    '<div class="row">被打开过 <span class="cnt" id="viewN" style="margin-left:6px">…</span> 次</div>';
  openSheet(h, function(){
    $('mTheme').onclick=openTheme;
    $('mHello').onclick=openHello;
    $('mCat').onclick=openCatManage;
    $('mGuide').onclick=openGuide;
    $('mNew').onclick=openWhatsNew;
    $('mWish').onclick=openWish;
    $('mBackup').onclick=openBackup;
    $('mHome').onclick=openHomeTip;
    readView(function(n){ var el=$('viewN'); if(el) el.textContent = (n===null?'记不清':n); });
  });
}

/* 顶上那句话 */
function openHello(){
  openSheet('<h3>顶上那句话</h3>'+
    '<input class="ti" id="hlTa" placeholder="比如：今天也要顺手呀" maxlength="16" value="'+esc(state.hello)+'">'+
    '<div class="tip" style="margin-top:10px">留空就按时间自动说「早上好 / 下午好 / 晚上好」。</div>'+
    '<div class="btns"><button class="main" id="hlSave">存好</button><button id="hlReset">用回自动</button></div>', function(){
    $('hlSave').onclick=function(){ state.hello=$('hlTa').value.trim(); save(); render(); closeSheet(); toast('改好了'); };
    $('hlReset').onclick=function(){ state.hello=''; save(); render(); closeSheet(); toast('改回自动啦'); };
    setTimeout(function(){ var t=$('hlTa'); if(t) t.focus(); },260);
  });
}

/* 小更新 */
function openWhatsNew(){
  openSheet('<h3>小更新</h3><div class="tip">'+esc(UPDATE_NOTE)+'</div>'+
    '<div class="btns"><button class="main" id="nwOk">知道了</button></div>', function(){
    $('nwOk').onclick=closeSheet;
  });
}

/* 想改点什么：写下建议，复制发给我 */
function openWish(){
  openSheet('<h3>想改点什么</h3>'+
    '<textarea id="wishTa" placeholder="想加什么功能？哪里不好用？写下来"></textarea>'+
    '<div class="btns"><button class="main" id="wishCopy">复制建议</button><button id="wishClose">关掉</button></div>', function(){
    $('wishCopy').onclick=function(){
      var v=$('wishTa').value.trim();
      if(!v){ toast('先写点想法'); return; }
      copyText('【顺手·建议】'+v, '复制好了，发给我就行');
    };
    $('wishClose').onclick=closeSheet;
  });
}

/* 备份：二级区 */
function openBackup(){
  openSheet('<h3>备份</h3>'+
    '<button class="row" id="bkExp">导出（复制文本）<span class="cnt">›</span></button>'+
    '<button class="row" id="bkImp">导入（粘贴文本）<span class="cnt">›</span></button>', function(){
    $('bkExp').onclick=openExport;
    $('bkImp').onclick=openImport;
  });
}

/* 使用说明（简短） */
function openGuide(){
  openSheet('<h3>使用说明</h3><div class="tip">'+
    '<b>1.</b> 想到什么，写到最底下的框里，点「记下」<br>'+
    '<b>2.</b> 每次打开，上面会浮一件事；做完了点左边的圈<br>'+
    '<b>3.</b> 不想浮：点卡片下的「换一件 / 先不浮 / 不做了」<br>'+
    '<b>4.</b> 点「全部」翻所有；点「···」换颜色、加分类、导出备份<br>'+
    '<b>5.</b> 内容只存在这台手机，换手机前记得在「···」里导出'+
    '</div><div class="btns"><button class="main" id="gdOk">知道了</button></div>', function(){
    $('gdOk').onclick=closeSheet;
  });
}

function openExport(){
  var data=JSON.stringify({app:'shunshou',v:1,at:new Date().toISOString(),hello:state.hello,cats:state.cats,hidden:state.hidden,items:state.items});
  openSheet('<h3>导出</h3><textarea id="expTa" readonly>'+esc(data)+'</textarea>'+
    '<div class="btns"><button class="main" id="expCopy">一键复制</button><button id="expClose">好了</button></div>'+
    '<div class="sec">复制后贴到微信收藏 / 备忘录，就算备份好了</div>', function(){
    $('expCopy').onclick=function(){ copyText(data,'已复制，去贴到安全的地方'); };
    $('expClose').onclick=closeSheet;
  });
}
function openImport(){
  openSheet('<h3>导入</h3><textarea id="impTa" placeholder="把之前导出的那段文字粘到这儿"></textarea>'+
    '<div class="btns"><button class="main" id="impGo">导入</button><button id="impFile">选个 .json 文件</button></div>'+
    '<div class="sec">导入会覆盖现在的内容，先导出备份一下更稳</div>', function(){
    $('impGo').onclick=function(){ doImport($('impTa').value); };
    $('impFile').onclick=function(){ $('fileInput').click(); };
  });
}
$('fileInput').onchange=function(){
  var f=this.files&&this.files[0]; if(!f) return;
  var r=new FileReader(); r.onload=function(){ doImport(String(r.result)); };
  r.readAsText(f); this.value='';
};
function doImport(txt){
  if(!txt||!txt.trim()){ toast('还没贴东西进来'); return; }
  try{
    var d=JSON.parse(txt);
    var arr=(d&&d.items)?d.items:d;
    if(!isArr(arr)) throw 0;
    var cats=(d&&isArr(d.cats))?d.cats.filter(function(c){ return c&&c.k&&c.n; }):[];
    var known={}; BUILTIN.concat(cats).forEach(function(c){ known[c.k]=1; });
    var clean=arr.filter(function(x){ return x&&x.text; }).map(function(x){
      var ck=known[x.cat]?x.cat:classify(String(x.text));
      return { id:x.id||uid(), text:String(x.text), cat:ck,
               scenes:isArr(x.scenes)?x.scenes:null,
               due:x.due||null, done:!!x.done, doneAt:x.doneAt||0,
               quiet:!!x.quiet, dropped:!!x.dropped, created:x.created||Date.now() };
    });
    if(!confirm('导入 '+clean.length+' 条，会覆盖现在的内容，确定？')) return;
    state.items=clean; state.cats=cats;
    state.hidden=(d&&isArr(d.hidden))?d.hidden.filter(function(k){ return k!=='todo'; }):[];
    state.hello=(d&&typeof d.hello==='string')?d.hello:'';
    save(); render(); closeSheet(); toast('导入好了');
  }catch(e){ toast('这段文字读不出来'); }
}

function openHomeTip(){
  openSheet('<h3>加到手机主屏</h3><div class="tip">'+
    '<b>1.</b> 先点下面的「复制本页地址」<br>'+
    '<b>2.</b> 打开你手机自带的浏览器（小米 / 华为 / Safari 都行）<br>'+
    '<b>3.</b> 把地址粘到 ——'+
    '<span class="big">最上面那条「网址栏」</span>'+
    '<span class="no">不是中间那个搜索框。贴进搜索框只会变成搜索结果，页面打不开。</span><br>'+
    '<b>4.</b> 打开后点 <b>底部或右上角的菜单（⋮ 或 ···）</b> → <b>添加到主屏 / 桌面</b><br><br>'+
    '<b class="no">别在微信里直接打开</b>：微信是简化窗口，那儿的「添加到桌面」多半是灰的，点不动。'+
    '</div><div class="btns"><button class="main" id="tipCopy">复制本页地址</button><button id="tipClose">知道了</button></div>', function(){
    $('tipCopy').onclick=function(){ copyText(location.href,'地址已复制'); };
    $('tipClose').onclick=closeSheet;
  });
}

/* ---------------- events ---------------- */
$('form').onsubmit=function(e){
  e.preventDefault();
  var el=$('input'), t=el.value.trim();
  if(!t) return;
  state.items.unshift({ id:uid(), text:t, cat:classify(t), scenes:null, due:extractDate(t), done:false, created:Date.now() });
  el.value=''; save();
  state.view=null; sessionSkip=[];
  render();
};
$('btnFilter').onclick=function(){ state.view = state.view ? null : 'all'; render(); };
$('btnMore').onclick=openMore;
document.addEventListener('visibilitychange', function(){ if(!document.hidden) render(); });

load(); checkNewDay(); render(); hitView();
})();