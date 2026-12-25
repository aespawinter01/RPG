// 그림: 도트 그림(sprites.js)을 화면에 놓는다. 원본 벡터 그림은 저장소의 tools/에 있다.
const E=Engine,$=s=>document.querySelector(s);
const PIX={};
function pixUrl(n){if(PIX[n])return PIX[n];const CH='0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ',[,,w,h,,pal,s]=SPRITES[n],cv=document.createElement('canvas');cv.width=w;cv.height=h;const g=cv.getContext('2d');let i=0;
 for(let q=0;q<s.length;q+=2){let run=CH.indexOf(s[q+1]);const v=s[q]==='.'?-1:CH.indexOf(s[q]);if(v>=0)g.fillStyle=pal.slice(v*7,v*7+7);while(run>0){const x=i%w,y=i/w|0,n=Math.min(run,w-x);if(v>=0)g.fillRect(x,y,n,1);i+=n;run-=n}}
 return PIX[n]=cv.toDataURL()}
const spr=(n,cls='')=>{const[x,y,w,h,c]=SPRITES[n];return`<image class="px ${cls}" href="${pixUrl(n)}" x="${x}" y="${y}" width="${w*c}" height="${h*c}" preserveAspectRatio="none"/>`};
const shade=(w)=>`<path d="M${-w} -2H${w}V3H${-w}ZM${-w+9} -6H${w-9}V7H${-w+9}Z" fill="#0004"/>`;
// 무기는 주가에 따라 9단계 크기로 바뀐다. 마지막 칸은 상장폐지 때의 종이 무기
const weaponSize=(k,paper)=>paper?WEAPON_SIZE.length:WEAPON_SIZE.reduce((b,v,i)=>Math.abs(v-k)<Math.abs(WEAPON_SIZE[b]-k)?i:b,0);
const hero=(c,k=1,paper=false,cls='')=>`${shade(45)}${spr('h'+c)}${spr('w'+c+'_'+weaponSize(k,paper),cls)}`;
const mini=c=>`<svg viewBox="-94 -200 210 212" aria-hidden="true">${hero(c,1)}</svg>`;
const foeSvg=(f,i,on)=>{const big=f.k<8;return`<g class="fit" id="f${i}" ${on?'':'style="display:none"'}>${shade(big?90:63)}<g id="fb${i}">${spr('m'+f.k)}</g></g>`};
const scene=(f,foes,tg)=>`<svg viewBox="0 0 800 360" preserveAspectRatio="xMidYMax slice" aria-label="용사와 ${E.ENEMIES[f].n} 무리의 전투" role="img">${spr('b'+f)}<g transform="translate(235 322)"><g class="fit"><g id="hero"></g></g></g><g transform="translate(570 322)">${[0,2,1].map(i=>foeSvg(foes[i],i,i===tg)).join('')}</g></svg>`;
const MERC=[0,1,2,3].map(i=>`<svg viewBox="-2 -6 68 78" aria-hidden="true">${spr('c'+i)}</svg>`);
const speakerPic=i=>`<svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" fill="${E.T.speakers[i].f}"/><rect y="34" width="44" height="10" fill="#0003"/>${spr('s'+i)}</svg>`;
const poster=c=>`<svg viewBox="0 0 1200 460" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">${spr('post')}<g class="cd">${spr('cd')}</g><g transform="translate(905 420) scale(1.5)">${hero(c,c?1.65:1.2)}</g><g transform="translate(1100 415) scale(.8)">${shade(80)}${spr('m0')}</g></svg>`;
