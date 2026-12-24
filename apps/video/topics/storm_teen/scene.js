const HOLD={};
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
const PU="#5B2C9F",MU="#6E6386",QC=["#C2410C","#1E66D0","#C42A78"],QS=["#FFEBDD","#E1ECFC","#FBE1EE"];
const tx=(x,y,s,c,a,o="")=>`<text x="${x}" y="${y}" font-size="${s}" fill="${c}" ${o}>${a}</text>`,mid='text-anchor="middle"';
const DA=[{skin:"#C68642",hair:"#2B1B14",robe:"#2F80ED",robe2:"#1E66D0",beard:1},{skin:"#E0AC69",hair:"#5A3A1E",robe:"#F97316",robe2:"#C2410C",cloth:"#FFE3BF",band:"#C2410C"},{skin:"#8D5524",hair:"#1F1410",robe:"#4CAF50",robe2:"#2E7D32",beard:1}],JZ={skin:"#C98F5E",hair:"#4A2C18",robe:"#FFFDF6",robe2:"#F1E6D0",beard:1,long:1,sash:"#5B2C9F"};
const X0=130,X1=1790,YB=470,env=u=>{const a=cl((u-.24)/.12),b=1-cl((u-.76)/.035);return .07+.93*a*a*(3-2*a)*b*b*(3-2*b)},cy=u=>YB-190*env(u)*Math.sin(u*62)*(.8+.2*Math.sin(u*23));
const EV=[[.12,"Evening","They set out","v. 35","#F58A1F"],[.42,"Wind storm","The boat is filling","v. 37","#1E66D0"],[.63,"Jesus is asleep","They wake him","v. 38",PU],[.89,"“Peace! Be still!”","A great calm","v. 39","#2E7D32"]];
const QT=[["“Teacher, don’t you","care that we","are dying?”"],["“Why are you","so afraid?”"],["“Who then is this, that","even the wind and","the sea obey him?”"]],WHO=["His friends ask Jesus","Jesus asks his friends","His friends ask each other"],VS=["Mark 4:38","Mark 4:40","Mark 4:41"],TK=[["Fear can make it feel","like God doesn’t care."],["The sea was already calm.","So he’s asking about faith."],["The story ends on this question.","It’s ours to answer."]],ASK=[["“Don’t you care?”","Tell God how you","really feel"],["“Why am I afraid?”","Name the fear,","bring it to Jesus"],["“Who is Jesus?”","Read the story and","decide for yourself"]];
const rain=(p,n,w,h)=>{let s="";for(let i=0;i<n;i++)s+=`<path id="${p}${i}" d="M0 0L-16 46" stroke="#CFE3FF" stroke-width="4" stroke-linecap="round" opacity=".5"/>`;return s};
function markup(){let stars=(n,w,h,o)=>{let s="";for(let i=0;i<n;i++)s+=`<circle cx="${(rnd(i+o)*w).toFixed(0)}" cy="${(rnd(i+o+99)*h).toFixed(0)}" r="${(2+rnd(i+o+50)*3).toFixed(1)}" fill="#FFF3C4"/>`;return s};
 const H=(id,a)=>`<g id="${id}">${tx(90,102,66,PU,a)}</g>`,src=(id,a)=>`<g id="${id}"><text class="n" x="90" y="938" font-size="27" fill="${MU}">${a}</text></g>`;
 const qs=(q)=>{const people=q==1?`<g transform="translate(355 470)">${person("jq",JZ)}</g>`:[0,1,2].map(i=>person((q?"w":"d")+"abc"[i],DA[i])).join("");
  return `<g id="q${q}"><clipPath id="qc${q}"><rect x="90" y="160" width="710" height="740" rx="36"/></clipPath><g clip-path="url(#qc${q})"><g transform="translate(90 160)"><rect width="710" height="740" fill="${q?"#2A2070":"#2B2950"}"/>${q?stars(34,710,380,q*40)+`<circle cx="590" cy="120" r="52" fill="#FFF3C4"/>`:rain("rq",40)}${people}<path id="qw${q}" fill="${q?"#3F52B0":"#2F4C86"}"/></g></g><rect x="90" y="160" width="710" height="740" rx="36" fill="none" stroke="${QC[q]}" stroke-width="8"/>
  <g id="qb${q}"><path d="M850 330L795 372 850 400Z" fill="${QC[q]}"/><rect x="850" y="160" width="980" height="420" rx="36" fill="#fff" stroke="${QC[q]}" stroke-width="8"/>${tx(900,232,40,QC[q],WHO[q])}<text class="n" x="1780" y="230" font-size="32" text-anchor="end" fill="${MU}">${VS[q]}</text>${QT[q].map((l,i)=>`<text x="900" y="${(q==1?370:335)+i*88}" font-size="78" style="font-weight:700" fill="${INK}">${l}</text>`).join("")}</g>
  <g id="qt${q}"><rect x="850" y="630" width="980" height="270" rx="36" fill="${QS[q]}"/><rect x="850" y="630" width="18" height="270" rx="9" fill="${QC[q]}"/>${TK[q].map((l,i)=>tx(915,755+i*76,60,i?QC[q]:INK,l)).join("")}</g></g>`};
 return `<rect width="1920" height="1080" fill="#FFF8EA"/>
 <g id="s1"><rect width="1920" height="1080" fill="#262348"/><rect y="350" width="1920" height="500" fill="#45457A" opacity=".5"/>${[[80,60],[560,20],[1100,70],[1560,30]].map(([x,y],i)=>`<g id="ck${i}" fill="${["#4B4A75","#5B5A88"][i%2]}"><circle r="95"/><circle cx="110" cy="-42" r="125"/><circle cx="250" cy="-22" r="112"/><circle cx="355" cy="14" r="82"/><rect x="-60" y="-10" width="460" height="104" rx="52"/></g>`).join("")}<path id="tw0" fill="#3E5C96"/><g id="boat"><path d="M0-90V-560" stroke="#7A4A24" stroke-width="20" stroke-linecap="round"/><path d="M-190-530H190" stroke="#7A4A24" stroke-width="14" stroke-linecap="round"/><path id="sail" fill="#FFF3DC" stroke="#E6CFA4" stroke-width="5"/><g id="mark" opacity=".9"><circle cy="-430" r="34" fill="#FFD23F"/></g>
 <ellipse id="cush" cx="-425" cy="-158" rx="92" ry="50" fill="#E84393"/>
 ${person("f3",{skin:"#8D5524",hair:"#1F1410",robe:"#4CAF50",robe2:"#2E7D32",beard:1})}${person("f2",{skin:"#E0AC69",hair:"#5A3A1E",robe:"#F97316",robe2:"#C2410C",cloth:"#FFE3BF",band:"#C2410C"})}${person("f1",{skin:"#C68642",hair:"#2B1B14",robe:"#2F80ED",robe2:"#1E66D0",beard:1})}
 ${person("jz",{skin:"#C98F5E",hair:"#4A2C18",robe:"#FFFDF6",robe2:"#F1E6D0",beard:1,long:1,sash:"#5B2C9F"})}
 <path id="fill" fill="#6FB7E8" opacity=".95"/>
 <path d="M-540-215Q-500-120-380-112H400Q500-122 560-240 556-90 440 20 380 92 250 96H-250Q-400 92-450 20-528-70-540-215Z" fill="#A5672F"/><path d="M-505-60Q-440-40-340-38H380Q470-46 520-90M-462 10Q-400 28-320 30H360Q420 28 455 2" stroke="#7A4A24" stroke-width="8" fill="none"/><path d="M-546-222Q-500-124-380-116H400Q504-126 566-246" stroke="#C98645" stroke-width="22" fill="none" stroke-linecap="round"/></g>
 <path id="tw1" fill="#2F4C86"/><path id="tw2" fill="#243C70"/><g>${rain("rt",70)}</g>
 <g id="h1"><text x="100" y="300" font-size="170" style="font-weight:700" fill="#fff" stroke="#262348" stroke-width="20" paint-order="stroke">Who Is This?</text>${tx(106,390,58,"#FFD23F","One storm. Three big questions.",'stroke="#262348" stroke-width="12" paint-order="stroke"')}</g>${[0,1,2].map(i=>`<g id="qm${i}"><circle r="62" fill="${QC[i]}" stroke="#fff" stroke-width="7"/>${tx(0,30,84,"#fff","?",mid)}</g>`).join("")}</g>
 <g id="s2">${H("h2","What happened that night?")}<path d="M${X0} ${YB}H${X1}" stroke="#CFC3E6" stroke-width="4" stroke-dasharray="4 14" stroke-linecap="round"/><path id="ln" fill="none" stroke="#1E66D0" stroke-width="13" stroke-linecap="round" stroke-linejoin="round"/><path id="ln2" fill="none" stroke="#2E7D32" stroke-width="13" stroke-linecap="round"/>
 <g id="mb"><path d="M0-14V-118" stroke="#7A4A24" stroke-width="8"/><path d="M8-114Q70-92 62-34L8-30Z" fill="#fff" stroke="#E6CFA4" stroke-width="5"/><path d="M-78-22Q-64 26-34 28H34Q64 26 78-22 40-10 0-10T-78-22Z" fill="#A5672F" stroke="#7A4A24" stroke-width="6"/></g>
 ${EV.map(([u,a,b,v,c],i)=>`<g id="ev${i}"><rect x="${90+i*442}" y="700" width="414" height="190" rx="28" fill="#fff" stroke="${c}" stroke-width="6"/><circle cx="${297+i*442}" cy="700" r="17" fill="${c}"/>${tx(297+i*442,765,i==3?44:46,c,a,mid)}${tx(297+i*442,817,38,INK,b,mid)}<text class="n" x="${297+i*442}" y="862" font-size="28" text-anchor="middle" fill="${MU}">Mark 4, ${v}</text></g>`).join("")}${src("src2","Mark 4:35–39. Wave line is an illustration, not measured.")}</g>
 <g id="tabs">${[0,1,2].map(i=>`<g id="tb${i}"><rect x="${90+i*250}" y="44" width="230" height="74" rx="37" fill="${QC[i]}"/>${tx(205+i*250,94,38,"#fff","Question "+(i+1),mid)}</g>`).join("")}</g>${[0,1,2].map(qs).join("")}
 <g id="s6"><g id="h6"><text x="960" y="190" text-anchor="middle" font-size="104" style="font-weight:700" fill="${PU}">Which question are you asking?</text></g>${ASK.map((a,i)=>`<g id="ask${i}"><rect x="${110+i*580}" y="260" width="540" height="270" rx="34" fill="${QS[i]}" stroke="${QC[i]}" stroke-width="7"/>${tx(380+i*580,342,54,QC[i],a[0],mid)}${tx(380+i*580,420,44,INK,a[1],mid)}${tx(380+i*580,475,44,INK,a[2],mid)}</g>`).join("")}<g id="theo">${M.theo}</g><g id="nia">${M.nia}</g><g id="lg"><g transform="scale(2.7)">${M["logo-lockup"]}</g><text class="n" x="310" y="232" text-anchor="middle" font-size="38" fill="${MU}">Read it this week: Mark 4:35–41</text></g></g>
 <g id="mk" transform="translate(1755 34) scale(1.25)">${M["logo-mark"]}</g>`}
function vis(id,v){op(id,v);$(id).style.display=v>0?"":"none"}
const wave=(w,y,a,f,s,ph,b)=>{let d=`M-40 ${b}`;for(let x=-40;x<=w+40;x+=24)d+=`L${x} ${(y+a*(Math.sin(x*f-T*s+ph)+.35*Math.sin(x*f*2.4+T*2))).toFixed(1)}`;return d+`L${w+40} ${b}Z`};
const drip=(p,n,w,h)=>{for(let i=0;i<n;i++)tr(p+i,((rnd(i+500)*w-T*230)%w+w)%w,((rnd(i)+T*(1.4+rnd(i+9)*.5))%1)*(h+80)-60)};
function draw(t){const st=[0,0,...[2,3,4,5,6].map(i=>S(i,1)-.4)];
 vis("s1",1-P(st[2]-.3,.3));vis("s2",W(st[2],st[3],.3));[0,1,2].forEach(q=>vis("q"+q,W(st[3+q],st[4+q],.3)));vis("s6",P(st[6],.3));op("mk",t<st[2]||t>st[6]?0:1);vis("tabs",W(st[3],st[6],.3));
 [0,1,2].forEach(i=>op("tb"+i,t>=st[3+i]?(t<st[4+i]?1:.45):.18));
 // title: storm at sea
 if(t<st[2]+.1){[[80,60],[560,20],[1100,70],[1560,30]].forEach(([x,y],i)=>tr("ck"+i,x+Math.sin(t*.4+i)*30-60,y+30));
 A("tw0",{d:wave(1920,730,42,.0085,1,0,1100)});A("tw1",{d:wave(1920,800,48,.0068,1.5,2,1100)});A("tw2",{d:wave(1920,870,46,.0075,1.9,4,1100)});drip("rt",70,1960,1080);
 tr("boat",1340,775+22*Math.sin(t*1.6),.88,7*Math.sin(t*1.5));A("sail",{d:`M-175-525H175Q${235+Math.sin(t*9)*18} -420 165-315Q0-262-165-315Q-105-420-175-525Z`});
 ["f1","f2","f3"].forEach((id,i)=>{tr(id,[40,185,320][i]+Math.sin(t*21+i*2)*2,-92,1.2,Math.sin(t*2+i)*4);face(id,2,1);arms(id,145,145);A(id+"h",{transform:"rotate(-6 0 -90)"})});
 $("jz").setAttribute("transform",`translate(-240 -183) rotate(-84) scale(1.25 ${1.25+.02*Math.sin(t*2)})`);face("jz",1,0);arms("jz",8,8);
 let fd="M-215-60";for(let x=-215;x<=440;x+=30)fd+=`L${x} ${(-140+Math.sin(x*.025+t*5)*8).toFixed(1)}`;A("fill",{d:fd+"L440-60Z"});
 op("h1",P(.05,.4));[0,1,2].forEach(i=>tr("qm"+i,175+i*165,500+Math.sin(t*3+i)*6,Math.max(.001,pop(S(1,2)+1.3+i*.3,.45))))}
 // timeline
 const k=[[st[2],0],[S(2,1)+1.4,.03],[E(2,1),.2],[S(2,2),.24],[E(2,2),.52],[E(2,3),.72],[S(2,4)+.9,.77],[E(2,4),1]];let u=1;for(let i=0;i<k.length-1;i++)if(t<k[i+1][0]){u=mix(k[i][1],k[i+1][1],cl((t-k[i][0])/(k[i+1][0]-k[i][0])));break}
 const path=(a,b)=>{let d="";for(let v=a;v<=b+1e-6;v+=.0025)d+=(d?"L":"M")+(X0+v*(X1-X0)).toFixed(1)+" "+cy(v).toFixed(1);return d||"M-99-99"};A("ln",{d:path(0,Math.min(u,.79))});A("ln2",{d:u>.79?path(.79,u):"M-99-99"});
 const sl=Math.atan2(cy(u+.004)-cy(u-.004),.008*(X1-X0))*57;tr("mb",X0+u*(X1-X0),cy(u)-20,1,cl(sl*.45,-26,26));
 [S(2,1)+1.9,S(2,2)+.1,S(2,3)+.1,S(2,4)+.3].forEach((a,i)=>{const p=P(a,.45);op("ev"+i,p);$("ev"+i).setAttribute("transform",`translate(0 ${(1-p)*40})`)});
 // question panels
 for(let q=0;q<3;q++){const a=st[3+q];if(t<a-.1||t>st[4+q]+.1)continue;const p=P(a+.35,.45),r=P([S(3,2)-.05,S(4,2)+1,S(5,2)-.05][q],.45);op("qb"+q,p);$("qb"+q).setAttribute("transform",`translate(${(1-p)*50} 0)`);op("qt"+q,r);$("qt"+q).setAttribute("transform",`translate(0 ${(1-r)*40})`);
  A("qw"+q,{d:wave(710,q?610:590,q?7:32,.012,q?1:2.2,q,800)});if(!q)drip("rq",40,760,740);
  if(q!=1)["a","b","c"].forEach((c,i)=>{const id=(q?"w":"d")+c;tr(id,[150,355,560][i]+(q?0:Math.sin(t*21+i*2)*2.5),510+(q?0:Math.sin(t*2+i)*9),1.75,q?0:Math.sin(t*2+i)*4);face(id,2,q?(i==1?1:0):1);arms(id,q?[20,100,20][i]:162,q?[20,100,20][i]:162);A(id+"h",{transform:q?`rotate(${[8,0,-8][i]} 0 -90)`:""})});
  else{tr("jq",0,40,2.35);face("jq",0,t<E(4,1)&&Math.sin(t*15)>0?1:0);arms("jq",22+8*Math.sin(t*2),60+8*Math.sin(t*2.3))}}
 // reflect
 op("h6",P(S(6,1)+1.2,.4));[0,1,2].forEach(i=>{const p=P(S(6,1)+1.7+i*.6,.45);op("ask"+i,p);$("ask"+i).setAttribute("transform",`translate(0 ${(1-p)*40})`)});
 const bob=Math.sin(t*2.6)*6;tr("theo",120,590+bob+(1-P(S(6,1),.6))*500,2.95);tr("nia",1450,585-bob+(1-P(S(6,1)+.15,.6))*500,2.95);const lp=P(E(6,1)+2,.6);op("lg",lp);tr("lg",650,640+(1-lp)*40);
}
