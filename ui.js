// 화면과 연출. 규칙은 engine.js, 그림은 art.js, 입자는 fx.js
{
const app=$('#app'),fmt=n=>Math.round(n).toLocaleString('ko-KR'),pc=x=>(x>=0?'+':'')+Math.round(x*100)+'%';
const calm=FX.still,wait=ms=>new Promise(r=>setTimeout(r,calm?Math.min(ms,120):ms));
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let meta=Object.assign({bank:0,best:0,mute:false,cls:0,lv:0,top:0},load('tteok-meta',{})),run=load('tteok-run',null),sel=0,busy=false,ac=null,notice='',shown=1,shownP=false,logs=[],reveal=false,cur=0;const opened=new Set();
const keep=()=>{save('tteok-meta',meta);save('tteok-run',run)};
// 이전 버전에서 하던 판은 그때 자산 그대로 정산해 준다
if(run&&run.v===1){if(!run.paid&&run.phase!=='dead'){const v=Math.round((run.gold+run.mercs.reduce((a,m)=>a+m.own*m.p,0))*[1,1.5,2,3,4,5.5,7,10][run.floor]);meta.bank+=v;meta.best=Math.max(meta.best,v);notice=`업데이트 전에 하던 판은 ${fmt(v)}골드로 정산해 드렸어요.`}run=null;keep()}
else if(run&&run.v!==2)run=null;
if(run)E.fix(run);
const gl=t=>t.replace(/\([^)]+\)/g,m=>`<small class="gl">${m}</small>`);
const josa=(w,a,b)=>w+((w.charCodeAt(w.length-1)-44032)%28?a:b);
const SK=i=>E.CLASSES[run.cls].sk[i];

// 소리
function beep(f,d=.08,type='square',v=.05,at=0,to=0){if(meta.mute||!ac)return;const o=ac.createOscillator(),g=ac.createGain(),t=ac.currentTime+at;o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0001,t+d);o.connect(g).connect(ac.destination);o.start(t);o.stop(t+d)}
function thud(v=.25,d=.18){if(meta.mute||!ac)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),a=b.getChannelData(0);for(let i=0;i<n;i++)a[i]=(Math.random()*2-1)*(1-i/n)**3;const s=ac.createBufferSource(),g=ac.createGain(),f=ac.createBiquadFilter();s.buffer=b;f.type='lowpass';f.frequency.value=1400;g.gain.value=v;s.connect(f).connect(g).connect(ac.destination);s.start();beep(150,d,'sine',v*.7,0,45)}
const tune=(a,step=.07,type)=>a.forEach((f,i)=>beep(f,.14,type,.05,i*step));
function wake(){try{ac=ac||new AudioContext();if(ac.state==='suspended')ac.resume().catch(()=>{})}catch{}}

// 시작 화면
const statBars=(st,on)=>E.STAT.map((n,i)=>`<span class="st"><em>${n}</em><i><u style="width:${st[i]*10}%"></u></i><b>${st[i]}</b></span>`).join('');
function title(){
 const bars=[[150,60,1],[128,44,0],[176,50,1],[160,70,0],[214,78,1],[250,60,1],[236,46,0],[300,90,1]];
 if(meta.bank<E.CLASSES[meta.cls].cost)meta.cls=0;meta.lv=Math.min(meta.lv,meta.top);const c=meta.cls,K=E.CLASSES[c];
 app.innerHTML=`<section id="poster">${poster(c,bars)}<h1>떡상 용사</h1><p>공격력이 실시간으로 떡상하고 떡락하는 RPG</p></section>
 <div class="wrap">${notice?`<p class="news" style="margin-top:14px;min-height:0">${notice}</p>`:''}
 <div class="pickc" role="group" aria-label="직업 고르기">${E.CLASSES.map((k,i)=>`<button data-a="cls" data-i="${i}" aria-pressed="${i===c}" ${meta.bank<k.cost?'disabled':''}>${mini(i)}<span class="han">${k.n}</span><small>${meta.bank<k.cost?fmt(k.cost)+'골드':'체력 '+k.hp}</small></button>`).join('')}</div>
 <section class="sheet"><div><h2>${K.n}</h2><p class="kit">${K.sk.map((s,i)=>`<span>${s} <small>${E.EFF[i]}</small></span>`).join('')}</p><div class="stats">${statBars(K.st)}</div></div><div class="abil"><p><b>특성</b> ${K.p}</p><p><b>기술: ${K.a}</b> ${K.ad} (${K.cd}턴마다)</p><p class="dim">민첩은 회피, 마력은 흡수, 힘은 방어, 운은 폭락 위험을 줄여 줍니다.</p></div></section>
 <div class="row lv" role="group" aria-label="난이도">${E.LEVELS.map((l,i)=>`<button data-a="lv" data-i="${i}" aria-pressed="${i===meta.lv}" ${i>meta.top?'disabled':''}>${l.n}<small>${i>meta.top?E.LEVELS[i-1].n+' 클리어 시 열림':`적 ×${l.m}, 정산 ×${l.pay}`}</small></button>`).join('')}</div>
 <div class="row go"><button class="main" data-a="start">던전에 투자하기</button><button data-a="tut">튜토리얼</button><button data-a="help">규칙</button><p>${meta.bank?`누적 정산금 <b>${fmt(meta.bank)}골드</b>, 최고 기록 <b>${fmt(meta.best)}골드</b>`:'8층짜리 던전. 게임 속 돈은 모두 가상입니다.'}</p></div></div>`;
}
const topbar=()=>`<div class="top"><h2>${run.floor+1}층</h2><span><span class="lvn">${E.LEVELS[run.lv].n}</span> 배율 <b>×${+(E.MULT[run.floor]*E.LEVELS[run.lv].pay).toFixed(2)}</b></span><span><b id="gold">${fmt(run.gold)}</b>골드</span><span class="sp"></span><button data-a="help">규칙</button><button data-a="mute">${meta.mute?'소리 켜기':'소리 끄기'}</button></div>`;
const tierName=['안전 자산','고위험 고수익','극과극'];

// 소문 카드
const speakerPic=sp=>`<svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="12" fill="${sp.f}"/><path d="M6 44Q8 30 22 30T38 44Z" fill="#2a0713" opacity=".45"/><circle cx="22" cy="19" r="11" fill="#ffd9b0"/><path d="M11 18Q10 6 22 6T33 18Q28 12 22 12T11 18Z" fill="#3a1a20"/><circle cx="18" cy="20" r="1.8" fill="#2a0d16"/><circle cx="26" cy="20" r="1.8" fill="#2a0d16"/></svg>`;
function story(R,where){const sp=E.T.speakers[R.sp],kn=run.relics.includes('note');
 return `<div class="say2">${speakerPic(sp)}<div><p class="who"><b>${josa(sp.n,'이','가')} 말하길</b> <span>적중률 ${R.base}%${kn?`, 이번 이야기는 ${R.real}%`:''}</span></p><p>“${R.lead||''} ${gl((R.c?R.c+'. ':'')+R.e)}”</p>${R.ask?`<p class="ask">${E.T.speakers[R.ask.sp].n} (적중률 ${R.ask.base}%): “${R.ask.t}”</p>`:`<button class="askb" data-a="ask" data-w="${where}" ${run.gold<E.askCost(run)?'disabled':''}>다른 사람에게도 묻기 ${E.askCost(run)}골드</button>`}</div></div>`}
const short=R=>R.sum||(R.c||R.e.split('. ')[0]);
const verdict=(R,who,p)=>{const n=E.T.speakers[R.sp].n,mv=p===undefined?'':` ${who} 값 <b class="${p>=0?'vu':'vd'}">${Math.abs(Math.round(p*100))}% ${p>=0?'상승':'하락'}</b>.`;return R.ok?`<b>맞았다!</b> ${n}의 말대로 ${short(R)}.${mv}`:`<b>헛소문!</b> ${n}의 말과 달리 “${short(R)}”는 사실이 아니었다.${mv}`};

