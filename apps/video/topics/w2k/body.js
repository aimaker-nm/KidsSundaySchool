HOLD[9]=1.8;HOLD[10]=2;
const BC=["#E5383B","#2F80ED","#FFD23F","#4CAF50"],block=(x,y,i,r=0,s=1)=>G(x,y,s,r,`<rect x="-58" y="-58" width="116" height="116" rx="16" fill="${BC[i]}"/><rect x="-42" y="-42" width="84" height="84" rx="10" fill="#fff" opacity=".28"/><g fill="#fff" stroke="#fff">${[`<circle r="22"/>`,`<rect x="-20" y="-20" width="40" height="40" rx="6"/>`,`<path d="M0-24L24 20H-24Z"/>`,`<path transform="scale(.33) translate(0 -72)" d="${HE}"/>`][i]}</g>`);
const MAMA={skin:"#F1C27D",hair:"#3A2A1A",robe:"#8E5BD0",robe2:"#6B3FB0",long:1};
const box=(x,y)=>`<g transform="translate(${x} ${y})"><path d="M-190-140H190L170 60H-170Z" fill="#F5A44B" stroke="#C97722" stroke-width="9" stroke-linejoin="round"/><path d="M-200-150H200V-108H-200Z" fill="#FFC27A" stroke="#C97722" stroke-width="9" stroke-linejoin="round"/>${tm(0,0,70,"#fff","TOYS",'style="font-weight:700"')}</g>`;
const room=()=>`<rect width="1920" height="1080" fill="#FFE9C9"/>${[...Array(13)].map((_,i)=>`<path d="M${i*160} 0V700" stroke="#FFDFB0" stroke-width="44"/>`).join("")}<rect y="690" width="1920" height="400" fill="#D79A5B"/><rect y="680" width="1920" height="24" fill="#fff"/><path d="M0 790H1920M0 890H1920" stroke="#C78848" stroke-width="6"/><g><rect x="110" y="110" width="430" height="340" rx="22" fill="#8FD3F7" stroke="#fff" stroke-width="22"/><clipPath id="wn"><rect x="122" y="122" width="406" height="316"/></clipPath><g clip-path="url(#wn)">${cloud(170+T*6%300,240,.8)}<ellipse cx="330" cy="470" rx="300" ry="100" fill="#93CE74"/></g><path d="M325 110V450M110 280H540" stroke="#fff" stroke-width="16"/></g><ellipse cx="960" cy="880" rx="780" ry="86" fill="#7FB8EE"/><ellipse cx="960" cy="880" rx="640" ry="62" fill="#A9D2F7"/>`;
function frame(t){const s2=S(2,1)-.4,s3=S(3,1)-.4,s4=S(4,1)-.4,s5=S(5,1)-.35,s6=S(6,1)-.4,s7=S(7,1)-.4,s8=S(8,1)-.4;let o=room();
 // 1
 o+=show(-1,s2+.1,kid("zuri",480,890,3.5,{hands:t<2?[24,100,112,58+Math.sin(t*12)*9]:null})+kid("pip",930,890,3.3,{ph:1}))+title(0,s2,1240,230,"Pip","Obeys",190);
 // 2-5 one continuous room
 const st=S(2,1)+1.55,plop=S(5,2)+.95,sad=t>S(4,1)-.1&&t<S(5,1)-.05,TX=930;
 let blocks="";for(let i=0;i<4;i++){const a=st+(i-1)*.52,y=822-i*116;let u=i?cl((t-a)/.3):1;const b=[3,2,1,0].indexOf(i),pl=cl((t-(plop+Math.min(b,2)*.56+(b==3?.25:0)))/.5);
  if(pl>=1||(i&&t<a))continue;blocks+=block(mix(TX,1490,pl),mix(mix(y-190,y,u*u),700,pl)-Math.sin(pl*Math.PI)*260+0,i,pl*200+(u>=1&&!pl?Math.sin(t*2+i)*.6:0))}
 const mIn=P(s3+.1,.7),mOut=P(s6-.1,.4),yes=t>S(5,1);
 const pickup=t>plop-.3&&t<plop+1.7;
 o+=show(s2,s6+.1,box(1490,850).replace("</g>","</g>")+(mIn>0?man(mix(2100,1720,mIn),650,2.0,MAMA,{al:t<S(4,1)?mix(12,100,P(S(3,1)+.9,.4)):18,ar:14,mouth:talk(S(3,1)+.9,E(3,1)),rot:mIn<1?Math.sin(t*10)*2:0}):"")+kid("pip",620,900,3.5,{mood:sad?1:yes||t<s3?2:0,still:sad,hands:t<s3?[24,98,104,78+Math.sin(t*9)*10]:yes&&t<plop-.3?[10,62,110,62]:pickup?[24,96,114,80+Math.sin(t*11)*12]:t>s5+2.9?[8,60+Math.sin(t*10)*6,112,60-Math.sin(t*10)*6]:null})+blocks);
 o+=[0,1,2].map(i=>word(st+i*.52,s3,1320,[430,300,170][i],110,"Stack!",["#fff",YE,"#fff"][i],[BL,OR,GR][i],1.5)).join("");
 o+=show(S(3,1)+.85,s4+.2,`<path d="M1500 420L1640 400 1530 350Z" fill="#fff"/><rect x="770" y="140" width="790" height="270" rx="60" fill="#fff"/>`+tm(1165,250,72,PU,"Please put your")+tm(1165,345,72,PU,"blocks away."));
 o+=show(S(4,1)+.3,S(5,1)-.1,`<g fill="#fff"><circle cx="720" cy="400" r="15"/><circle cx="765" cy="345" r="24"/><rect x="760" y="70" width="620" height="240" rx="110"/></g>`+block(910,190,1,-8,.95)+tm(1070,225,86,MU,"or")+G(1240,195,.95,0,`<path d="M-85-50H85L74 55H-74Z" fill="#F5A44B" stroke="#C97722" stroke-width="8"/>`+tm(0,22,40,"#fff","TOYS"))+(t>S(4,2)?word(S(4,2),S(5,1),1470,200,190,"?",YE,OR,3):""));
 o+=word(S(5,1),S(5,2),960,230,200,"Yes, Mama!",YE,GR,1)+[0,1,2].map(i=>word(plop+.35+i*.56,plop+.95+i*.56+(i==2?.5:0),[1180,1330,1200][i],[260,330,250][i],140,"Plop!","#fff",[BL,OR,PK][i],2)).join("");
 // 6 hug
 o+=show(s6,s7+.1,rays(960,480,1500,.3)+man(1130,640,2.1,MAMA,{al:62,ar:30,hr:-6,eye:1})+kid("pip",850,900,3.4,{mood:2,hands:[20,86,112,74]})+box(1600,850)+[...Array(12)].map((_,i)=>{const u=((t*.35+rnd(i))%1);return heart(300+rnd(i+20)*1320,820-u*760,.3+rnd(i+5)*.4,["#E84393","#F97316",PU][i%3],Math.sin(t*3+i)*12,Math.min(1,u*5,(1-u)*4))}).join(""));
 // 7 verse
 o+=show(s7,s8+.1,kid("zuri",270,900,2.9,{mood:0})+kid("pip",1660,900,2.8,{ph:1}))+verse(S(7,1)-.1,s8,960,250,1180,["“Children, obey your","parents in the Lord,","for this is right.”"],"Ephesians 6:1",96);
 // 8 game
 const n=t>S(8,1)+1.75&&t<S(8,2)-.15,c=t>S(8,2)+.3&&t<S(8,3)-.1,w=t>S(8,3)+1.3,d=6+Math.abs(Math.sin(t*7))*18;
 const H=n?[24,100,63,64]:c?[60-d,90,60+d,90]:w?[24,100,112,58+Math.sin(t*12)*9]:null;
 o+=show(s8,DUR+1,kid("zuri",400,905,3.6,{hands:H,mood:c||w?2:0})+kid("pip",880,905,3.4,{hands:n?[24,100,63,65]:H,mood:c||w?2:0,ph:1}))+word(S(8,1)+1.8,S(8,2)-.1,1410,330,140,"Touch your","#fff",BL)+word(S(8,1)+1.95,S(8,2)-.1,1410,500,190,"nose!",YE,BL,1.5)+word(S(8,2)+.3,S(8,3)-.1,1410,380,180,"Clap! Clap!",YE,PK,2.5)+endcard(S(8,3)+1.2,1390,330,"Read it: Ephesians 6:1");
 return o}
