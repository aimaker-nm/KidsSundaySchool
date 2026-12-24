const HOLD={9:2.2,13:2.9};
const INK="#2A1A4A";
function person(id,o){ // origin = waist; head at y -130
 const arm=(s)=>`<g id="${id}a${s}"><path d="M0 0V62" stroke="${o.robe2}" stroke-width="28" stroke-linecap="round"/><circle cy="78" r="14" fill="${o.skin}"/></g>`;
 return `<g id="${id}">${o.long?`<path d="M-50-138Q-52-190 0-190 52-190 50-138L56-74Q0-52-56-74Z" fill="${o.hair}"/>`:""}
 <ellipse cx="-20" cy="116" rx="20" ry="9" fill="#8A5A34"/><ellipse cx="20" cy="116" rx="20" ry="9" fill="#8A5A34"/>
 <path d="M-56 112L-44-58Q-40-94 0-94 40-94 44-58L56 112Z" fill="${o.robe}"/>${o.sash?`<path d="M-30-90L-6-92 46 20 50 60Z" fill="${o.sash}"/>`:`<path d="M-50 6H50L51 24H-51Z" fill="${o.robe2}"/>`}
 ${arm(0)}${arm(1)}<g id="${id}h"><circle cy="-132" r="42" fill="${o.skin}"/>
 ${o.beard?`<path d="M-42-134Q-42-84 0-82 42-84 42-134 34-112 20-114 0-122-20-114-34-112-42-134Z" fill="${o.hair}"/>`:""}
 ${o.cloth?`<path d="M-46-126Q-52-184 0-184 52-184 46-126L58-84Q44-92 42-140 0-160-42-140-44-92-58-84Z" fill="${o.cloth}"/><path d="M-43-146Q0-166 43-146" fill="none" stroke="${o.band}" stroke-width="8"/>`:`<path d="M-43-128Q-48-182 0-182 48-182 43-128 34-152 6-158-24-156-43-128Z" fill="${o.hair}"/>`}
 <g fill="#F58A8A" opacity=".45"><circle cx="-27" cy="-120" r="7"/><circle cx="27" cy="-120" r="7"/></g>
 <g id="${id}e0" fill="${INK}"><circle cx="-15" cy="-134" r="5.5"/><circle cx="15" cy="-134" r="5.5"/></g>
 <path id="${id}e1" d="M-23-134q8 7 16 0M7-134q8 7 16 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>
 <g id="${id}e2"><g fill="#fff"><circle cx="-15" cy="-136" r="11"/><circle cx="15" cy="-136" r="11"/></g><g fill="${INK}"><circle cx="-15" cy="-136" r="5"/><circle cx="15" cy="-136" r="5"/></g><path d="M-27-152l14-6M27-152l-14-6" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>
 <path id="${id}m0" d="M-11-108q11 10 22 0" fill="none" stroke="${o.beard?"#fff":INK}" stroke-width="4" stroke-linecap="round"/><ellipse id="${id}m1" cy="-104" rx="8" ry="10" fill="#6B2430"/></g></g>`}
