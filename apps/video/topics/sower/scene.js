const HOLD={};
const PU="#5B2C9F",INK="#2A1A4A",N=["Road","Rock","Thorns","Good soil"],CO=["#C2410C","#1E66D0","#C42A78","#2E7D32"],SO=["#FFEBDD","#E1ECFC","#FBE1EE","#E3F4E4"],PX=i=>90+i*442,PW=414;
const tx=(x,y,s,c,t,o="")=>`<text x="${x}" y="${y}" font-size="${s}" fill="${c}" ${o}>${t}</text>`,mid='text-anchor="middle"';
// plant parts: base at 0,0 growing up; roots growing down
const leaf=(y,d,c,s=1)=>`<path d="M0 ${y}q${d*40*s}-${44*s} ${d*62*s}-${22*s}q${-d*24*s} ${34*s} ${-d*62*s} ${22*s}" fill="${c}"/>`;
const sprout=c=>`<path d="M0 0Q-5-60 0-120" stroke="${c}" stroke-width="10" fill="none" stroke-linecap="round"/>${leaf(-50,-1,c)}${leaf(-78,1,c)}${leaf(-112,-1,c,.7)}${leaf(-114,1,c,.7)}`;
const wheat=()=>{let g="";for(let i=0;i<6;i++)g+=`<ellipse cx="-13" cy="${-205-i*19}" rx="9" ry="14" transform="rotate(-28 -13 ${-205-i*19})" fill="#F5B21F"/><ellipse cx="13" cy="${-205-i*19}" rx="9" ry="14" transform="rotate(28 13 ${-205-i*19})" fill="#FFD23F"/>`;return `<path d="M0 0V-310" stroke="#4CAF50" stroke-width="9" stroke-linecap="round"/>${leaf(-60,-1,"#4CAF50")}${leaf(-110,1,"#4CAF50")}<ellipse cy="-326" rx="9" ry="16" fill="#F5B21F"/>${g}`};
const root=(l,c="#F6E3C5")=>`<path d="M0 0Q8 ${l*.5} 0 ${l}M0 ${l*.25}Q-26 ${l*.4}-38 ${l*.7}M0 ${l*.35}Q28 ${l*.5} 40 ${l*.8}" stroke="${c}" stroke-width="7" fill="none" stroke-linecap="round"/>`;
const seed=(x,y,s=1)=>`<ellipse cx="${x}" cy="${y}" rx="${9*s}" ry="${13*s}" transform="rotate(35 ${x} ${y})" fill="#F5B21F" stroke="#A86A12" stroke-width="${3*s}"/>`;
const vine=d=>{const q=`M${d*70} 0C${d*110}-90 ${d*20}-120 ${d*60}-190S${d*-26}-220 ${d*8}-265`;let sp="";[[88,-50],[70,-105],[50,-150],[52,-195],[20,-230]].forEach(([x,y],i)=>sp+=`<path d="M${d*x} ${y+10}l${(i%2?-1:1)*26}-16 ${i%2?20:-20}-6Z" fill="#6B3FA0"/>`);return `<path d="${q}" stroke="#6B3FA0" stroke-width="13" fill="none" stroke-linecap="round" pathLength="1" stroke-dasharray="1" class="vn"/><g class="vs">${sp}</g>`};
const bird=id=>`<g id="${id}"><path d="M-46 0Q-30-34 8-28 34-26 44-6L70 2 44 10Q30 36-10 30-38 26-46 0L-86-16-78 12Z" fill="#3E1B72"/><circle cx="24" cy="-8" r="5" fill="#fff"/><g id="${id}w"><path d="M-22-10Q-40-74-84-78-60-20 6 2Z" fill="${PU}"/></g></g>`;
function panel(k,i){const G=400,b=G-10,c=PW/2;
 const soil=[`<rect y="${G}" width="${PW}" height="200" fill="#A06A3C"/><rect y="${G-14}" width="${PW}" height="58" fill="#E2C08D"/><path d="M0 ${G+20}H${PW}" stroke="#C79E63" stroke-width="6" stroke-dasharray="40 26"/>`,
 `<rect y="${G}" width="${PW}" height="200" fill="#8F95A6"/><path d="M0 ${G+46}L70 ${G+36} 130 ${G+62} 210 ${G+34} 300 ${G+58} ${PW} ${G+38}V600H0Z" fill="#767D92"/><path d="M40 ${G+110}l70-22 60 40M210 ${G+80}l80 44 70-20M90 ${G+170}l100-14 90 26" stroke="#9FA6B8" stroke-width="7" fill="none" stroke-linejoin="round"/><path d="M0 ${G-10}H${PW}V${G+36}L300 ${G+48} 210 ${G+26} 130 ${G+52} 70 ${G+28} 0 ${G+38}Z" fill="#9A6236"/>`,
 `<rect y="${G-10}" width="${PW}" height="220" fill="#7B4B28"/>`,
 `<rect y="${G-10}" width="${PW}" height="220" fill="#5F3719"/><g fill="#7B4B28"><circle cx="60" cy="${G+60}" r="9"/><circle cx="340" cy="${G+40}" r="8"/><circle cx="110" cy="${G+150}" r="11"/><circle cx="310" cy="${G+140}" r="9"/></g>`][i];
 const life=[`<g id="${k}s0">${seed(130,G-18)}${seed(205,G-16)}${seed(285,G-18)}</g>${bird(k+"b0")}${bird(k+"b1")}`,
 `<g id="${k}sun"><circle r="46" fill="#FFD23F"/><g stroke="#F5B21F" stroke-width="9" stroke-linecap="round">${[0,45,90,135,180,225,270,315].map(a=>`<path d="M0-62V-80" transform="rotate(${a})"/>`).join("")}</g></g><g id="${k}r1">${root(34)}</g><g id="${k}p1"><g id="${k}p1g">${sprout("#4CAF50")}</g><g id="${k}p1d">${sprout("#B08A4A")}</g></g>`,
 `<g id="${k}r2">${root(100)}</g><g id="${k}p2"><g id="${k}p2g">${sprout("#4CAF50")}</g><g id="${k}p2d">${sprout("#A9A56B")}</g></g><g transform="translate(${c} ${b})">${vine(1)}${vine(-1)}</g>`,
 [-105,0,105].map((d,j)=>`<g transform="translate(${c+d} ${b})"><g id="${k}q${j}">${root(140+j%2*20)}</g><g id="${k}w${j}">${wheat()}</g></g>`).join("")][i];
 return `<g id="${k}${i}"><clipPath id="${k}c${i}"><rect width="${PW}" height="600" rx="30"/></clipPath><g clip-path="url(#${k}c${i})"><rect width="${PW}" height="600" fill="#DDF0FB"/>${soil}${life}</g><rect width="${PW}" height="600" rx="30" fill="none" stroke="${CO[i]}" stroke-width="8"/><rect x="${c-120}" y="-36" width="240" height="72" rx="36" fill="${CO[i]}"/>${tx(c,15,42,"#fff",N[i],mid)}</g>`}