// 능력치 주식 투자: 시작 전 화면과 거래소에서 같이 쓴다
const abShop=()=>`<div class="abs">${[0,1,2].map(i=>{const n=run.ab[i],c=E.abCost(run,i),full=n>=E.MAXSH;return`<article><div class="row" style="justify-content:space-between;gap:4px 10px"><span class="han">${SK(i)}</span><b>${['때리는 힘','막는 힘','때리고 회복'][i]}</b></div><div class="pips" aria-label="${n}주 보유">${[1,2,3,4,5].map(k=>`<i class="${k<=n?'on':''}"></i>`).join('')}</div><p>지금 ${n}주, 위력 <b>${1+.5*(n-1)}배</b>${full?'':`. <br>1주 더 사면 <b class="u1">${1+.5*n}배</b>`}</p><div class="bt"><button class="buy" id="ab${i}" data-a="abbuy" data-i="${i}" ${full||run.gold<c?'disabled':''}>${full?'최대':`${c}골드에 사기`}</button><button class="sel" id="au${i}" data-a="abundo" data-i="${i}" ${run.now[i]?'':'disabled'}>무르기</button></div></article>`}).join('')}</div>`;
function prep(){const K=E.CLASSES[run.cls],e=E.ENEMIES[0];app.innerHTML=`<div class="wrap">${topbar()}<div class="pg"><div class="prep"><svg viewBox="-98 -196 200 208" aria-hidden="true">${hero(run.cls,.7+.22*run.ab[0])}</svg><div><h1>개장 전 투자</h1><p>가진 골드로 능력치 주식을 사 두세요. 산 주식은 <b>팔아서 공격해도 다시 돌아오고</b>, 이번 판이 끝날 때까지 남습니다.</p></div></div>${abShop()}
 <div class="row go"><button class="main" data-a="enter">1층으로 들어가기</button><p>남은 골드는 전투 중 물타기와 회복약에 쓸 수 있어요.</p></div></div></div>`}

// 전투
function battle(){
 cur=run.b.tg;
 const e=E.ENEMIES[run.floor],K=E.CLASSES[run.cls];
 app.innerHTML=`<div class="wrap inb">${topbar()}<div class="fight"><div><div class="scene">${scene(run.floor,run.b.foes,cur)}
 <div class="bar l"><div id="ht"></div><i><s id="hg"></s><u id="hb"></u></i><span id="bk"></span></div><div class="bar r"><div id="et"></div><i><s id="eg"></s><u id="eb"></u></i><span id="in"></span></div><div class="wv" id="wv"></div><div id="fx"></div></div>
 <div class="news" id="news" aria-live="polite"></div></div>
 <div><div class="tabs">${[0,1,2].map(i=>`<button data-a="tab" data-i="${i}" id="t${i}"></button>`).join('')}</div>
 <div class="desk" id="desk"><canvas id="cv" role="img" aria-label="선택한 종목의 캔들 차트"></canvas><div class="info" id="info"></div>
 <div class="acts"><button id="sell" data-a="act" data-k="sell"></button><button id="hold" data-a="act" data-k="hold"></button><button id="water" data-a="act" data-k="water"></button><button id="skill" data-a="act" data-k="skill" title="${K.ad}"></button></div></div>
 <p class="stl" id="stl"></p><p class="bag"><span id="bagm"></span> <b>${K.a}</b>: ${K.ad}.${run.mercs.some(m=>m.own)?' <b>용병</b>: '+run.mercs.map((m,i)=>m.own?`${E.MERCS[i].n} ${m.own}주`:'').filter(Boolean).join(', ')+'.':''}</p>${chips()}</div></div></div>`;
 $('.scene').querySelector('svg').setAttribute('data-c',K.id);ro.disconnect();ro.observe($('#cv'));paint();
 if(!meta.tut?.b&&run.floor===0&&run.b.turn===0)setTimeout(()=>Tut.go('b'),250);
 if(run.b.coin&&run.b.turn===0)setTimeout(()=>pop(run.b.coin>0?'동전 앞면! 2.2배':'동전 뒷면… 0.6배',50,'stamp'+(run.b.coin>0?'':' blue')),250);
}
const chips=()=>run.relics.length?`<p class="chips">${run.relics.map(k=>`<span class="t${E.AUGS[k][2]}"><b>${E.AUGS[k][0]}</b> ${E.AUGS[k][1]}</span>`).join('')}</p>`:'';
function dress(){const s=run.b.st[0],k=s.halt?.8:Math.max(.5,Math.min(2.3,s.p/100)),h=$('#hero');
 if(!h.firstChild){shown=k;shownP=!!s.halt}
 const from=shown;h.innerHTML=hero(run.cls,s.halt?k:from,!!s.halt);
 if(k!==shown&&!s.halt){const n=h.querySelector('.blade');n.getBoundingClientRect();n.style.transform=`scale(${k})`;setTimeout(()=>{if(run?.b&&$('#hero')&&shown===k&&!shownP&&!busy)$('#hero').innerHTML=hero(run.cls,k,false)},430)}
 shown=k;shownP=!!s.halt}
function foeHud(){const b=run.b,f=b.foes[cur],w=Math.max(0,f.hp/f.max*100)+'%';$('#et').textContent=`${E.foe(f).n} ${Math.max(0,f.hp)}/${f.max}`;$('#eb').style.width=$('#eg').style.width=w;
 const n=[0,2,1].indexOf(cur)+1;$('#wv').innerHTML=`<b>${n}/3</b><svg viewBox="0 0 40 40" aria-hidden="true"><path d="M6 4L10 4 30 25 26 29 6 9Z" fill="#eef4f8"/><path d="M34 4L30 4 10 25 14 29 34 9Z" fill="#c3ced8"/><path d="M21 31L32 20M19 31L8 20" stroke="#ffc63a" stroke-width="4" stroke-linecap="round"/><path d="M28 28L35 35M12 28L5 35" stroke="#a8693a" stroke-width="5" stroke-linecap="round"/></svg>`;$('#wv').setAttribute('aria-label',`몬스터 3마리 중 ${n}번째`)}
function hud(){const b=run.b,w=(a,b)=>Math.max(0,a/b*100)+'%';
 $('#ht').textContent=`${E.CLASSES[run.cls].n} ${Math.max(0,run.hp)}/${run.max}`;$('#hb').style.width=$('#hg').style.width=w(run.hp,run.max);
 foeHud();const n=E.soon(run),mk=E.mkt(run),tf=E.foe(b.foes[b.tg]);$('#stl').innerHTML=E.STAT.map((n,i)=>{const d=run.st[i]-E.CLASSES[run.cls].st[i];return`<span>${n} <b>${run.st[i]}</b>${d?` <em>+${d}</em>`:''}</span>`}).join('');$('#bagm').innerHTML=`<b>${tf.n}</b>: ${gl(tf.d)}. <b>${mk.market}</b>: ${gl(mk.d)}.`;
 $('#bk').textContent=`방어도 ${b.block}, 회피 ${E.dodge(run)}%`;const cf=b.foes[b.tg];$('#in').textContent=n?`다음 턴 공격 ${n}`:`${cf.cd}턴 뒤 공격 ${E.atk(run,cf)}`;$('#in').className=n?'warn':'';$('#gold').textContent=fmt(run.gold)}
function coach(){const b=run.b,q=b.st.map(s=>s.halt?{}:E.quote(run,s));if(run.floor||meta.bank>1500)return'';
 if(b.turn===0)return`보유를 눌러 ${SK(0)} 가격이 오르길 기다려 보세요.`;if(q[0].crit)return'떡상 구간! 지금 매도하면 크게 때립니다.';if(b.block<E.soon(run))return`적이 곧 때립니다. ${josa(SK(1),'을','를')} 팔면 막을 수 있어요.`;return''}
const wide=matchMedia('(min-width:960px)');
function news(){const b=run.b,e=E.mkt(run),r=b.rumor,sl=e.slam&&b.slam<=2?`<p class="alert">${b.slam===1?'다음 턴':'2턴 뒤'} ${e.slamAll?'드래곤 불길, 전 종목 25% 폭락!':`고래가 ${SK(b.slamAt)} 물량을 던집니다!`}</p>`:'',co=coach();
 const at=r&&(r.in===1?'다음 턴':r.in+'턴 뒤'),sub=logs.length?logs.join(' '):co||(r?`${E.T.speakers[r.sp].n}, 적중률 ${r.base}%`:'');
 $('#news').innerHTML=sl+(r||sub?`<details data-k="bn" ${wide.matches||opened.has('bn')?'open':''}><summary><span class="tag">${r?`<span class="n">${SK(r.s)}, ${at}</span> ${r.head||short(r)}`:'아직 들리는 소문이 없어요'}</span><span class="sub">${sub}</span></summary><div class="nb">${r?story(r,'b'):''}${logs.length?`<p class="log">${logs.join(' ')}</p>`:''}${co?`<p class="log">${co}</p>`:''}</div></details>`:'<p>아직 들리는 소문이 없어요.</p>')}