function face(id,e,m){[0,1,2].forEach(k=>op(id+"e"+k,e==k?1:0));op(id+"m0",m==0?1:0);op(id+"m1",m==1?1:0)}
function arms(id,l,r){tr(id+"a0",-38,-66,1,l);tr(id+"a1",38,-66,1,-r)}
const F=["f1","f2","f3"],FX=[40,185,320],NR=110,big=(id,a,x,y,s,c,st)=>`<g id="${id}"><text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" style="font-weight:700" fill="${c}" stroke="${st}" stroke-width="16" stroke-linejoin="round" paint-order="stroke">${a}</text></g>`;
function markup(){const g=(id,a,b,c)=>`<linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient>`;
 let stars="",rain="",drops="",wind="";for(let i=0;i<70;i++)stars+=`<circle id="st${i}" cx="${(rnd(i)*1920).toFixed(0)}" cy="${(rnd(i+200)*470).toFixed(0)}" r="${(2+rnd(i+400)*3.5).toFixed(1)}" fill="#FFF3C4"/>`;
 for(let i=0;i<NR;i++)rain+=`<path id="r${i}" d="M0 0L-22 60" stroke="#CFE3FF" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
 for(let i=0;i<36;i++)drops+=`<circle id="d${i}" r="${(7+rnd(i+70)*11).toFixed(0)}" fill="#DFF3FF"/>`;
 for(let i=0;i<7;i++)wind+=`<path id="w${i}" d="M0 0q110-34 230 0t230 0q70-14 70-52t-40-34-22 40" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".65"/>`;
 const cloud=(id,c)=>`<g id="${id}" fill="${c}"><circle cx="0" cy="0" r="95"/><circle cx="110" cy="-42" r="125"/><circle cx="250" cy="-22" r="112"/><circle cx="355" cy="14" r="82"/><rect x="-60" y="-10" width="460" height="104" rx="52"/></g>`;
 return `<defs>${g("dusk","#7B4FBF","#F58A1F","#FFD98A")}${g("dark","#1E1B3A","#38365F","#565C84")}${g("night","#1B1450","#3B2C8A","#7A62C4")}<radialGradient id="glow"><stop stop-color="#FFF3C4" stop-opacity=".7"/><stop offset="1" stop-color="#FFF3C4" stop-opacity="0"/></radialGradient></defs>
 <rect width="1920" height="1080" fill="url(#dusk)"/><g id="sun"><circle r="230" fill="url(#glow)"/><circle r="105" fill="#FFD23F"/></g>
 <rect id="skN" width="1920" height="1080" fill="url(#night)"/><g id="stars">${stars}</g><g id="moon"><circle r="260" fill="url(#glow)"/><circle r="88" fill="#FFF3C4"/><circle cx="-26" cy="-18" r="14" fill="#F0DFA0"/><circle cx="28" cy="26" r="20" fill="#F0DFA0"/></g>
 <rect id="skD" width="1920" height="1080" fill="url(#dark)"/><rect id="flash" width="1920" height="1080" fill="#C9CCF5"/>
 ${cloud("k0","#4B4A75")}${cloud("k1","#5B5A88")}${cloud("k2","#454470")}${cloud("k3","#666595")}${cloud("p0","#FFE3BF")}${cloud("p1","#FFD0A0")}
 <g id="cam"><path id="hills" d="M-1500 640Q-900 480-400 600T500 590 1200 560 1900 600 3400 560V900H-1500Z"/>
 <path id="wv0"/><g id="shore"><path d="M-1500 640Q-200 600 250 640 430 668 520 800V1300H-1500Z" fill="#F2CF8E"/><path d="M-1500 700Q-200 660 210 700 370 720 450 830V1300H-1500Z" fill="#E6B96F"/><g transform="translate(-75 650)"><path d="M0 0Q14-120-14-230" stroke="#8A5A34" stroke-width="26" fill="none" stroke-linecap="round"/><g fill="#4CAF50"><path d="M-14-230Q-110-290-190-200-90-240-14-230Z"/><path d="M-14-230Q70-310 160-220 60-250-14-230Z"/><path d="M-14-230Q-70-350-160-320-60-310-14-230Z"/><path d="M-14-230Q40-350 120-340 40-310-14-230Z"/></g></g></g>
 <g id="boat"><path d="M0-90V-560" stroke="#7A4A24" stroke-width="20" stroke-linecap="round"/><path d="M-190-530H190" stroke="#7A4A24" stroke-width="14" stroke-linecap="round"/><path id="sail" fill="#FFF3DC" stroke="#E6CFA4" stroke-width="5"/><g id="mark" opacity=".9"><circle cy="-430" r="34" fill="#FFD23F"/></g>
 <ellipse id="cush" cx="-425" cy="-158" rx="92" ry="50" fill="#E84393"/>
 ${person("f3",{skin:"#8D5524",hair:"#1F1410",robe:"#4CAF50",robe2:"#2E7D32",beard:1})}${person("f2",{skin:"#E0AC69",hair:"#5A3A1E",robe:"#F97316",robe2:"#C2410C",cloth:"#FFE3BF",band:"#C2410C"})}${person("f1",{skin:"#C68642",hair:"#2B1B14",robe:"#2F80ED",robe2:"#1E66D0",beard:1})}
 ${person("jz",{skin:"#C98F5E",hair:"#4A2C18",robe:"#FFFDF6",robe2:"#F1E6D0",beard:1,long:1,sash:"#5B2C9F"})}
 <path id="fill" fill="#6FB7E8" opacity=".95"/>
 <path d="M-540-215Q-500-120-380-112H400Q500-122 560-240 556-90 440 20 380 92 250 96H-250Q-400 92-450 20-528-70-540-215Z" fill="#A5672F"/><path d="M-505-60Q-440-40-340-38H380Q470-46 520-90M-462 10Q-400 28-320 30H360Q420 28 455 2" stroke="#7A4A24" stroke-width="8" fill="none"/><path d="M-546-222Q-500-124-380-116H400Q504-126 566-246" stroke="#C98645" stroke-width="22" fill="none" stroke-linecap="round"/></g>
 <g id="zz" fill="#fff" stroke="#5B2C9F" stroke-width="8" paint-order="stroke"><text id="z0" font-size="50">z</text><text id="z1" font-size="66">Z</text><text id="z2" font-size="84">Z</text></g>
 <path id="wv1"/>${drops}<path id="wv2"/><path id="glint" stroke="#FFF3C4" stroke-width="9" stroke-linecap="round" fill="none"/></g>
 <g id="rain">${rain}</g><g id="wind">${wind}</g>
 ${big("whoosh","WHOOSH!",1330,330,170,"#fff","#5B2C9F")}${big("splash","SPLASH!",1340,330,170,"#BFE6FF","#1E66D0")}${big("pe","Peace!",1470,190,150,"#FFD23F","#3E1B72")}${big("bs","Be still!",1470,350,150,"#FFD23F","#3E1B72")}
 <g id="kids"><g id="zuri">${M.zuri}</g><g id="pip">${M.pip}</g><path d="M-100 1100V880Q400 760 960 800T2020 850V1100Z" fill="#4CAF50"/><path d="M-100 1100V925Q500 830 1000 860T2020 900V1100Z" fill="#3E9A44"/></g>
 <g id="heart"><path d="M0 0C-20-34-84-30-84 24-84 76-24 104 0 134 24 104 84 76 84 24 84-30 20-34 0 0Z" fill="#E84393" stroke="#fff" stroke-width="10"/></g>
 ${big("p2","Peace!",1520,230,170,"#FFD23F","#3E1B72")}${big("b2","Be still!",1520,410,170,"#FFD23F","#3E1B72")}
 <g id="title"><text text-anchor="middle" font-size="150" style="font-weight:700" fill="#fff" stroke="#3E1B72" stroke-width="22" stroke-linejoin="round" paint-order="stroke"><tspan x="0" y="0">Jesus Calms</tspan><tspan x="0" y="150">the Storm</tspan></text></g>
 <g id="end"><rect x="-470" y="-190" width="940" height="390" rx="44" fill="#fff"/><g transform="translate(-345 -150) scale(3)">${M["logo-lockup"]}</g><text y="130" text-anchor="middle" font-size="54" fill="#5B2C9F">Read it: Mark 4:35–41</text></g>`}
function cam(t){const k=[[0,.62,840,310],[S(2,1)-.7,.62,840,310],[S(2,1)+.6,.98,920,560],[S(2,3)-.2,.98,940,560],[S(2,3)+1.3,1.5,690,560],[S(3,1)-.4,1.5,690,560],[S(3,1)+.6,1,960,540],[S(3,3)-.1,1,960,540],[S(3,3)+.8,1.3,1090,540],[S(4,1)-.3,1.3,1090,540],[S(4,1)+.5,1.45,800,530],[S(4,3)-.4,1.45,800,530],[S(4,3)+.1,1,1190,440],[S(5,1),1,1190,440],[S(5,1)+1.2,.86,960,500],[S(5,2)-.2,.86,960,500],[S(5,2)+.8,1.3,1000,520],[S(6,1)-.9,1.3,1000,520],[S(6,1)+.3,.52,740,390]];
 let i=0;while(i<k.length-2&&t>k[i+1][0])i++;const a=k[i],b=k[i+1],u=t>=b[0]?1:P(a[0],b[0]-a[0]);return[1,2,3].map(j=>mix(a[j],b[j],u))}
function draw(t){
 const st=P(S(3,1),3)*(1-P(E(4,3)-.1,1.3)),night=P(S(3,1),2.5),amp=12+58*st,[z,cx,cy]=cam(t);
 const wy=(x,k)=>amp*[.55,1,1.05][k]*(Math.sin(x*[.0085,.0068,.0075][k]-t*[1,1.5,1.9][k]+k*2)+.35*st*Math.sin(x*.017+t*2.3+k));
 op("skN",night);op("stars",night*(1-st));op("skD",P(S(3,1),2)*(1-P(E(4,3)+.1,1.6)));
 const fl=x=>t<x?0:Math.exp(-(t-x)*3.2);op("flash",.4*fl(S(3,2)+.1)+.3*fl(S(4,1)-.5));
 tr("sun",1500,430+P(S(2,1),9)*230);tr("moon",1560,mix(420,210,P(E(4,3),3)));op("moon",P(E(4,3)+.2,1.5));
 for(let i=0;i<70;i++)op("st"+i,.55+.45*Math.sin(t*1.7+i*2.1));
 [[-100,130],[420,60],[1000,110],[1480,50]].forEach(([x,y],i)=>tr("k"+i,x+Math.sin(t*.4+i)*30+(1-P(S(3,1)-.2,2))*(i<2?-1200:1200)+P(E(4,3)+.1,2)*(i<2?-1300:1300),y+40,1.05));
 const pk=1-P(S(3,1)-.4,.9);op("p0",pk);op("p1",pk);tr("p0",120+t*7,200,.75);tr("p1",1220+t*5,130,.6);
 $("cam").setAttribute("transform",`translate(960 500) scale(${z}) translate(${-cx} ${-cy})`);
 A("hills",{fill:"#5A4A94",opacity:.75});
 const cols=st>.5?["#3E5C96","#2F4C86","#243C70"]:null;const C=(a,b,c)=>{const h=(x,i)=>parseInt(x.substr(1+i*2,2),16),m=(p,q,u)=>"#"+[0,1,2].map(i=>Math.round(mix(h(p,i),h(q,i),u)).toString(16).padStart(2,"0")).join("");return m(m(a,c,night),b,st)};
 const col=[C("#5FA8DC","#4A6399","#4A5FC0"),C("#3F8FD0","#38538C","#3A4CAA"),C("#2B78BD","#2A4176","#2C3B90")];
 [650,705,775].forEach((y,k)=>{let d="M-1600 1700";for(let x=-1600;x<=3500;x+=34)d+=`L${x} ${(y+wy(x,k)).toFixed(1)}`;A("wv"+k,{d:d+"L3500 1700Z",fill:col[k]})});
 let gl="";for(let i=0;i<9;i++){const x=1250+(i%3)*90+Math.sin(t*.8+i)*18,y=830+i*17;gl+=`M${x} ${y}h${110-i*7}`}A("glint",{d:gl});op("glint",.9*P(E(4,3)+.8,1.5));
 const sail=P(E(2,2)+.2,1.6);tr("shore",-1700*sail,0);
 const bx=960,by=700+wy(bx,1)*.75,rot=Math.atan((wy(bx+260,1)-wy(bx-260,1))/520)*57*.9+st*3*Math.sin(t*2.6);tr("boat",bx,by,1,rot);
 const puff=20+22*sail+st*38*Math.sin(t*9)*.5+st*25;A("sail",{d:`M-175-525H175Q${190+puff}-420 165-315Q0-${285-puff*.6}-165-315Q${-150+puff}-420-175-525Z`});
 // people: hop aboard
 const seat=(id,x,y,i,s,extra=0)=>{const t0=S(2,2)+.1+i*.55,u=P(t0,.8),from=[-560,-665,-770,-875][i];const px=mix(from,x,u),py=mix(-32,y,u)-Math.sin(u*Math.PI)*170+(u<=0||u>=1?-Math.abs(Math.sin(t*(3.1+i*.3)+i))*5:0)*(st<.1?1:0);return[px,py]};
 const cower=P(S(3,1)+.5,1)*(1-P(E(4,3)+.8,.8)),awe=P(S(5,1)+.3,.6)*(1-P(S(6,1)-1,.5));
 F.forEach((id,i)=>{const[x,y]=seat(id,FX[i],-105,i,1.2),sh=cower*Math.sin(t*22+i*2)*2.5;tr(id,x+sh,y+cower*16,1.2,cower*Math.sin(t*2+i)*4);
  const look=t>S(4,1)-.2&&t<S(5,1)+.2;face(id,cower>.5?2:awe>.5?2:0,cower>.5||(awe>.5&&t<S(5,2)+1.2)?1:0);
  const wave=t<S(2,2)?12+8*Math.sin(t*5+i):10;arms(id,mix(wave,150,cower)+(awe*[60,20,130][i])*(1-cower),mix(wave,150,cower)+(awe*[60,130,20][i])*(1-cower));A(id+"h",{transform:`rotate(${(look?-8:0)+awe*-5} 0 -90)`})});
 const lie=P(S(2,3)+.1,1.1)*(1-P(S(4,1)+1.9,1)),[jx,jy]=seat("jz",-255,-105,3,1.25);
 $("jz").setAttribute("transform",`translate(${jx-lie*-15} ${jy-lie*78}) rotate(${-84*lie}) scale(1.25 ${1.25+.018*lie*Math.sin(t*2)})`);
 const asleep=t>S(2,3)+.7&&t<S(4,1)+1.7,cmd=P(S(4,3)-.35,.45)*(1-P(E(4,3)+1.6,.8));face("jz",asleep?1:0,t>S(4,3)-.02&&t<E(4,3)&&!(t>S(4,3)+.55&&t<S(4,3)+.75)?1:0);arms("jz",mix(lie*0+8,128,cmd),mix(lie*0+8,128,cmd));A("jzh",{transform:""});
 op("cush",P(S(2,2)+2,.4));
 [0,1,2].forEach(i=>{const on=W(S(2,3)+1.6,S(3,1)+.4,.5),u=((t*.45+i/3)%1);A("z"+i,{x:640+i*46+u*24,y:by-250-i*56-u*40});op("z"+i,on*Math.sin(u*Math.PI))});
 const fil=P(S(3,3)-.2,2.6)*(1-P(E(4,3)+.2,2));let fd="M-215-60";for(let x=-215;x<=440;x+=30)fd+=`L${x} ${(-92-62*fil+Math.sin(x*.025+t*5)*9*fil).toFixed(1)}`;A("fill",{d:fd+"L440-60Z"});op("fill",fil>.01?.93:0);
 const sp=[S(3,2)-.05,S(3,2)+1.1,S(3,3)+.6];for(let i=0;i<36;i++){const s0=sp[i%3]+rnd(i)*.2,u=t-s0,side=i%2?1:-1;const x=bx+side*(430+rnd(i+30)*80)-side*u*(120+rnd(i+50)*420),y=640-u*(560+rnd(i+90)*420)+u*u*900;A("d"+i,{cx:x.toFixed(1),cy:y.toFixed(1)});op("d"+i,u>0&&u<1.3?.95:0)}
 op("rain",st);for(let i=0;i<NR;i++){const y=((rnd(i)+t*(1.5+rnd(i+9)*.5))%1)*1160-80,x=((rnd(i+500)*2100-t*250*(1+rnd(i+9)*.3))%2100+2100)%2100-60;tr("r"+i,x,y,.8+rnd(i+77)*.6)}
 for(let i=0;i<7;i++){const u=(t-S(3,1)-.2-i*.28)/1.5;tr("w"+i,mix(2100,-800,cl(u)),180+i*95,.8+rnd(i)*.6);op("w"+i,u>0&&u<1?1:0)}
 const word=(id,a,b,x,y,wob=0)=>{const s=pop(a,.45);op(id,P(a,.12)*(1-P(b,.3)));$(id).setAttribute("transform",`translate(${x} ${y}) rotate(${wob*Math.sin(t*14)}) scale(${Math.max(.01,s)}) translate(${-x} ${-y})`)};
 word("whoosh",S(3,1)+.55,S(3,2)-.35,1330,280,2);word("splash",S(3,2)+.05,S(3,3)-.5,1340,280,2);word("pe",S(4,3),E(4,3)+2.1,1470,150);word("bs",S(4,3)+.65,E(4,3)+2.1,1470,310);
 const k0=1-P(E(1,1)+.05,.7),k1=P(S(6,1)-.7,.9),kk=Math.max(k0,k1),bn=Math.abs(Math.sin(t*3.2))*12;
 $("kids").setAttribute("transform",`translate(0 ${(1-kk)*620})`);tr("zuri",t<S(3,1)?230:170,mix(900,425,kk)-bn-10,3.5,Math.sin(t*2.2)*2);tr("pip",580,(t<S(3,1)?1400:470)-Math.abs(Math.sin(t*3.2+1))*12,3,Math.sin(t*2.2+2)*2);
 const h=pop(S(6,1)+1,.6)*(1-P(S(6,2)-.1,.4));tr("heart",1240,170,Math.max(.001,h*(1.5+.08*Math.sin(t*6))));op("heart",h>0?1:0);
 word("p2",E(6,2)-1.45,S(6,3)-.1,1520,190);word("b2",E(6,2)-.75,S(6,3)-.1,1520,370);
 if(t>E(6,2)+.4&&t<S(6,3)){const b=1+.05*Math.max(0,Math.sin((t-E(6,2))*6));["p2","b2"].forEach(i=>{const e=$(i);e.setAttribute("transform",`translate(1520 280) scale(${b}) translate(-1520 -280)`)})}
 const ti=P(.05,.5)*(1-P(E(1,1),.4));op("title",ti);tr("title",1230,190,.9+.1*pop(.05,.6));
 const en=pop(S(6,3)+.7,.6);op("end",en>0?1:0);tr("end",1440,190,Math.max(.001,en*.84));
}