const MEAN=[["Hears it, but it’s","snatched away"],["Joy at first,","but no root"],["Crowded out by","worry and wanting"],["Hears it, accepts it,","bears fruit"]],VER=["v. 15","vv. 16–17","vv. 18–19","v. 20"],ASK=["Am I really","listening?","Are my roots","going deep?","What is crowding","God out?","What fruit is","growing in me?"];
const heart="M0 30C-16-4-74-6-74 48-74 96-22 122 0 152 22 122 74 96 74 48 74-6 16-4 0 30Z";
function farmer(){return `<g id="farm"><path d="M-70 150L-54-60Q-50-100 0-100 50-100 54-60L70 150Z" fill="#F58A1F"/><path d="M-62 40H62L64 62H-64Z" fill="#C2410C"/><ellipse cx="-26" cy="154" rx="26" ry="11" fill="#8A5A34"/><ellipse cx="26" cy="154" rx="26" ry="11" fill="#8A5A34"/><path d="M-50-80L46 20" stroke="#7A4A24" stroke-width="9"/><path d="M22 4h70l-10 66q-25 16-50 0Z" fill="#D9A760" stroke="#7A4A24" stroke-width="5"/><path d="M44-64L70 0" stroke="#D9761A" stroke-width="32" stroke-linecap="round"/><circle cx="72" cy="8" r="16" fill="#C68642"/><g id="arm"><path d="M0 0L-74 26" stroke="#D9761A" stroke-width="32" stroke-linecap="round"/><circle cx="-90" cy="32" r="17" fill="#C68642"/></g><circle cy="-146" r="50" fill="#C68642"/><path d="M-50-140Q-46-88 0-86 46-88 50-140 38-116 0-124-38-116-50-140Z" fill="#2B1B14"/><path d="M-54-140Q-60-206 0-206 60-206 54-140L68-90Q52-100 50-156 0-180-50-156-52-100-68-90Z" fill="#FFF3DC"/><path d="M-51-162Q0-186 51-162" stroke="${PU}" stroke-width="10" fill="none"/><g fill="${INK}"><circle cx="-18" cy="-146" r="6"/><circle cx="18" cy="-146" r="6"/></g><path d="M-12-114q12 10 24 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`}
function markup(){let fly="",dots="";for(let i=0;i<16;i++)fly+=`<g id="sd${i}">${seed(0,0,1.5)}</g>`;
 [30,60,100].forEach((n,k)=>{for(let i=0;i<n;i++)dots+=`<g id="g${k}_${i}" transform="translate(${560+k*430+(i%10)*36} ${735-Math.floor(i/10)*46})"><ellipse rx="12" ry="17" transform="rotate(20)" fill="${i%2?"#F5B21F":"#FFC93A"}" stroke="#A86A12" stroke-width="2.5"/></g>`;dots+=`<text id="ct${k}" x="${722+k*430}" y="850" text-anchor="middle" font-size="76" fill="${CO[3]}"></text>`});
 const H=(id,t)=>`<g id="${id}">${tx(90,102,66,PU,t)}</g>`,src=(id,t)=>`<g id="${id}"><text class="n" x="90" y="938" font-size="27" fill="#6E6386">${t}</text></g>`;
 return `<rect width="1920" height="1080" fill="#FFF8EA"/>
 <g id="s1"><circle cx="1500" cy="330" r="230" fill="#FFD23F" opacity=".25"/><circle cx="1500" cy="330" r="150" fill="#FFD23F"/><path d="M0 760Q700 660 1920 740V1080H0Z" fill="#8A5630"/><path d="M0 830Q800 740 1920 820V1080H0Z" fill="#6F4322"/><g stroke="#A06A3C" stroke-width="7" fill="none"><path d="M-20 880Q900 790 1940 870M-20 940Q900 860 1940 930"/></g><g transform="translate(1330 610) scale(1.25)">${farmer()}</g>${fly}
 <g id="h1"><text x="110" y="265" font-size="150" style="font-weight:700" fill="${PU}">The Sower</text>${tx(114,350,58,INK,"Same seed. Four results. Why?")}</g>${N.map((n,i)=>`<g id="ch${i}"><rect x="-105" y="-40" width="210" height="80" rx="40" fill="${CO[i]}"/>${tx(0,14,40,"#fff",n,mid)}</g>`).join("")}</g>
 <g id="s24">${[0,1,2,3].map(i=>panel("a",i)).join("")}${H("h2","Where did the seed land?")}${H("h4","What does each soil mean?")}
 ${[0,1,2,3].map(i=>`<g id="mn${i}"><rect x="${PX(i)}" y="735" width="${PW}" height="170" rx="26" fill="${SO[i]}" stroke="${CO[i]}" stroke-width="5"/>${tx(PX(i)+PW/2,795,40,INK,MEAN[i][0],mid)}${tx(PX(i)+PW/2,845,40,CO[i],MEAN[i][1],mid)}<text class="n" x="${PX(i)+PW/2}" y="886" font-size="27" text-anchor="middle" fill="#6E6386">Mark 4, ${VER[i]}</text></g>`).join("")}${src("src2","Mark 4:3–8. Soil cutaways are illustrations.")}${src("src4","Meanings from Mark 4:14–20")}</g>
 <g id="s3">${H("h3","Jesus explains the story")}<g id="eq1"><rect x="90" y="190" width="830" height="640" rx="40" fill="#fff" stroke="${PU}" stroke-width="7"/><g transform="translate(285 440) scale(6)">${seed(0,0)}</g>${tx(285,670,54,INK,"The seed",mid)}<g id="eqb">${tx(505,470,120,PU,"=",mid)}<g transform="translate(735 440)"><path d="M0-70Q-60-110-130-84V74Q-60 48 0 88 60 48 130 74V-84Q60-110 0-70Z" fill="#FFF8EA" stroke="${PU}" stroke-width="11" stroke-linejoin="round"/><path d="M0-70V88M-98-38q40-10 70 6M-98 2q40-10 70 6M98-38q-40-10-70 6M98 2q-40-10-70 6" stroke="${PU}" stroke-width="8" fill="none" stroke-linecap="round"/></g>${tx(735,670,54,INK,"God’s word",mid)}<text class="n" x="505" y="770" font-size="36" text-anchor="middle" fill="#6E6386">“The farmer sows the word.” Mark 4:14</text></g></g>
 <g id="eq2"><rect x="1000" y="190" width="830" height="640" rx="40" fill="#fff" stroke="#F58A1F" stroke-width="7"/>${[0,1,2,3].map(i=>`<g id="ht${i}"><path d="${heart}" fill="${CO[i]}"/></g>`).join("")}${tx(1415,670,54,INK,"The soils = how we respond",mid)}<text class="n" x="1415" y="770" font-size="36" text-anchor="middle" fill="#6E6386">Four ways to hear the same message</text></g>${src("src3","Mark 4:14–20 (World English Bible)")}</g>
 <g id="s5">${H("h5","How much did the good soil grow?")}<g id="one"><g transform="translate(260 718) scale(2.2)">${seed(0,0)}</g>${tx(260,850,76,INK,"1",mid)}<text class="n" x="260" y="900" font-size="32" text-anchor="middle" fill="#6E6386">seed sown</text></g><path d="M90 772H1830" stroke="${INK}" stroke-width="5"/>${dots}${src("src5","Mark 4:8, 20. Each group shows the return from one seed.")}</g>
 <g id="s6"><g id="h6">${tx(960,180,92,PU,"The seed never changed.",mid)}</g><g id="h6b">${tx(960,295,92,"#C2410C","The soil did.",mid)}</g><g id="q6"><text x="960" y="210" text-anchor="middle" font-size="120" style="font-weight:700" fill="${PU}">What kind of soil am I?</text></g>
 ${[0,1,2,3].map(i=>`<g id="ask${i}"><rect x="${PX(i)}" y="330" width="${PW}" height="230" rx="30" fill="${SO[i]}" stroke="${CO[i]}" stroke-width="6"/><rect x="${PX(i)+PW/2-110}" y="298" width="220" height="64" rx="32" fill="${CO[i]}"/>${tx(PX(i)+PW/2,343,38,"#fff",N[i],mid)}${tx(PX(i)+PW/2,440,46,INK,ASK[i*2],mid)}${tx(PX(i)+PW/2,500,46,INK,ASK[i*2+1],mid)}</g>`).join("")}
 <g id="theo">${M.theo}</g><g id="nia">${M.nia}</g><g id="lg"><g transform="scale(2.7)">${M["logo-lockup"]}</g><text class="n" x="310" y="232" text-anchor="middle" font-size="38" fill="#6E6386">Read it this week: Mark 4:1–20</text></g></g>
 <g id="mk" transform="translate(1755 34) scale(1.25)">${M["logo-mark"]}</g>`}
