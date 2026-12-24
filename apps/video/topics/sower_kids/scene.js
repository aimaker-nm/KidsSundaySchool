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
const heart="M0 30C-16-4-74-6-74 48-74 96-22 122 0 152 22 122 74 96 74 48 74-6 16-4 0 30Z";
function farmer(){return `<g id="farm"><path d="M-70 150L-54-60Q-50-100 0-100 50-100 54-60L70 150Z" fill="#F58A1F"/><path d="M-62 40H62L64 62H-64Z" fill="#C2410C"/><ellipse cx="-26" cy="154" rx="26" ry="11" fill="#8A5A34"/><ellipse cx="26" cy="154" rx="26" ry="11" fill="#8A5A34"/><path d="M-50-80L46 20" stroke="#7A4A24" stroke-width="9"/><path d="M22 4h70l-10 66q-25 16-50 0Z" fill="#D9A760" stroke="#7A4A24" stroke-width="5"/><path d="M44-64L70 0" stroke="#D9761A" stroke-width="32" stroke-linecap="round"/><circle cx="72" cy="8" r="16" fill="#C68642"/><g id="arm"><path d="M0 0L-74 26" stroke="#D9761A" stroke-width="32" stroke-linecap="round"/><circle cx="-90" cy="32" r="17" fill="#C68642"/></g><circle cy="-146" r="50" fill="#C68642"/><path d="M-50-140Q-46-88 0-86 46-88 50-140 38-116 0-124-38-116-50-140Z" fill="#2B1B14"/><path d="M-54-140Q-60-206 0-206 60-206 54-140L68-90Q52-100 50-156 0-180-50-156-52-100-68-90Z" fill="#FFF3DC"/><path d="M-51-162Q0-186 51-162" stroke="${PU}" stroke-width="10" fill="none"/><g fill="${INK}"><circle cx="-18" cy="-146" r="6"/><circle cx="18" cy="-146" r="6"/></g><path d="M-12-114q12 10 24 0" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`}
HOLD[12]=1.7;HOLD[13]=2;
const Z=i=>i*1900,PXS=[900,1220,1540],big=(id,a,x,y,s,c,st)=>`<g id="${id}"><text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" style="font-weight:700" fill="${c}" stroke="${st}" stroke-width="18" stroke-linejoin="round" paint-order="stroke">${a}</text></g>`;
const kseed=id=>`<g id="${id}"><ellipse rx="25" ry="34" fill="#F5B21F" stroke="#A86A12" stroke-width="5"/><g fill="#2A1A4A"><circle cx="-8" cy="-4" r="4"/><circle cx="8" cy="-4" r="4"/></g><path d="M-7 8q7 7 14 0" stroke="#2A1A4A" stroke-width="3.5" fill="none" stroke-linecap="round"/></g>`;
const cloud=(id)=>`<g id="${id}" fill="#fff" opacity=".9"><circle r="60"/><circle cx="75" cy="-30" r="82"/><circle cx="165" cy="-10" r="68"/><rect x="-40" y="-8" width="260" height="68" rx="34"/></g>`;
const rock=(x,y,s,c)=>`<path transform="translate(${x} ${y}) scale(${s})" d="M-90 40Q-104-30-50-52T40-58 96 0 84 44Z" fill="${c}"/>`;
const flower=(x,y,c)=>`<g transform="translate(${x} ${y})"><path d="M0 0V-44" stroke="#3E8A3A" stroke-width="7"/>${[0,72,144,216,288].map(a=>`<circle cx="0" cy="-15" r="11" fill="${c}" transform="translate(0 -52) rotate(${a})"/>`).join("")}<circle cy="-52" r="9" fill="#FFD23F"/></g>`;
const fence=x=>`<g stroke="#B98552" stroke-width="16" stroke-linecap="round"><path d="M${x} 640V720M${x+130} 640V720M${x+260} 640V720M${x-30} 664H${x+290}M${x-30} 696H${x+290}"/></g>`;
function markup(){
 const S3=(z,n)=>[0,1,2].map(j=>kseed(`sd${z}_${j}`)).join("");
 let hills="";for(let i=-1;i<8;i++)hills+=`<ellipse cx="${i*900+300}" cy="760" rx="640" ry="${230+(i%2)*60}" fill="${i%2?"#A6DA84":"#93CE74"}"/>`;
 return `<defs><linearGradient id="sky" x2="0" y2="1"><stop stop-color="#7CC8F2"/><stop offset="1" stop-color="#E9F8FF"/></linearGradient></defs><rect width="1920" height="1080" fill="url(#sky)"/><rect id="hot" width="1920" height="1080" fill="#FFC46B"/>
 ${cloud("cl0")}${cloud("cl1")}${cloud("cl2")}<g id="sun"><g id="rays" stroke="#F5B21F" stroke-width="16" stroke-linecap="round">${[...Array(12)].map((_,i)=>`<path d="M0-118V-152" transform="rotate(${i*30})"/>`).join("")}</g><circle r="96" fill="#FFD23F"/><g fill="#2A1A4A"><circle cx="-30" cy="-10" r="9"/><circle cx="30" cy="-10" r="9"/></g><path d="M-26 22q26 26 52 0" stroke="#2A1A4A" stroke-width="7" fill="none" stroke-linecap="round"/><g fill="#F58A8A" opacity=".6"><circle cx="-52" cy="14" r="13"/><circle cx="52" cy="14" r="13"/></g></g>
 <g id="far">${hills}</g>
 <g id="cam"><path d="M-400 700Q300 670 1000 695T2600 690 4400 695 6200 685 8400 700 9400 690 10600 700V1200H-400Z" fill="#74BE52"/><path d="M-400 905Q800 875 2200 900T5000 895 8400 900 9400 890 10600 900V1200H-400Z" fill="#5FA843"/>
 ${fence(1400)}${flower(700,800,"#E84393")}${flower(1180,850,"#F97316")}${flower(1560,820,"#5B2C9F")}${flower(250,880,"#fff")}
 <g transform="translate(${Z(1)} 0)"><rect x="560" y="735" width="1240" height="150" rx="75" fill="#D9B27A"/><rect x="560" y="735" width="1240" height="120" rx="60" fill="#EBCB98"/><path d="M640 775H1720M640 822H1720" stroke="#CDA468" stroke-width="9" stroke-dasharray="70 34" stroke-linecap="round"/>${flower(480,860,"#E84393")}</g>
 <g transform="translate(${Z(2)} 0)">${rock(700,770,1.3,"#8088A0")}${rock(1730,770,1.35,"#8088A0")}<path d="M640 850Q680 745 860 752T1220 742 1600 752 1810 850Q1500 920 1200 912T640 850Z" fill="#9AA1B5"/><path d="M800 778Q1200 752 1650 780 1500 812 1200 812T800 778Z" fill="#A4693A"/><path d="M760 850l90-22 70 34M1100 866l110-24 90 30M1480 852l100-20 60 26" stroke="#7D859B" stroke-width="9" fill="none" stroke-linejoin="round"/></g>
 <g transform="translate(${Z(3)} 0)"><ellipse cx="1220" cy="820" rx="620" ry="88" fill="#7B4B28"/></g>
 <g transform="translate(${Z(4)} 0)"><ellipse cx="1220" cy="826" rx="720" ry="104" fill="#5F3719"/><path d="M620 806Q1220 760 1820 806M600 846Q1220 806 1840 846" stroke="#7B4B28" stroke-width="10" fill="none"/></g>
 ${PXS.map((x,j)=>`<g transform="translate(${Z(2)+x} 782)"><g id="rp${j}"><g id="rg${j}">${sprout("#4CAF50")}</g><g id="rd${j}">${sprout("#B08A4A")}</g></g></g><g transform="translate(${Z(3)+x} 800)"><g id="tp${j}"><g id="tg${j}">${sprout("#4CAF50")}</g><g id="td${j}">${sprout("#A9A56B")}</g></g><g transform="scale(1.75)">${vine(1)}${vine(-1)}</g></g>`).join("")}
 ${[...Array(11)].map((_,j)=>`<g transform="translate(${Z(4)+720+j*102} ${800+(j%2)*30})"><g id="wh${j}">${wheat()}</g></g>`).join("")}
 <g id="farmw">${farmer()}</g>${[0,1,2,3,4].map(z=>S3(z)).join("")}${bird("bd0")}${bird("bd1")}${bird("bd2")}</g>
 ${["Toss!","Toss!","Toss!"].map((w,i)=>big("ts"+i,w,900+i*330,[330,230,330][i],110,"#fff",["#C2410C","#1E66D0","#C42A78"][i])).join("")}
 ${big("gob","Gobble!",1220,290,170,"#fff","#5B2C9F")}${big("pp","Pop!",1220,330,190,"#FFD23F","#2E7D32")}${big("sq","Squeeze!",1220,300,170,"#E9D5FF","#5B2C9F")}${big("gr","Grow!",1220,210,190,"#FFD23F","#2E7D32")}
 <g id="book"><circle r="215" fill="#FFF3C4" opacity=".75"/><path d="M0-70Q-60-110-130-84V74Q-60 48 0 88 60 48 130 74V-84Q60-110 0-70Z" fill="#fff" stroke="${PU}" stroke-width="12" stroke-linejoin="round"/><path d="M0-70V88M-98-38q40-10 70 6M-98 2q40-10 70 6M98-38q-40-10-70 6M98 2q-40-10-70 6" stroke="${PU}" stroke-width="8" fill="none" stroke-linecap="round"/></g>
 <g id="kids"><g id="zuri">${M.zuri}</g><g id="pip">${M.pip}</g><path d="M-100 1100V850Q400 770 960 830T2020 880V1100Z" fill="#3E9A44"/><path d="M-100 1100V915Q500 840 1000 880T2020 910V1100Z" fill="#358A3B"/></g>
 <g id="hrt"><path d="${heart}" fill="#E84393" stroke="#fff" stroke-width="10"/></g>
 ${big("sm","small…",1330,560,80,"#fff","#1E66D0")}${big("tl","TALL!",1330,420,290,"#FFD23F","#C2410C")}
 ${big("title","The Farmer",1230,240,150,"#fff","#3E1B72")}${big("title2","and the Seeds",1230,395,150,"#fff","#3E1B72")}
 <g id="end"><rect x="-470" y="-190" width="940" height="390" rx="44" fill="#fff"/><g transform="translate(-345 -150) scale(3)">${M["logo-lockup"]}</g><text y="130" text-anchor="middle" font-size="54" fill="#5B2C9F">Read it: Mark 4:1–20</text></g>`}