function paint(){
 const b=run.b,K=E.CLASSES[run.cls];hud();dress();news();
 b.st.forEach((s,i)=>{const t=$('#t'+i),l=s.h[s.h.length-1],ch=l.c/l.o-1,k=E.risk(run,s),q=s.halt?null:E.quote(run,s);t.setAttribute('aria-pressed',i===sel);t.classList.toggle('hotb',!!q?.crit);t.classList.toggle('dead',!!s.halt);
  t.innerHTML=s.halt?`<span class="han">${SK(i)}</span>상장폐지<br>${s.halt}턴 뒤 재상장`:`<span class="han">${SK(i)} <em class="${ch>=0?'u':'d'}">${s.p}</em></span><em class="${ch>=0?'u':'d'}">${pc(ch)}</em>${s.up>=2?` <b>${s.up}연상</b>`:''}<br>${q.crit?'<b>떡상 구간</b>':`위험 ${k}%`}${spark(s,ch>=0,i===sel)}`});
 const s=b.st[sel],q=s.halt?null:E.quote(run,s),k=E.risk(run,s);
 $('#info').innerHTML=s.halt?`<span>거래정지. ${s.halt}턴 뒤 새로 상장합니다.</span>`:`<span>폭락 위험 <b class="${k>=15?'u1':''}">${k}%</b>${E.greed(run)?` <em class="grd">욕심 +${E.greed(run)}%p</em>`:''}</span><span>${s.sh}주, 평균 매수가 ${Math.round(s.avg)}</span><span>${E.EFF[sel]} 종목</span>`;
 const what=q?sel===0?`${q.v} 피해`:sel===1?`방어도 +${q.v}`:`${q.dmg} 피해, ${q.heal} 회복`:'거래정지';
 const ls=q?E.lesson(run,sel,q):0;$('#sell').innerHTML=`<span class="han">${q?.crit?'떡상 매도':q?.loss?'손절 매도':'매도'}</span>${what}${ls?`<br>${E.STAT[E.statOf(run,sel)]} +${ls}`:''}`;$('#sell').className=q?.crit?'hot':'';
 $('#hold').innerHTML=`<span class="han">보유</span>${E.greedOf(run,(b.greed||0)+1)>E.greed(run)?`위험 +${E.greedOf(run,1)}%p`:E.greed(run)?'욕심 한계!':'안 팔고 대기'}`;$('#hold').classList.toggle('hotgreed',E.greed(run)>=E.greedOf(run,3));$('#water').innerHTML=`<span class="han">물타기</span>${s.sh>=E.MAXSH?'최대 보유':`1주 더 ${E.waterCost(run,s)}골드`}`;
 $('#skill').innerHTML=`<span class="han">${K.a}</span>${b.skill>0?b.skill+'턴 뒤':'턴 소모 없음'}`;$('#skill').classList.toggle('ready',E.can(run,'skill',sel));
 for(const a of['sell','hold','water','skill'])$('#'+a).disabled=!E.can(run,a,sel);
 $('#desk').classList.toggle('glow',!!q?.crit);chart(1);
}
function spark(s,up,on){const a=s.h.slice(-9).map(c=>c.c),lo=Math.min(...a),d=Math.max(...a)-lo||1;return `<svg viewBox="0 0 60 22" preserveAspectRatio="none" aria-hidden="true"><polyline points="${a.map((v,i)=>(i*60/(a.length-1)).toFixed(1)+','+(20-(v-lo)/d*18).toFixed(1)).join(' ')}" fill="none" stroke="${on?(up?'#e0242f':'#1d5bd0'):(up?'#ff9d92':'#a9ccff')}" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}
function chart(t,wob=0){
 const cv=$('#cv');if(!cv||!run?.b||run.phase==='relic'||run.phase==='prep')return;const W=cv.clientWidth,H=cv.clientHeight,d=devicePixelRatio||1;if(!W)return;
 if(cv.width!==Math.round(W*d)||cv.height!==Math.round(H*d)){cv.width=Math.round(W*d);cv.height=Math.round(H*d)}
 const g=cv.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,W,H);
 const s=run.b.st[sel],n=W<520?16:22,h=s.h.slice(-n),crit=s.avg*1.4,R=64,cw=(W-R)/n;
 const all=h.flatMap(c=>[c.hi,c.lo]);const hi=Math.max(crit*1.12,...all)*1.04,lo=Math.max(0,Math.min(s.avg*.75,...all)*.92),y=p=>H-10-(p-lo)/(hi-lo)*(H-20);
 g.fillStyle='#ffe488';g.fillRect(0,0,W-R,Math.max(0,y(crit)));
 g.font='700 13px "IBM Plex Sans KR",sans-serif';g.textBaseline='middle';g.fillStyle='#7a5200';g.fillText('떡상 구간 '+Math.round(crit)+' 이상',8,Math.min(14,y(crit)/2+2));
 g.strokeStyle='#2a0d1666';g.setLineDash([5,5]);g.beginPath();g.moveTo(0,y(s.avg));g.lineTo(W-R,y(s.avg));g.stroke();g.setLineDash([]);
 g.fillStyle='#6b3a40';if(Math.abs(y(s.avg)-y(s.p))>22)g.fillText('평균 '+Math.round(s.avg),W-R+4,y(s.avg));
 g.lineWidth=1;g.strokeStyle='#2a0d1614';g.beginPath();for(let k=1;k<5;k++){const Y=H*k/5;g.moveTo(0,Y);g.lineTo(W-R,Y)}for(let k=1;k<8;k++){const X=(W-R)*k/8;g.moveTo(X,0);g.lineTo(X,H)}g.stroke();
 let last=s.p;
 h.forEach((c,i)=>{const x=(i+.5)*cw+(n-h.length)*cw;let C=c.c,HI=c.hi,LO=c.lo;
  if(i===h.length-1&&t<1){C=c.o+(c.c-c.o)*t+c.o*wob;HI=Math.max(c.o,C);LO=Math.min(c.o,C)}
  if(i===h.length-1)last=C;const col=C>=c.o?'#e0242f':'#1d5bd0';
  if(c.ipo){g.fillStyle='#2a0d1622';g.fillRect(x-1,0,2,H)}
  g.strokeStyle=g.fillStyle=col;g.lineWidth=2;g.beginPath();g.moveTo(x,y(HI));g.lineTo(x,y(LO));g.stroke();const a=y(Math.max(c.o,C)),z=y(Math.min(c.o,C));g.beginPath();g.roundRect(x-cw*.34,a,cw*.68,Math.max(3,z-a),2);g.fill();g.fillStyle='#ffffff40';g.fillRect(x-cw*.34,a,cw*.2,Math.max(3,z-a))});
 const yy=Math.max(13,Math.min(H-13,y(last))),cur=h[h.length-1];g.fillStyle=last>=cur.o?'#e0242f':'#1d5bd0';g.beginPath();g.moveTo(W-R-7,yy);g.lineTo(W-R+3,yy-13);g.lineTo(W,yy-13);g.lineTo(W,yy+13);g.lineTo(W-R+3,yy+13);g.fill();g.fillStyle='#fff';g.font='700 16px "IBM Plex Sans KR",sans-serif';g.fillText(s.halt?'폐지':String(Math.round(last)),W-R+10,yy+1);
}
const ro=new ResizeObserver(()=>{if(!busy)chart(1)});

// 연출
function pop(txt,x,cls='',y=55,size=0){const f=$('#fx');if(!f)return;const b=document.createElement('b');b.textContent=txt;b.className=cls;if(cls.indexOf('stamp')<0){b.style.left=x+Math.random()*6-3+'%';b.style.top=y+'%'}if(size)b.style.fontSize=size+'px';f.append(b);setTimeout(()=>b.remove(),1250)}
function anim(id,c){const n=typeof id==='string'?$(id):id;if(!n)return;n.classList.remove(c);n.getBoundingClientRect();n.classList.add(c)}
function popAt(i,txt,cls='',dy=0,size=0){const f=$('#fx'),a=FX.at('#fb'+i);if(!f||!a.w)return;const q=f.getBoundingClientRect();pop(txt,(a.x-q.x)/q.width*100,cls,Math.max(16,(a.y-q.y)/q.height*100+dy),size)}
// 쓰러진 몬스터를 한 번씩만 터뜨린다
function kills(ev){for(const x of ev.filter(x=>x.t==='kill'&&!x.seen)){x.seen=1;const el=$('#f'+x.f),m=FX.at('#fb'+x.f),g=FX.at('#gold');if(!el||el.style.display==='none')continue;FX.burst(m.x,m.y,{n:34,v:380,c:['#ffd23f','#ff8a1c','#fff']});FX.ring(m.x,m.y,'#ffd23f',90,12);if(x.g)FX.coins(m.x,m.y,g.x,g.y,Math.min(16,3+x.g/2|0));if(!x.boom)popAt(x.f,x.g>10?`처치! +${x.g}골드`:'처치!','crit',-14,26);thud(.3,.25);tune([523,784,1047],.05);el.classList.add('gone')}}
// 다음 몬스터 등장
async function waves(ev){for(const x of ev.filter(x=>x.t==='next'&&!x.seen)){x.seen=1;await wait(430);const a=$('#f'+cur),z=$('#f'+x.f);if(a)a.style.display='none';cur=x.f;z.style.display='';anim(z,'enter');foeHud();const boss=cur===1;pop(boss?'우두머리 등장!':E.foe(run.b.foes[cur]).n+' 등장!',50,'tagp'+(boss?'':' bad'),66);if(boss){shake(10);thud(.35,.3);tune([196,185,175],.12,'sawtooth')}else tune([392,494],.08,'triangle');await wait(520)}}
function shake(p){const n=$('.scene');if(!n)return;n.style.setProperty('--q',Math.min(16,p)+'px');anim(n,'quake')}
function count(id,to,ms=300){const n=$(id);if(!n)return;const from=+n.textContent.replace(/,/g,'')||0,t0=performance.now();if(calm)return n.textContent=fmt(to);(function f(){const q=Math.min(1,(performance.now()-t0)/ms);n.textContent=fmt(from+(to-from)*q);if(q<1)requestAnimationFrame(f)})()}
async function strike(big,n=1,T=run.b.tg){ // 직업별 공격 모션. big: 0~1
 const id=E.CLASSES[run.cls].id,h=FX.at('#hero'),m=FX.at('#fb'+T),sz=70+big*70;
 if(id==='mage'){beep(300,.2,'sawtooth',.05,0,900);await FX.shot(h.x+50,h.y-30,m.x,m.y,'fire',240,30);FX.burst(m.x,m.y,{n:24+big*40,c:['#ff5a2a','#ff8a1c','#ffe27a','#fff'],v:300+big*300,size:9});FX.ring(m.x,m.y,'#ff8a1c',90+big*90)}
 else if(id==='archer'){beep(900,.1,'triangle',.06,0,300);for(let i=0;i<(big>.5?3:1);i++)await FX.shot(h.x+40,h.y-10-i*8,m.x,m.y-10+i*12,'arrow',130,14);FX.burst(m.x,m.y,{n:16+big*26,c:['#fff','#e9d3ab','#ffd23f'],k:'star',size:8})}
 else if(id==='gambler'){for(let i=0;i<(big>.5?5:3);i++){FX.shot(h.x+40,h.y,m.x,m.y-24+i*14,'card',220,30-i*16);beep(700+i*120,.05);await wait(45)}await wait(180);FX.burst(m.x,m.y,{n:20+big*30,c:['#fff','#d92b33','#222'],k:'paper',size:8})}
 else if(id==='priest'){beep(660,.3,'sine',.07,0,1320);await FX.shot(m.x,m.y-240,m.x,m.y-10,'holy',220,0);FX.burst(m.x,m.y,{n:22+big*30,c:['#fff3b0','#ffc63a','#fff'],k:'star',size:9});FX.ring(m.x,m.y,'#fff3b0',100+big*70)}
 else{anim('#hero','lunge');await wait(120);const k=id==='rogue'?2+n:1;for(let i=0;i<k;i++)FX.slash(m.x,m.y,i%2?2.2:-.4+i*.3,sz,id==='berserk'?'#ff5a52':'#ffe98f',id==='berserk'?24:14,-i*.06);if(id==='berserk')FX.ring(m.x,m.y+40,'#ff5a52',120+big*60,16)}
 thud(.16+big*.25,.14+big*.16);anim('#fb'+T,'hit');FX.burst(m.x,m.y,{n:10+big*24,v:260+big*260});shake(4+big*12);if(big>.45)FX.flash('#fff',.25+big*.25,.2)}
async function doAct(k){
 if(busy||!run||run.phase!=='battle'||!E.can(run,k,sel))return;busy=true;opened.delete('bn');
 const was=run.b.st.map(s=>!s.halt&&E.quote(run,s).crit),tg=run.b.tg,ev=E.act(run,k,sel);keep();
 for(const n of['#sell','#hold','#water','#skill'])$(n).disabled=true;
 const of=t=>ev.filter(x=>x.t===t),s=of('sell')[0],mv=of('move'),hits=w=>ev.filter(x=>x.t==='dmg'&&x.who===w);logs=[];
 const gcoin=of('gold')[0];
 if(s){
  const big=Math.min(1,s.v/90+(s.crit?.25:0)+(s.jackpot?.5:0)),h=FX.at('#hero'),m=FX.at('#fb'+tg);
  if(s.crit){const g=s.ratio>=3?'전설의 고점!!!':s.ratio>=2?'대떡상!!':'떡상!';pop(g,50,'stamp');tune(s.ratio>=2?[523,659,784,1047,1319,1568]:[523,659,784,1047]);FX.flash('#ffd23f',.35,.35);FX.ring(h.x,h.y,'#ffd23f',150,18);FX.rain(s.ratio>=2?140:50);anim('.scene','zoom');await wait(260)}
  else if(s.loss){const l=of('learn')[0];pop('손절…',50,'stamp blue');beep(240,.3,'sawtooth',.05,0,90);if(l){const h=FX.at('#hero');setTimeout(()=>{pop(`교훈! ${E.STAT[l.k]} +${l.d}`,24,'green',72,30);FX.burst(h.x,h.y,{n:26,k:'star',c:['#a4ee8f','#fff','#ffd23f'],v:200,g:-180});FX.ring(h.x,h.y,'#7fe07a',95,12);tune([392,523,659,880],.07,'triangle')},calm?0:260);logs.push(`손절에서 배웠다. ${E.STAT[l.k]} +${l.d}. ${E.LEARN>run.b.learn?`이번 층에서 한 번 더 배울 수 있다.`:"이번 층에서는 다 배웠다."}`)}}
  for(const t of s.tags){pop(t,50,'tagp',84);if(s.jackpot){FX.rain(220);FX.flash('#fff',.7,.5);tune([784,988,1175,1568,1976],.06);await wait(350)}else beep(t.includes('뒷면')||t.includes('불발')?160:880,.15)}
  if(s.dmg||s.i===0){await strike(big,1,tg);popAt(tg,'-'+s.dmg,s.crit?'crit':'',0,26+Math.min(38,s.dmg*.35));hudHit();if(!of('again').length)kills(ev.filter(x=>x.f===tg))}
  if(of('again').length){await wait(170);const a=hits('again')[0],q=a?a.f:tg;await strike(.2,0,q);popAt(q,'한 번 더! -'+hits('again').reduce((z,x)=>z+x.d,0),'',-16,24);hudHit();kills(ev.filter(x=>x.f===tg))}
  if(s.block){FX.ring(h.x,h.y,'#8fc0ff',90,14);FX.burst(h.x,h.y,{n:18,c:['#a9ccff','#fff','#3b7cf0'],v:220,g:0});pop('방어 +'+s.block,30);beep(520,.2,'triangle',.07,0,780)}
  if(s.heal){FX.burst(h.x,h.y+30,{n:18,c:['#7fe07a','#d6ffd0'],v:120,g:-260,k:'star'});pop('체력 +'+s.heal,28,'green',70)}
  if(gcoin){const g=FX.at('#gold');FX.coins(m.x,m.y,g.x,g.y,Math.min(18,4+gcoin.d/2|0));setTimeout(()=>{count('#gold',run.gold);tune([1200,1600],.05,'triangle')},calm?0:480)}
  await wait(s.crit?520:340);if(ev.find(x=>x.t==='kill'&&x.seen))await waves(ev);
 }
 if(of('water')[0]){pop('1주 추가!',30);beep(330,.1,'sine');const t=FX.at('#t'+sel);FX.burst(t.x,t.y,{n:14,c:['#6fb0ff','#fff'],v:180});await wait(180)}
 const sk=of('skill')[0];
 if(sk){const h=FX.at('#hero'),m=FX.at('#fb'+tg);pop(E.CLASSES[run.cls].a+'!',50,'stamp skill');FX.ring(h.x,h.y,'#c58aff',130,16);tune([392,523,784],.05);
  if(sk.id==='mage'){await wait(200);await FX.shot(m.x-260,m.y-420,m.x,m.y,'rock',380,0);thud(.5,.4);FX.burst(m.x,m.y,{n:60,v:520,size:11,c:['#ff5a2a','#ffb53c','#5a2a1c']});FX.flash('#ff8a1c',.5,.35);shake(16);for(const x of hits('운석')){const z=FX.at('#fb'+x.f);FX.burst(z.x,z.y,{n:20,c:['#ff5a2a','#ffb53c']});anim('#fb'+x.f,'hit');popAt(x.f,'-'+x.d,'crit',0,40)}hudHit();kills(ev);await waves(ev)}
  const w=of('allin')[0];if(w){await wait(350);pop(w.win?'올인 성공!':'올인 실패…',50,'tagp'+(w.win?'':' bad'),66);if(w.win){FX.rain(90);tune([784,1047,1319])}else tune([300,200,120],.1,'sawtooth')}
  if(sk.id==='archer')logs.push(`${josa(SK(sel),'을','를')} 조준했다. 다음 턴에 반드시 오른다.`);
  for(const j of of('jump'))tabFx(j);
  await wait(420)}
 if(mv.length){
  const T=calm?1:460,t0=performance.now();let lt=0;
  await new Promise(res=>{let done=0;const f=n=>{const t=Math.min(1,(n-t0)/T);chart(t,t<1?Math.sin(n/28)*.035*(1-t):0);if(t-lt>.2){lt=t;const m=mv.find(m=>m.i===sel);beep(420*Math.max(.3,1+(m?m.pct:0)*t),.04,'triangle',.05)}if(t<1&&!done)requestAnimationFrame(f);else res()};requestAnimationFrame(f);setTimeout(()=>{done=1;res()},T+400)});
  chart(1);mv.forEach(tabFx);
  const me=mv.find(m=>m.i===sel),c=FX.at('#cv');
  if(me){if(me.pct>=.15){FX.arrows(c.x,c.y+c.h/3,c.w*.8,1,10+me.pct*40|0);anim('#desk','upg');tune([660,880,1100],.05,'triangle')}else if(me.pct<=-.15)anim('#desk','dng')}
  run.b.st.forEach((x,i)=>{if(!x.halt&&!was[i]&&E.quote(run,x).crit&&run.phase==='battle'){const t=FX.at('#t'+i);FX.ring(t.x,t.y,'#ffd23f',80,10);FX.burst(t.x,t.y,{n:22,k:'star',c:['#ffd23f','#fff'],v:260});pop(`${SK(i)} 떡상 구간!`,50,'tagp',20+i*16);tune([880,1175,1568],.06)}});
  const hot=mv.filter(m=>m.up>=3)[0];if(hot)pop(`${SK(hot.i)} ${hot.up}연상!`,34,'tagp',84);
  const cr=mv.filter(m=>m.crash),dl=of('delist');
  if(cr.length||dl.length){if(of('slam').length)FX.flash(run.floor===7?'#ff5a2a':'#1d5bd0',.5,.5);pop(dl.length?SK(dl[0].i)+' 상장폐지!':cr.length>1?'대폭락!':SK(cr[0].i)+' 떡락!',50,'stamp blue');tune([400,300,200,110],.08,'sawtooth');thud(.3,.3);shake(10);
   for(const m of cr){const t=FX.at(m.i===sel?'#cv':'#t'+m.i);FX.burst(t.x,t.y,{n:26,k:'shard',c:['#3b7cf0','#a9ccff','#1a51bd'],v:380,size:10})}await wait(420)}
  else await wait(120)
 }
 if(of('greed')[0]&&E.greed(run)>=E.greedOf(run,2)){const g=E.greed(run);pop(`욕심이 쌓인다… 위험 +${g}%p`,50,'tagp',14,20);beep(180+g*14,.16,'sawtooth',.04)}
 if(of('cool').length)logs.push('폭락이 터지면서 쌓인 욕심이 사라졌다.');
 for(const r of of('rumor')){logs.push(verdict(r.R,SK(r.R.s),mv.find(m=>m.i===r.R.s)?.pct));pop(r.R.ok?'소문 적중!':'헛소문!',50,'tagp'+(r.R.ok?'':' bad'),12)}
 for(const x of of('dmg'))if(!['hero','again','splash','운석'].includes(x.who)){const m=FX.at('#fb'+x.f);FX.burst(m.x,m.y,{n:8});popAt(x.f,`${x.who} -${x.d}`,'',-14,20)}
 hudHit();if(ev.some(x=>x.t==='kill'&&!x.boom&&!x.seen)){kills(ev.filter(x=>!x.boom));if(run.phase==='battle')await waves(ev)}
 for(const x of of('self')){const h=FX.at('#hero');FX.burst(h.x,h.y,{n:16,c:['#e0242f','#7d0c14']});pop(`${x.why} -${x.d}`,28,'bad',40,24);anim('#hero','hit')}
 for(const x of of('eheal')){const m=FX.at('#fb'+x.f);FX.burst(m.x,m.y,{n:8,c:['#7fe07a'],g:-200,v:90});popAt(x.f,'+'+x.d,'green',-10,20)}
 if(!sk)for(const j of of('jump'))tabFx(j);
 if(!s&&!sk)for(const x of of('heal'))pop('+'+x.d,26,'green',66);
 if(of('rage').length){pop('보스 분노!',50,'stamp');FX.flash('#e0242f',.45,.5);shake(14);thud(.4,.4);anim('#fb1','hit');logs.push('보스가 분노해 공격력이 25% 올랐다.');await wait(500)}
 for(const en of ev.filter(x=>x.t==='enemy'||x.t==='dodge')){
  if(!en.boom)anim('#fb'+en.f,'lungeL');await wait(en.boom?60:150);const h=FX.at('#hero'),q=Math.min(1,(en.d||0)/40);
  if(en.boom){const m=FX.at('#fb'+en.f);FX.burst(m.x,m.y,{n:60,v:560,size:11,c:['#ff5a2a','#ffb53c','#343a4d']});FX.ring(m.x,m.y,'#ff8a1c',190,22,.6);FX.flash('#ff8a1c',.5,.35);popAt(en.f,'펑!','crit',0,44);thud(.6,.5);kills(ev)}
  if(en.t==='dodge'){anim('#hero','dodge');pop('회피!',20,'green',44,30);beep(700,.15,'sine',.07,0,1400);await wait(230);continue}
  if(en.d){for(let i=0;i<3;i++)FX.slash(h.x+i*14-14,h.y,2.4,60+q*30,'#ff5a52',9,-i*.04);FX.burst(h.x,h.y,{n:12+q*20,c:['#e0242f','#ff8b7d','#fff']});FX.flash('#e0242f',.12+q*.3,.3);shake(4+q*11);anim('#hero','hit');pop('-'+en.d,20,'bad',50,24+q*22);thud(.2+q*.25,.22)}
  else{FX.ring(h.x,h.y,'#a9ccff',100,16);FX.burst(h.x+30,h.y,{n:16,c:['#a9ccff','#fff']});pop('막았다!',20,'blue');beep(260,.2,'triangle',.09)}
  if(en.bl&&en.d)pop(en.bl+' 막음',16,'blue',72,18);hudHit();await wait(230)}
 kills(ev);if(run.phase==='battle')await waves(ev);
 for(const x of of('steal')){const g=FX.at('#gold'),m=FX.at('#fb'+x.f);FX.coins(g.x,g.y,m.x,m.y,5);popAt(x.f,`${x.d}골드 훔침!`,'bad',-14,20);count('#gold',run.gold)}
 if(run.phase==='battle'){if(run.b.st[sel].halt){const o=run.b.st.findIndex(s=>!s.halt);if(o>=0)sel=o}busy=false;paint();Tut.after(k);return}
 Tut.close();hudHit();
 if(run.phase==='dead'){tune([300,240,180,90],.14,'sawtooth');FX.flash('#000',.7,.9);anim('#hero','fall')}
 else{const m=FX.at('.scene'),g=FX.at('#gold');FX.burst(m.x,m.y,{n:70,v:480,size:10,c:['#ffd23f','#ff8a1c','#fff','#e0242f']});FX.ring(m.x,m.y,'#ffd23f',170,20,.6);FX.coins(m.x,m.y,g.x,g.y,22);thud(.4,.4);pop('전원 격파!',50,'stamp');tune([523,659,784,659,1047],.09);setTimeout(()=>count('#gold',run.gold,400),450)}
 await wait(1050);if(run.phase==='dead'||run.phase==='clear')settle();busy=false;logs=[];reveal=true;view();
}
function hudHit(){const b=run.b;foeHud();$('#hb').style.width=$('#hg').style.width=Math.max(0,run.hp/run.max*100)+'%';$('#ht').textContent=`${E.CLASSES[run.cls].n} ${Math.max(0,run.hp)}/${run.max}`;$('#bk').textContent=`방어도 ${b.block}, 회피 ${E.dodge(run)}%`}
function tabFx(m){const el=$('#t'+m.i);if(!el)return;const t=FX.at(el),u=m.pct>=0;anim(el,u?'fu':'fd');const f=document.createElement('strong');f.className='tick '+(u?'u':'d');f.textContent=pc(m.pct);f.style.left=t.x+'px';f.style.top=t.top+'px';document.body.append(f);setTimeout(()=>f.remove(),950);if(Math.abs(m.pct)>=.08)FX.arrows(t.x,t.y+10,t.w*.8,u,4+Math.min(16,Math.abs(m.pct)*34)|0)}

// 튜토리얼: 실제 화면을 하나씩 비춘다. do가 있는 단계는 그 버튼을 직접 눌러야 넘어간다
const Tut={on:null,i:0,box:null,
 steps:{
  b:()=>{const K=E.CLASSES[run.cls],w=SK(0);return[
   {h:'떡상 용사에 온 걸 환영해요',t:'이 게임에서는 <b>무기가 주식</b>이에요. 무기 값이 오르면 공격이 세지고, 내리면 약해져요. 비쌀 때 팔아서 몬스터를 때리고 8층까지 내려가는 게 목표입니다.'},
   {q:'.scene',h:'나와 몬스터',t:'왼쪽 초록 막대가 내 체력, 오른쪽 빨간 막대가 몬스터 체력이에요. 그 밑에 <b>몇 턴 뒤 얼마나 세게 때리는지</b> 미리 나옵니다. 한 층에 몬스터가 <b>3마리</b> 차례로 나오고, 마지막은 우두머리예요. 가운데 칼 위의 숫자가 몇 번째인지 알려 줍니다.'},
   {q:'.tabs',h:'내 종목 3개',t:`<b>${w}</b>: 팔면 적을 때려요.<br><b>${SK(1)}</b>: 팔면 방어도가 생겨 공격을 막아요.<br><b>${SK(2)}</b>: 팔면 때리면서 체력도 회복해요.<br>눌러서 종목을 고릅니다.`},
   {q:'#cv',h:'차트 읽기',t:'<b>빨간 막대는 오른 것, 파란 막대는 내린 것</b>이에요. 점선은 내가 산 평균 가격이고, 맨 위 노란 구간이 <b>떡상 구간</b>입니다. 여기서 팔면 훨씬 세게 때려요.'},
   {q:'#info',h:'폭락 위험',t:'이번 턴에 값이 확 떨어질 <b>실제 확률</b>이에요. 비싸질수록 커지니까 욕심을 언제 멈출지가 핵심입니다. 25 밑으로 떨어지면 <b>상장폐지</b>(거래 중단)로 2턴 동안 못 써요.'},
   {q:'#news',h:'소문 추리',t:'거리에서 들은 이야기예요. <b>제목을 누르면</b> 전체가 펼쳐집니다. 읽고 <b>값이 오를지 내릴지 스스로 추리</b>해 보세요. 가끔은 헛소문이라 반대로 움직이기도 합니다. 골드를 내면 다른 사람에게도 물어볼 수 있어요.'},
   {q:'#water',h:'물타기 버튼',t:'골드를 내고 주식을 1주 더 사요. 1주마다 위력이 커지고, <b>팔아도 이번 층이 끝날 때까지 남아 있어요</b>. 값이 쌀 때 사면 싸게 살 수 있습니다.'},
   {q:'#skill',h:`기술 버튼: ${K.a}`,t:`${K.n}만의 기술이에요. ${gl(K.ad)}. 턴을 쓰지 않고, 쓰고 나면 ${K.cd}턴 기다려야 합니다.`},
   {q:'#hold',do:'hold',h:'직접 해봐요: 보유',t:`보유는 팔지 않고 한 턴 기다리는 버튼이에요. 연속으로 누르면 <b>욕심</b>이 쌓여 폭락 위험이 커지고, 팔면 사라집니다. <b>보유를 눌러</b> ${josa(w,'이','가')} 오르기를 기다려 봅시다.`},
   {q:'#sell',do:'sell',h:'떡상 구간이에요!',t:'값이 충분히 올랐어요. 더 기다리면 폭락할 수도 있습니다. <b>매도를 눌러</b> 크게 때려 보세요!'},
   {q:'.scene',h:'잘했어요!',t:'이렇게 <b>기다릴지, 지금 팔지</b> 고르며 싸웁니다. 적 공격이 다가오면 방어 종목을 파는 것도 잊지 마세요. 이제부터는 값이 마음대로 움직여요. 행운을 빌어요!'}]},
  p:()=>[{q:'.abs',h:'먼저 능력치 주식을 사요',t:`<b>${SK(0)}</b>을 사면 더 세게 때리고, <b>${SK(1)}</b>을 사면 더 단단히 막고, <b>${SK(2)}</b>을 사면 회복이 늘어요. 많이 살수록 다음 주식은 비싸집니다.`.replace(/<b>(.+?)<\/b>을/g,(m,w)=>'<b>'+w+'</b>'+josa(w,'을','를').slice(w.length))},
   {q:'[data-a=enter]',h:'다 샀으면 출발',t:'잘못 샀으면 <b>무르기</b>를 누르면 돼요. 골드를 조금 남겨 두면 전투 중에 물타기를 할 수 있습니다.'}],
  r:()=>[{q:'.augs',h:'증강 고르기',t:'이길 때마다 강화 하나를 골라요. <b>파란색은 안전</b>, <b>주황색은 위험하지만 센 것</b>, <b>보라색은 대박 아니면 쪽박</b>입니다. 한번 고르면 이번 판이 끝날 때까지 계속돼요.'}],
  c:()=>[{q:'#m0',h:'용병 주식',t:'용병 주식을 사면 그 용병이 전투를 도와줘요. <b>쌀 때 사서 비쌀 때 팔면</b> 골드도 벌 수 있습니다. 노란 <b>소문 제목을 누르면</b> 전체 이야기가 펼쳐져요. 읽고 오를 용병을 골라 보세요.'},
   {q:'[data-a=day]',h:'하루 보내기',t:'누르면 하루가 지나면서 소문이 진짜였는지 밝혀지고 주가가 움직여요. 층마다 3번 할 수 있습니다.'},
   {q:'.fork',h:'가장 중요한 선택',t:'<b>정산하고 귀환</b>하면 지금까지 번 돈을 챙기고 판이 끝나요. <b>한 층만 더</b> 가면 배율이 커지지만, 죽으면 10%만 남습니다. 정산금을 모으면 새 직업이 열려요.'}]},
 go(k){if(this.on||busy||!run||(k==='b'&&run.phase!=='battle')||(k==='p'&&run.phase!=='prep')||(k==='r'&&run.phase!=='relic')||(k==='c'&&run.phase!=='camp'))return;this.on=k;this.i=0;this.list=this.steps[k]();if(k==='b')sel=0,paint();
  const b=document.createElement('div');b.id='tut';b.innerHTML='<div class="spot"></div><div class="bub" role="dialog" aria-live="polite"></div>';document.body.append(b);this.box=b;this.show()},
 show(){const s=this.list[this.i],n=this.list.length,b=this.box,el=s.q&&$(s.q);b.hidden=false;
  b.querySelector('.bub').innerHTML=`<h3>${s.h}</h3><p>${s.t}</p><div class="row"><span>${this.i+1}/${n}</span><span style="flex:1"></span>${this.i<n-1?'<button data-t="skip">건너뛰기</button>':''}${s.do?'':`<button class="main" data-t="next">${this.i<n-1?'다음':'알겠어요'}</button>`}</div>`;
  if(el)el.scrollIntoView({block:'center'});else scrollTo(0,0);if(s.do&&run.b)run.b.aim=0;this.place();b.querySelector('.main')?.focus({preventScroll:true})},
 place(){if(!this.box||this.box.hidden)return;const s=this.list[this.i],el=s.q&&$(s.q),sp=this.box.querySelector('.spot'),bu=this.box.querySelector('.bub'),H=innerHeight,W=innerWidth,bh=bu.offsetHeight,bw=bu.offsetWidth;
  if(!el){sp.style.cssText=`left:50%;top:50%;width:0;height:0`;bu.style.left=(W-bw)/2+'px';bu.style.top=(H-bh)/2+'px';return}
  const r=el.getBoundingClientRect(),t=Math.max(4,r.top-6),bt=Math.min(H-4,r.bottom+6);sp.style.cssText=`left:${r.left-6}px;top:${t}px;width:${r.width+12}px;height:${bt-t}px`;
  bu.style.left=Math.max(12,Math.min(W-bw-12,r.left+r.width/2-bw/2))+'px';bu.style.top=(bt+bh+16<H?bt+12:t-bh-12>0?t-bh-12:H-bh-12)+'px'},
 next(){if(++this.i>=this.list.length)this.close(1);else this.show()},
 close(done){if(!this.on)return;meta.tut=Object.assign({},meta.tut,{[this.on]:1});if(run?.b&&done!==1)run.b.aim=-1;keep();this.box.remove();this.on=this.box=null},
 // 첫 전투의 보유 연습은 떡상 구간에 닿을 때까지 값이 오르게 해 둔다
 after(k){if(!this.on)return;const s=this.list[this.i];if(s.do==='hold'){if(E.quote(run,run.b.st[0]).crit)this.next();else{s.h='오르고 있어요!';s.t='조금만 더 기다리면 떡상 구간이에요. <b>보유를 한 번 더</b> 눌러 보세요.';this.show()}}else if(s.do==='sell')this.next()}};
document.addEventListener('click',ev=>{if(!Tut.on)return;const b=ev.target.closest('[data-t]');
 if(b){ev.stopPropagation();wake();return b.dataset.t==='skip'?Tut.close():Tut.next()}
 const s=Tut.list[Tut.i];if(s.do&&!busy&&ev.target.closest(s.q)){Tut.box.hidden=true;return}ev.stopPropagation();ev.preventDefault()},true);
addEventListener('scroll',()=>Tut.place(),{passive:true});addEventListener('resize',()=>Tut.place());

// 정산
function settle(){if(run.paid)return;run.paid=true;meta.bank+=run.payout;run.record=run.payout>meta.best;meta.best=Math.max(meta.best,run.payout);if(run.phase==='clear'&&run.lv===meta.top&&meta.top<E.LEVELS.length-1){meta.top++;run.opened=E.LEVELS[meta.top].n}keep()}
const meter=(n,l,c)=>`<span class="mt ${c}">${l}<i>${[1,2,3,4,5].map(i=>`<u class="${i<=n?'on':''}"></u>`).join('')}</i></span>`;
function relic(){const c=E.rollCost(run);app.innerHTML=`<div class="wrap">${topbar()}<div class="pg"><div class="row"><h1>증강 선택</h1><p>${E.ENEMIES[run.floor].n} 무리 격파, ${run.reward}골드 획득. 안전하게 갈까, 크게 걸까?</p></div>
 <div class="augs">${run.offer.map((k,i)=>{const a=E.AUGS[k];return`<button class="aug t${a[2]}" style="animation-delay:${i*.09}s" data-a="relic" data-k="${k}"><span class="tier">${tierName[a[2]]}</span><span class="han">${a[0]}</span><span class="ds">${gl(a[1])}</span>${meter(a[3],'위험','r')}${meter(a[4],'수익','g')}</button>`}).join('')}</div>
 <div class="row"><button data-a="roll" ${run.gold<c?'disabled':''}>다시 뽑기 ${c}골드</button><p>체력 <b>${run.hp}/${run.max}</b></p></div>${chips()}</div></div>`}
function line(m){const a=m.h,lo=Math.min(...a),d=Math.max(...a)-lo||1,u=m.last>=0;return`<svg class="ln" viewBox="0 0 120 40" preserveAspectRatio="none" aria-hidden="true"><polyline points="${a.map((v,i)=>(i*120/(a.length-1)).toFixed(1)+','+(36-(v-lo)/d*32).toFixed(1)).join(' ')}" fill="none" stroke="${u?'#e0242f':'#1d5bd0'}" stroke-width="3" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`}
function camp(){const n=E.ENEMIES[run.floor+1],c=E.potionCost(run);
 app.innerHTML=`<div class="wrap">${topbar()}<div class="pg"><div class="row"><h1>용병 거래소</h1><p>체력 <b>${run.hp}/${run.max}</b></p><button data-a="potion" ${run.gold<c||run.hp>=run.max?'disabled':''}>회복약 (체력 +20) ${c}골드</button></div>
 <div class="row"><button class="main" data-a="day" ${run.days?'':'disabled'}>${run.days?`하루 보내기 (${run.days}번 남음)`:'오늘 장은 끝났습니다'}</button><p>하루가 지나면 소문의 진실이 드러나고 주가가 움직입니다. 총자산 <b>${fmt(E.assets(run))}골드</b></p></div>
 <div class="merc">${run.mercs.map((m,i)=>{const M=E.MERCS[i],u=m.last>=0;return`<article id="m${i}" class="${reveal&&m.old?(u?'fu':'fd'):''}">${MERC[i]}<div><div class="row" style="justify-content:space-between;gap:0 10px"><span class="han" style="font-size:21px">${M.job} ${M.n}</span><span class="han px">${m.p}골드 <em class="${u?'u1':'d1'}">${m.old?pc(m.last):''}</em></span></div><p>${M.d}</p>${line(m)}</div>
 ${m.old?`<details class="full old" data-k="o${i}" ${opened.has('o'+i)?'open':''}><summary><b class="${m.old.ok?'ok':'no'}">${m.old.ok?'맞았다':'헛소문'}</b> ${m.old.head||short(m.old)}</summary><p>${verdict(m.old,M.n,m.last)}</p></details>`:''}<details class="full paper" data-k="n${i}" ${opened.has('n'+i)?'open':''}><summary><span class="han">${m.R.head||short(m.R)}</span><small>${E.T.speakers[m.R.sp].n}, 적중률 ${m.R.base}%</small></summary>${story(m.R,i)}</details><div class="full bt"><button class="buy" id="b${i}" data-a="buy" data-i="${i}" ${run.gold<m.p||m.own>=5?'disabled':''}>매수</button><b>${m.own}/5주</b><button class="sel" id="s${i}" data-a="unbuy" data-i="${i}" ${m.own?'':'disabled'}>매도</button></div></article>`}).join('')}</div>
 <div><h3>능력치 주식</h3><p style="margin-bottom:10px">팔아서 공격해도 다시 돌아오는 주식이에요. 단, 정산 금액에는 들어가지 않습니다.</p>${abShop()}</div>
 <div class="fork"><button class="out" data-a="cash"><span class="han">정산하고 귀환</span><b>${fmt(E.total(run))}골드 확정</b> (총자산 ${fmt(E.assets(run))}골드에 배율 적용)</button><button class="main" data-a="down"><span class="han">한 층만 더!</span>배율 ×${+(E.MULT[run.floor+1]*E.LEVELS[run.lv].pay).toFixed(2)}, 우두머리는 ${n.n}. ${n.d}. 죽으면 ${run.relics.includes('dbl')?'0골드':'10%만 남습니다'}.</button></div>${chips()}</div></div>`;
 if(reveal&&!run.mercs[0].old)reveal=false;
 if(reveal){reveal=false;run.mercs.forEach((m,i)=>{const t=FX.at('#m'+i);if(t.top<innerHeight)FX.arrows(t.x,t.y,t.w*.7,m.last>=0,6+Math.min(16,Math.abs(m.last)*24)|0)});const g=run.mercs.reduce((a,m)=>a+m.own*(m.p-m.p/(1+m.last)),0);if(Math.abs(g)>=1)toast(`${g>0?'평가 이익 +':'평가 손실 '}${fmt(g)}골드`,g>0);beep(g<0?220:880,.2,'triangle',.07,0,g<0?110:1320)}}
function toast(t,good){const b=document.createElement('div');b.className='toast '+(good?'u':'d');b.textContent=t;document.body.append(b);if(good)FX.rain(40);setTimeout(()=>b.remove(),1700)}
function end(){const d=run.phase==='dead',cl=run.phase==='clear',un=E.CLASSES.filter(k=>k.cost&&meta.bank>=k.cost&&meta.bank-run.payout<k.cost).map(k=>k.n).join(', ');
 app.innerHTML=`<div class="wrap"><div class="pg end"><svg viewBox="-125 -205 275 225" aria-hidden="true">${d?`<g transform="translate(100 -30) rotate(-86)">${hero(run.cls,.7,true)}</g>`:hero(run.cls,1.5)}</svg><h1>${d?'깡통 찼습니다':cl?'시장을 정복했다!':'익절은 항상 옳다'}</h1><p>${d?`${run.floor+1}층 ${E.ENEMIES[run.floor].n}무리에게 쓰러져 ${run.relics.includes('dbl')?'한 푼도 못 건졌습니다':'자산의 10%만 건졌습니다'}.`:`${run.floor+1}층까지 이기고 정산했습니다.`}</p><div class="han big"><span id="pay">0</span>골드</div>
 <p>${run.record?'<b>최고 기록!</b> ':''}최대 한 방 ${run.stats.best}, 떡상 매도 ${run.stats.crit}번, 손절로 올린 능력치 ${run.stats.learn||0}, 폭락 ${run.stats.crash}번, 총 ${run.stats.turns}턴. 누적 정산금 ${fmt(meta.bank)}골드.</p>${un?`<p class="han" style="font-size:26px">새 직업 해금: ${un}</p>`:''}${run.opened?`<p class="han" style="font-size:26px">새 난이도 해금: ${run.opened}</p>`:''}<div class="row" style="justify-content:center"><button class="main" data-a="start">다시 도전</button><button data-a="home">직업 고르기</button></div></div></div>`;
 count('#pay',run.payout,900);if(!d)FX.rain(cl?240:90)}
function view(top=true){Tut.close();if(!run)title();else if(run.phase==='prep')prep();else if(run.phase==='battle')battle();else if(run.phase==='relic')relic();else if(run.phase==='camp')camp();else end();if(top)scrollTo(0,0);if(run?.phase==='prep'&&!meta.tut?.p)setTimeout(()=>Tut.go('p'),300);if(run?.phase==='relic'&&!meta.tut?.r)setTimeout(()=>Tut.go('r'),500);if(run?.phase==='camp'&&!meta.tut?.c)setTimeout(()=>Tut.go('c'),300)}
document.addEventListener('click',ev=>{
 if(opened.has('bn')&&!wide.matches&&!ev.target.closest('#news summary,[data-a=ask]')){opened.delete('bn');$('#news details')?.removeAttribute('open')}
 const b=ev.target.closest('[data-a]');if(!b||b.disabled)return;wake();const a=b.dataset.a,i=+b.dataset.i;
 if(a==='help')return $('#help').showModal();
 if(a==='mute'){meta.mute=!meta.mute;b.textContent=meta.mute?'소리 켜기':'소리 끄기';return keep()}
 if(busy)return;
 if(a==='act')return doAct(b.dataset.k);
 if(a==='tab'){sel=i;return paint()}
 if(a==='ask'){const w=b.dataset.w;if(E.ask(run,w==='b'?run.b.rumor:run.mercs[+w].R)){beep(500,.1,'triangle');keep();w==='b'?paint():camp()}return}
 if(a==='cls'||a==='lv'){meta[a]=i;keep();const x=$('.pickc').scrollLeft;title();$('.pickc').scrollLeft=x;beep(520,.08,'triangle');return $(`[data-a=${a}][data-i="${i}"]`).focus({preventScroll:true})}
 if(a==='tut')meta.tut=null;
 if(a==='start'||a==='tut'){notice='';run=E.newRun(meta.cls,meta.lv);sel=0;logs=[];tune([392,523,659],.07)}
 else if(a==='enter'){E.enter(run);sel=0;tune([392,330,262],.08)}
 else if(a==='abbuy'||a==='abundo'){if(!E.invest(run,i,a==='abbuy'?1:-1))return;const p=FX.at(b),id=b.id,y=scrollY;FX.burst(p.x,p.y,{n:a==='abbuy'?18:6,k:'star',c:['#ffd23f','#fff'],v:220});a==='abbuy'?tune([523,784],.06):beep(300,.08);keep();run.phase==='prep'?prep():camp();scrollTo(0,y);return $('#'+id)?.focus({preventScroll:true})}
 else if(a==='home')run=null;
 else if(a==='roll'){E.reroll(run);tune([600,800,700],.04)}
 else if(a==='relic'){const p=FX.at(b),t=E.AUGS[b.dataset.k][2];E.takeRelic(run,b.dataset.k);FX.burst(p.x,p.y,{n:40+t*30,k:'star',c:[['#8fc0ff','#fff'],['#ff8a1c','#ffd23f'],['#e14bff','#ffd23f','#fff']][t],v:420});FX.flash(['#8fc0ff','#ff8a1c','#c040ff'][t],.35,.4);tune([523,784,1047,1319].slice(0,2+t),.07)}
 else if(a==='day'){if(!E.nextDay(run))return;opened.clear();reveal=true;keep();const y=scrollY;camp();return scrollTo(0,y)}
 else if(a==='down'){E.descend(run);opened.clear();sel=0;logs=[];tune([392,330,262],.08)}
 else if(a==='cash'){E.cashout(run);settle();tune([523,659,784,1047,1319],.09)}
 else if(a==='potion'||a==='buy'||a==='unbuy'){a==='potion'?E.potion(run):E.trade(run,i,a==='buy'?1:-1);const p=FX.at(b);if(a==='potion')FX.burst(p.x,p.y,{n:16,c:['#7fe07a','#fff'],g:-200,v:140});else FX.burst(p.x,p.y,{n:8,c:['#ffd23f'],v:180});beep(a==='buy'?660:440,.08);keep();const y=scrollY;camp();scrollTo(0,y);const id=b.id;return id&&$('#'+id)?.focus({preventScroll:true})}
 keep();view();
});
document.addEventListener('toggle',ev=>{const k=ev.target.dataset?.k;if(k&&ev.target.matches('details'))ev.target.open?opened.add(k):opened.delete(k)},true);
document.addEventListener('keydown',ev=>{if(ev.ctrlKey||ev.metaKey||ev.altKey||ev.repeat||!run||run.phase!=='battle'||$('#help').open||busy||Tut.on)return;
 const t={Digit1:0,Digit2:1,Digit3:2}[ev.code],k={KeyA:'sell',KeyS:'hold',KeyD:'water',KeyF:'skill'}[ev.code];wake();if(t!==undefined){sel=t;paint()}else if(k)doAct(k)});
FX.init($('#pc'));document.fonts?.ready.then(()=>{if(!busy)chart(1)});
view();
}
