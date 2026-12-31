// Client-side export. The layout contains only blank v14 masters, shapes and table styles.
// No remote report service, persistent storage, external assets or user-supplied markup.
const buildings = ['會館','雅舍','研究園','智尊'];
const order = ['衛浴設備','門窗與五金','照明設備','建物與裝修','電力設備','空調與通風','家具與配備','給排水與熱水','弱電與門禁','消防設備','電梯與升降','專用設備','一般支援／庶務','待分類'];
const clean = v => String(v ?? '').replace(/[\x00-\x1f\x7f\ufffe\uffff]/g,' ').replace(/ +/g,' ').trim();
const pad = n => String(n).padStart(2,'0');
const rate = (n,d) => (100*n/d).toFixed(1)+'%';
const taipei = d => new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(d);
function dateOf(raw){
  const s=clean(raw);
  if(/^\d{4}-\d\d-\d\dT.*(Z|[+-]\d\d:?\d\d)$/.test(s)&&Number.isFinite(Date.parse(s)))return taipei(new Date(s)).slice(0,10);
  const m=s.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if(!m)return '';
  const k=m[1]+'-'+pad(m[2])+'-'+pad(m[3]);
  return new Date(Date.UTC(+m[1],m[2]-1,+m[3])).toISOString().slice(0,10)===k?k:'';
}
const md=s=>s.slice(5,10).replace('-','/');
const shift=(s,n)=>new Date(Date.parse(s)+n*86400000).toISOString().slice(0,10);
function period(rows,options){
  const stamp=taipei(options.now||new Date()),today=stamp.slice(0,10);
  let from=today.slice(0,7)+'-01',to=today;
  if(options.range==='all')from=rows.reduce((a,x)=>x.date<a?x.date:a,today);
  if(options.range==='3month')from=shift(today,-89);
  if(options.range==='custom'){
    from=dateOf(options.from);to=dateOf(options.to);
    if(!from||!to||from>to)throw Error('請確認起訖日期，開始日不可晚於結束日。');
    if(to>today)to=today;
    if(from>to)throw Error('開始日期晚於今天。');
  }
  const month=from.endsWith('-01')&&from.slice(0,7)===to.slice(0,7)&&(shift(to,1).endsWith('-01')||options.range==='month');
  const label=month?from.slice(0,4)+' 年 '+Number(from.slice(5,7))+' 月':'區間報告';
  const start=new Date(from),prevEnd=shift(from,-1);
  const prevStart=month?prevEnd.slice(0,7)+'-01':shift(prevEnd,-Math.round((Date.parse(to)-start)/86400000));
  const until=month&&!shift(to,1).endsWith('-01')?prevStart.slice(0,8)+pad(Math.min(+to.slice(8),+prevEnd.slice(8))):prevEnd;
  const prevLabel=month?Number(prevStart.slice(5,7))+' 月'+(until===prevEnd?'':'同期'):'前期';
  const showPrev=options.range!=='all'&&rows.some(x=>x.date<=until);
  const dates=from.replaceAll('-','/')+'–'+(from.slice(0,4)===to.slice(0,4)?md(to):to.replaceAll('-','/'));
  return {from,to,prevStart,until,prevLabel,showPrev,month,label,stamp,dates,short:month?'本月':'本期',title:month?Number(from.slice(5,7))+' 月重點':'本期重點'};
}
// Match the repaired object before nearby landmarks or incidental words in the ticket.
const rules=[
 ['電力設備',/UPS|不斷電/i,'不斷電系統'],['電力設備',/瓦斯遮斷.*電源/,'瓦斯遮斷閥電源'],
 ['消防設備',/火警.*迴路/,'火警迴路'],['消防設備',/偵煙|火警|消防|滅火器/,'消防器材'],
 ['專用設備',/烤箱.*灑水/,'烤箱灑水器'],['空調與通風',/除濕.*漏/,'除濕機漏水'],['空調與通風',/除濕面板/,'除濕面板'],
 ['空調與通風',/冰水閥/,'冰水閥'],['空調與通風',/抽風機架/,'抽風機架'],['空調與通風',/冷氣不冷/,'冷氣不冷'],
 ['家具與配備',/置物架/,'置物架'],['家具與配備',/置物櫃/,'置物櫃'],['家具與配備',/木桌/,'木桌'],['家具與配備',/桌子?腳/,'桌腳'],
 ['家具與配備',/窗簾拉繩/,'窗簾拉繩'],['弱電與門禁',/房卡槽|插房卡/,'房卡取電'],
 ['弱電與門禁',/螢幕.*閃/,'螢幕閃爍'],['弱電與門禁',/無顯示畫面|螢幕.*無畫面/,'螢幕無畫面'],
 ['弱電與門禁',/電視.*雜訊/,'電視雜訊'],['弱電與門禁',/機台.*(聲|音)/,'機台異音'],
 ['建物與裝修',/貨梯.*地[板坪面]/,'貨梯口地坪'],['建物與裝修',/水泥塊|水泥剝落/,'水泥剝落'],
 ['建物與裝修',/浴室牆/,'浴室牆面'],['建物與裝修',/壁紙/,'壁紙'],['建物與裝修',/邊條/,'邊條'],
 ['建物與裝修',/天花板.*補/,'天花板修補'],
 ['給排水與熱水',/管線.*[滴漏]/,'管線滴水'],['給排水與熱水',/水管.*漏/,'水管漏水'],
 ['建物與裝修',/天花板.*[漏滲]/,'天花板滲漏'],
 ['衛浴設備',/蓮蓬頭|淋浴頭|淋浴管/,'淋浴'],['衛浴設備',/便斗/,'小便斗'],
 ['衛浴設備',/洗[臉手面](盆|槽|台|檯)|水龍頭|面盆/,'面盆及龍頭'],
 ['衛浴設備',/馬桶.*裂/,'馬桶裂痕'],['衛浴設備',/馬桶(蓋|坐墊|座墊).*搖|馬桶(蓋|坐墊|座墊).*鬆/,'馬桶蓋及坐墊'],
 ['衛浴設備',/馬桶.*(手把|堵塞|阻塞|沖水)/,'沖水異常'],['衛浴設備',/馬桶/,'馬桶'],
 ['給排水與熱水',/下水孔|排水孔|排水緩慢/,'排水不順'],
 ['門窗與五金',/紗窗/,'紗窗'],['門窗與五金',/窗框.*漏/,'窗框漏水'],['門窗與五金',/窗.*把/,'窗把手'],
 ['門窗與五金',/窗.*關/,'窗戶關閉'],['門窗與五金',/門鎖|喇叭鎖|電子鎖|鎖芯/,'門鎖'],
 ['電力設備',/插座.*蓋/,'插座蓋板'],['電力設備',/熱鍋.*跳電/,'熱鍋跳電'],['電力設備',/跳電/,'跳電'],['電力設備',/斷電/,'斷電'],
 ['照明設備',/燈具.*節能|燈按鍵|燈光控制/,'照明控制'],['照明設備',/浴室燈/,'浴室燈'],['照明設備',/日光燈/,'日光燈'],
 ['照明設備',/燈|照明/,'一般燈具'],['門窗與五金',/拉門|玻璃門|房門|房間門|木門|門弓器|關門/,'門扇及拉門']
];
function classify(c){
  const d=clean(c.description),l=clean(c.location);
  let [cat,,sub]=rules.find(([,r])=>r.test(d))||[];
  if(!cat){
    let base=Work320.base(c);
    if(base.category==='待分類')base=Work320.recommend(c,clean(c.repairNote));
    cat=order.includes(base.category)?base.category:'待分類';
    sub=cat==='待分類'?'待確認':cat.replace(/設備$/,'');
  }
  if(cat==='照明設備'&&['一般燈具','照明'].includes(sub)){
    sub=/安全梯/.test(l)?'安全梯燈':/舊碼頭/.test(l)?'舊碼頭照明':/停車|充電樁/.test(l)?'停車場燈':/梯廳/.test(l)?'梯廳燈':'一般燈具';
  }
  if(cat==='門窗與五金'&&/捲門/.test(l))sub='捲門';
  if(cat==='家具與配備'&&/窗簾/.test(l)&&/軸承/.test(d))sub='窗簾軸承';
  if(cat==='電梯與升降'&&/客.*梯/.test(l)&&/停在|無法使用/.test(d))sub='客梯停機';
  if(sub==='斷電'&&/茶水間/.test(l))sub='茶水間斷電';
  if(sub==='火警迴路'&&/斷線/.test(d))sub+='斷線';
  if(sub==='機台異音'&&/中控室/.test(l))sub='中控室機台異音';
  if(sub==='面盆及龍頭'&&/洗臉盆/.test(d))sub='面盆';
  if(sub==='沖水異常'&&/沖水/.test(d))sub='馬桶沖水裝置';
  if(sub==='水管漏水'&&/停車/.test(l+d))sub='停車場水管漏水';
  if(sub==='天花板滲漏'&&/天花板漏水/.test(d))sub='天花板漏水';
  if(sub==='水泥剝落'&&/停車/.test(l+d))sub='停車場水泥剝落';
  return {cat,sub};
}
function ranked(items,key){
  const map=new Map();
  for(const x of items){
    const k=key(x); if(!map.has(k))map.set(k,[]);
    map.get(k).push(x);
  }
  return Array.from(map,([name,rows])=>({name,rows,n:rows.length,open:rows.filter(x=>x.pending).length})).sort((a,b)=>b.n-a.n);
}
const units=s=>Array.from(clean(s)).reduce((a,ch)=>a+(/[ -~]/.test(ch)?.56:1),0);
function clip(s,max){
  s=clean(s);if(units(s)<=max)return s;
  let v='',n=0;for(const ch of s){n+=/[ -~]/.test(ch)?.56:1;if(n>max-1)break;v+=ch;}return v+'…';
}
function insights(b,p){
  if(!b.n)return ['所選期間無新報修案件','','','','','','',''];
  const major=b.groups[0];
  const blocks=ranked(b.rows,x=>x.area),block=blocks[0],delta=block.n-b.prev.filter(x=>x.area===block.name).length;
  const subs=ranked(b.rows,x=>x.sub),peak=ranked(block.rows,x=>x.date).slice(0,2).sort((a,b)=>a.name.localeCompare(b.name));
  const open=b.rows.filter(x=>x.pending),focus=open[0]||b.rows.at(-1);
  const fmt=x=>x.open?(x.open===x.n?'全數待處理':'已結案 '+(x.n-x.open)+' 件，待處理 '+x.open+' 件'):'全數結案';
  const action=x=>md(x.date)+' '+clip(x.location,14)+'，'+clip(x.note||x.desc,22);
  const highlight=x=>{
    if(x.n===1)return [x.name+'：'+(x.open?'待處理':'已結案'),action(x.rows[0])];
    const places=ranked(x.rows,y=>y.location);
    const concentrated=ranked(x.rows,y=>y.area)[0];
    const info=b.name==='雅舍'&&concentrated.n===x.n?'集中在'+concentrated.name:
      '共涉及 '+places.length+' 個位置紀錄';
    const dates=ranked(x.rows,y=>y.date),closes=ranked(x.rows,y=>y.closed);
    if(dates.length===1&&closes.length===1&&closes[0].name&&!x.open)return [x.name+' '+x.n+' 件',md(dates[0].name)+' 集中報修，'+md(closes[0].name)+' 全數結案。'];
    return [x.name+' '+x.n+' 件',info+'，'+fmt(x)+'。'];
  };
  const dorm=b.name==='雅舍'&&block.name!=='雅舍';
  let lead=dorm?block.name+'報修 '+block.n+' 件'+(p.showPrev?'，較 '+p.prevLabel+(delta?(delta>0?'增加':'減少')+' '+Math.abs(delta)+' 件':'持平'):''):
    major.name+' '+major.n+' 件，占'+p.short+'報修 '+rate(major.n,b.n);
  if(!dorm&&b.groups.length>=3&&b.groups[2].n>1&&major.n<.5*b.n){
    const top=b.groups.slice(0,3),n=top.reduce((a,x)=>a+x.n,0);
    lead=top.map(g=>g.name.split('與')[0].replace(/設備$/,'')).join('、')+'共 '+n+' 件，占 '+rate(n,b.n);
  }
  const points=[];
  if(dorm&&peak.length===2&&peak[0].n+peak[1].n>=block.n*.4){
    const total=peak.reduce((a,x)=>a+x.n,0),pending=peak.reduce((a,x)=>a+x.open,0);
    points.push([block.name+'兩天報修 '+total+' 件',peak.map(x=>md(x.name)+' 報修 '+x.n+' 件').join('、')+'，'+fmt({n:total,open:pending})+'。']);
  }
  const safety=subs.filter(x=>x.rows.some(r=>['消防設備','電梯與升降'].includes(r.cat)));
  const first=subs.filter(x=>x.rows[0].cat===major.name);
  const sorted=[...new Set([...safety,...first.slice(0,1),...subs])];
  if(b.n<=12&&open.length){
    if(open.length>1)lead=open.slice(0,2).map(x=>x.sub).filter((x,i,a)=>a.indexOf(x)===i).join('、')+'待處理';
    else if(safety.length)lead=safety[0].name+(safety[0].open?'待處理':'已結案')+'，'+focus.sub+'待處理';
    for(const x of [...new Set([...safety,...open.map(r=>subs.find(s=>s.name===r.sub)),...sorted])].slice(0,3)){
      const pending=x.rows.find(r=>r.pending);
      points.push(pending?[x.name+'：待處理',action(pending)]:highlight(x));
    }
  }else{
    const roomForOpen=open.length&&!dorm?1:0;
    for(const x of sorted){
      if(points.length>=3-roomForOpen)break;
      if(roomForOpen&&x.rows.includes(focus)&&subs.length>2&&x.n===1)continue;
      points.push(highlight(x));
    }
    if(roomForOpen)points.push(['待處理：'+focus.sub,action(focus)]);
  }
  if(points.length<3)points.push(['結案進度',b.n+' 件中已結案 '+(b.n-open.length)+' 件，結案率 '+rate(b.n-open.length,b.n)+'。']);
  while(points.length<3)points.push(['','']);
  let pending=ranked(open,x=>x.cat).map(x=>x.name+' '+x.n+' 件').join('、');
  if(open.length&&open.length<=3)pending=open.map(x=>clip(x.location,11)+' '+clip(x.sub,7)).join('、');
  if(dorm&&open.length)pending=ranked(open,x=>x.area).map(x=>x.name+' '+x.n+' 件').join('、')+'。'+pending;
  return [lead,...points.flat(),pending||'本期新案均已結案。'];
}
function plan(data,opts){
  const all=[];
  for(const c of data){
    if(c.flagReason)continue;
    const date=dateOf(c.datetime),area=clean(c.correctedArea||c.area)||'未指定';
    if(!date)throw Error('有工單缺少有效報修日期，請先確認資料。');
    const b=area.startsWith('雅舍')?'雅舍':buildings.includes(area)?area:'其他場域';
    all.push({c,date,area,b});
  }
  const p=period(all,opts),rows=all.filter(x=>x.date>=p.from&&x.date<=p.to).map(({c,...x})=>({
    ...x,...classify(c),transferred:Work320.isTransferred(c),id:clean(c.caseId||c.rowIndex),location:clean(c.location||c.normalizedLocation)||'未填位置',
    desc:clean(c.description),note:clean(c.repairNote),pending:c.status!=='已結案',closed:dateOf(c.closeDatetime)
  })).sort((x,y)=>x.date.localeCompare(y.date)||x.id.localeCompare(y.id));
  if(!rows.length)throw Error('所選期間沒有符合條件的修繕案件。');
  const names=buildings.slice();if(rows.some(x=>x.b==='其他場域'))names.push('其他場域');
  const books=names.map((name,i)=>{
    const list=rows.filter(x=>x.b===name),groups=ranked(list,x=>x.cat).sort((a,b)=>b.n-a.n||order.indexOf(a.name)-order.indexOf(b.name));
    for(const g of groups)g.parts=ranked(g.rows,x=>x.sub);
    const prev=all.filter(x=>x.b===name&&x.date>=p.prevStart&&x.date<=p.until);
    return {name,number:i+1,rows:list,n:list.length,groups,prev,open:list.filter(x=>x.pending).length,pages:[]};
  });
  let count=books.length;
  for(const b of books){
    let page;
    for(const g of b.groups){
      let offset=0;
      while(offset<g.n){
        if(!page||page.free<2){page={number:++count,blocks:[],free:14,n:0};b.pages.push(page);}
        if(!offset)g.jump=page.number;
        const cases=g.rows.slice(offset,offset+page.free-1);
        page.blocks.push({name:g.name+(offset?'（續）':''),cases});
        offset+=cases.length;page.free-=cases.length+1;page.n+=cases.length;
      }
    }
    b.points=insights(b,p);
  }
  return {books,p,count,rows};
}