function draw(t){
 let cx=0,mv=0;[3,4,5,6].forEach((s,i)=>{const p=P(S(s,1)-1.15,1.6);cx+=1900*p;if(p>0&&p<1)mv=1});
 $("cam").setAttribute("transform",`translate(${(-cx).toFixed(1)} 0)`);$("far").setAttribute("transform",`translate(${(-cx*.35).toFixed(1)} 0)`);
 [0,1,2].forEach(i=>tr("cl"+i,((150+i*720+t*9-cx*.12)%2300+2300)%2300-200,130+i%2*110,1));
 const hot=P(S(4,2)-.1,.8)*(1-P(S(5,1)-1.1,.8));op("hot",hot*.8);tr("sun",mix(1690,1450,hot),mix(170,215,hot),1+.6*hot+.02*Math.sin(t*4));$("rays").setAttribute("transform",`rotate(${t*14})`);
 // farmer
 const off=P(S(7,1)-1.1,1),step=mv?Math.sin(t*11):0,toss=[S(2,1)+1.9,S(3,1)-.05,S(4,1)-.05,S(5,1)-.05,S(6,1)-.05];
 $("farmw").setAttribute("transform",`translate(${(cx+mix(mix(-420,360,P(E(1,1)-.2,1.1)),-420,off)).toFixed(1)} ${(500-Math.abs(step)*22).toFixed(1)}) rotate(${(step*3).toFixed(2)}) scale(-1.6 1.6)`);
 let arm=10;const allT=[toss[0],toss[0]+.6,toss[0]+1.2,...toss.slice(1)];allT.forEach(a=>{const u=(t-a+.25)/.75;if(u>0&&u<1)arm+=70*Math.sin(u*Math.PI)});if(t>S(6,2)&&t<S(7,1)-1)arm=70+20*Math.sin(t*8);tr("arm",-44,-64,1,arm-20);tr("farm",0,0,1,0);
 // seeds
 const LY=[840,790,775,806,812];for(let z=0;z<5;z++)for(let j=0;j<3;j++){const a=toss[z]+(z==0?j*.6:j*.16),u=cl((t-a)/.8),x0=(z==0?0:Z(z))+500,x1=Z(z)+PXS[j],b=Math.abs(Math.sin(t*4+j))*7;
  const gone=[S(3,1)-1,S(3,2)+.55+j*.45,S(4,1)+1.75,S(5,1)+1.3,S(6,2)+.1][z];const vis=t>a&&t<gone;tr(`sd${z}_${j}`,mix(x0,x1,u),mix(430,LY[z],u)-Math.sin(u*Math.PI)*190-(u>=1?b:0),z==4?1+.0*j:1,u<1?u*500:Math.sin(t*4+j)*8);op(`sd${z}_${j}`,vis?1:0)}
 // birds
 [0,1,2].forEach(j=>{const r=S(3,2)-.35+j*.18,a=P(r,.75),l=P(r+2+j*.15,1),x=Z(1)+mix(2050,PXS[j]+75,a)-l*1500,y=mix(120,765,a)-l*750,pk=a>=1&&l<=0?Math.max(0,Math.sin((t-r)*13))*24:0;$("bd"+j).setAttribute("transform",`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(-pk).toFixed(1)}) scale(-1.7 1.7)`);$(`bd${j}w`).setAttribute("transform",`scale(1 ${a<1||l>0?Math.sin(t*21+j).toFixed(2):.35})`);op("bd"+j,t>r&&l<1?1:0)});
 const lp=(id,g,sc,r)=>{$(id).setAttribute("transform",`rotate(${r.toFixed(2)}) scale(${(sc*(.5+.5*g)).toFixed(3)} ${Math.max(.001,sc*g).toFixed(3)})`);op(id,g>.01?1:0)};
 [0,1,2].forEach(j=>{const g=pop(S(4,1)+1.75+j*.12,.55),w=P(S(4,2)+1.5+j*.15,1.3);lp("rp"+j,g,1.7,w*70+(1-w)*Math.sin(t*4+j)*4);op("rg"+j,1-w);op("rd"+j,w);
  const g2=pop(S(5,1)+1.3+j*.1,.5),v=P(S(5,2)-.1,1.3);lp("tp"+j,g2*(1-.3*v),1.7,(1-v)*Math.sin(t*4+j)*4+v*Math.sin(t*20)*1.5);op("tg"+j,1-v);op("td"+j,v)});
 const v=.38+.62*P(S(5,2)-.3,1.4);document.querySelectorAll("#art .vn").forEach(e=>{e.setAttribute("stroke-dashoffset",(1-v).toFixed(3));e.setAttribute("opacity",v>.01?1:0)});document.querySelectorAll("#art .vs").forEach(e=>e.setAttribute("opacity",cl(v*2-1)));
 for(let j=0;j<11;j++){const g=.34*pop(S(6,2)+.15+j*.02,.45)+.33*pop(S(6,2)+.8+j*.02,.45)+.33*pop(S(6,2)+1.45+j*.02,.45);lp("wh"+j,g*(.88+rnd(j)*.2),1.55,Math.sin(t*1.8+j*.6)*3*g)}
 const word=(id,a,b,x,y,wob=2)=>{const s=pop(a,.45);op(id,P(a,.1)*(1-P(b,.25)));$(id).setAttribute("transform",`translate(${x} ${y}) rotate(${(wob*Math.sin(t*11)).toFixed(2)}) scale(${Math.max(.01,s).toFixed(3)}) translate(${-x} ${-y})`)};
 [0,1,2].forEach(i=>word("ts"+i,toss[0]+i*.6,S(3,1)-1.2,900+i*330,[300,200,300][i]));word("gob",S(3,2)+.05,E(3,2)+.1,1220,240);word("pp",S(4,1)+1.7,S(4,2)-.1,1220,270);word("sq",S(5,2)+.05,E(5,2)+.2,1220,250);word("gr",S(6,2)+.3,S(7,1)-.6,1220,150);
 if(t>S(6,2)+.75&&t<S(7,1)-.7){const s=1+.12*pop(S(6,2)+.8)+.12*pop(S(6,2)+1.45);$("gr").setAttribute("transform",`translate(1220 150) scale(${s}) translate(-1220 -150)`)}
 const bk=pop(S(7,1)+.9,.55)*(1-P(S(8,1)-.5,.4));op("book",bk>0?1:0);tr("book",1330,300,Math.max(.001,bk*(1.25+.03*Math.sin(t*4))));
 const h=pop(S(7,2)+1.5,.55)*(1-P(S(8,1)-.5,.4));op("hrt",h>0?1:0);tr("hrt",520,170,Math.max(.001,h*(1.25+.08*Math.sin(t*6))));
 // kids
 const k0=1-P(E(1,1)+.05,.7),k1=P(S(7,1)-.8,.9),kk=Math.max(k0,k1),dn=P(S(8,1)+1.5,1.2),up=pop(S(8,2)+.25,.8),sz=t<S(8,1)?1:mix(mix(1,.45,dn),1.12,up),bn=Math.abs(Math.sin(t*3.2))*12*sz;$("kids").setAttribute("transform",`translate(0 ${((1-kk)*700).toFixed(1)})`);
 const kid=(id,x,by,s,p)=>tr(id,x-60*s*sz,by-130*s*sz-Math.abs(Math.sin(t*3.2+p))*12*sz,s*sz,Math.sin(t*2.2+p)*2);kid("zuri",380,885,3.5,0);kid("pip",780,t<S(3,1)?1500:885,3,1);
 word("sm",S(8,1)+1.8,S(8,2)-.05,1330,530,0);word("tl",S(8,2)+.3,S(8,3)-.1,1330,330);
 const ti=1-P(E(1,1),.4);["title","title2"].forEach((id,i)=>{op(id,ti*P(.05+i*.15,.4));const s=.85+.15*pop(.05+i*.15,.5);$(id).setAttribute("transform",`translate(1230 ${240+i*155}) scale(${s}) translate(-1230 ${-240-i*155})`)});
 const en=pop(S(8,3)+.7,.6);op("end",en>0?1:0);tr("end",1390,270,Math.max(.001,en));
}