function vis(id,v){op(id,v);$(id).style.display=v>0?"":"none"}
function gs(id,x,y,g,r=0){$(id).setAttribute("transform",`translate(${x} ${y}) rotate(${r.toFixed(2)}) scale(${(.6+.4*g).toFixed(3)} ${Math.max(.001,g).toFixed(3)})`);op(id,g>.01?1:0)}
function draw(t){const st=[0,0,...[2,3,4,5,6].map(i=>S(i,1)-.4)],c=PW/2,b=390,k="a";
 vis("s1",1-P(st[2]-.3,.3));vis("s3",W(st[3],st[4],.3));vis("s5",W(st[5],st[6],.3));vis("s6",P(st[6],.3));vis("s24",Math.max(W(st[2],st[3],.3),W(st[4],st[5],.3)));
 // 1: farmer throwing seed
 op("h1",P(.05,.5));const sw=Math.sin(t*2.4);tr("arm",-44,-64,1,-10+sw*42);tr("farm",0,0,1,sw*1.5);
 for(let i=0;i<16;i++){const u=(t*.55+rnd(i)*.9)%1;tr("sd"+i,1190-u*(260+rnd(i+5)*400),590-Math.sin(u*Math.PI*.8)*(110+rnd(i+9)*120)+u*u*200,1,u*400);op("sd"+i,u<.92?1:0)}
 [0,1,2,3].forEach(i=>tr("ch"+i,215+(i%2)*240,455+(i>>1)*105,Math.max(.001,pop(S(1,1)+2.2+i*.25,.45))));
 // 2 and 4 share the same four panels in the same places
 const four=t>=st[4]-.05;op("h2",four?0:1);op("src2",four?0:1);op("h4",four?1:0);op("src4",four?1:0);
 const at4=[1,2,3,4].map(l=>S(4,l)),at2=[S(2,1),S(2,2),S(2,4),S(2,5)];
 [0,1,2,3].forEach(i=>{op(k+i,four?(t>E(4,4)?1:mix(.38,1,W(at4[i]-.15,i<3?at4[i+1]:E(4,4)+9,.35))):.28+.72*P(at2[i]-.15,.4));
  const mp=four?P(at4[i]+.4,.5):0;op("mn"+i,mp);$("mn"+i).setAttribute("transform",`translate(0 ${(1-mp)*40})`);$(k+i).setAttribute("transform",four?`translate(${PX(i)+PW*.05} 172) scale(.9)`:`translate(${PX(i)} 200)`)});
 const r0=four?at4[0]+1.4:S(2,1)+1.1;
 [0,1].forEach(j=>{const a=P(r0+j*.3,.9),l=P(r0+1.7+j*.2,.9),x=mix(-120,150+j*120,a)+l*380,y=mix(90,348,a)-l*330,peck=a>=1&&l<=0?Math.sin(t*16+j)*12:0;tr(k+"b"+j,x,y,1,peck+(a<1?12:0)-(l>0?15:0));$(k+"b"+j+"w").setAttribute("transform",`scale(1 ${(a<1||l>0)?Math.sin(t*20+j).toFixed(2):.35})`)});
 op(k+"s0",1-P(r0+1.2,.4));
 const g1=four?P(at4[1]+.1,.9):P(S(2,2)+1.5,1.3),w1=four?P(at4[1]+2.6,1.1):P(S(2,3)+.5,1.2);gs(k+"p1",c,b,g1*1.45,w1*72);op(k+"p1g",1-w1);op(k+"p1d",w1);gs(k+"r1",c,b,g1);
 tr(k+"sun",325,mix(-90,105,four?P(at4[1]+1.6,.9):P(S(2,3)-.1,.8)),1+.05*Math.sin(t*4),t*14);
 const g2=four?P(at4[2]+.1,.8):P(S(2,4)+.2,.9),v2=four?P(at4[2]+1,1.7):P(S(2,4)+1.2,1.6);gs(k+"p2",c,b,g2*(1.35-.4*v2),v2*-12);op(k+"p2g",1-v2);op(k+"p2d",v2);gs(k+"r2",c,b,g2);
 document.querySelectorAll("#art .vn").forEach(e=>{e.setAttribute("stroke-dashoffset",(1-v2).toFixed(3));e.setAttribute("opacity",v2>.01?1:0)});document.querySelectorAll("#art .vs").forEach(e=>e.setAttribute("opacity",cl(v2*3-2)));
 [0,1,2].forEach(j=>{const g=four?P(at4[3]+.1+j*.25,1.3):P(S(2,5)+.4+j*.3,1.5);gs(k+"w"+j,0,0,g*(j==1?1.02:.9),Math.sin(t*1.8+j)*2*g);gs(k+"q"+j,0,0,g)});
 // 3
 [["eq1",S(3,1)-.1],["eq2",S(3,2)-.1]].forEach(([i,a])=>{const p=P(a,.5);op(i,p);$(i).setAttribute("transform",`translate(0 ${(1-p)*50})`)});
 op("eqb",P(S(3,1)+2.9,.5));
 [0,1,2,3].forEach(i=>tr("ht"+i,1130+i*190,330+Math.sin(t*2+i)*8,Math.max(.001,pop(S(3,2)+.3+i*.4,.5)*1.05)));
 // 5
 const a5=[S(5,1)+1.6,S(5,2),S(5,3)+.2];op("one",P(S(5,1)-.2,.4));
 [30,60,100].forEach((n,j)=>{const m=Math.round(cl((t-a5[j])/(.9+j*.15))*n);for(let i=0;i<n;i++)$(`g${j}_${i}`).style.display=i<m?"":"none";$("ct"+j).textContent=m?m+"×":""});
 // 6
 const q=S(6,2)+1.4;op("h6",P(S(6,1)-.1,.4)*(1-P(q-.3,.3)));op("h6b",P(S(6,1)+1.5,.35)*(1-P(q-.3,.3)));op("q6",P(q,.4));
 [0,1,2,3].forEach(i=>{const p=P(E(6,2)+.2+i*.45,.45);op("ask"+i,p);$("ask"+i).setAttribute("transform",`translate(0 ${(1-p)*40})`)});
 const bob=Math.sin(t*2.6)*6;tr("theo",120,590+bob+(1-P(S(6,1)+.2,.6))*500,2.95);tr("nia",1450,585-bob+(1-P(S(6,1)+.35,.6))*500,2.95);
 const lp=P(E(6,2)+2.4,.6);op("lg",lp);tr("lg",650,640+(1-lp)*40);op("mk",t<st[2]||t>st[6]?0:1);
}