// Reuse native PowerPoint shapes, text runs, notes, and table rows.
const R='http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const tags=(node,k)=>Array.from(node.getElementsByTagNameNS('*',k));
const one=(node,k)=>node.getElementsByTagNameNS('*',k)[0];
const clone=node=>node.cloneNode(true);
const xml=node=>new XMLSerializer().serializeToString(node);
function parse(s){
  const doc=new DOMParser().parseFromString(s,'application/xml');
  if(one(doc,'parsererror'))throw Error('版型讀取失敗，請重新整理。');
  return doc.documentElement;
}
function set(node,s){
  tags(node,'t').forEach((t,i)=>{t.textContent=i?'':clean(s);});
}
function scale(node,size){
  node.querySelectorAll('[sz]').forEach(t=>t.setAttribute('sz',Math.round(2*size)*50));
}
function rect(el,x,y,w,h){
  const r=one(el,'xfrm');
  for(const [tag,k,v] of [['off','x',x],['off','y',y],['ext','cx',w],['ext','cy',h]])one(r,tag).setAttribute(k,Math.round(v*9525));
}
function node(parent,name,attrs){
  const t=parent.ownerDocument.createElementNS(parent.namespaceURI,name);
  for(const [k,v] of Object.entries(attrs))t.setAttribute(k,v);
  parent.append(t);return t;
}
function rel(root,id,type,target){node(root,'rel:Relationship',{Id:id,Type:R+'/'+type,Target:target});}
const relations=()=>parse('<rel:Relationships xmlns:rel="http://schemas.openxmlformats.org/package/2006/relationships"/>');
function splitBars(g){
  // Preserve proportional widths. Combine only tails too small for a readable label.
  const parts=g.parts.slice(0,5).map(({name,n})=>({name,n}));
  if(g.parts.length>5)parts[4]={name:'其他',n:g.parts.slice(4).reduce((a,t)=>a+t.n,0)};
  while(parts.length>1){
    if(parts.slice(0,-1).some(t=>1165*t.n/g.n<units(t.name+' '+t.n)*13+8)){
      const a=parts.pop(),b=parts.pop();parts.push({name:'其他',n:a.n+b.n});continue;
    }
    const last=parts.at(-1);
    if(1165*last.n/g.n>=Math.max(57,units(last.name+' '+last.n)*14+8))break;
    const a=parts.pop(),b=parts.pop();parts.push({name:'其他',n:a.n+b.n});
  }
  return parts.length===1&&g.parts.length>1?[{name:g.name+'（共 '+g.parts.length+' 項）',n:g.n}]:parts;
}
function overview(root,b,p,total,rels,notes){
  const tr=one(root,'spTree'),s=Array.from(tr.children).slice(2);
  const delta=b.n-b.prev.length,comp=p.showPrev?'　'+p.prevLabel+' '+b.prev.length+' 件，'+(delta?(delta>0?'增加':'減少')+' '+Math.abs(delta)+' 件':'持平'):'';
  const first=b.pages[0]?.number,last=b.pages.at(-1)?.number;
  const areaNote=b.name==='雅舍'?'　雅舍一至三棟合併':'';
  const title=p.dates+'　資料截至 '+md(p.stamp)+' '+p.stamp.slice(-5)+areaNote+comp;
  const v={1:'渴望園區修繕分析　'+p.label,2:pad(b.number)+' / '+total,3:b.name,4:b.points[0],5:title,6:b.n,7:'件',8:p.short+'報修案件',
    11:p.short+'新案待處理 '+b.open+' 件',12:p.short+'新報修細項分布',13:p.title,23:clip(b.points[7],60),
    24:first?'案件附件　'+pad(first)+(last===first?'':'–'+pad(last))+' 頁':'',
    25:first?'各類細項按件數分段（每列 100%），點選整列可查看明細':'',26:first?'件數／場域占比':'',
    35:'已結案 '+(b.n-b.open)+' 件',36:'待處理 '+b.open+' 件'};
  for(let i=0;i<3;i++){v[15+i*3]=clip(b.points[1+i*2],19);v[16+i*3]=clip(b.points[2+i*2],46);}
  for(const [i,value] of Object.entries(v))set(s[i],value);
  scale(s[4],Math.min(25,590/units(v[4])));scale(s[5],Math.min(15,800/units(title)));
  if(b.n>99)scale(s[6],b.n>999?30:39);
  if(first)rel(rels,'rIdAppendixNav','slide','slide'+first+'.xml');else s[24].remove();
  s.slice(27,35).forEach(x=>x.remove());
  let id=1000;
  function add(i,name,value,x,y,w,h,pt){
    const el=clone(s[i]),nv=one(el,'cNvPr');nv.setAttribute('id',++id);nv.setAttribute('name',name);
    rect(el,x,y,w,h);if(value!=null)set(el,value);if(pt)scale(el,pt);
    tr.append(el);return el;
  }
  for(let i=0;i<3;i++)if(!v[15+i*3])s[14+i*3].remove();
  if(!b.n){
    [11,12,13,23].forEach(i=>s[i].remove());
    const empty=add(27,'無資料','本期無案件明細',60,400,1480,90,22);
    one(empty,'pPr')?.setAttribute('algn','ctr');
  }
  const step=328/Math.max(1,b.groups.length),h=step-4;
  b.groups.forEach((g,i)=>{
    const y=314+i*step,sm=g.n+' 件／'+rate(g.n,b.n),compact=h<34&&g.open;
    add(27,'分類 '+g.name,g.name,compact?23:42,y,compact?140:160,h,Math.min(h*.53,compact?13:15));
    add(32,'大類合計 '+g.name,sm,207,g.open&&!compact?y+h/2-19:y,160,g.open&&!compact?22:h,Math.min(13.5,h*.53,111/units(sm)));
    if(g.open)add(33,'狀態 '+g.name,'待'+g.open,compact?163:215,compact?y:y+h/2+2,compact?44:145,compact?h:17,10);
    let left=375;
    splitBars(g).forEach(({name,n},j)=>{
      const w=1165*n/g.n,label=name+' '+n,pt=Math.min(18.5,h*.53,(w-9)*.72/units(label));
      const el=add(28+Math.min(j,3),g.name+'｜'+name,label,left,y,w-2,h,pt);
      if(j===4)one(one(el,'spPr'),'srgbClr').setAttribute('val','2E7482');
      left+=w;
    });
    // An invisible whole-row link deliberately covers its own labels and bar, never adjacent rows.
    const jump='rIdCategoryJump'+(i+1),link=add(34,'案件連結｜'+b.name+'｜'+g.name,null,23,y-1,1518,h+2);
    const hl=one(link,'hlinkClick');
    hl.setAttributeNS(R,'r:id',jump);hl.setAttribute('tooltip','查看'+b.name+g.name+'明細（第 '+g.jump+' 頁）');
    rel(rels,jump,'slide','slide'+g.jump+'.xml');
    notes.push(g.name+' '+g.n+' 件，待處理 '+g.open+' 件。'+g.parts.map(x=>x.name+' '+x.n+' 件').join('、'));
  });
}
function detail(root,b,p,page,index,total,rels,notes){
  const s=Array.from(one(root,'spTree').children).slice(2);
  const values=['渴望園區修繕分析　案件附件',b.name,p.short+'報修案件明細　'+(index+1)+' / '+b.pages.length,
    p.dates+'　資料截至 '+md(p.stamp)+' '+p.stamp.slice(-5)+(b.name==='雅舍'?'　雅舍一至三棟合併':''),
    '本頁 '+page.n+' 件／本區 '+b.n+' 件',null,'返回'+b.name+'概況',pad(page.number)+' / '+total];
  values.forEach((v,i)=>{if(v!=null)set(s[i],v);});
  for(const k of ['rIdBuildingTitleReturn','rIdAppendixNav'])rel(rels,k,'slide','slide'+b.number+'.xml');
  const tb=one(s[5],'tbl'),[head,group,item]=tags(tb,'tr');group.remove();item.remove();
  tags(head,'tc').forEach((cell,i)=>set(cell,['日期／末碼','位置','報修內容','狀態／處理紀錄'][i]));
  for(const block of page.blocks){
    const cat=clone(group);set(cat,block.name);tb.append(cat);
    for(const x of block.cases){
      const row=clone(item),result=x.pending?'待處理':(x.closed?md(x.closed)+' ':'')+'結案'+(x.transferred?'（轉總務）':'');
      const loc=(b.name==='其他場域'?x.area+' ':'')+x.location;
      const v=[md(x.date)+'-'+x.id.slice(-3),loc,x.desc,result+(x.note?'，'+x.note:'')];
      tags(row,'tc').forEach((cell,i)=>{
        const width=[129,192,560,474][i],value=clip(v[i],width/16.5);
        set(cell,value);scale(cell,Math.min(15,width*.72/Math.max(1,units(value))));
        if(i===3&&x.pending)tags(one(cell,'txBody'),'srgbClr').forEach(t=>t.setAttribute('val','F0B16A'));
      });
      tb.append(row);notes.push([x.id,x.date,x.area,x.location,x.cat,x.sub,x.desc,result,x.note].join('　'));
    }
  }
  rect(s[5],60,220,1480,36+32*page.blocks.length+40*page.n);
}
async function render(layout,model){
  const {p,books,count}=model,files={...layout.base},pr='ppt/presentation.xml',rp='ppt/_rels/presentation.xml.rels',ct='[Content_Types].xml',ap='docProps/app.xml';
  const presentation=parse(files[pr]),list=one(presentation,'sldIdLst'),rels=parse(files[rp]),types=parse(files[ct]),app=parse(files[ap]);
  for(const k of ['Slides','Notes'])one(app,k).textContent=count;
  const frames={overview:parse(layout.overview),detail:parse(layout.detail),notes:parse(layout.notes)};
  async function draw(b,page,index){
    const no=page?page.number:b.number,id='slide'+no,root=clone(page?frames.detail:frames.overview),links=relations();
    const notes=['依報修日統計，排除系統已標記的案件。轉總務工單列入報修量。狀態以匯出時為準。',p.dates+'　匯出時間 '+p.stamp];
    if(page)detail(root,b,p,page,index,count,links,notes);else overview(root,b,p,count,links,notes);
    rel(links,'layout','slideLayout','../slideLayouts/slideLayout6.xml');
    rel(links,'notes','notesSlide','../notesSlides/notesSlide'+no+'.xml');
    const nr=relations(),note=clone(frames.notes),body=one(tags(note,'sp')[1],'txBody'),line=one(body,'p');
    line.remove();for(const value of notes){const t=clone(line);set(t,value);body.append(t);}
    rel(nr,'master','notesMaster','../notesMasters/notesMaster1.xml');rel(nr,'slide','slide','../slides/'+id+'.xml');
    for(const [name,doc,linksDoc] of [['slide',root,links],['notesSlide',note,nr]]){
      const path='ppt/'+name+'s/',file=name+no+'.xml';
      files[path+file]=xml(doc);files[path+'_rels/'+file+'.rels']=xml(linksDoc);
      node(types,'Override',{PartName:'/'+path+file,ContentType:'application/vnd.openxmlformats-officedocument.presentationml.'+name+'+xml'});
    }
    node(list,'p:sldId',{id:255+no}).setAttributeNS(R,'r:id',id);
    rel(rels,id,'slide','slides/'+id+'.xml');
    if(no%8===0)await new Promise(r=>setTimeout(r,0));
  }
  for(const b of books)await draw(b);
  for(const b of books)for(const [i,page]of b.pages.entries())await draw(b,page,i);
  files[pr]=xml(presentation);files[rp]=xml(rels);files[ct]=xml(types);files[ap]=xml(app);
  return zip(files);
}

// ZIP writer for UTF-8 XML parts. Older engines can store entries without compression.
async function zip(files){
  const table=Array.from({length:256},(_,n)=>{for(let j=0;j<8;j++)n=(n>>>1)^((n&1)?0xedb88320:0);return n;});
  const enc=new TextEncoder(),data=[],directory=[];
  let offset=0,dirSize=0;
  function header(...values){
    const bytes=new Uint8Array(values.reduce((n,v)=>n+(Array.isArray(v)?4:2),0)),dv=new DataView(bytes.buffer);
    let i=0;for(const v of values){if(Array.isArray(v)){dv.setUint32(i,v[0],true);i+=4;}else{dv.setUint16(i,v,true);i+=2;}}
    return bytes;
  }
  let deflate=true;
  for(const [key,str] of Object.entries(files)){
    const name=enc.encode(key),src=enc.encode(str);
    let crc=-1;for(const n of src)crc=(crc>>>8)^table[(crc^n)&255];
    let packed=src;
    if(deflate&&src.length>600){
      try{packed=new Uint8Array(await new Response(new Blob([src]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer());}
      catch{deflate=false;}
    }
    const common=[20,2048,packed===src?0:8,0,33,[~crc],[packed.length],[src.length],name.length,0];
    const local=header([0x04034b50],...common),entry=header([0x02014b50],20,...common,0,0,0,[0],[offset]);
    data.push(local,name,packed);directory.push(entry,name);dirSize+=entry.length+name.length;
    offset+=local.length+name.length+packed.length;
  }
  const n=directory.length/2;
  if(n>=65535||offset+dirSize>=4294967295)throw Error('檔案過大，請縮短報告區間。');
  return new Blob([...data,...directory,header([0x06054b50],0,0,n,n,[dirSize],[offset],0)],{type:'application/vnd.openxmlformats-officedocument.presentationml.presentation'});
}
export async function buildReport(data,options){
  const model=plan(data,options);
  const response=await fetch(new URL('./repair-v14-layout.json?v=14.1',import.meta.url));
  if(!response.ok)throw Error('版型載入失敗，請重新整理後再試。');
  const blob=await render(await response.json(),model),p=model.p;
  const name='渴望園區修繕報告_'+(p.month?p.label.replaceAll(' ',''):p.from+'_'+p.to)+'_v14.pptx';
  return {blob,name,total:model.rows.length,slides:model.count};
}
