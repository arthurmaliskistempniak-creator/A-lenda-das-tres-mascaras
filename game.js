'use strict';
const cv=document.getElementById('c'),g=cv.getContext('2d',{willReadFrequently:true});
const T=16,COLS=15,ROWS=10,HUD=16;
const rnd=(a,b)=>a+Math.random()*(b-a),clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),dist=(a,b,c,d)=>Math.hypot(a-c,b-d);

/* ================= ÁUDIO ================= */
let ac=null,muted=false;
function audio(){if(!ac){try{ac=new(window.AudioContext||window.webkitAudioContext)()}catch(e){}}if(ac&&ac.state==='suspended')ac.resume()}
function tone(f,d,type='square',v=.06,slide=0,delay=0){if(!ac||muted)return;const t=ac.currentTime+delay,o=ac.createOscillator(),a=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(slide)o.frequency.exponentialRampToValueAtTime(Math.max(30,f+slide),t+d);a.gain.setValueAtTime(v,t);a.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(a).connect(ac.destination);o.start(t);o.stop(t+d)}
function noise(d,v=.08,freq=1500,delay=0){if(!ac||muted)return;const n=ac.sampleRate*d|0,b=ac.createBuffer(1,n,ac.sampleRate),da=b.getChannelData(0);for(let i=0;i<n;i++)da[i]=(Math.random()*2-1)*(1-i/n);const s=ac.createBufferSource(),f=ac.createBiquadFilter(),a=ac.createGain();s.buffer=b;f.type='bandpass';f.frequency.value=freq;a.gain.value=v;s.connect(f).connect(a).connect(ac.destination);s.start(ac.currentTime+delay)}
const sfx={
 step:()=>noise(.05,.05,rnd(500,800)),
 sword:()=>{noise(.12,.18,3200);tone(700,.1,'triangle',.05,600)},
 swap:()=>{[330,440,554,660,880,1108].forEach((f,i)=>tone(f,.16,'square',.04,0,i*.045));noise(.3,.08,2500)},
 solve:()=>[523,622,784,740,1046].forEach((f,i)=>tone(f,.22,'square',.05,0,i*.13)),
 hit:()=>{tone(220,.1,'square',.07,-120);noise(.08,.1,900)},
 hurt:()=>tone(300,.25,'sawtooth',.08,-220),
 bubble:()=>tone(400,.14,'sine',.12,600),
 punch:()=>{tone(110,.16,'triangle',.2,-60);noise(.1,.14,300)},
 break:()=>{noise(.35,.3,500);tone(90,.3,'square',.08,-50)},
 tink:()=>tone(1500,.07,'square',.04,-200),
 splash:()=>noise(.35,.18,1200),
 blade:()=>tone(600,.2,'triangle',.07,500),
 lever:()=>{tone(180,.08);tone(260,.1,'square',.06,0,.09)},
 item:()=>[660,784,988,1318].forEach((f,i)=>tone(f,.2,'triangle',.1,0,i*.1)),
 fly:()=>tone(200,.5,'triangle',.12,700),
 roll:()=>noise(.09,.09,220),
 talk:()=>tone(rnd(380,520),.04,'square',.03),
 scream:()=>{tone(260,1.6,'sawtooth',.1,-110);tone(520,1.6,'square',.04,-260,.03);noise(1.2,.14,1100)}
};

/* ================= FÁBRICA DE SPRITES ================= */
function canvas(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c}
function shade(hex,f){const n=parseInt(hex.slice(1),16);return'#'+[n>>16,n>>8&255,n&255].map(v=>clamp(v*f|0,0,255).toString(16).padStart(2,'0')).join('')}
function mk(w,h,fn,line=true,cel=false){
 const c=canvas(w,h),x=c.getContext('2d');
 const p={
  r(a,b,cw,ch,col){x.fillStyle=col;x.fillRect(a|0,b|0,cw,ch)},
  d(a,b,col){p.r(a,b,1,1,col)},
  e(cx,cy,rx,ry,col){x.fillStyle=col;for(let j=Math.floor(cy-ry);j<=cy+ry;j++)for(let i=Math.floor(cx-rx);i<=cx+rx;i++){const dx=(i+.5-cx)/rx,dy=(j+.5-cy)/ry;if(dx*dx+dy*dy<=1)x.fillRect(i,j,1,1)}},
  ball(cx,cy,rx,ry,col){p.e(cx,cy,rx,ry,shade(col,.74));p.e(cx-.6,cy-.7,rx*.86,ry*.84,col);p.e(cx-rx*.35,cy-ry*.45,rx*.32,ry*.26,shade(col,1.28))}
 };
 fn(p);
 if(cel){const im=x.getImageData(0,0,w,h),s=im.data,o=new Uint8ClampedArray(s),A=(i,j)=>i<0||j<0||i>=w||j>=h?0:s[(j*w+i)*4+3];
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){if(!A(i,j))continue;const k=(j*w+i)*4,f=!A(i,j-1)||!A(i-1,j)?1.2:!A(i,j+1)||!A(i+1,j)||!A(i+2,j)?.76:1;for(let c=0;c<3;c++)o[k+c]=s[k+c]*f}
  im.data.set(o);x.putImageData(im,0,0)}
 if(line){ // contorno "selout": escurece a cor do vizinho
  const im=x.getImageData(0,0,w,h),s=im.data,o=new Uint8ClampedArray(s);
  for(let j=0;j<h;j++)for(let i=0;i<w;i++){const k=(j*w+i)*4;if(s[k+3])continue;
   for(const[a,b]of[[0,1],[1,0],[-1,0],[0,-1]]){const X=i+a,Y=j+b;if(X<0||Y<0||X>=w||Y>=h)continue;const q=(Y*w+X)*4;if(s[q+3]){o[k]=s[q]*.28+8;o[k+1]=s[q+1]*.24+4;o[k+2]=s[q+2]*.3+22;o[k+3]=255;break}}}
  im.data.set(o);x.putImageData(im,0,0);
 }
 return c;
}
function flip(c){const n=canvas(c.width,c.height),x=n.getContext('2d');x.translate(c.width,0);x.scale(-1,1);x.drawImage(c,0,0);return n}

// Sprites 16x24 desenhados pixel a pixel (1 letra = 1 pixel)
const ART=[{"pal":{"h":"#f0742e","H":"#ffb25a","r":"#c4481f","g":"#5a4468","y":"#ffd34d","B":"#8be8ff","s":"#ffd0a1","e":"#2c2348","w":"#ffffff","p":"#f4877c","m":"#a8484a","c":"#38a8d8","C":"#2273a8","v":"#b8426c","V":"#86294f","b":"#7a4a2c","n":"#46568a","t":"#7a4630","x":"#f3e3c0"},"blink":["s","s"],"down":["................",".......hh.h.....","....hhHHhhhh....","...hHHHHhhhhh...","..gyByggggyByg..","..hhhhhhhhhhhh..","..hhsshsssshhr..","..hsssssssssrr..","..hsewssssewsr..","..hseesssseesr..","..rspsssssspsr..","...rsssmmsssr...","....cCCCCCCc....","...vccccccCCv...","..vvvxxxxcCvvv..","..svvxxxxcCvvs..","..sbbbbyybcCbs..","...vvvvvvvcCv...","...VVVVVVVVVV..."],"up":["................",".......hh.h.....","....hhHHhhhh....","...hHHHHhhhhh...","..gggggggggggg..","..hHHhhhhhhhhr..","..hHhhhhhhhhhr..","..hhhhhhhhhhhr..","..hhhhhhhhhhrr..","..rhhhhhhhhhrr..","..rrhhhhhhhhrr..","...rrhhhhhhrr...","....cCCCCCCc....","...vvcccCCvvv...","..vvvvvcCvvvvv..","..svvbbbbcCvvs..","..sbbyyybcCbbs..","...vvbbbbvcCv...","...VVVVVVVVVV..."],"left":["................",".......hhh.h....",".....hHHHhhhh...","....hHHhhhhhhh..","...yByggggggggg.","...hhhhhhhhhhhr.","...sshhhhhhhhhr.","...sssshhhhhhrr.","...ewsssshhhhr..","...eesssshhhrr..","...sspssshhrr...","....msssshr.....","....cCCCCCcCCc..","....vcccccvccCC.","....xvvsvvvv....","....xvvsvbbbb...","....bbbsbbyyb...","....vvvvvbbbb...","....VVVVVVVV...."],"legs":{"y":19,"front":[["....nnn..nnn....","....ttt..ttt....","....ttt..ttt....","...tttt..tttt..."],["....nnn..nnn....","....ttt..ttt....","...tttt..ttt....",".........tttt..."],["....nnn..nnn....","....ttt..ttt....","....ttt..tttt...","...tttt........."]],"side":[["......nnnn......","......tttt......","......tttt......",".....ttttt......"],[".....nnnnnn.....","....ttt..ttt....","....tt....tt....","...ttt....ttt..."],["......nnnn......","......tttt......",".....ttttt......","................"]]}},{"pal":{"l":"#46a850","L":"#a8ec6e","k":"#5d8a2c","f":"#e85a8c","w":"#ffffff","a":"#7a4a34","A":"#ab7650","W":"#c98a4c","D":"#87522a","E":"#e8fffb","e":"#1f8f8a","p":"#f08a6a","d":"#5a2e1c","o":"#e8b872"},"blink":["W","d"],"down":["................","..lll.....LLL...",".llLLl...lLLLl..","..lllll.lllll...","......llll......",".......kk..ff...","....aaaaaaffwf..","...aAaAaAaAfa...","..aaaaaaaaaaaa..","..AaAaAaAaAaAa..","...WWWWWWWWWW...","..WWEeWWWWEeWW..","..WWeeWWWWeeWW..","..WpWWWWWWWWpW..","..WWWWdWWdWWWW..","...WWWWddWWWW...","....DWWWWWWD....","..WW.WWooWW.WW..","..W..WooooW..W..",".....DWWWWD....."],"up":["................","..lll.....LLL...",".llLLl...lLLLl..","..lllll.lllll...","......llll......",".......kk..ff...","....aaaaaaffwf..","...aAaAaAaAfa...","..aaaaaaaaaaaa..","..AaAaAaAaAaAa..","...WWWWWWWWWW...","..WWWDWWWWDWWW..","..WWWDWWWWDWWW..","..WWWDWWWWDWWW..","..WWWWWDWWWWWW..","...WWWWDWWWWW...","....DWWWWWWD....","..WW.WWooWW.WW..","..W..WooooW..W..",".....DWWWWD....."],"left":["................","..lll.....LLL...",".llLLl...lLLLl..","..lllll.lllll...","......llll......",".......kk..ff...","....aaaaaaffwf..","...aAaAaAaAfa...","..aaaaaaaaaaaa..","..AaAaAaAaAaAa..","...WWWWWWWWWW...","..WEeWWWWWWWWW..","..WeeWWWWWWDWW..","..WWWpWWWWWDWW..","..dWWWWWWWWDWW..","...ddWWWWWWWW...","....DWWWWWWD....","..WW.WWooWW.WW..","..W..WooooW..W..",".....DWWWWD....."],"legs":{"y":20,"front":[[".....DD..DD.....",".....DD..DD.....","....DDD..DDD...."],[".....DD..DD.....","....DDD..DD.....",".........DDD...."],[".....DD..DD.....",".....DD..DDD....","....DDD........."]],"side":[["......DDDD......","......DDDD......",".....DDDDD......"],[".....DD..DD.....","....DD....DD....","...DDD....DDD..."],["......DDDD......",".....DDDDD......","................"]]}},{"pal":{"M":"#6fae4a","m":"#c3e878","q":"#e86aa8","Y":"#ffe066","e":"#2c2348","n":"#9a6a3a","S":"#9a9ebc","s":"#6a6e8e","X":"#4a4d6b","y":"#ffd34d","z":"#ffe05a","d":"#454766","K":"#e86aa8","p":"#d8919f","L":"#bfc3da"},"blink":["d","S"],"down":["................","......MMMM......","..q..MMmMMM.YY..",".qq..LLLLLL.YeY.",".qqq.LSSSSSnnnn.",".qqMLXXSSXXSMnn.",".MMMLzzSSzzSMMM.",".MMLSSSSSSSSsMM.",".LSpSSdSSdSSpSs.",".LSSSSSddSSSSSs.",".LSsSSSSSSSSsSs.",".LSsSSSSSSSSsss.",".SSsSSSssSSSsss.",".yyysSSKKSSsyyy.",".LSSssssssssSSs.",".SSSs.LSSS.sSSs.",".SSSs.ssss.sSSs.",".sss.LSSSSs.sss.",".....SSssSS....."],"up":["................","......MMMM......","..q..MMmMMM.YY..",".qq..MMMMMM.YYY.",".qqq.LMMMMSnnnn.",".qqMLSSMMSSSMnn.",".MMMLSSSSSSSMMM.",".MMLSSSssSSSsMM.",".LSSMMMMMMMMSSs.",".LSSMMMKKMMMSSs.",".LSsSMMKKMMSsSs.",".LSsSSSKKSSSsss.",".SSsSSSssSSSsss.",".yyysSSssSSsyyy.",".LSSssssssssSSs.",".SSSs.LSSS.sSSs.",".SSSs.ssss.sSSs.",".sss.LSSSSs.sss.",".....SSssSS....."],"left":["................",".....MMMM.......","....MMmMMM.q.YY.","...LLLLLLMqq.YY.","...LSSSSSMqqnnn.","...XXSSSSSMMMnn.","...zzSSSSSsMMM..","...SSSSSSssMM...","...dpSSSSsSSSs..","....ddSSsLSSSSs.","...SSSSsLSSSSSs.","...KKSSsLSSsSSs.","...KSSSsLSSsSSs.","....SSSsyyyyyys.","....sssLSSSSSs..","....SSSLSSSSSs..","....SSSsSSSSs...","....sSSSssss....",".....SSssSS....."],"legs":{"y":19,"front":[["....LSS..LSS....","...LSSS..LSSS...","...SSSs..SSSs...","...ssss..ssss..."],["....LSS..LSS....","...LSSs..LSSS...","...ssss..SSSs...",".........ssss..."],["....LSS..LSS....","...LSSS..LSSs...","...SSSs..ssss...","...ssss........."]],"side":[[".....LSSSS......",".....SSSSs......","....LSSSSs......","....sssss......."],["....LSSSSSS.....","...LSSs..SSs....","..LSSs....SSs...","..ssss....ssss.."],[".....LSSSS......","....LSSSSs......","....sssss.......","................"]]}},{"pal":{"P":"#ffa6bb","L":"#ffd6e0","G":"#d8457c","e":"#241b44","w":"#ffffff","p":"#f06a8a","m":"#9c3a62","y":"#ffd98a","B":"#fff0ea","F":"#3fe0c8","f":"#1f9a94","T":"#1f6f86","D":"#e07590"},"blink":["P","m"],"down":["................","......PPPP......",".G..PPLLPPPP..G.",".GGPPLLPPPPPPGG.","..GPPPPPPPPPPG..",".GGPPPPPPPPPPGG.",".G.PPPPPPPPPP.G.",".GGPewPPPPewPGG.","..GPeePPPPeePG..","...PpPPPPPPpP...","...PPPPmmPPPP...","....DPPPPPPD....",".....yyyyyy.....","...PPPBBBBPPP...","..PPPBBBBBBPPD..","..FFPPBBBBPPFF..",".FFf.PBBBBD.fFF.",".Ff..yyyyyy..fF.",".....TTTTTT....."],"up":["................","......PFFP......",".G..PPPFFPPP..G.",".GGPPPPFFPPPPGG.","..GPPPPFFPPPPG..",".GGPPPPFFPPPPGG.",".G.PPPPFFPPPP.G.",".GGPPPPFFPPPPGG.","..GPPPPffPPPPG..","...PPPPffPPPP...","...DPPPPPPPPD...","....DPPPPPPD....",".....yyyyyy.....","...PPPPPPPPPP...","..PPPPPPPPPPPD..","..FFPPPPPPPPFF..",".FFf.PPDDPD.fFF.",".Ff..yyDDyy..fF.",".....TTDDTT....."],"left":["................","......PPPP......","....PPLLPPPPGG..","...PLLPPPPPPPGG.","...PPPPPPPPPGG..","..PPPPPPPPPPPGG.","..PPPPPPPPPPGG..","..ewPPPPPPPPPGG.","..eePPPPPPPPGG..","..PPPpPPPPPPP...","..mmPPPPPPPP....","....DPPPPPD.....",".....yyyyy......","....BBPPPPP.....","....BBPFFPPP....","....BPPFFFfP....","....BPPPfFfPP...","....yyyyyyyPPPF.","....TTTTTTTDPPF."],"legs":{"y":19,"front":[[".....PP..PP.....",".....PP..PP.....",".....PP..PP.....","....fff..fff...."],[".....PP..PP.....",".....PP..PP.....","....fff..PP.....",".........fff...."],[".....PP..PP.....",".....PP..PP.....",".....PP..fff....","....fff........."]],"side":[["......PPPP.DPF..","......PPPP......","......PPPP......",".....ffff......."],[".....PP..PP.DF..","....PP....PP....","....PP....PP....","...fff...fff...."],["......PPPP.DPF..","......PPPP......",".....ffff.......","................"]]}}];
function frame(c,d,f){
 const A=ART[c],side=d==='left',leg=A.legs[side?'side':'front'][f===1?1:f===3?2:0],ly=A.legs.y;
 const dy=f===1||f===3||(f===5&&d==='down')?1:0,dx=side?(f===4?1:f===5?-1:0):0,up=f===5&&d==='up'?-1:0;
 const eyeRow=d==='up'?-1:A[d].findIndex(r=>/[ez]/.test(r)||(c===1&&r.includes('E')));
 return mk(16,24,p=>{
  const put=(row,x,y,j)=>{for(let i=0;i<16;i++){let k=row[i];if(k==='.')continue;let col=A.pal[k];
    if(f===6&&eyeRow>=0&&(c===2?'z':'ewE').includes(k)){if(j===eyeRow)col=A.pal[A.blink[0]];else if(j===eyeRow+1)col=A.pal[A.blink[1]]}
    p.d(i+x,y,col)}};
  leg.forEach((r,j)=>put(r,0,ly+j,-9));
  A[d].forEach((r,j)=>put(r,dx,j+dy+up,j));
 });
}
const SPR=[0,1,2,3].map(c=>{const o={};for(const d of['down','up','left'])o[d]=[0,1,2,3,4,5,6].map(f=>frame(c,d,f));o.right=o.left.map(flip);return o});
const ROLL=[0,1,2,3].map(f=>mk(18,18,p=>{for(let k=0;k<8;k++){const a=k*Math.PI/4+f*Math.PI/16;p.r(Math.round(8.5+Math.cos(a)*7),Math.round(8.5+Math.sin(a)*7),2,2,'#ffe3a0')}p.ball(9,9,6.5,6.5,'#9a9ebc');const a=f*Math.PI/2;p.e(9+Math.cos(a)*3,9+Math.sin(a)*3,2,2,'#6fae4a');p.e(9-Math.cos(a)*3,9-Math.sin(a)*3,1.5,1.5,'#e86aa8')}));
const FACE=[
 p=>{p.ball(8,9,5.5,5.5,'#ffd0a1');p.e(8,5,6.5,3.5,'#f0742e');p.r(3,4,10,1,'#5a4468');p.r(4,3,3,3,'#ffd34d');p.r(9,3,3,3,'#ffd34d');p.r(5,9,2,3,'#2c2348');p.r(10,9,2,3,'#2c2348')},
 p=>{p.ball(8,10,5,5,'#b9793c');p.e(4,4,3.5,2,'#58b947');p.e(11,3,3.5,2,'#7fd656');p.r(5,9,2,3,'#6ff5e4');p.r(10,9,2,3,'#6ff5e4')},
 p=>{p.ball(8,8,6.5,6.5,'#a3a7c2');p.e(6,3,4,2,'#6fae4a');p.r(4,8,3,2,'#ffcf45');p.r(10,8,3,2,'#ffcf45');p.d(5,11,'#454766');p.d(10,11,'#454766');p.r(6,12,4,1,'#454766')},
 p=>{p.e(3,6,2.5,1.5,'#d8457c');p.e(13,6,2.5,1.5,'#d8457c');p.e(3,10,2.5,1.5,'#d8457c');p.e(13,10,2.5,1.5,'#d8457c');p.ball(8,8,5,5.5,'#ffa6bb');p.r(5,7,2,3,'#241b44');p.r(10,7,2,3,'#241b44');p.r(7,2,2,4,'#3fe0c8')}
].map(f=>mk(16,16,f));

const slime=c=>[0,1].map(f=>mk(18,16,p=>{p.ball(9,10+f,7-f*-.8,5.5-f,c);p.r(5,9+f,2,3,'#241b44');p.r(11,9+f,2,3,'#241b44');p.d(5,9+f,'#fff');p.d(11,9+f,'#fff');p.d(8,4+f*2,shade(c,1.4))}));
const beetle=[0,1].map(f=>mk(20,18,p=>{for(let i=0;i<3;i++){p.r(1,6+i*3+(i+f)%2,3,1,'#4a3550');p.r(16,6+i*3+(i+f+1)%2,3,1,'#4a3550')}p.ball(10,9,7,7,'#7c8fb8');p.r(10,3,1,12,'#3d4668');p.ball(10,14,4,3,'#5a4668');p.d(8,15,'#ff5a5a');p.d(12,15,'#ff5a5a');p.d(6,6,'#fff');p.d(14,10,'#cfe0ff');p.d(7,11,'#cfe0ff')}));
const jelly=[0,1].map(f=>mk(18,18,p=>{for(let i=0;i<4;i++)p.r(4+i*3+((i+f)%2),9,1,6+((i+f)%2)*2,'#8f6ee8');p.ball(9,7,7,5.5,'#b99cff');p.r(6,7,2,2,'#2a1d55');p.r(11,7,2,2,'#2a1d55')}));
const spitter=[0,1].map(f=>mk(18,20,p=>{p.e(5,17,4,2,'#3e9444');p.e(13,17,4,2,'#58b947');p.r(8,11,2,7,'#3e7a34');for(let k=0;k<6;k++){const a=k*1.047+f*.5;p.e(9+Math.cos(a)*5,8+Math.sin(a)*5,3,3,'#ef5f78')}p.ball(9,8,4,4,'#ffd45c');p.r(7,7,1,2,'#40203a');p.r(11,7,1,2,'#40203a');p.e(9,10,1.5,1+f,'#40203a')}));
const boss=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,bare=i>1;
 for(let k=0;k<3;k++){p.ball(6,18+k*8+((k+f)%2)*2,5,2.5,'#5a3f68');p.ball(42,18+k*8+((k+f+1)%2)*2,5,2.5,'#5a3f68')}
 if(bare){p.ball(24,23,14,14,'#b34d86');p.ball(24,20,7,7,'#ffd24d');p.e(24,20,3,3,'#fff6c0')}
 else{p.ball(24,22,18,17,'#5f7f78');p.r(23,6,2,26,'#32484c');p.e(14,14,6,4,'#79b04e');p.e(34,24,5,4,'#79b04e');p.e(30,10,3,2,'#a8d868');for(const[a,b]of[[12,24],[35,15],[18,9]])p.ball(a,b,2.5,2.5,'#d9c48a')}
 p.ball(24,34,10,7,'#6d4a7e');p.r(18,33,4,3,'#ff5a4a');p.r(27,33,4,3,'#ff5a4a');p.d(18,33,'#ffd0a0');p.d(27,33,'#ffd0a0');
 p.ball(12,38,2,4,'#e8d6a8');p.ball(36,38,2,4,'#e8d6a8')}));
const SLIME=slime('#62c95a'),SLIME2=slime('#e0709c');
const elder=mk(20,24,p=>{p.r(6,12,9,10,'#5a6fc4');p.r(6,12,3,10,'#42529a');p.ball(10,8,6,6,'#ffd0a1');p.e(10,3,7,3,'#8a5aa8');p.r(3,4,14,2,'#8a5aa8');p.r(7,7,2,1,'#2c2348');p.r(12,7,2,1,'#2c2348');p.e(10,13,5,4,'#f4f0e8');p.r(16,6,2,17,'#8a5428');p.ball(17,5,2.5,2.5,'#6ff5e4')});

const npcSpr=(skin,hair,shirt,pants,hat)=>[0,1].map(f=>mk(14,22,p=>{
 p.r(4,17,3,4,pants);p.r(8,17,3,4-f,pants);p.r(3,9,8,9,shirt);p.r(3,9,2,9,shade(shirt,.78));p.r(1,10,2,5,skin);p.r(11,10,2,5,skin);
 p.ball(7,6,4.5,4.5,skin);p.r(3,3,8,2,hair);p.r(3,3,2,5,hair);p.r(5,7,1,1,'#2c2348');p.r(9,7,1,1,'#2c2348');
 if(hat){p.r(2,3,10,2,hat);p.r(4,0,6,4,hat)}}));
const NPCS={sob:npcSpr('#d8a078','#3a2a2a','#8a8a6a','#4a4a5a','#cfc8a0'),sob2:npcSpr('#f2c8a0','#6a4a2a','#7a5a9a','#3a3a5a','#e8c8ff'),fe1:npcSpr('#f2c8a0','#6a3a2a','#e0803a','#4a3a5a','#ffd34d'),fe2:npcSpr('#d8a078','#2a2a3a','#3aa86a','#3a3a5a','#e8e0ff'),dev:npcSpr('#f2c8a0','#2a1a3a','#9a6aca','#3a3a5a','#9ff8ff'),dev2:[0,1].map(f=>mk(14,22,p=>{const b=f,W='#ffffff';p.ball(7,8+b,6,6,W);p.r(1,8+b,12,9,W);for(let k=0;k<4;k++)p.r(1+k*3,17+b+((k+f)%2),3,3,W);p.r(1,8+b,2,9,'#cfe4ff');p.r(3,5+b,3,1,'#fff');p.r(0,10+b,2,4,W);p.r(12,10+b,2,4,W);p.r(3,7+b,3,4,'#1a1030');p.r(8,7+b,3,4,'#1a1030');p.r(3,7+b,1,1,'#fff');p.r(8,7+b,1,1,'#fff');p.r(2,12+b,2,2,'#ff7aa8');p.r(10,12+b,2,2,'#ff7aa8');p.r(5,13+b,4,2,'#1a1030');p.r(6,14+b,2,1,'#ff5a7a')},true)),
 pad:npcSpr('#f2c8a0','#7a4a2a','#f4f0e8','#8a5a6a','#f4f0e8'),men:npcSpr('#f2c8a0','#3a2a1a','#e0a030','#4a6ab8',null),pes:npcSpr('#d8a078','#2a1a2a','#3aa8c8','#2a4a78','#e8d070'),fer:npcSpr('#d09068','#4a2a1a','#8a4a3a','#3a3a4a','#666a78'),gua:npcSpr('#f2c8a0','#6a6a7a','#5a6a9a','#3a3a5a','#9aa0b8')};
const bossGen=c=>[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,bare=i>1;
 for(let k=0;k<3;k++){p.ball(6,18+k*8+((k+f)%2)*2,5,2.5,c.leg);p.ball(42,18+k*8+((k+f+1)%2)*2,5,2.5,c.leg)}
 if(bare){p.ball(24,23,14,14,c.bare);p.ball(24,20,7,7,c.core);p.e(24,20,3,3,'#fff6c0')}
 else{p.ball(24,22,18,17,c.shell);p.r(23,6,2,26,c.seam);p.e(14,14,6,4,c.moss);p.e(34,24,5,4,c.moss);p.e(30,10,3,2,c.mossHi);for(const[a,b]of[[12,24],[35,15],[18,9]])p.ball(a,b,2.5,2.5,c.spot)}
 p.ball(24,34,10,7,c.face);p.r(18,33,4,3,c.eye);p.r(27,33,4,3,c.eye);p.d(18,33,'#ffd0a0');p.d(27,33,'#ffd0a0');
 p.ball(12,38,2,4,'#e8d6a8');p.ball(36,38,2,4,'#e8d6a8')}));
const KING=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,wy=st?5:(f?-3:2);
 for(const sd of[-1,1])for(let k=0;k<5;k++){const cx=24+sd*(11+k*3.2),cy=19+wy+k*4.2+(st?k:0),c=['#e8902a','#d9622a','#f0b030','#b8452a','#e8902a'][k];p.ball(cx,cy,6.5-k*.5,3.2,c);p.r((cx-sd*3)|0,cy|0,6,1,'#7a3010')}
 p.ball(24,29,11,12,'#6a4a2a');p.e(24,32,7,7,'#d8b070');for(let r=0;r<4;r++)for(let k=0;k<3;k++)p.d(20+k*4+(r%2)*2,27+r*3,'#9a7a44');
 p.ball(24,14,10,8,'#7a5a34');
 p.r(13,6,2,6,'#4a3220');p.r(33,6,2,6,'#4a3220');p.d(12,5,'#6aa84a');p.d(13,4,'#8fd05a');p.d(35,5,'#6aa84a');p.d(34,4,'#8fd05a');
 if(st){for(const x of[19,29]){p.r(x-3,14,6,1,'#1a1008');p.d(x-2,12,'#ffd34d');p.d(x+1,16,'#ffd34d')}}
 else for(const x of[19,29]){p.ball(x,14,3.6,3.6,'#ffd34d');p.r(x-1,13,2,3,'#1a1008');p.d(x-2,12,'#fff6c0')}
 p.r(23,17,3,4,'#e8a020');p.d(24,21,'#b87010');
 p.r(16,6,16,2,'#d8b030');for(const[x,c]of[[18,'#ff8ab8'],[24,'#fff4f8'],[30,'#ff8ab8']]){p.ball(x,4,2.6,2.6,c);p.d(x,4,'#ffd34d')}p.d(21,2,'#fff');p.d(27,2,'#fff');
 if(st){p.d(24,1,'#fff');p.d(15,3,'#ffd34d');p.d(33,3,'#ffd34d')}
 p.r(18,40,3,4,'#e8a020');p.r(27,40,3,4,'#e8a020');p.r(17,43,5,1,'#e8a020');p.r(26,43,5,1,'#e8a020')}));
const COLOS=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,fy=f?2:0,L=st?'#ffb040':'#ff7a1a',lv=(x1,y1,x2,y2)=>{for(let t=0;t<=1;t+=.08)p.d((x1+(x2-x1)*t)|0,(y1+(y2-y1)*t)|0,L)};
 p.ball(16,39,6,5,'#2a2430');p.ball(32,39,6,5,'#2a2430');
 p.ball(24,25,15,12,'#2e2838');p.ball(9,17,8,7,'#3a3244');p.ball(39,17,8,7,'#3a3244');
 p.ball(6,26+fy,5,8,'#2e2838');p.ball(42,28-fy,5,8,'#2e2838');p.ball(6,34+fy,6.5,6,'#3a3244');p.ball(42,35-fy,6.5,6,'#3a3244');
 lv(12,16,16,24);lv(34,15,31,23);lv(19,30,15,35);lv(30,31,34,36);lv(10,12,13,15);lv(38,12,35,15);lv(4,30+fy,8,38+fy);lv(44,32-fy,40,40-fy);if(st){lv(24,14,20,22);lv(24,14,28,21);lv(14,26,10,32)}
 p.ball(24,10,7,6,'#3a3044');p.r(17,3,2,5,'#1a1018');p.r(30,3,2,5,'#1a1018');p.r(20,9,3,2,'#ff9030');p.r(26,9,3,2,'#ff9030');p.d(21,9,'#fff0a0');p.d(27,9,'#fff0a0');p.r(21,13,7,1,'#1a1018');
 for(let k=-6;k<=6;k++){const w=6-Math.abs(k);p.r(24-w,26+k,w*2+1,1,st?'#ffe080':'#ff8a2a')}p.r(23,24,3,4,'#fff6c0');p.d(24,25,'#fff');
 p.d(5,41+f,L);p.d(43,41+f,L)}));
const LEVI=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,gl=st?'#2a8a8a':(f?'#3fffd8':'#2ae0c0'),gm=st?'#8a3a80':(f?'#ff6ae0':'#e04ac0');
 p.e(24,41,22,3,'#16407a');p.e(24,40,17,2,'#2a6ab8');
 [[9,38,5],[17,36,5],[26,37,5],[35,38,5]].forEach(([x,y,r],k)=>{const yy=y+((k+f)%2?-2:1);p.ball(x,yy,r,4.5,'#1e5a9a');p.e(x,yy+2,r-1,1.5,'#9ad8ff');p.r(x-1,yy-6,2,3,k%2?gl:gm)});
 [[38,33,5.5],[41,27,5],[39,21,5],[33,17,4.8],[26,14.5,4.6]].forEach(([x,y,r],k)=>{p.ball(x,y,r,r,'#2a6ab8');p.e(x-1,y+2,r*.5,r*.6,'#9ad8ff');p.r(x+(k<3?3:-1),y-r-2,2,4,k%2?gl:gm)});
 const hy=st?20:12;p.ball(22,(14+hy)/2,4.5,4.5,'#2a6ab8');
 p.ball(17,hy,8,6,'#2a6ab8');p.r(6,hy+2,11,3,'#1a4a88');p.r(7,hy+5,9,1,'#0e2a58');for(const x of[8,11,14])p.r(x,hy+5,1,2,'#fff');
 p.ball(14,hy-2,2.6,2.6,st?'#2a6ab8':'#ffe060');if(!st)p.r(14,hy-4,1,4,'#1a1008');
 for(let k=0;k<4;k++)p.r(21+k*2,hy-8+k,2,5-k,k%2?gm:gl);p.d(5,hy,'#fff')}));
const NEST=[0,1].map(f=>mk(16,16,p=>{p.e(8,13,7,3,'#1a0e24');p.ball(8,10,6.5,5,'#3a2252');for(const[x,y]of[[4,9],[8,7],[11,10],[6,12]])p.ball(x,y,2.2,2.2,'#6a3a98');p.r(5,6+f,6,1,'#1a0e24');p.d(6,8,'#ff4cf0');p.d(10,8,'#ff4cf0');p.d(8,4,'#8a50d8');p.d(8,3,'#c8a8ff');p.d(3,7,'#8a50d8');p.d(13,7,'#8a50d8')}));
const LARVA=mk(16,16,p=>{for(let k=0;k<5;k++)p.ball(3+k*2.4,10-(k%2),3,3,k?'#6a3a98':'#8a50d8');p.d(2,9,'#ff4cf0');p.d(4,9,'#ff4cf0');p.r(5,12,8,1,'#2a1440')});
const QUEEN=mk(16,16,p=>{p.ball(8,10,6,5,'#4a2a68');p.ball(8,5,4,3.5,'#6a3a98');p.d(6,4,'#ffe36a');p.d(10,4,'#ffe36a');for(const x of[4,6,8,10,12])p.r(x,0,1,2,'#c8a8ff');p.r(5,14,2,2,'#2a1440');p.r(10,14,2,2,'#2a1440');p.r(7,8,2,3,'#ff4cf0')});
const BOSS={air:KING,fire:COLOS,sea:LEVI};
const SKING=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,wy=st?5:(f?-3:2),G='#6fffa0';
 for(const sd of[-1,1])for(let k=0;k<5;k++){const cx=24+sd*(11+k*3.2),cy=19+wy+k*4.2+(st?k:0),c=['#6a5a7a','#8a7a9a','#4a3a5a','#7a6a8a','#5a4a6a'][k];p.ball(cx,cy,6.5-k*.5,3.2,c);p.r((cx-sd*3)|0,cy|0,6,1,'#2a1a3a');if(k%2)p.d(cx-sd*4|0,cy+2|0,'#b8a8c8')}
 p.ball(24,29,11,12,'#4a3a58');p.e(24,32,7,7,'#2a1a38');for(let r=0;r<5;r++){p.r(19,26+r*2,11,1,'#d8d0e0');p.d(24,27+r*2,'#8a80a0')}
 p.ball(24,14,10,8,'#5a4a6a');
 for(const[x,h]of[[12,7],[15,9],[19,10],[24,11],[29,10],[33,9],[36,7]]){p.r(x,6-h+4,1,h,'#6a5a46');p.r(x-1,4-h+6,1,2,'#6a5a46');p.d(x+1,5-h+5,'#8a7a62')}
 p.r(14,6,20,2,'#4a3a2a');p.d(18,5,'#8a7a62');p.d(30,5,'#8a7a62');
 if(st){for(const x of[19,29]){p.r(x-3,14,6,1,'#1a1028');p.d(x,15,'#2a6a48')}}
 else for(const x of[19,29]){p.ball(x,14,3.8,3.8,'#14081c');p.r(x-2,13,4,3,G);p.d(x-1,13,'#fff');if(f)p.d(x+1,16,G)}
 p.r(22,17,5,2,'#d8d0c0');p.r(23,19,3,3,'#b8b0a0');p.d(24,22,'#8a8070');
 p.r(17,40,3,4,'#d8d0c0');p.r(28,40,3,4,'#d8d0c0');p.d(16,43,'#d8d0c0');p.d(20,43,'#d8d0c0');p.d(27,43,'#d8d0c0');p.d(31,43,'#d8d0c0');
 for(let k=0;k<5;k++)p.d(8+k*8+(f?2:0),(10+k*7)%40,'rgba(111,255,160,.8)')}));
const SCOLOS=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,fy=f?2:0,L=st?'#c890ff':'#7a3ad8',lv=(x1,y1,x2,y2)=>{for(let t=0;t<=1;t+=.08)p.d((x1+(x2-x1)*t)|0,(y1+(y2-y1)*t)|0,L)};
 p.ball(16,39,6,5,'#14121a');p.ball(32,39,6,5,'#14121a');
 p.ball(24,25,15,12,'#1c1a24');p.ball(9,17,8,7,'#26222e');p.ball(39,17,8,7,'#26222e');
 p.ball(6,26+fy,5,8,'#1c1a24');p.ball(42,28-fy,5,8,'#1c1a24');p.ball(6,34+fy,6.5,6,'#26222e');p.ball(42,35-fy,6.5,6,'#26222e');
 for(let k=0;k<26;k++)p.d((k*13+7)%40+4,(k*7+f)%36+6,'#6a6a78');
 lv(12,16,16,24);lv(34,15,31,23);lv(19,30,15,35);lv(30,31,34,36);lv(10,12,13,15);lv(38,12,35,15);lv(4,30+fy,8,38+fy);lv(44,32-fy,40,40-fy);
 for(const[x,y,h]of[[6,11,6],[10,9,8],[38,9,8],[42,11,6]]){for(let k=0;k<h;k++)p.r(x-((h-k)>>2),y-k,1+((h-k)>>1),1,k>h-3?'#e0b8ff':'#8a50d8')}
 p.ball(24,10,7,6,'#26222e');p.r(17,3,2,5,'#0e0c14');p.r(30,3,2,5,'#0e0c14');p.r(20,9,3,2,st?'#6a5a88':'#c8a8ff');p.r(26,9,3,2,st?'#6a5a88':'#c8a8ff');p.r(21,13,7,1,'#0e0c14');lv(24,5,22,9);
 for(let k=-6;k<=6;k++){const w=6-Math.abs(k);p.r(24-w,26+k,w*2+1,1,st?'#e0b8ff':'#a060f0')}p.r(23,24,3,4,'#f0e0ff');p.d(24,25,'#fff');
 p.d(5,41+f,'#8a8a98');p.d(43,41+f,'#8a8a98');p.d(9,42,'#6a6a78');p.d(38,43-f,'#6a6a78')}));
const SLEVI=[0,1,2,3].map(i=>mk(48,44,p=>{const f=i&1,st=i>1,EY=st?'#4a7a9a':'#3fd8ff';
 p.e(24,41,22,3,'#6aa0c8');p.e(24,40,17,2,'#b8e4f8');
 [[9,38,5],[17,36,5],[26,37,5],[35,38,5]].forEach(([x,y,r],k)=>{const yy=y+((k+f)%2?-2:1);p.ball(x,yy,r,4.5,'#8cc8e8');p.e(x,yy+2,r-1,1.5,'#e8fbff');p.r(x-1,yy-7,2,4,'#f4fdff');p.d(x,yy-8,'#fff')});
 [[38,33,5.5],[41,27,5],[39,21,5],[33,17,4.8],[26,14.5,4.6]].forEach(([x,y,r],k)=>{p.ball(x,y,r,r,'#9ad4f0');p.e(x-1,y+2,r*.5,r*.6,'#e8fbff');for(let j=0;j<4;j++)p.d(x+j-2,y-1+(j%2),'#6aa8d0');p.r(x+(k<3?3:-1),y-r-3,2,5,'#f4fdff');p.d(x+(k<3?3:-1),y-r-4,'#fff')});
 const hy=st?20:12;p.ball(22,(14+hy)/2,4.5,4.5,'#9ad4f0');
 p.ball(17,hy,8,6,'#a8dcf4');p.r(6,hy+2,11,3,'#6aa8d0');p.r(7,hy+5,9,1,'#3a6a90');for(const x of[8,11,14])p.r(x,hy+5,1,2,'#fff');
 p.ball(14,hy-2,2.6,2.6,'#0e2a48');p.r(13,hy-3,3,2,EY);p.d(13,hy-3,'#fff');
 for(let k=0;k<4;k++)p.r(21+k*2,hy-9+k,2,6-k,k%2?'#e8fbff':'#c8ecff');p.d(5,hy,'#fff');
 for(let k=0;k<4;k++)p.d(12+k*8+(f?1:0),(8+k*9)%36+4,'#fff')}));
const BOSSSH={air:SKING,fire:SCOLOS,sea:SLEVI};
const zaazSpr=as=>[0,1].map(f=>mk(32,38,p=>{
 const C=as?['#14284a','#1c3a6a','#2c5a98','#6a98c8']:['#1c0a30','#2a1044','#3a1a5a','#52287a'],GD='#d8a82a',GL='#ffd34d',EY=as?'#9ff8ff':'#ff4cf0',bob=f;
 if(as)for(const sd of[-1,1])for(let k=0;k<6;k++){const cx=16+sd*(8+k*2.1),cy=13+k*2.4+(f?1:0)-(k>3?(k-3)*2:0);p.ball(cx,cy,2.4,5.5-k*.3,k%2?'#9ff8ff':'#e8fbff');p.r((cx-sd)|0,(cy-4)|0,1,6,'#fff')}
 for(let j=14;j<36;j++){const w=Math.round(5+(j-14)*.34),edge=34+(((j*5)%3)),x0=16-w,x1=16+w;
  for(let x=x0;x<x1;x++){const jag=33+((x*7+f*3)%4);if(j>jag&&j>=33)continue;p.d(x,j,x<16-w*.45?C[0]:x>16+w*.45?C[3]:C[(x+j)%5===0?2:1])}}
 for(let x=7;x<26;x++){const jag=33+((x*7+f*3)%4);p.d(x,jag,C[0]);if(x%3===0)p.d(x,jag+1,C[0])}
 for(let j=15;j<33;j++){const w=Math.round(5+(j-14)*.34);p.d(16-w,j,GD);p.d(16+w-1,j,GD);if(j%4===0){p.d(16,j,GD)}}
 if(as)for(let k=0;k<12;k++)p.d(8+(k*7)%17,17+(k*5)%15,'#fff');
 p.r(12,19,8,1,GD);p.ball(16,20,2.2,2.2,GL);p.d(16,20,'#ff4c68');
 for(const sd of[-1,1]){const x=16+sd*8;p.ball(x,15,4.5,2.8,GD);for(let k=0;k<6;k++)p.r(x+sd*(k-2)-0,13-k,1,1+(k<3?1:0),GL);p.r(x-sd*2,8,1,6,GL);p.d(x-sd*2,7,'#fff6c0');p.r(x+sd*3-(sd<0?0:0),10,1,4,GL)}
 p.ball(16,9.5,7,7.5,C[0]);p.e(16,10.5,4.8,4.8,'#07020e');p.r(14,19-9,0,0,'#000');
 p.r(12,10,3,2,EY);p.r(18,10,3,2,EY);p.d(13,10,'#fff');p.d(19,10,'#fff');if(f){p.d(11,11,EY);p.d(21,11,EY)}
 p.r(14,14,5,1,'#241034');
 p.ball(16,4.5,2.2,2.6,'#ff4c68');p.d(16,3,'#ffb0c0');p.d(16,4,'#fff');p.r(15,6,3,1,GL);
 for(const sd of[-1,1]){const pts=[[11,6],[10,5],[9,4],[8,3],[7,2],[6,1],[6,0]];pts.forEach(([x,y],k)=>{const X=sd<0?x:31-x;p.r(X,y,k<4?2:1,k<4?2:1,'#efe6c8');if(k===2||k===4)p.r(X,y,sd<0?2:1,1,GL)});p.d(sd<0?7:24,0,'#fff')}
 if(as){for(let k=0;k<7;k++){const x=4+k*4,y=(k%2?1:3)+(f&&k%2?1:0);p.r(x,y,2,2,k%3?'#9ff8ff':'#fff');p.d(x,y-1,'#fff')}}
 for(const sd of[-1,1]){const x=sd<0?2:29,y=24+(sd<0?bob*2:(1-bob)*2);p.ball(x,y,2.6,3,'#6a5a88');for(let k=-1;k<=1;k++){p.r(x+k,y+3,1,3,'#8a78a8');p.d(x+k,y+6,'#d8c8f0')}p.d(x,y-1,EY);p.d(x,y+8,as?'rgba(159,248,255,.7)':'rgba(180,90,255,.7)')}
}));
const ZAAZ=zaazSpr(false);
/* ================= MÁSCARAS, ITENS E MENU ================= */
const MASKN=['HUMANO','BROTO','PEDREGULHO','MARÉ'];
const MASKIC=[FACE[0],
 mk(16,16,p=>{p.ball(8,9,6.5,6.5,'#b9793c');p.e(5,2,3,1.6,'#46a850');p.e(11,2,3,1.6,'#7fd656');p.r(7,0,2,3,'#5d8a2c');p.r(5,8,2,3,'#1c1020');p.r(10,8,2,3,'#1c1020');p.r(5,9,2,1,'#6ff5e4');p.r(10,9,2,1,'#6ff5e4');p.r(6,13,4,1,'#5a3018');p.ball(13,4,2,2,'#e85a8c')}),
 mk(16,16,p=>{p.ball(8,9,7,6.5,'#9a9ebc');p.e(6,3,4,2,'#6fae4a');p.r(4,8,3,2,'#2c2348');p.r(9,8,3,2,'#2c2348');p.r(4,8,3,1,'#ffe05a');p.r(9,8,3,1,'#ffe05a');p.r(5,12,6,1,'#454766');p.r(12,2,2,3,'#e86aa8');p.d(12,1,'#ffc4e0')}),
 mk(16,16,p=>{p.ball(8,9,6,6.5,'#ffa6bb');p.r(7,0,2,5,'#3fe0c8');p.e(2,6,2,2,'#d8457c');p.e(14,6,2,2,'#d8457c');p.r(5,8,2,3,'#241b44');p.r(9,8,2,3,'#241b44');p.r(6,13,4,1,'#9c3a62')})];
function tint(c,col,a){const n=canvas(c.width,c.height),x=n.getContext('2d');x.drawImage(c,0,0);x.globalCompositeOperation='source-atop';x.globalAlpha=a;x.fillStyle=col;x.fillRect(0,0,c.width,c.height);return n}
const MASKCURSE=MASKIC.map(c=>tint(c,'#7a20c8',.55));
const GODS=[null,{n:'ZÉFIRO',t:'DEUS DO AR',r:'182,240,160'},{n:'ÍGNIS',t:'DEUS DO FOGO',r:'255,150,60'},{n:'NEREA',t:'DEUSA DA ÁGUA',r:'110,200,255'}];
const ITEMS=[{id:'sword',n:'ESPADA'},{id:'shield',n:'ESCUDO'},{id:'bow',n:'ARCO DE LUZ'},{id:'bomb',n:'BOMBA'},{id:'pot',n:'POTE DE CURA'},{id:'mirror',n:'ESPELHO TEMPORAL'}];
const ITEMIC=[
 mk(16,16,p=>{for(let i=0;i<9;i++){p.d(5+i,10-i,'#eefaff');p.d(6+i,10-i,'#8fb4d8')}p.r(3,9,5,2,'#ffd34d');p.r(2,11,2,3,'#8a5428')}),
 mk(16,16,p=>{for(const[x,y]of[[10,1],[8,2],[7,3],[6,5],[6,7],[6,9],[7,11],[8,13],[10,14]])p.r(x,y,2,2,'#b9793c');for(let y=2;y<14;y++)p.d(11,y,'#fff4c0');p.r(2,8,9,1,'#d8d0b0');p.d(1,8,'#fff');p.d(2,7,'#ffd34d');p.d(2,9,'#ffd34d')}),
 mk(16,16,p=>{p.ball(8,10,5,5,'#2c2c44');p.r(8,4,1,2,'#c98a4a');p.d(9,3,'#ffd34d');p.d(10,2,'#ff8a30');p.d(6,8,'#8a8aa8');p.d(6,9,'#8a8aa8')}),
 mk(16,16,p=>{p.ball(8,10,5,5,'#2a4ab8');p.d(6,8,'#9ac4ff');p.d(6,9,'#9ac4ff');p.r(8,4,1,2,'#c98a4a');p.d(9,3,'#6ff5e4');p.d(10,2,'#fff');p.r(7,9,3,3,'#6ff5e4')}),
 mk(16,16,p=>{p.r(6,2,4,3,'#c8a070');p.r(5,5,6,2,'#9ad8ff');p.ball(8,10,5,4.5,'#d8e8f8');p.ball(8,11,4,3.5,'#ff4c68');p.d(6,9,'#fff');p.d(6,10,'#ffd0d8')}),
 mk(16,16,p=>{p.ball(8,8,6,6.5,'#3a5ab8');p.r(2,2,12,3,'#3a5ab8');p.ball(8,8,4.5,5,'#4f86d8');p.r(7,3,2,10,'#ffd34d');p.r(4,7,8,2,'#ffd34d');p.d(5,4,'#bfe0ff')}),
 mk(16,16,p=>{p.ball(8,7,6.5,6.5,'#d8b030');p.ball(8,7,5,5,'#cfe8f8');p.d(5,4,'#fff');p.d(6,5,'#fff');p.d(7,4,'#fff');p.r(10,8,1,1,'#9ac8e8');p.r(7,13,2,3,'#a87a30');p.r(6,15,4,1,'#d8b030');p.d(12,3,'#fff');p.d(3,10,'#e8d8ff')})];
const ICIDX={sword:0,bow:1,bomb:2,rbomb:3,pot:4,shield:5,mirror:6},iconOf=id=>ITEMIC[ICIDX[id==='bomb'&&S.items.rbomb?'rbomb':id]];
const MENUBG=(()=>{const c=canvas(240,176),x=c.getContext('2d');for(let j=0;j<176;j++){const k=j/176;x.fillStyle=`rgb(${10+k*14|0},${12+k*8|0},${42+k*30|0})`;x.fillRect(0,j,240,1)}x.fillStyle='rgba(120,130,255,.07)';for(let j=0;j<176;j+=2)for(let i=(j>>1&1)?1:0;i<240;i+=2)x.fillRect(i,j,1,1);return c})();

/* ================= TILES ================= */
let seed=7;const sr=()=>(seed=(seed*16807)%2147483647)/2147483647;
function speck(p,n,cols){for(let i=0;i<n;i++)p.d(sr()*16|0,sr()*16|0,cols[sr()*cols.length|0])}
const tile=f=>mk(16,16,f,false);
const FLOOR=[0,1,2,3].map(i=>tile(p=>{p.r(0,0,16,16,'#c9a878');p.r(0,15,16,1,'#a98860');p.r(15,0,1,16,'#a98860');p.r(0,0,15,1,'#dfc294');speck(p,16,['#bd9a6c','#d8ba8a']);if(i===2){p.r(4,5,1,4,'#9c7b56');p.r(5,8,3,1,'#9c7b56')}if(i===3){p.e(4,12,3,2,'#82a850');p.d(3,11,'#b6d870')}}));
const GRASS=[0,1,2,3].map(i=>tile(p=>{p.r(0,0,16,16,'#63b24c');speck(p,26,['#56a044','#78c658','#6dbc50']);for(let k=0;k<3;k++){const x=sr()*13|0,y=sr()*12|0;p.d(x,y+1,'#3f8638');p.d(x+1,y,'#a2dc68');p.d(x+2,y+1,'#3f8638')}if(i===3){p.r(7,6,3,1,'#fff3f8');p.r(8,5,1,3,'#fff3f8');p.d(8,6,'#ffc83c')}if(i===2){p.d(4,11,'#ff7fa0');p.d(5,12,'#ffd0da')}}));
const WALL=tile(p=>{p.r(0,0,16,16,'#493a66');for(const[x,y,w]of[[0,0,9],[10,0,6],[0,6,4],[5,6,11]]){p.r(x,y,w,5,'#7a6598');p.r(x,y,w,1,'#a28cbc');p.r(x,y+4,w,1,'#5d4a7c')}p.r(0,12,16,4,'#33274c');speck(p,8,['#8a76a8','#5d4a7c']);p.e(2,1,3,2,'#6a9c4c');p.d(2,0,'#b0d874')});
const ROCK=mk(16,16,p=>{p.ball(8,8,7,7,'#b08a6c');p.r(7,2,1,4,'#4c3030');p.r(8,5,2,1,'#4c3030');p.r(9,6,1,4,'#4c3030');p.r(5,9,4,1,'#4c3030');p.r(4,10,1,3,'#4c3030')});
const BUSH=mk(16,16,p=>{p.ball(5,10,4.5,4,'#3f9448');p.ball(11,10,4.5,4,'#3f9448');p.ball(8,7,5,4.5,'#56b452');p.d(6,5,'#c4ee80');p.d(10,9,'#ff7f90')});
const CHEST=[0,1].map(o=>mk(16,16,p=>{p.r(2,7,12,7,'#a9592e');p.r(2,4-o*2,12,4,'#cb7a3a');p.r(2,7,12,1,'#ffd35c');p.r(4,4-o*2,1,10+o,'#ffd35c');p.r(11,4-o*2,1,10+o,'#ffd35c');if(o)p.r(5,6,6,2,'#2a1530');else p.r(7,7,2,3,'#fff0a0')}));
const FLOWER=mk(20,18,p=>{for(let k=0;k<6;k++){const a=k*1.047;p.ball(10+Math.cos(a)*6,9+Math.sin(a)*5,4,3.5,'#ff8f5e')}p.ball(10,9,5,4,'#ffd45c');p.e(10,9,2.5,2,'#7a3a28')});
const KEY=mk(12,16,p=>{p.ball(6,4,4,4,'#ffd34d');p.e(6,4,1.5,1.5,'#7a3a28');p.r(5,7,2,8,'#ffd34d');p.r(7,11,3,2,'#ffd34d');p.r(7,14,2,1,'#ffd34d')});
const HEART=[2,1,0].map(n=>mk(10,9,p=>{const c=n===2?'#ff4c68':'#4a3558';p.e(3,3,2.6,2.4,c);p.e(7,3,2.6,2.4,c);for(let i=0;i<4;i++)p.r(1+i,4+i,8-i*2,1,c);if(n===1){p.e(3,3,2.6,2.4,'#ff4c68');for(let i=0;i<4;i++)p.r(1+i,4+i,4-i,1,'#ff4c68')}if(n)p.d(2,2,'#ffd8de')}));
const JAR=mk(10,12,p=>{p.r(3,1,4,2,'#b98a5a');p.ball(5,7,4,4,'#52e08a');p.d(3,5,'#fff')});

/* ================= SALAS ================= */
// # parede . pedra , grama R rocha rachada (soco ou bomba) G portão V alavanca N sábio n aldeão P buraco ^ espinhos F flor-catapulta
// D bacia (buraco seco / água) E fundo do mar (chão seco / água) i j correntezas W água C baú H botão pesado < > rampas B grades
// L porta do chefe b moita Z lava k cristal g porta de pedra X portão que abre sem inimigos Y portal O poço Q escada do poço
const ZN={q:'Mundo Refletido',r:'Vila em Ruínas',c1:'Bosque Cinzento',c2:'Forja Apagada',c3:'Abismo Congelado',n1:'Bosque do Passado',n2:'Forja do Passado',n3:'Abismo do Passado',a:'Fenda Astral',g1:'Ato 2: Bosque Cinzento',g2:'Ato 2: Forja Apagada',g3:'Ato 2: Abismo Congelado',t:'Vila do Poço','1':'Templo do Bosque','2':'Cavernas da Forja','3':'Santuário das Marés',f:'Subsolo do Poço'};
const rooms=[
/*0*/{z:'t',out:1,tw:20,mp:[0,1],name:'Pátio do Sábio',hint:'Pomar ao norte, Rua da Feira ao sul, Praça a leste',map:['#######:#######','#T,hhh,:,,,,,b#','#T,hhh,:,,,,,,#','#,,,:,,:,,,,,,#','#J,,:N,:,,,,,J#','#,,,:,,:,,,,n,#','#,b,:,,:,,,,b,#','#,,,:::::::::::','#TT,,,,:,,,,TT#','#######:#######'],
 npc:{'12,5':'gua'},sec:{'2,6':'star','12,6':'star'},en:[['slime',9,4],['slime',11,6]],exits:{n:[17,7,8],s:[18,7,1],e:[1,1,7]}},
/*1*/{z:'t',out:1,well:1,tw:21,mp:[1,1],name:'Praça do Poço',hint:'Converse com todo mundo!',map:['#######:#######','#hhh,,,:,,hhh,#','#hhh,,,:,,hhh,#','#,,n:::::::,,,#','#,,,::OOO::,,,#','#,,,::OQO::n,,#','#,J,::::::::,R#',':::::::F:::::R,','#PPPPPPPPPPPPR#','#######.#######'],
 npc:{'3,3':'pad','11,5':'men'},en:[],exits:{w:[0,13,7],n:[32,7,8],e:[33,1,7],s:[34,7,1]}},
/*2*/{z:'1',mp:[0,3],name:'Saguão das Raízes',hint:'Puxe a alavanca (B) e pegue a máscara',map:[
'#######.#######','#.............#','#.............#','#####GGGGG#####','#.............#','#..V..........#','#.............#','#.............b','#.............#','#######.#######'],
 pick:[1,7,2],en:[['slime',4,6],['slime',10,7],['slime',7,5]],exits:{s:[32,7,1],n:[35,7,8],e:[36,1,7]}},
/*3*/{z:'1',mp:[0,2],name:'Jardim Suspenso',hint:'Pise na flor com o Broto e aperte B pra voar. Cristais: acerte de longe!',map:[
'#######.#######','#.............#','#..C....F.....#','#PPPPPPPPPPPPP#','#PPPPPPPPPPkPP#','#PPPPPPPPPPPPP#','#.............#','#......F......#','#.............#','#######.#######'],
 chest:'bow',en:[['slime',4,8],['spit',3,7],['spit',11,7],['spit',9,2]],exits:{n:[4,7,8],s:[35,7,1]}},
/*4*/{z:'1',mp:[0,1],name:'Terraço dos Ventos',hint:'Voe de flor em flor até a porta do chefe',map:[
'#######L#######','#..........F..#','#PPPPPPPPPPPPP#','#PPPPPPPPPPPPP#','#.....F.......#','#PPPPPPPPPPPPP#','#PPPPPPPPPPPPP#','#.....F.......#','#.............#','#######.#######'],
 door:[7,0,['k'],'A porta está selada: acerte o cristal do Jardim Suspenso!'],en:[['spit',11,4],['spit',2,4],['slime',10,8]],exits:{n:[5,7,8],s:[3,7,1]}},
/*5*/{z:'1',out:1,mp:[0,0],name:'Câmara do Rei-Folha',hint:'O ponto fraco fica no alto: voe pela flor (Broto) e atire!',map:[
'###############','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,Y,,,,,,#','#,,,,,,,,,,,,,#','#,,F,,,,,,,F,,#','#,,,,,,,,,,,,,#','#,b,,,,,,,,,b,#','#######.#######'],
 en:[['boss',7,3,'air']],exits:{s:[4,7,1]}},
/*6*/{z:'2',mp:[0,0],name:'Boca da Forja',hint:'Bomba na rocha rachada e flecha no cristal!',chest:'hammer',map:[
'###############','#.C..#..k..#..#','#....#.....#..#','#....#ZZZZZ#..#','#....#ZZZZZ#..#','#....#.....#..#','#....R.....g..#','.....R.....g...','#....R.....g..#','###############'],
 en:[['slime',3,3],['slime',2,6],['beetle',8,6],['spit',7,8]],exits:{w:[33,7,1],e:[7,1,7]}},
/*7*/{z:'2',mp:[1,0],name:'Salão do Magma',hint:'Pedregulho: segure B pra rolar nas rampas e pular a lava',map:[
'###############','#.....ZZ....#.#','#.....ZZ..H.#.#','#.....ZZ....#.#','#.....ZZ....#.#','#.....ZZ....#.#','#....>ZZ<...B.#','.....>ZZ<...B..','#.v..>ZZ<...B.#','###b###########'],
 pick:[2,2,3],en:[['beetle',3,5],['beetle',3,8],['beetle',10,5],['spit',10,8]],exits:{w:[6,12,7],e:[37,1,7],s:[38,3,1]}},
/*8*/{z:'2',mp:[2,0],name:'Trono do Golem',hint:'Quebre a armadura de pedra com socos (Pedregulho)!',map:[
'###############','#ZZ.........ZZ#','#Z...........Z#','#.............#','#.............#','#......Y......#','#Z...........Z#','..............#','#ZZ.........ZZ#','###############'],
 en:[['boss',7,3,'fire']],exits:{w:[37,13,7]}},
/*9*/{z:'3',mp:[0,0],name:'Átrio Seco',chest:'neck',hint:'Broto: pise na flor, voe até a ilha e pegue a máscara',map:[
'#######.#######','#.............#','#......F....C.#','#..DDDDDDDDD..#','#..DDDDDDDDD..#','b..DDD...DDD..#','#..DDDDDDDDD..#','#..DDDDDDDDD..#','#......G......#','#######.#######'],
 pick:[3,7,5],pickMsg:' A água invadiu o santuário! Use a Maré pra nadar.',onPick(){setF('fd');setF('lv');sfx.splash();shake=.7},
 en:[['slime',3,1],['slime',11,2],['jelly',4,4],['jelly',10,6]],exits:{n:[34,7,5],s:[10,3,1],w:[40,13,5]}},
/*10*/{z:'3',mp:[0,1],name:'Corredores Submersos',hint:'Maré nada e acerta o cristal. Pedregulho rola nas rampas pro botão!',map:[
'###.###########','#.....EDDEEEE##','#EEEEEEDDEEEE##','#EHEEEEDDEEkE##','#EEEEEEDDEEEE##','#EEEEEEDDEEEE##','#EEEEE>DD<EEEB#','#EEEEE>DD<EEEB.','#EEEEE>DD<EEEB#','###############'],
 en:[['jelly',4,5],['jelly',11,6]],exits:{n:[9,5,8],e:[39,1,7]}},
/*11*/{z:'3',mp:[1,1],name:'Abismo do Guardião',hint:'Nade com a Maré e ataque quando ele emergir!',map:[
'###############','#.............#','#..WWWWWWWWW..#','#..WWWWWWWWW..#','#.YWWWWWWWWW..#','#..WWWWWWWWW..#','#..WWWWWWWWW..#','...WWWWWWWWW..#','#.............#','###############'],
 en:[['boss',7,4,'sea']],exits:{w:[39,13,7]}},
/*12*/{z:'f',mp:[0,0],name:'Escadaria do Poço',hint:'O Níquel está lá embaixo...',map:[
'#######.#######','#.............#','#.##.......##.#','#.............#','#.............#','#.##.......##.#','#.............#','#.............#','#.............#','#######.#######'],
 en:[['slime',4,4],['slime',10,4],['spit',7,6],['beetle',4,7],['beetle',10,7]],exits:{n:[1,7,6],s:[13,7,1]}},
/*13*/{z:'f',mp:[0,1],name:'Sala dos Ventos',hint:'Chefe 1/3: voe com o Broto!',map:[
'#######.#######','#.............#','#.............#','#.............#','#.............#','#.............#','#..F.......F..#','#.............#','#.............#','#######X#######'],
 en:[['boss',7,4,'air',5]],exits:{n:[12,7,8],s:[14,7,1]}},
/*14*/{z:'f',mp:[0,2],name:'Sala da Forja',hint:'Chefe 2/3: socos de Pedregulho!',map:[
'#######.#######','#ZZ.........ZZ#','#Z...........Z#','#.............#','#.............#','#.............#','#Z...........Z#','#.............#','#ZZ.........ZZ#','#######X#######'],
 en:[['boss',7,4,'fire',7]],exits:{n:[13,7,8],s:[15,7,1]}},
/*15*/{z:'f',mp:[0,3],name:'Sala das Marés',hint:'Chefe 3/3: troque pra Maré e nade!',map:[
'#######.#######','#.............#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#.............#','#######X#######'],
 en:[['boss',7,5,'sea',6]],exits:{n:[14,7,8],s:[16,7,1]}},
/*16*/{z:'f',mp:[0,4],nickel:1,name:'Câmara do Níquel',hint:'ZAAZ! Alterne as três máscaras!',map:[
'#######.#######','#.............#','#.............#','#.............#','#.............#','#.............#','#..F.......F..#','#.............#','#.............#','###############'],
 en:[['zaaz',7,3]],exits:{n:[15,7,8]}},
/*17*/{z:'t',out:1,mp:[0,0],name:'Pomar das Moitas',hint:'Chegue perto de uma moita e aperte B...',map:['###############','#T,T,,,,,,,T,T#','#,,,,,,;;,,,,,#','#,T,,,,;;,,T,,#','#,,,,,,,,WWWW,#','#,J,,,,,,WWWW,#','#,,,,,,,,,WW,,#','#,,,,,,,,,,,,,#','#,b,,,,,,,,,b,#','#######:#######'],
 sec:{'2,8':'star','12,8':'cat'},en:[],exits:{s:[0,7,8]}},
/*18*/{z:'t',out:1,mp:[0,2],name:'Rua da Feira',hint:'O Ferreiro mora aqui',map:['#######:#######','#hhh,,,:,,hhh,#','#hhh,,,:,,hhh,#','#,,,,,,:,,,,,,#','#,,sns,:,sns,,#','#,,,,,,:,,,,n,#','#,J,,,,:,,,,J,#','#,,,,,,::::::::','#TT,,,,:,,,,TT#','###############'],
 npc:{'12,5':'fer','4,4':'fe1','10,4':'fe2'},en:[],exits:{n:[0,7,8],e:[19,1,7]}},
/*19*/{z:'t',out:1,mp:[1,2],name:'Cais do Lago',hint:'A pescadora precisa de ajuda',map:['###############','#T,,,,,,,,,,,T#','#,,,,,,,,,,C,,#','#,,,,WWWWWWWW,#','#,,,,WWWWWWWW,#','#,J,,WWWWWWWW,#','#,,,pppppWWWWW#',':,,,,,,,,,,,n,#','#TT,,J,,,,,,TT#','###############'],
 npc:{'12,7':'pes'},en:[],chest:'am_plu',exits:{w:[18,13,7]}},
/*20*/{z:'r',out:1,ruin:1,tw:0,az:'r',amp:[0,0],mp:[0,0],name:'Pátio em Ruínas',hint:'O mundo se partiu... fale com o Velho Sábio',map:['###############','#T,hhh,:,,,,,,#','#T,hhh,:,,,,,,#','#,,,:,,:,,,,,,#','#,,,:N,:,,,,,,#','#,,,:,,:,,,,,,#','#,,,:,,:,,,,,,#','#,,,:::::::::::','#TT,,,,:,,,,TT#','###############'],
 en:[],exits:{e:[21,1,7]}},
/*21*/{z:'r',out:1,ruin:1,well:1,tw:1,az:'r',amp:[1,0],mp:[1,0],name:'Praça em Ruínas',hint:'Norte: Bosque Cinzento | Leste: Forja Apagada | Sul: Abismo Congelado',map:['#######:#######','#hhh,,,:,,hhh,#','#hhh,,,:,,hhh,#','#,,,:::::::,,,#','#,,,::OOO::,,,#','#,,,::OQO::,,,#','#,,,::::::::,,#',':::::::::::::::','#,,,,,,,,,,,,,#','#######:#######'],
 en:[],exits:{w:[20,13,7],n:[22,7,8],e:[25,1,7],s:[28,7,1]}},
null,null,null,null,null,null,null,null,null,
/*31*/{z:'a',fz:'z',az:'a',amp:[0,0],mp:[0,0],nickel:1,dropTo:[21,7,5],name:'Fenda Astral',hint:'ZAAZ ASTRAL! Use as 3 máscaras e o Espelho!',map:['###############','#.............#','#.............#','#.............#','#.............#','#.............#','#..F.......F..#','#.............#','#......U......#','###############'],
 en:[['zaaz',7,3,'as']],exits:{}},
/*32*/{z:'t',out:1,mp:[2,0],name:'Entrada do Bosque',hint:'Uma caverna coberta de raízes e musgo...',fx:['cave'],map:['#######:#######','#TT,,,,:,,,,TT#','#T,,,,,:,,,,,T#','#,,,,,,:,,,,,,#','#,,T,,,:,,,T,,#','#,,,,,,:,,,,,,#','#,b,,,,:,,,,b,#','#T,,,,,:,,,,,T#','#TT,,,,:,,,,TT#','#######:#######'],
 en:[['slime',3,3],['slime',11,5]],exits:{n:[2,7,8],s:[1,7,8]}},
/*33*/{z:'2',mp:[2,1],name:'Entrada da Forja',hint:'A fortaleza de pedra negra guarda as Cavernas da Forja',fx:['fort'],map:['#######.#######','######...######','######...######','######...######','#.............#','#.q.........q.#','#.............#','..............#','#.............#','###############'],
 en:[['beetle',4,6],['spit',11,6]],exits:{w:[1,13,7],n:[6,1,7]}},
/*34*/{z:'t',out:1,mp:[2,2],name:'Entrada das Marés',hint:'A capela antiga: o redemoinho leva ao Santuário',fx:['chapel'],dropTo:[9,7,1],map:['#######p#######','#WWWWWWpWWWWWW#','#WWWWWWpWWWWWW#','#WWW,,,p,KKKWW#','#WWW,,,,,KKKWW#','#WWW,,,,,KKKWW#','#WWW,,,U,,,WWW#','#WWW,,,,,,,WWW#','#WWWWWWWWWWWWW#','###############'],
 en:[],exits:{n:[1,7,8]}},
/*35*/{z:'1',mp:[1,2],name:'Galeria Musgosa',hint:'As portas se trancam: derrote todos os monstros!',map:['#######X#######','#.............#','#..#.......#..#','#.............#','#.............#','#.............#','#..#.......#..#','#.............#','#.............#','#######X#######'],
 en:[['slime',4,3],['slime',10,3],['spit',3,5],['spit',11,5],['slime',7,7]],exits:{n:[3,7,8],s:[2,7,1]}},
/*36*/{z:'1',mp:[1,3],name:'Sala das Raízes',hint:'Um esconderijo secreto!',chest:'am_ser',map:['###############','#.............#','#..#.......#..#','#.............#','#......C......#','#.............#','#..#.......#..#','..............#','#.............#','###############'],
 en:[],exits:{w:[2,13,7]}},
/*37*/{z:'2',mp:[1,1],name:'Fundição',hint:'As portas se trancam! O portão leste pede uma alavanca do Salão do Magma',map:['###############','#.............#','#.ZZ.......ZZ.#','#.ZZ.......ZZ.#','#.............#','#.............#','#.............#','X.............A','#.ZZ.......ZZ.#','###############'],
 en:[['beetle',4,5],['beetle',10,5],['spit',7,3],['slime',3,7]],exits:{w:[7,13,7],e:[8,1,7]}},
/*38*/{z:'2',mp:[2,2],name:'Câmara Quente',hint:'Um tesouro escondido na forja!',chest:'c60',map:['###.###########','#.............#','#..q.......q..#','#.............#','#......C......#','#.............#','#..ZZ.....ZZ..#','#.............#','#.............#','###############'],
 en:[],exits:{n:[7,3,8]}},
/*39*/{z:'3',mp:[1,2],name:'Câmara das Correntes',hint:'Maré: nade até a ilha do baú!',chest:'am_mag',map:['###############','#.............#','#..WWWWWWWWW..#','#..WWW.C.WWW..#','#..WWWWWWWWW..#','#.............#','#.............#','...............','#.............#','###############'],
 en:[['jelly',5,2],['jelly',9,4],['slime',3,7],['spit',11,7]],exits:{w:[10,13,7],e:[11,1,7]}},
/*40*/{z:'3',mp:[1,0],name:'Gruta da Pérola',hint:'Um tesouro escondido no santuário!',chest:'am_arc',map:['###############','#.............#','#.WW.......WW.#','#......C......#','#.............#','#..............','#.............#','#.............#','#.............#','###############'],
 en:[],exits:{e:[9,1,5]}}
];
/* ===== reflexos: cada sala normal tem EXATAMENTE 1 sala refletida, com o mesmo layout ===== */
(()=>{const slot=[],free=[22,23,24,25,26,27,28,29,30],ORIG=[...Array(20).keys(),32,33,34,35,36,37,38,39,40];let nx=rooms.length;
 for(const i of ORIG)slot[i]=i===0?20:i===1?21:free.length?free.shift():nx++;
 const BH={air:11,fire:16,sea:14},FR={air:'bosque',fire:'forja',sea:'abismo'},ZM={'1':'c1','2':'c2','3':'c3'};
 const dun=z=>z==='1'||z==='2'||z==='3',isBoss=r=>r.en.some(e=>e[0]==='boss');
 const tm=(r,i)=>{const boss=isBoss(r),vil=r.z==='t';
  return r.map.map(row=>[...row].map(c=>{
   if(c==='F')return dun(r.z)&&!boss?'.':c;
   if('#.,:;Thfsp'.includes(c)||c==='Y')return c;
   if(vil&&'NOQWP'.includes(c))return c;
   if(dun(r.z)){if(c==='B'&&i===7)return 'B';if('GgBLRDEPZ'.includes(c)&&!boss)return 'M';if(boss&&'ZWP'.includes(c))return c;return '.'}
   if(r.z==='f'&&'WPZR'.includes(c))return c;
   return '.'}).join(''))};
 const mkEn=r=>{if(r.z==='t'||r.z==='f')return[];const o=[];for(const e of r.en){if(e[0]==='boss')o.push(['boss',e[1],e[2],e[3],BH[e[3]],1]);else if(e[0]!=='jelly')o.push(e.slice())}return o};
 for(const i of ORIG){const r=rooms[i],q=slot[i],ex={};
  for(const d in r.exits||{}){const t=r.exits[d];ex[d]=[slot[t[0]]!==undefined?slot[t[0]]:t[0],t[1],t[2]]}
  const bo=r.en.find(e=>e[0]==='boss'),vil=r.z==='t';
  const o={z:ZM[r.z]||(vil?'r':'q'),fz:'q'+i,out:r.out?1:0,ruin:(r.out||vil)?1:0,cor:1,tw:i,az:vil?'r':ZM[r.z]?'g'+r.z:'q',amp:r.mp,mp:r.mp,
   name:r.name+' (reflexo)',hint:bo&&r.z!=='f'?'A SOMBRA do chefe! Derrote-a pra pegar o Fragmento do Níquel':dun(r.z)?'Barreira sombria! Reflita (A) pro mundo normal, atravesse e volte':'O outro lado do espelho. Aperte A pra voltar',
   map:tm(r,i),en:mkEn(r),exits:ex};
  if(i===7){o.sh=r.fz||r.z;o.shared=['hv'];o.hint='O botão pesado (Pedregulho) do mundo normal abre este portão. Reflita (A)!'}
  if(i===9){const m=o.map.map(x=>x.split(''));m[5][7]='C';o.map=m.map(x=>x.join(''));o.chest='heart';o.hint='O gelo prende tudo... mas há uma ilha! Nade pelo mundo normal (Maré) e reflita lá'}
  if(bo&&r.z!=='f'){o.frag=FR[bo[3]];o.back=[21,7,3]}
  if(i===0){o.name='Pátio em Ruínas';o.hint='O mundo se partiu... fale com o Velho Sábio. Tem algo escondido no canto de cima!';
   const m=o.map.map(x=>x.split(''));m[1][9]='n';m[1][12]='n';m[2][11]='C';o.map=m.map(x=>x.join(''));o.npc={'9,1':'dev','12,1':'dev2'};o.chest='am_con'}
  if(i===1){o.name='Praça em Ruínas';o.well=1;o.hint='Norte: Bosque Cinzento | Leste: Forja Apagada | Sul: Abismo Congelado'}
  rooms[q]=o}

 // ===== Ato 2 extras =====
 const ed=(q,r,c,ch)=>{const m=rooms[q].map.map(x=>x.split(''));m[r][c]=ch;rooms[q].map=m.map(x=>x.join(''))};
 ed(slot[18],3,4,'n');ed(slot[18],3,10,'n');rooms[slot[18]].npc={'4,3':'sob','10,3':'sob2'};
 for(const[o,x,y,ex,ey]of[[17,3,6,9,3],[19,11,2,3,7],[32,3,5,11,6]]){const q=slot[o];ed(q,y,x,'u');rooms[q].en.push(['slime',ex,ey],['slime',ex,ey+1])}
 const pq=slot[17],L=rooms.length;ed(pq,5,0,',');rooms[pq].exits.w=[L,13,5];
 rooms[L]={z:'r',fz:'lago',out:1,ruin:1,cor:1,tw:17,az:'r',amp:rooms[pq].amp,mp:rooms[pq].mp,name:'Lago Misterioso',hint:'Algo brilha no centro da água... use a Maré e solte a eletricidade (B) lá!',lake:[7,4],
  map:['###############','#T,,,,,,,,,,,T#','#,,,WWWWWWW,,,#','#,,WWWWWWWWW,,#','#,,WWWWWWWWW,,#','#,,WWWWWWWWW,,,','#,,,WWWWWWW,,,#','#T,,,,,,,,,,,T#','#,,,,,,,,,,,,,#','###############'],en:[],exits:{e:[pq,1,5]}};

 const GR=rooms.length,AL=GR+1;window.GRR=GR;window.ALR=AL;
 if(rooms[52].name.indexOf('Entrada das Mar')!==0||rooms[29].name.indexOf('Átrio')!==0)throw new Error('twin idx');
 {const m=rooms[52].map.map(x=>x.split(''));for(let c=0;c<4;c++)m[5][c]=',';m[8][7]='.';m[9][7]='§';rooms[52].map=m.map(x=>x.join(''));rooms[52].exits.w=[GR,13,5];rooms[52].exits.s=[29,7,8];rooms[29].exits.n=[52,7,7]}
 ed(52,4,5,'Ö');ed(29,8,3,'Ö');ed(21,4,2,'Ö');ed(1,4,2,'Ö');
 const o52=ORIG.find(i=>slot[i]===52);
 rooms[GR]={z:'r',fz:'gruta',out:1,ruin:1,cor:1,tw:o52,az:'r',amp:rooms[52].amp,mp:rooms[52].mp,name:'Gruta Ressonante',hint:'Um espírito músico guarda um instrumento antigo.',
  map:['###############','#T,,,,,,,,,,,T#','#,,,,,,,,,,,,,#','#,,,,,,Ø,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,,','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#T,,,,,,,,,,,T#','###############'],en:[],exits:{e:[52,1,5]}};
 rooms[AL]={z:'r',fz:'altar',out:1,ruin:1,cor:1,tw:17,az:'r',amp:rooms[pq].amp,mp:rooms[pq].mp,name:'Altar de Cristal Submerso',hint:'Gravuras antigas brilham sobre o altar...',
  map:['###############','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,Å,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#,,,,,,,,,,,,,#','#WWWWWWWWWWWWW#','#WWWWWWWWWWWWW#','#######W#######'],en:[],exits:{s:[L,7,1]}};
 {const m=rooms[L].map.map(x=>x.split(''));m[0][7]='W';m[1][7]='W';rooms[L].map=m.map(x=>x.join(''));rooms[L].exits.n=[AL,7,8]}
 for(const i of ORIG)rooms[i].tw=slot[i]})();

/* ================= ESTADO ================= */
let P,S,room,R,enemies,shots,parts,drops,blades,dialog,msg,state='title',time=0,shake=0,fade=0;
let fl=null,bombs=[],cs=null,flash=0,wheel=false,selHold=0,selUsed=false,gpOn=true,padName='',cfgOpen=false,menuI=0;
let heroName='Níquel';
/* ===== NUVEM (Supabase): cole sua URL e a anon key aqui. Veja o README.md ===== */
const SUPABASE_URL='https://buixgfrsjbfryyivpmwx.supabase.co';
const SUPABASE_ANON_KEY='sb_publishable_ZlJBOdi2oPZHso9L2_QT3w_mWuZYvlA';
const CLOUD={sb:null,user:null,msg:'',t:0,busy:false};
function cloudInit(){try{if(!window.supabase||SUPABASE_URL.indexOf('COLE')===0)return;CLOUD.sb=window.supabase.createClient(SUPABASE_URL,SUPABASE_ANON_KEY);
 CLOUD.sb.auth.getSession().then(({data})=>cloudUser(data.session));CLOUD.sb.auth.onAuthStateChange((_e,ss)=>cloudUser(ss))}catch(e){CLOUD.msg='ERRO NA NUVEM'}}
function cloudUser(ss){const was=CLOUD.user;CLOUD.user=ss?ss.user:null;if(CLOUD.user&&!was){CLOUD.msg='CONTA CONECTADA';cloudPull()}}
async function cloudToggle(){if(!CLOUD.sb){CLOUD.msg='CONFIGURE O SUPABASE NO GAME.JS';return}
 if(CLOUD.user){await CLOUD.sb.auth.signOut();CLOUD.user=null;CLOUD.msg='VOCE SAIU DA CONTA'}else{CLOUD.msg='ABRINDO O GOOGLE...';await CLOUD.sb.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin+location.pathname}})}}
async function cloudPush(){if(!CLOUD.sb||!CLOUD.user||CLOUD.busy||CLOUD.hold||CLOUD.stale)return;CLOUD.busy=true;try{
 const{data}=await CLOUD.sb.from('saves').select('data,updated_at').eq('user_id',CLOUD.user.id).maybeSingle();
 const ct=data?Math.max((data.data&&data.data.t)||0,Date.parse(data.updated_at)||0):0;
 if(ct>(CLOUD.base||0)+1000){CLOUD.hold=true;CLOUD.msg='NUVEM TEM PROGRESSO MAIS NOVO';CLOUD.busy=false;return}
 const sn=JSON.parse(snap());await CLOUD.sb.from('saves').upsert({user_id:CLOUD.user.id,data:sn,updated_at:new Date(sn.t).toISOString()});CLOUD.base=sn.t}catch(e){}CLOUD.busy=false}
async function cloudPull(){try{const{data}=await CLOUD.sb.from('saves').select('data,updated_at').eq('user_id',CLOUD.user.id).maybeSingle();CLOUD.base=0;CLOUD.hold=false;
 if(data&&data.data){const ct=Math.max(data.data.t||0,Date.parse(data.updated_at)||0);CLOUD.base=ct;const loc=localSave();
  if(!loc||ct>(loc.t||0)){localStorage.setItem('lm_save',JSON.stringify(data.data));CLOUD.msg='SAVE DA NUVEM CARREGADO';if(state!=='title'&&state!=='name')CLOUD.stale=true}
  else if((loc.t||0)>ct)CLOUD.msg='SAVE LOCAL MAIS NOVO QUE A NUVEM'}}catch(e){}}
let cloudT=0;const cloudSoon=()=>{clearTimeout(cloudT);cloudT=setTimeout(cloudPush,4000)};
function snap(){return JSON.stringify({v:3,t:Date.now(),S,room,P:{x:P.x,y:P.y,hp:P.hp,max:P.max,mp:P.mp,form:P.form,dir:P.dir}})}
function localSave(){try{return JSON.parse(localStorage.getItem('lm_save')||'null')}catch(e){return null}}
function hasSave(){return !!localSave()}
function saveGame(){if(state!=='play'&&state!=='menu'&&state!=='shop'&&state!=='book')return;if(CLOUD.stale)return;try{localStorage.setItem('lm_save',snap())}catch(e){}cloudSoon()}
function loadGame(){const o=localSave();if(!o)return;reset(true);S=Object.assign(S,o.S);S.pots=Math.min(3,S.pots||0);S.amus=S.amus||{};S.songs=S.songs||{};CLOUD.stale=false;P.max=o.P.max;P.hp=o.P.hp;P.mp=o.P.mp;loadRoom(o.room,5,5);P.x=o.P.x;P.y=o.P.y;P.form=o.P.form||0;P.dir=o.P.dir||'down';heroName=S.playerName||heroName;cs=null;dialog=null;msg=null;state='play';fade=1}
let autoT=0,saveRoom=-1;
function autoSave(dt){if(state!=='play')return;for(const e of enemies)S.bes[bk(e)]=1;autoT+=dt;if(autoT>5||saveRoom!==room){if(!cs&&!dialog){autoT=0;saveRoom=room;saveGame()}}}
let tI=0,nameBuf='',nI=0;
function titleItems(){const a=['NOVO JOGO'];if(hasSave())a.push('CONTINUAR');a.push(CLOUD.user?'SAIR DA CONTA GOOGLE':'ENTRAR COM GOOGLE');return a}
function titleUpdate(){const it=titleItems();for(const k of['u','d','l','r','b','a'])if(pressed[k]){tkBuf.push(k);if(tkBuf.length>10)tkBuf.shift()}
 if(tkBuf.length===10&&KONAMI.every((x,i)=>tkBuf[i]===x)){tkBuf=[];gold=true;tkMsg=3;try{localStorage.setItem('lm_gold','1')}catch(e){}sfx.solve();setTimeout(sfx.item,180);return}
if(pressed.u)tI=(tI+it.length-1)%it.length;if(pressed.d)tI=(tI+1)%it.length;tI=Math.min(tI,it.length-1);
 if(pressed.a||pressed.st){const c=it[tI];if(c==='NOVO JOGO'){nameBuf='';nI=0;state='name';sfx.item()}else if(c==='CONTINUAR')loadGame();else cloudToggle()}}
function drawTitleMenu(){titleItems().forEach((l,i)=>{text((i===tI?'> ':'  ')+l,120,128+i*10,8,i===tI?(Math.floor(time*4)%2?'#fff':'#ffd34d'):'#9ff8ff','center')});text(CLOUD.msg,120,163,6,'#9ff8ff','center')}
const NGRID=['ABCDEFGHIJ','KLMNOPQRST','UVWXYZ.-!?','0123456789'];
function nameUpdate(){if(pressed.l)nI=(nI+41)%42;if(pressed.r)nI=(nI+1)%42;if(pressed.u)nI=(nI+32)%42;if(pressed.d)nI=(nI+10)%42;
 const ok=()=>{heroName=(nameBuf.trim()||'Níquel');reset();state='play'};
 if(pressed.a){if(nI<40){if(nameBuf.length<8){nameBuf+=NGRID[nI/10|0][nI%10];sfx.tink()}}else if(nI===40){nameBuf=nameBuf.slice(0,-1);sfx.tink()}else ok()}
 if(pressed.b){nameBuf=nameBuf.slice(0,-1);sfx.tink()}
 if(pressed.st)ok()}
function drawName(){text('NOME DO HERÓI',120,12,10,'#ffd34d','center');rect(60,30,120,16,'#12163f');rect(60,30,120,1,'#f6c95c');rect(60,45,120,1,'#f6c95c');
 text(nameBuf+(Math.floor(time*3)%2?'_':' '),120,34,10,'#fff4d8','center');if(!nameBuf)text('NÍQUEL',120,36,7,'#5a5a8a','center');
 NGRID.forEach((row,r)=>[...row].forEach((c,i)=>{const n=r*10+i,x=30+i*18,y=56+r*14;if(nI===n)rect(x-3,y-2,14,12,Math.floor(time*4)%2?'#ffd34d':'#6b78d8');text(c,x+4,y,8,nI===n?'#12163f':'#fff4d8','center')}));
 for(const[n,l,x]of[[40,'APAGAR',70],[41,'OK',170]]){if(nI===n)rect(x-24,114,48,13,Math.floor(time*4)%2?'#ffd34d':'#6b78d8');text(l,x,117,8,nI===n?'#12163f':'#9ff8ff','center')}
 text('A: ESCOLHER  B: APAGAR  START: OK',120,140,6,'#9ff8ff','center')}
function reset(skip){
 S={f:{},nest:{},nr:0,dead:{},seen:{},kT:-9,visited:{},masks:[true,false,false,false],curse:false,bless:[false,false,false,false],items:{sword:false,bow:false,bomb:false,rbomb:false,pot:false,shield:false,mirror:false},act:1,eqB:'',cit:0,mpMax:100,bes:{},playerName:heroName,frag:{},fragN:0,fragAt:0,twistAt:0,astralOpen:false,equip:'',blessAt:0,blessZone:'1',endAt:0,wellOpen:false,win:false,pots:0,amus:{},am:'',songs:{},otama:false,gold:false,q:{},stars:0,catFound:false,hammer:false,neck:false,amulet:false,fins:false,sec:{},intro:{},zoneSeen:{t:1}};
 P={x:0,y:0,form:0,dir:'down',hp:10,max:10,mp:100,anim:0,atk:0,cd:0,inv:0,shield:false,roll:false,rv:{x:0,y:0},z:0,air:0,fly:0,dive:0,spin:0,sv:{x:0,y:1},elec:false,safe:{x:0,y:0},entry:{x:7,y:7},stepT:0,fall:0,swap:null,tool:'sword'};
 dialog=null;msg=null;cs=null;fl=null;mir=null;bombs=[];flash=0;wheel=false;loadRoom(0,5,5);
 if(!skip)startScene(introScene(()=>dialogOpen(['Velho Sábio: Acorde, '+NM()+'! Há um grande perigo rondando o reino...','Velho Sábio: Um ser maligno de GONDOLÁKIA escapou do exílio. Ele busca o NÍQUEL, a relíquia ancestral que realiza qualquer desejo!','Velho Sábio: Se ele a encontrar, o mundo será refeito à imagem da maldade dele.','Velho Sábio: Leve esta ESPADA. Ela foi forjada pra quem protege o Níquel. (A = atacar)','Velho Sábio: Explore a vila! Pomar ao norte, Rua da Feira ao sul, Praça a leste. O povo precisa de ajuda... e sabe retribuir!'],()=>{S.items.sword=true;S.equip='sword';sfx.item();say('Você recebeu a ESPADA! Já está equipada (menu: START).',5)})));
}
const fkey=n=>(R.shared&&R.shared.includes(n)?R.sh:(R.fz||R.z))+n,F=n=>S.f[fkey(n)],setF=(n,v=true)=>{S.f[fkey(n)]=v};
const HPT={slime:3,spit:3,jelly:2,beetle:3},BHP={air:8,fire:12,sea:10};
function mkEnemy([k,x,y,v,h,sh]){
 const e={k,v,x:x*T+8,y:y*T+10,t:rnd(0,2),inv:0,vx:0,vy:0,shell:3,stun:0,shoot:2.5,up:true,cy:5,ph:1,c:3,tp:3,z:0,pause:1};
 e.hp=k==='boss'?(h||BHP[v]):k==='zaaz'?1:HPT[k];e.mx=e.hp;e.sh=!!sh;if(k==='zaaz'){e.as=v==='as';e.cm=e.as?4:3;e.c=e.cm}return e}
function loadRoom(i,tx,ty){
 if(fl){const e0=fl.e;fl=null;bossDown(e0)}
 room=i;R=rooms[i];if(!R.grid||!S.visited[i])R.grid=R.map.map(r=>r.split(''));S.visited[i]=true;
 if(!R.jars){R.jars=[];R.map.forEach((r,j)=>[...r].forEach((c,i2)=>{if(c==='J')R.jars.push([i2,j])}))}for(const[a,b]of R.jars)R.grid[b][a]='J';
if(!R.nestL){R.nestL=[];R.map.forEach((r,j)=>[...r].forEach((c,i2)=>{if(c==='u')R.nestL.push([i2,j])}))}for(const[a,b]of R.nestL)R.grid[b][a]=S.nest[i+':'+a+','+b]?',':'u';R.nh=null;
 P.x=tx*T+8;P.y=ty*T+10;P.entry={x:tx,y:ty};P.safe={x:P.x,y:P.y};P.roll=false;P.spin=0;P.air=P.fly=P.dive=P.z=0;
 shots=[];parts=[];drops=[];blades=[];bombs=[];fade=1;P.swap=null;wheel=false;
 {const bo0=R.en.some(e=>e[0]==='boss');enemies=(S.dead[i]||(bo0&&R.z!=='f'&&F('bd')))?[]:R.en.map(mkEnemy)}
 if(!S.zoneSeen[R.z]){S.zoneSeen[R.z]=1;card={t:0,n:ZN[R.z],s:ZSUB[R.z]||''}}
 const bo=R.en.find(e=>e[0]==='boss');
 if(bo&&!S.dead[i]&&!S.intro[i]&&state==='play'&&enemies.length){S.intro[i]=1;const be=enemies.find(e=>e.k==='boss'),key=bo[3]+(bo[5]?'s':'');
  if(be)be.introT=0;
  startScene({len:4.4,draw:()=>{},upd:(dt,t)=>{if(be){be.introT=t;bossIntroFx(be,t)}},done:()=>{if(be){be.introT=null;be.pause=0}startScene({len:3.2,draw:t=>drawBossCard(t,key,bo[3])})}})}
 if(i===31&&!S.dead[31]&&!S.intro[31]&&state==='play'){S.intro[31]=1;enemies.forEach(e=>e.pause=2.5);startScene(zaazReveal(true))}
 if(i===16&&!S.dead[16]&&!S.intro[16]&&state==='play'){S.intro[16]=1;enemies.forEach(e=>e.pause=2.5);startScene(zaazReveal())}
 if(R.onPick&&R.pick&&S.masks[R.pick[0]]&&!F('lv'))R.onPick();
 say(R.name+(R.hint?' — '+R.hint:''),4);
}
function say(t,d=3){msg={t,d}}
function addPot(n){S.pots=Math.min(3,S.pots+n);S.items.pot=S.pots>0}
function drawGem(x,y,k){const c=k==='c20'?['#ff9a3a','#ffe9a0','#b8501a']:k==='c5'?['#ffc83a','#fff3b0','#c8801a']:['#ffd34d','#fff0a0','#c8901a'],B=k==='c20'?2:1,w=(a,b,cw,ch,col)=>rect(x+a*B,y+b*B,cw*B,ch*B,col);
 if(k==='c20'){g.globalCompositeOperation='lighter';glow(x+3*B,y+3*B,9+Math.sin(time*6)*1.5,'rgba(255,190,80,.35)');g.globalCompositeOperation='source-over'}
 w(2,0,2,1,c[1]);w(1,1,4,1,c[0]);w(0,2,6,2,c[0]);w(1,4,4,1,c[2]);w(2,5,2,1,c[2]);w(2,1,1,2,'#fff');w(4,2,1,2,c[2])}
const NM=()=>S.playerName||heroName;
let mir=null;
function mirTgt(){return R.tw}
function twinOk(){const rt=rooms[mirTgt()];if(!rt.grid)rt.grid=rt.map.map(r=>r.split(''));const sv=R,se=enemies;R=rt;enemies=[];mirLand=null;
 const fits=(x,y)=>!blocked(x,y)&&!hazard(tileAt(x,y))&&!water(tileAt(x,y))&&![[-6,-3],[6,-3],[0,-7],[0,4]].some(([a,b])=>hazard(tileAt(x+a,y+b))||water(tileAt(x+a,y+b)));
 for(const [dx,dy] of NUDGE){const x=P.x+dx,y=P.y+dy;if(fits(x,y)){mirLand={x,y};break}}
 if(!mirLand&&rt.out){let bd=1e9;for(let j=1;j<ROWS-1;j++)for(let i=1;i<COLS-1;i++){const x=i*T+8,y=j*T+10;if(fits(x,y)){const d=(x-P.x)*(x-P.x)+(y-P.y)*(y-P.y);if(d<bd){bd=d;mirLand={x,y}}}}}
 R=sv;enemies=se;return !!mirLand}
let mirLand=null;
const NUDGE=(()=>{const a=[];for(let i=-6;i<=6;i++)for(let j=-6;j<=6;j++)a.push([i*8,j*8]);return a.sort((p,q)=>p[0]*p[0]+p[1]*p[1]-q[0]*q[0]-q[1]*q[1])})();
function useMirror(){
 if(R.tw===undefined){P.cd=.5;sfx.tink();return say('O espelho não reflete nada aqui... não há outro mundo neste lugar.',3)}
 if(P.mp<15)return say('Sem magia!',1);
 if(!twinOk()){P.cd=.5;sfx.hurt();return say('O reflexo está BLOQUEADO do outro lado! Chegue de outro ponto.',3)}
 P.mp-=15;P.cd=1;P.inv=Math.max(P.inv,.8);mir={t:0,done:false};sfx.swap()}
function updateMir(dt){const m=mir;m.t+=dt;
 parts.push({x:P.x+rnd(-12,12),y:P.y-rnd(0,24),vx:rnd(-20,20),vy:rnd(-30,10),l:.5,c:['#fff','#bfe8ff','#e8d8ff'][Math.random()*3|0],s:1,gr:0});
 if(m.t>=.35&&!m.done){m.done=true;const x=mirLand?mirLand.x:P.x,y=mirLand?mirLand.y:P.y,f=P.form,mp=P.mp;loadRoom(mirTgt(),0,0);P.x=x;P.y=y;P.safe={x,y};P.entry={x:x/T|0,y:(y-4)/T|0};P.form=f;P.mp=mp;fade=0;flash=.5;sfx.solve();burst(P.x,P.y-10,30,['#fff','#bfe8ff','#d8b8ff'],90,.6);parts.push({ring:1,x:P.x,y:P.y-10,l:.4})}
 if(m.t>=.75){mir=null;P.cd=.3}}
function drawMir(){if(!mir)return;const t=mir.t,k=t<.35?t/.35:Math.max(0,1-(t-.35)/.4);
 g.save();g.beginPath();g.rect(0,HUD,240,160);g.clip();
 for(let i=0;i<9;i++){const x=i*28+Math.sin(i*2.1)*6,w=14+((i*7)%3)*8;g.fillStyle=`rgba(${200+i*5},235,255,${(k*(.35+.25*Math.sin(i*2+time*25))).toFixed(3)})`;g.beginPath();g.moveTo(x,HUD);g.lineTo(x+w,HUD);g.lineTo(x+w-24,176);g.lineTo(x-24,176);g.closePath();g.fill()}
 g.restore();star4(P.x,P.y-10+HUD,Math.round(4+k*10),'#fff','#fff')}
function detonateRemote(){let n=0;for(const b of bombs)if(b.r&&b.t>.05){b.t=0;n++}return n}
function breakJar(i,j){if(!R.grid[j]||R.grid[j][i]!=='J')return;R.grid[j][i]=R.out?',':'.';sfx.break();burst(i*T+8,j*T+8,16,['#b98a5a','#8a5a2a','#e0c090','#fff'],70,.5,120);if(Math.random()<.45)drops.push({x:i*T+8+rnd(-3,3),y:j*T+12,k:Math.random()<.15?'c5':'c1',t:10});const r=Math.random();if(r<.5)drops.push({x:i*T+8,y:j*T+12,k:'h',t:10});else if(r<.75)drops.push({x:i*T+8,y:j*T+12,k:'m',t:10})}
function cutBush(i,j){R.grid[j][i]=R.out?',':'.';sfx.break();burst(i*T+8,j*T+8,14,['#4a9a48','#7ac860','#2a6a38'],60,.5,100);if(Math.random()<.5)drops.push({x:i*T+8,y:j*T+12,k:Math.random()<.2?'c5':'c1',t:10})}
function hitNest(i,j,dmg=1){
 if(!R.nh)R.nh={};const k=j*COLS+i;if(time-(R.nht||0)<.22)return;R.nht=time;R.nh[k]=(R.nh[k]??3)-dmg;sfx.tink();burst(i*T+8,j*T+8,8,['#8a50d8','#c8a8ff','#3a2252'],60,.4);
 if(R.nh[k]<=0){R.grid[j][i]=',';S.nest[room+':'+i+','+j]=1;sfx.break();sfx.solve();shake=.3;burst(i*T+8,j*T+8,30,['#8a50d8','#c8a8ff','#ff4cf0','#fff'],90,.7,60);
  drops.push({x:i*T+8,y:j*T+12,k:'c5',t:15},{x:i*T+14,y:j*T+12,k:'c5',t:15});const n=Object.keys(S.nest).length;say('Ninho destruído! ('+n+'/3) Conte aos sobreviventes na Rua da Feira em Ruínas.',5)}}
function nestsAt(x,y,r,dmg){for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)if(R.grid[j][i]==='u'&&dist(x,y,i*T+8,j*T+8)<r)hitNest(i,j,dmg)}
function jarsAt(x,y,r){nestsAt(x,y,r+8,1);for(const[a,b]of[[0,0],[r,0],[-r,0],[0,r],[0,-r]]){const i=(x+a)/T|0,j=(y+b)/T|0;if(j>=0&&R.grid[j]&&R.grid[j][i]==='J')breakJar(i,j);else if(j>=0&&R.grid[j]&&R.grid[j][i]==='b'&&!(R.sec&&R.sec[i+','+j])&&!(room===0&&i===13&&j===1))cutBush(i,j)}}
/* ===== aldeões ===== */
const phase=()=>S.wellOpen?2:S.f['2bd']?1:0;
const nestN=()=>Object.keys(S.nest||{}).length;
function survivor(first){
 const n=nestN(),c=S.nr||0;
 if(n>c)return{l:['Sobrevivente: Você acabou com um ninho?! Os monstros recuaram um pouco!','Sobrevivente: Tome, é o mínimo que podemos dar.'],e:()=>{
  S.nr=c+1;sfx.item();
  if(S.nr===1){S.cit=Math.min(999,S.cit+100);S.bes.larva=1;say('CITRINO RARO! +100 citrinos. Bestiário: Larva do Ninho',6)}
  else if(S.nr===2){heartUp();S.bes.nest=1}
  else{S.cit=Math.min(999,S.cit+250);S.bes.queen=1;say('CITRINOS RAROS! +250 citrinos. Bestiário: Rainha-Ninho',6)}}};
 if(S.nr>=3)return{l:['Sobrevivente: Os ninhos acabaram! Voltamos a dormir em paz.','Sobrevivente: Dizem que um lago brilha no oeste do Pomar... talvez um espírito more lá.']};
 return{l:first?['Sobrevivente: Monstros fizeram NINHOS nas ruínas: no Pomar, no Cais e na Entrada do Bosque.','Sobrevivente: Destrua-os com a espada ou bombas e eu te recompenso! ('+n+'/3)']:['Sobrevivente: Eu não saio daqui até esses ninhos sumirem... ('+n+'/3)','Sobrevivente: Procure nos reflexos do Pomar, do Cais e da Entrada do Bosque.']}}
const NPC={sob:()=>survivor(true),sob2:()=>survivor(false),
 fe1:()=>({l:['Feirante: Cristais CITRINOS? Aqui eles valem ouro!','Feirante: Pote de cura, bolsa de magia maior e contêiner de coração. Dá uma olhada!'],e:openShop}),
 fe2:()=>({l:['Feirante: Quebre jarros e moitas, derrote monstros: eles soltam citrinos!','Feirante: O coração custa caro, mas vale cada cristal!'],e:openShop}),
 dev:()=>({l:['Cláudio, o dev: EITA! Você achou a SALA SECRETA do mundo quebrado!','Cláudio, o dev: Aqui é onde eu escondo os bugs que viram "features". Não conta pra ninguém, tá?','Cláudio, o dev: Abre o baú aí, é por conta da casa. (Dica: o Espelho dá pra usar em TODAS as salas!)']}),
 dev2:()=>({l:['Fantasminha do Bug: Buuu... eu sou o bug do pulo duplo que nunca existiu.','Fantasminha do Bug: Se o jogo travar, a culpa é do Zaaz. Sempre foi do Zaaz.']}),
 sabio:ph=>({l:ph===2?['Sábio: O poço se abriu... o Níquel dormia aí embaixo o tempo todo!','Sábio: Zaaz já entrou lá. Vá, '+NM()+', e use as três máscaras com sabedoria!']:ph===1?['Sábio: Então o nome dele é ZAAZ... senti isso na mente dele. Ele já vasculha tudo atrás do esconderijo do Níquel.','Sábio: Reúna as três bênçãos. Só assim o antigo poço da vila vai despertar.']:['Sábio: O Templo do Bosque fica ao norte da praça. Lá repousa a Máscara Broto, que sabe voar.','Sábio: Máscaras achadas DENTRO dos templos grudam no rosto. Só a bênção do deus, depois de vencer o chefe, desfaz a maldição.','Sábio: Segure SELECT e use as setas pra trocar de máscara rápido!']}),
 gua:ph=>({l:ph===2?['Guarda: O poço abriu! Eu avisei que aquele poço era esquisito!']:ph===1?['Guarda: Zaaz?! Dizem que ele já anda rondando a vila. Fique de olho!']:['Guarda: A vila fica a leste. Converse com todo mundo: às vezes eles dão dicas valiosas.','Guarda: Aquele poço no centro da praça é antigo demais. Ninguém sabe quem construiu.']}),
 pad:ph=>({l:ph===2?['Padeira: Eu fiz pão pra você levar! (O pão não vale nada no jogo, mas o carinho vale.)']:ph===1?['Padeira: Esse tal de Zaaz já assustou meu gato duas vezes...','Padeira: Disseram que ele procura o esconderijo do Níquel, o desejo que vira realidade.']:['Padeira: Bom dia! Sabia que cada máscara dá uma visão diferente do mundo?','Padeira: Segure SELECT e use as setinhas pra trocar de máscara bem rápido!']}),
 men:ph=>({l:ph===2?['Menino: Vai, '+NM()+'! Eu vou ficar bem longe, tá?']:ph===1?['Menino: ZAAZ! Ouvi o nome da boca de um bicho preto! O poço tá tremendo!']:['Menino: Dizem que o Níquel dorme debaixo do poço... mas é só história de vovó.','Menino: O Pedregulho é pesadão: ele aperta botões do chão e quebra rochas rachadas!']}),
 pes:ph=>({l:ph===2?['Pescadora: A água do poço subiu e desceu esta noite. Tem algo acordado lá embaixo.']:ph===1?['Pescadora: Os deuses do Ar e do Fogo já te abençoaram? Falta a Deusa da Água!','Pescadora: Zaaz chama o Níquel de "meu prêmio". Arrepiante.']:['Pescadora: O Santuário das Marés fica ao sul, depois do abismo. Só voando dá pra chegar!','Pescadora: Procure a máscara que voa. Lá dentro, nade com a máscara de peixe pelas salas alagadas.']}),
 fer:ph=>{if(!S.items.bomb)return{l:['Ferreiro: Ei, forasteiro! Tenho olho pra aventureiro.','Ferreiro: Tome estas BOMBAS! Elas explodem rochas rachadas e abrem passagens bloqueadas.','Ferreiro: A saída leste da praça tá selada por rochas. Do outro lado ficam as Cavernas da Forja. Lá você também vai precisar do ARCO, dizem que está no Templo do Bosque.'],e:()=>{S.items.bomb=true;sfx.item();say('Você recebeu BOMBAS! Equipe no menu START (só na forma humana).',5)}};
  return{l:ph===2?['Ferreiro: O poço abriu! Vai lá e acaba com ele!']:ph===1?['Ferreiro: Zaaz... esse nome me dá calafrios. Ouvi dizer que ele quebrou o selo da Forja.','Ferreiro: Cuidado: ele ainda procura o esconderijo do Níquel.']:['Ferreiro: Bomba (A com ela equipada) perto da rocha rachada e pronto, caminho aberto!','Ferreiro: Arco acerta cristais lá longe. Os cristais abrem portas!']}}
};
const QUEST={
 sabio:ph=>{if(S.act!==2)return null;
  if(!S.items.mirror)return{l:['Velho Sábio: Pegue o ESPELHO TEMPORAL, '+NM()+'!'],e:()=>{S.items.mirror=true;S.equip='mirror';sfx.item();say('ESPELHO TEMPORAL equipado! Aperte A (forma humana).',6)}};
  if(S.fragN>=3)return{l:['Velho Sábio: Os 3 Fragmentos brilham... o poço desta praça despertou! Desça e restaure o tempo!']};
  return{l:['Velho Sábio: Fragmentos reunidos: '+S.fragN+'/3. Bosque Cinzento ao norte da Praça, Forja Apagada a leste, Abismo Congelado ao sul.','Velho Sábio: Lembre: o Espelho (A) troca de mundo no mesmo lugar. O que bloqueia aqui pode estar livre lá!']}},
 gua:ph=>{if(S.items.shield)return null;
  if(room===0&&enemies.length===0)return{l:['Guarda: Uau! Você limpou o pátio inteirinho!','Guarda: Fica com meu ESCUDO reserva. Segure B pra defender tiros e flechas!'],e:()=>{S.items.shield=true;sfx.item();say('Você ganhou o ESCUDO! Segure B (forma humana) pra defender.',5)}};
  return{l:['Guarda: Uns slimes estão infernizando o pátio do Sábio...','Guarda: Acabe com todos eles e eu te dou um ESCUDO de presente!']}},
 pad:ph=>{if(S.q.cat===2)return null;
  if(S.catFound)return{l:['Padeira: BOLOTA! Minha gatinha! Você achou ela!','Padeira: Toma 2 POTES DE CURA que eu fiz. Cura 3 corações cada!'],e:()=>{S.q.cat=2;addPot(2);sfx.item();say('Você ganhou 2 POTES DE CURA! Equipe no menu (START) e use com A.',6)}};
  if(!S.q.cat)return{l:['Padeira: Ai, ai... minha gata BOLOTA fugiu!','Padeira: Ela adora se esconder em moitas. Procure no Pomar, ao norte do Pátio do Sábio! (Chegue perto da moita e aperte B.)','Padeira: Se você trouxer ela de volta, ganha potes de cura!'],e:()=>{S.q.cat=1}};
  return{l:['Padeira: Já achou a Bolota? Ela adora as moitas do Pomar, ao norte do Pátio.']}},
 men:ph=>{if(S.amulet)return null;
  if(S.stars>=3)return{l:['Menino: As 3 ESTRELINHAS! Você é demais!','Menino: Fica com meu AMULETO DE ESTRELA. Sua magia vai recarregar bem mais rápido!'],e:()=>{S.amulet=true;sfx.item();say('AMULETO DE ESTRELA! A magia recarrega mais rápido.',5)}};
  if(!S.q.star)return{l:['Menino: Psiu! Perdi 3 estrelinhas douradas brincando por aí.','Menino: Elas ficam escondidas em moitas: duas no Pátio do Sábio e uma no Pomar! Chegue perto e aperte B.','Menino: Traz elas pra mim?'],e:()=>{S.q.star=1}};
  return{l:['Menino: Você já tem '+S.stars+' de 3 estrelinhas.','Menino: Moitas do Pátio do Sábio (duas) e do Pomar (uma)!']}},
 fer:ph=>{if(!S.items.bomb||S.items.rbomb)return null;
  if(S.hammer)return{l:['Ferreiro: Meu MARTELO! Achei que tinha perdido pra sempre!','Ferreiro: Como prometido: a BOMBA REMOTA! Você solta e detona quando quiser.'],e:()=>{S.items.rbomb=true;sfx.item();say('A BOMBA agora é REMOTA! Solta até 2 e aperta de novo (ou o outro botão) pra detonar.',7)}};
  if(!S.q.ham)return{l:['Ferreiro: Quer uma BOMBA REMOTA? Eu faço! Mas perdi meu martelo na Boca da Forja...','Ferreiro: Fica na saída leste da Praça, nas Cavernas. Tem um baú na parte esquerda. Traz o martelo e a bomba é sua!'],e:()=>{S.q.ham=1}};
  return{l:['Ferreiro: O martelo deve estar num baú, na parte esquerda da Boca da Forja (saída leste da Praça).']}},
 pes:ph=>{if(S.fins)return null;
  if(S.neck)return{l:['Pescadora: Meu COLAR de pérola! Achei que tinha caído no lago!','Pescadora: Leva estas BARBATANAS: a Maré nada bem mais rápido! E mais um pote de cura.'],e:()=>{S.fins=true;addPot(1);sfx.item();say('BARBATANAS! A Maré nada mais rápido. +1 pote de cura.',5)}};
  if(!S.q.neck)return{l:['Pescadora: Perdi meu colar de pérola numa pescaria no Átrio Seco, no Santuário das Marés...','Pescadora: Se achar, traga! Eu te dou barbatanas pra nadar mais rápido.'],e:()=>{S.q.neck=1}};
  return{l:['Pescadora: Meu colar deve estar num baú no Átrio Seco, ao norte do Santuário das Marés.']}}};
function qReady(id){
 if(id==='sob'||id==='sob2')return nestN()>(S.nr||0);
 if(id==='sabio')return S.act===2&&!S.items.mirror;
 if(id==='gua')return !S.items.shield&&room===0&&enemies.length===0;
 if(id==='pad')return S.q.cat!==2&&S.catFound;
 if(id==='men')return !S.amulet&&S.stars>=3;
 if(id==='fer')return S.items.bomb&&!S.items.rbomb&&S.hammer;
 if(id==='pes')return !S.fins&&S.neck;
 return false}
function chestGive(k){
 if(k==='hammer'){S.hammer=true;dialogOpen(['Você achou o MARTELO DO FERREIRO!','Leve de volta pro Ferreiro, na Rua da Feira (sul do Pátio do Sábio).'])}
 else if(k==='neck'){S.neck=true;dialogOpen(['Você achou o COLAR DE PÉROLA da pescadora!','Leve de volta pra ela no Cais (sul da Praça, leste da Rua da Feira).'])}
 else if(k==='heart'){heartUp();dialogOpen(['Na ilha congelada havia um CONTÊINER DE CORAÇÃO!'])}
 else if(k==='c60'){S.cit=Math.min(999,S.cit+60);dialogOpen(['Você achou um tesouro: 60 CITRINOS!','Gaste na Rua da Feira.'])}
 else if(k==='pot2'){addPot(2);dialogOpen(['Você achou 2 POTES DE CURA!','Equipe no menu START e use com A.'])}
 else if(k.slice(0,3)==='am_'){const id=k.slice(3),a=AMUS.find(x=>x.id===id);S.amus=S.amus||{};S.amus[id]=true;if(!S.am)S.am=id;sfx.item();dialogOpen(['Você achou o '+a.n+'!',a.d.charAt(0)+a.d.slice(1).toLowerCase()+'.','Equipe no menu START (aba ITENS & MÁSCARAS), na linha de amuletos.'])}
 else if(k==='pot'){addPot(1);dialogOpen(['Você achou um POTE DE CURA!','Equipe no menu START e use com A. Cura 3 corações.'])}}
function secret(i,j){const id=R.sec[i+','+j],k=room+'_'+i+'_'+j;
 if(S.sec[k]){say('Só folhas e lembranças aqui...',1.5);return true}
 S.sec[k]=1;sfx.item();burst(i*T+8,j*T+8,30,['#ffe066','#fff','#fff2a8'],80,.9);
 if(id==='star'){S.stars++;dialogOpen(['Você achou uma ESTRELINHA dourada! ('+S.stars+'/3)',S.stars>=3?'Já são três! Leve pro menino da Praça.':'O menino da Praça coleciona dessas...'])}
 else if(id==='cat'){S.catFound=true;dialogOpen(['Miau! Você achou a gata BOLOTA escondida na moita!','Ela correu de volta pra casa. Conte pra Padeira na Praça!'])}
 return true}
function talk(id){
 if(P.form!==0){dialogOpen(['Hã? Uma máscara falante?! Volte à forma humana pra conversar (1).']);return}
 const ph=phase();S.seen[id+ph]=1;const o=(QUEST[id]&&QUEST[id](ph))||NPC[id](ph);dialogOpen(o.l,o.e)}
/* ===== cristais, chefes, finais ===== */
function hitCrystal(x,y){
 if(S.kT>time-.5)return;S.kT=time;const i=x/T|0,j=y/T|0;
 sfx.solve();burst(i*T+8,j*T+6,26,['#c8f4ff','#fff','#a8a0ff'],80,.6);shake=.25;
 if(R.z==='3'){const v=!F('fd');setF('fd',v);say(v?'O cristal liberou a água! O santuário alagou.':'O cristal drenou a água! O fundo do mar ficou à mostra.',3.5)}
 else if(!F('k')){setF('k');say('O cristal brilhou! Algo se abriu ao longe...',3.5)}
}
const hiddenBoss=e=>e.k==='boss'&&e.v==='sea'&&!e.up;
function heartUp(){if(P.max>=18){S.cit=Math.min(999,S.cit+50);say('Cristais! +50 Citrinos',3);return}P.max+=2;P.hp=P.max;sfx.solve();flash=.4;burst(P.x,P.y-12,30,['#ff4c68','#ffb0c0','#fff'],90,.8);say('CONTÊINER DE CORAÇÃO! Vida máxima aumentada!',5)}
function citK(e){const r=Math.random(),h=e.k==='beetle'||e.k==='jelly'||e.k==='spit';return r<(h?.12:.04)?'c20':r<(h?.5:.25)?'c5':'c1'}
function die(e){if(e.k==='boss'){startFlee(e);return}burst(e.x,e.y-8,28,['#fff','#c9a8ff','#ffe36a'],90,.7);if(e.k==='zaaz')bossDown(e);else if(Math.random()<.55||e.k==='beetle'){drops.push({x:e.x+rnd(-6,6),y:e.y,k:citK(e),t:10});if(Math.random()<.75)drops.push({x:e.x,y:e.y,k:Math.random()<.55?'h':'m',t:10})}else if(Math.random()<.75)drops.push({x:e.x,y:e.y,k:Math.random()<.55?'h':'m',t:10})}
function bossDown(e){
 shots=[];S.dead[room]=true;shake=.8;sfx.item();setTimeout(sfx.solve,600);
 if(e.sh){setF('bd');S.frag[R.frag]=true;S.fragN=Object.keys(S.frag).length;S.fragAt=1.6;S.fragK=R.frag;drops.push({x:P.x,y:P.y-14,k:'h',t:30},{x:P.x+14,y:P.y-14,k:'m',t:30});return}
 if(e.k==='zaaz'){if(e.as)S.endAt=2.2;else S.twistAt=2.2;flash=1;return}
 if(R.z!=='f')heartUp();
 if(R.z==='f'){drops.push({x:P.x,y:P.y-14,k:'h',t:30},{x:P.x+14,y:P.y-14,k:'m',t:30});say(room===15?'Os três chefes caíram! Zaaz espera lá embaixo...':'Chefe derrotado! O portão se abriu.',4);return}
 setF('bd');S.blessAt=1.5;S.blessZone=R.z}
function hitZaaz(e,kind,air,heavy){
 const ph=e.ph;let ok=false,tip='';
 if(ph===1){ok=kind==='elec'||kind==='blade';tip='Escudo mágico! Use a Máscara Maré (3): lâminas (A) ou escudo elétrico (B)'}
 else if(ph===2){ok=heavy;tip='Armadura de pedra! Use o Pedregulho (2): soco (A), rolamento (B) ou bomba'}
 else{ok=!!air;tip='Ele levita! Voe com o Broto (1 + B na flor) e atire de cima (A ou B)'}
 if(!ok){sfx.tink();e.inv=.3;burst(e.x,e.y-14-e.z,8,['#fff','#9ff8ff'],60,.25);say(tip,2.5);return}
 e.c--;e.inv=.6;sfx.break();shake=.3;burst(e.x,e.y-14-e.z,22,ph===1?['#9ff8ff','#fff']:ph===2?['#a8a8b8','#6a6a7a']:['#ff9aff','#fff','#ffd34d'],100,.6,60);e.tp=.25;
 if(e.c<=0){
  if(ph===3){e.hp=0;die(e);return}
  e.ph++;e.c=e.cm;e.pause=2;e.inv=2;flash=.7;shake=.5;sfx.solve();drops.push({x:P.x,y:P.y-12,k:'h',t:20},{x:P.x+12,y:P.y-12,k:'m',t:20});
  say(e.ph===2?'FASE 2! Zaaz se cobriu de pedra: use o Pedregulho (2)!':'FASE 3! Zaaz levita: voe com o Broto (1) e acerte o cristal da testa!',4.5)}
}
function zaazAI(e,dt){
 const a=Math.atan2(P.y-e.y,P.x-e.x),tz=e.ph===3?16:0;e.z+=(tz-e.z)*Math.min(1,dt*3);
 if(e.pause>0){e.pause-=dt;return}
 e.tp-=dt;
 if(e.tp<=0){e.tp=(e.ph===1?3.4:2.8)*(e.as?.75:1);const sp=[[4,3],[10,3],[7,2],[4,5],[10,5],[7,5]].filter(([x,y])=>dist(x*T+8,y*T+10,P.x,P.y)>48),q=sp[Math.random()*sp.length|0]||[7,2];
  burst(e.x,e.y-12,18,['#ff4cf0','#6a2aaa','#fff'],70,.5);sfx.fly();e.x=q[0]*T+8;e.y=q[1]*T+10;burst(e.x,e.y-12,18,['#ff4cf0','#6a2aaa','#fff'],70,.5);e.shoot=Math.min(e.shoot,.6)}
 e.shoot-=dt;
 if(e.shoot<=0){sfx.break();if(e.as)for(let k=0;k<6;k++){const b=k*1.047+e.t;shots.push({x:e.x,y:e.y-8,vx:Math.cos(b)*48,vy:Math.sin(b)*48,l:3})}
  if(e.ph===2){e.shoot=2.8;for(let k=0;k<10;k++){const b=k*.628+e.t;shots.push({x:e.x,y:e.y-8,vx:Math.cos(b)*52,vy:Math.sin(b)*52,l:3.5})}}
  else{e.shoot=e.ph===1?2:1.7;const n=e.ph===1?1:2;for(let k=-n;k<=n;k++){const b=a+k*.3;shots.push({x:e.x,y:e.y-8,vx:Math.cos(b)*66,vy:Math.sin(b)*66,l:3.2})}}}
}
const tileAt=(x,y)=>{const i=x/T|0,j=y/T|0;if(x<0||y<0||i>=COLS||j>=ROWS)return'.';return R.grid[j][i]};
function solid(c){return c==='#'||c==='N'||c==='n'||c==='C'||c==='V'||c==='b'||c==='R'||c==='O'||c==='k'||(c==='Q'&&!wopen())||c==='M'||(c==='G'&&!F('lv'))||(c==='B'&&!F('hv'))||c==='q'||c==='K'||c==='u'||c==='v'||(c==='A'&&!F('l2'))||(c==='g'&&!F('k'))||(c==='L'&&!F('dr'))||(c==='X'&&enemies.length>0)||c==='T'||c==='h'||c==='f'||c==='s'||c==='J'||c==='Ö'||c==='Ø'||c==='Å'||(c==='§'&&!S.f.seal3)}
const hazard=c=>c==='P'||c==='^'||c==='W'||c==='D'||c==='Z';
const water=c=>c==='W'||((c==='D'||c==='E'||c==='i'||c==='j')&&F('fd'));
function blocked(x,y,w=5){return[[-w,-5],[w,-5],[-w,2],[w,2]].some(([a,b])=>solid(tileAt(x+a,y+b)))}

/* ================= PARTÍCULAS ================= */
function burst(x,y,n,cols,sp=60,life=.6,gr=0){for(let i=0;i<n;i++){const a=rnd(0,6.28),v=rnd(sp*.2,sp);parts.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,l:rnd(life*.5,life),c:cols[Math.random()*cols.length|0],s:Math.random()<.3?2:1,gr})}}
const dust=(x,y)=>burst(x,y,3,['#f0dcb0','#cdb48a'],18,.4,-10);

/* ================= ENTRADA ================= */
const keys={},pressed={};
const KM={arrowup:'u',w:'u',arrowdown:'d',s:'d',arrowleft:'l',a:'l',arrowright:'r',d:'r',j:'a',z:'a',' ':'a',k:'b',x:'b',enter:'st',p:'st',escape:'st',shift:'sel',q:'prev',e:'next','1':'1','2':'2','3':'3','4':'4',m:'map',n:'m',b:'bk',tab:'bk',r:'R',v:'v',o:'ot'};
function down(k){audio();if(!keys[k])pressed[k]=true;keys[k]=true}
function up(k){keys[k]=false}
addEventListener('keydown',e=>{const k=KM[e.key.toLowerCase()];if(k){e.preventDefault();inMode='kb';down(k)}});
for(const ev of['pointerdown','touchstart','keydown','mousedown'])addEventListener(ev,()=>audio(),{passive:true});
addEventListener('gamepadconnected',()=>{inMode='pad'});
addEventListener('keyup',e=>{const k=KM[e.key.toLowerCase()];if(k)up(k)});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false});
document.querySelectorAll('button[data-k]').forEach(b=>{const k=b.dataset.k;b.addEventListener('pointerdown',e=>{e.preventDefault();inMode='kb';b.classList.add('on');down(k)});for(const ev of['pointerup','pointercancel','pointerleave'])b.addEventListener(ev,()=>{if(!/[1-4]/.test(k))b.classList.remove('on');up(k)})});
const dp=document.getElementById('dpad');let dpId=null;
function dpMove(e){const r=dp.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2,m=Math.hypot(x,y),n={l:m>12&&x<-m*.38,r:m>12&&x>m*.38,u:m>12&&y<-m*.38,d:m>12&&y>m*.38};for(const k in n){if(n[k]&&!keys[k])pressed[k]=true;keys[k]=n[k]}}
dp.addEventListener('pointerdown',e=>{e.preventDefault();inMode='kb';audio();dpId=e.pointerId;dp.setPointerCapture(dpId);dpMove(e)});
dp.addEventListener('pointermove',e=>{if(e.pointerId===dpId)dpMove(e)});
for(const ev of['pointerup','pointercancel'])dp.addEventListener(ev,()=>{dpId=null;keys.u=keys.d=keys.l=keys.r=false});
cv.addEventListener('pointerdown',e=>{audio();tryLock();inMode='kb';const r=cv.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*240,y=(e.clientY-r.top)/r.height*176;
 if(state==='menu'&&y<14){const t=MENUTABS.findIndex(([n,tx,w])=>x>=tx&&x<tx+w);if(t>=0){menuTab=t;sfx.tink()}return}
 if(state==='book'){if(y>150)pressed.st=true;else if(x>120)pressed.r=true;else pressed.l=true;return}
 if(state==='play'&&!dialog&&!cs&&y<HUD&&x>=BOOKSPOT.x-2){pressed.bk=true;return}
 if(state==='play'&&!dialog&&!cs&&y<HUD&&x>=75&&x<151){pressed['m'+(((x-75)/19)|0)]=true;return}
 if(state!=='play'||dialog)pressed.a=true});
let locked=false;function tryLock(){if(locked)return;locked=true;try{screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape').catch(()=>{})}catch(e){}}
const gpPrev={};
function pollPad(){if(!gpOn||!navigator.getGamepads)return;let pad=null;try{pad=[...navigator.getGamepads()].find(p=>p&&p.connected)}catch(e){}
 if(!pad){padName='';return}padName=pad.id.slice(0,22);
 const b=i=>!!(pad.buttons[i]&&pad.buttons[i].pressed),ax=pad.axes[0]||0,ay=pad.axes[1]||0;
 const now={u:b(12)||ay<-.45,d:b(13)||ay>.45,l:b(14)||ax<-.45,r:b(15)||ax>.45,a:b(0)||b(2),b:b(1),bk:b(3)||b(6),st:b(9),sel:b(8),prev:b(4),next:b(5),ot:b(7)};
 if(Object.keys(now).some(k=>now[k]))inMode='pad';
 for(const k in now){if(now[k]&&!gpPrev[k])down(k);else if(!now[k]&&gpPrev[k])up(k);gpPrev[k]=now[k]}}

/* ================= JOGADOR ================= */
const NAMES=['Forma Humana','Máscara Broto','Máscara Pedregulho','Máscara Maré'];
const DV={up:[0,-1],down:[0,1],left:[-1,0],right:[1,0]};
function want(n){if(!S.masks[n]){say('Você ainda não encontrou essa máscara.',2);return}transform(n)}
function cycle(d){for(let i=1;i<=3;i++){const n=(P.form+d*i+8)%4;if(S.masks[n]&&!(n===0&&S.curse)){transform(n);return}}say('Nenhuma outra máscara disponível.',1.5)}
function transform(n){
 if(n===P.form||P.swap||cs)return;
 if(P.air>0||P.fly>0||P.dive>0)return say('Não dá pra trocar no ar!',1.5);
 if(water(tileAt(P.x,P.y)))return say('Se tirar a máscara aqui, afunda!',1.5);
 if(n!==2&&P.form===2&&blocked(P.x,P.y))return;
 if(n===0&&S.curse){sfx.hurt();shake=.2;burst(P.x,P.y-12,16,['#a050ff','#ff4cf0','#2a0a4a'],55,.5);return say('A máscara está amaldiçoada e não sai! Vença o chefe do templo.',3)}
 P.swap={t:0,from:P.form,to:n,done:false};P.roll=false;P.spin=0;P.shield=false;P.atk=0;blades=[];sfx.swap();
}
function updateSwap(dt){const w=P.swap;w.t+=dt;
 if(Math.random()<.8)burst(P.x+rnd(-8,8),P.y-14+rnd(-8,8),1,['#fff','#ffd34d','#ff8aff'],30,.4);
 if(w.t>=.24&&!w.done){w.done=true;P.form=w.to;visT=0;burst(P.x,P.y-10,46,[['#fff2a8','#ffb25a','#fff'],['#a8e86a','#6ff5e4','#fff'],['#c9cbe8','#ffcf45','#e8636e'],['#6ff5e4','#ffa6bb','#9ad8ff']][w.to],110,.8);parts.push({ring:1,x:P.x,y:P.y-10,l:.4});shake=.15;say(NAMES[w.to],1.5)}
 if(w.t>=.5){P.swap=null;P.cd=.15}}
/* ===== cutscene de máscara e bênção ===== */
function startCut(m,x,y){cs={kind:'mask',m,t:0,x,y,from:P.form,cursed:R.z!=='t'};P.roll=false;P.spin=0;P.shield=false;P.atk=0;P.elec=false;P.dir='down';P.swap=null;dialog=null;sfx.item()}
function cutMaskPos(){const c=cs,t=c.t;
 if(t<.7){const k=t/.7;return{x:c.x,y:c.y-10-k*16+Math.sin(t*6)*1.5}}
 if(t<1.2)return{x:c.x,y:c.y-26+Math.sin(t*6)*1.5}
 if(t<2.0){const k=(t-1.2)/.8,e=k*k*(3-2*k),sx=c.x,sy=c.y-26,a=k*9;return{x:sx+(P.x-sx)*e+Math.cos(a)*(1-k)*14,y:sy+(P.y-14-sy)*e+Math.sin(a)*(1-k)*8}}
 return{x:P.x,y:P.y-14}}
function updateCut(dt){
 const c=cs;c.t+=dt;
 if(c.kind==='bless')return updateBless(dt);
 if(c.kind==='scene')return updateScene(dt);
 const t=c.t;
 if(pressed.st&&t>1.4&&t<5.9)c.t=5.9;
 if(t>=1.2&&!c.s1){c.s1=1;tone(70,1.9,'sawtooth',.07,60);tone(140,1.9,'triangle',.05,80)}
 if(t>=3.2&&!c.s2){c.s2=1;sfx.break();tone(55,.6,'square',.14,-25);shake=.4}
 if(t>=3.3&&!c.sc){c.sc=1;sfx.scream()}
 if(t>=4.5&&!c.sc2){c.sc2=1;tone(300,1.1,'sawtooth',.06,-150);noise(1,.1,900)}
 if(c.t>=5.9&&!c.done){c.done=1;P.form=c.m;S.masks[c.m]=true;if(c.cursed)S.curse=true;visT=0;flash=1;shake=.6;sfx.solve();burst(P.x,P.y-12,70,['#fff','#ffd34d','#ff8aff','#6ff5e4'],140,1);parts.push({ring:1,x:P.x,y:P.y-12,l:.4})}
 if(c.t>=6.6){cs=null;P.cd=.2;if(R.onPick)R.onPick();say((c.cursed?'A máscara grudou no seu rosto! Só sai quando o chefe do templo cair.':NAMES[c.m]+' obtida! Troque com 1-4 ou segure SELECT e use as setas.')+(R.pickMsg||''),6)}}
function startBless(){if(cs||state!=='play')return;cs={kind:'bless',t:0,list:[Math.min(3,Math.max(1,+S.blessZone||1))],idx:-1};P.roll=false;P.shield=false;P.atk=0;P.elec=false}
function updateBless(dt){const c=cs,T0=.7,D=2.6,n=c.list.length;
 const i=c.t<T0?-1:Math.min(n,Math.floor((c.t-T0)/D));
 if(i!==c.idx){c.idx=i;
  if(i>=0&&i<n){const m=c.list[i];S.bless[m]=true;sfx.item();flash=.8;shake=.4;burst(120,70,50,['#fff','#ffe066'],120,.9);parts.push({ring:1,x:120,y:70,l:.4})}
  else if(i>=n){S.curse=false;sfx.solve();flash=1;shake=.6;burst(120,70,90,['#fff','#ffe066','#c8fff0'],150,1);parts.push({ring:1,x:120,y:70,l:.4})}}
 if(i>=0&&i<n){const m=c.list[i];
  if(m===1)parts.push({x:rnd(0,240),y:rnd(10,150),vx:rnd(110,160),vy:rnd(-12,12),l:.5,c:'#d8ffd0',s:1,gr:0});
  if(m===2)parts.push({x:rnd(90,150),y:155,vx:rnd(-12,12),vy:rnd(-90,-50),l:.9,c:Math.random()<.5?'#ff9030':'#ffe066',s:2,gr:0});
  if(m===3)parts.push({x:rnd(0,240),y:0,vx:rnd(-5,5),vy:rnd(70,110),l:1.2,c:'#9ad8ff',s:1,gr:0})}
 if(c.t>=T0+n*D+2.2){cs=null;P.hp=P.max;P.mp=S.mpMax||100;say(ZN[S.blessZone]+' libertado! A maldição sumiu: troque de máscara à vontade (1-4). O portal brilhante leva de volta à vila.',7)}}
function drawSwap(){const w=P.swap,t=w.t,y=P.y-P.z,f=w.done?w.to:w.from;shadow(P.x,P.y+1,7);
 img(SPR[f].down[0],P.x-8,y-21);
 const up=t<.24?t/.24:1-(t-.24)/.26,hy=y-8-up*7;
 rect(P.x-8+up*3,hy,3,3,'#ffd0a1');rect(P.x+5-up*3,hy,3,3,'#ffd0a1');
 if(w.from>0){const k=Math.min(1,t/.5);g.globalAlpha=1-k;img(MASKIC[w.from],P.x-8,y-22-k*18);g.globalAlpha=1}
 if(w.to>0&&t<.24){const k=t/.24;g.globalAlpha=.3+.7*k;img(MASKIC[w.to],P.x-8,y-22-(1-k)*22);g.globalAlpha=1}}
function drawCutMask(){const t=cs.t;if(t>=1.2)return;const m=cutMaskPos(),x=Math.round(m.x),y=Math.round(m.y);
 g.globalCompositeOperation='lighter';glow(x,y,22+Math.sin(time*12)*3,'rgba(255,200,255,.4)');g.globalCompositeOperation='source-over';
 img(MASKIC[cs.m],x-8,y-8);
 if(t>=2)rect(P.x-2,P.y-8,4,2+(Math.floor(t*22)%2)*2,'#240a28')}
function drawCutHero(){const t=cs.t,y=P.y;shadow(P.x,y+1,7);
 g.globalCompositeOperation='lighter';glow(P.x,y-12,26+Math.sin(t*30)*4,'rgba(255,120,255,.45)');g.globalCompositeOperation='source-over';
 const useNew=t>=3.7||Math.floor(t*16)%2===1,spr=SPR[useNew?cs.m:cs.from].down[0],k=Math.min(1,(t-2)/.5);
 for(let r=0;r<24;r++){const dx=t<3.7?Math.round(Math.sin(time*50+r*.9)*(1+k*3)*(r<14?1.4:.6)):0;g.drawImage(spr,0,r,16,1,Math.round(P.x-8+dx),Math.round(y-21+r),16,1)}
 if(t<3.7){for(let a=0;a<10;a++){const an=a*.628+t*3,r0=12+((t*50+a*7)%14);line(P.x+Math.cos(an)*r0,y-12+Math.sin(an)*r0,P.x+Math.cos(an)*(r0+6),y-12+Math.sin(an)*(r0+6),a%2?'#ff9aff':'#fff')}
  text('AAAAAH!',Math.round(P.x+rnd(-1.5,1.5)),Math.round(y-44+rnd(-1,1)),13,Math.floor(t*20)%2?'#fff':'#ffd34d','center')}}
function drawBless(){const c=cs,i=c.idx,n=c.list.length,m=i<0?c.list[0]:c.list[Math.min(i,n-1)],god=GODS[m];
 rect(0,0,240,160,'rgba(10,6,30,'+Math.min(.6,c.t*.9)+')');
 g.globalCompositeOperation='lighter';rect(106,0,28,160,'rgba(255,240,170,.08)');rect(113,0,14,160,'rgba(255,240,170,.14)');rect(117,0,6,160,'rgba(255,250,210,.2)');
 glow(120,70,52+Math.sin(c.t*6)*4,i<0||i>=n?'rgba(255,240,170,.4)':`rgba(${god.r},.45)`);
 g.globalCompositeOperation='source-over';
 const by=Math.round(Math.sin(c.t*3)*2);
 if(i>=n)c.list.forEach((mm,k)=>img(MASKIC[mm],Math.round(112+(k-(n-1)/2)*24),62+by));else img(i<0?MASKCURSE[m]:MASKIC[m],112,62+by);
 if(i<0)text('A MÁSCARA ESTÁ MALDITA...',120,100,7,'#c070ff','center');
 else if(i<n){text('BÊNÇÃO DE '+god.n,120,100,13,'#ffe066','center');wrapText(god.n+', '+god.t+', PURIFICA A MÁSCARA '+MASKN[m]+'!',220).forEach((l,k)=>text(l,120,122+k*9,7,'#fff4d8','center'))}
 else{text('A MALDIÇÃO SE DESFEZ!',120,100,13,'#ffe066','center');text('AGORA VOCÊ PODE TIRAR AS MÁSCARAS',120,122,7,'#fff4d8','center')}}
function drawPick(){const[m,tx,ty]=R.pick;if(S.masks[m])return;const x=tx*T+8,y=ty*T+10;shadow(x,y+3,8);
 rect(x-6,y-2,12,5,'#4a3d60');rect(x-6,y-2,12,1,'#8a76a8');rect(x-4,y+3,8,2,'#33274c');
 g.globalCompositeOperation='lighter';glow(x,y-9,18+Math.sin(time*4)*2,'rgba(255,200,255,.28)');g.globalCompositeOperation='source-over';
 img(MASKIC[m],x-8,y-18+Math.round(Math.sin(time*3)*2))}
function drawBomb(b){shadow(b.x,b.y+1,5);const f=b.t<.4&&Math.floor(time*16)%2;ell(b.x,b.y-4,4,4,b.r?(Math.floor(time*3)%2?'#6fa8ff':'#2a4ab8'):f?'#ff5a4a':'#2c2c44');rect(b.x-2,b.y-6,1,1,f?'#fff':'#8a8aa8');rect(b.x,b.y-9,1,2,'#c98a4a');rect(b.x+1,b.y-10,1,1,Math.floor(time*20)%2?'#ffd34d':'#ff8a30')}
function arrow(x,y,d,c){const A=d==='u'?[[2,0,1,1],[1,1,3,1],[0,2,5,1],[2,3,1,2]]:d==='d'?[[2,4,1,1],[1,3,3,1],[0,2,5,1],[2,0,1,2]]:d==='l'?[[0,2,1,1],[1,1,1,3],[2,0,1,5],[3,2,2,1]]:[[4,2,1,1],[3,1,1,3],[2,0,1,5],[0,2,2,1]];for(const[a,b,w,h]of A)rect(x+a,y+b,w,h,c)}
function box(x,y,w,h){rect(x,y,w,h,'#12163f');rect(x,y,w,1,'#f6c95c');rect(x,y+h-1,w,1,'#f6c95c');rect(x,y,1,h,'#f6c95c');rect(x+w-1,y,1,h,'#f6c95c');rect(x+1,y+1,w-2,1,'#6b78d8');rect(x+1,y+h-2,w-2,1,'#2a2f78');rect(x+1,y+1,1,h-2,'#6b78d8');rect(x+w-2,y+1,1,h-2,'#2a2f78');for(const[a,b]of[[x,y],[x+w-3,y],[x,y+h-3],[x+w-3,y+h-3]])rect(a,b,3,3,'#ffd34d')}
const BEST=[
 {id:'slime',n:'GOSMA',hab:'TODO O REINO',note:'Uma massa mole que pula atrás de qualquer um. Cai com um golpe, mas insiste em voltar.',weak:'QUALQUER GOLPE',spr:()=>SLIME[0]},
 {id:'beetle',n:'BESOURO',hab:'CAVERNAS DA FORJA',note:'Blindado feito um forno. A espada só faz cócegas na casca dele.',weak:'GIRO DO BROTO, LÂMINA, FLECHA, SOCO OU BOMBA',spr:()=>beetle[0]},
 {id:'spit',n:'CUSPIDOR',hab:'CAVERNAS E SANTUÁRIO',note:'Fica parado e cospe de longe. Os tiros só ficam inofensivos com o escudo ou com o rolamento.',weak:'ESCUDO OU ROLAMENTO',spr:()=>spitter[0]},
 {id:'jelly',n:'ÁGUA-VIVA',hab:'SANTUÁRIO DAS MARÉS',note:'Só existe na água e some em terra seca. Quem nada de Maré enfrenta de igual pra igual.',weak:'MÁSCARA MARÉ',spr:()=>jelly[0]},
 {id:'boss_air',n:'REI-FOLHA',hab:'TEMPLO DO BOSQUE',note:'Espinhos guardam o chão da câmara. O ponto fraco fica na coroa, lá no alto.',weak:'VOE COM O BROTO E ATIRE',spr:()=>BOSS.air[0]},
 {id:'boss_fire',n:'COLOSSO DE MAGMA',hab:'CAVERNAS DA FORJA',note:'Uma armadura de pedra o protege. Depois de quebrada, o núcleo quente fica exposto.',weak:'SOCO E ROLAMENTO DO PEDREGULHO',spr:()=>BOSS.fire[0]},
 {id:'boss_sea',n:'LEVIATÃ ABISSAL',hab:'SANTUÁRIO DAS MARÉS',note:'Mergulha e some. Só dá pra feri-lo quando ele emerge pra atacar.',weak:'LÂMINA DA MARÉ NA EMERSÃO',spr:()=>BOSS.sea[0]},
 {id:'boss_airs',n:'SOMBRA DO REI-FOLHA',hab:'BOSQUE CINZENTO',note:'O reflexo do Rei-Folha no mundo invertido. Mesma fraqueza, mais rápida.',weak:'VOE E ATIRE NA COROA',spr:()=>BOSSSH.air[0]},
 {id:'boss_fires',n:'COLOSSO APAGADO',hab:'FORJA APAGADA',note:'A brasa dele morreu, mas a armadura negra continua dura como antes.',weak:'SOCOS NA ARMADURA NEGRA',spr:()=>BOSSSH.fire[0]},
 {id:'boss_seas',n:'LEVIATÃ CONGELADO',hab:'ABISMO CONGELADO',note:'Preso no gelo, mas ainda se move. Surge de repente entre as fendas.',weak:'NADE E ACERTE QUANDO EMERGIR',spr:()=>BOSSSH.sea[0]},
 {id:'nest',n:'NINHO SOMBRIO',hab:'RUÍNAS DO MUNDO INVERTIDO',note:'Casulos pulsantes escondidos pelas ruínas. Dizem que os sobreviventes pagam bem por quem os destrói.',weak:'ESPADA OU BOMBA',spr:()=>NEST[0]},
 {id:'larva',n:'LARVA DO NINHO',hab:'RUÍNAS DO MUNDO INVERTIDO',note:'Filhote frágil. Só aparece perto dos ninhos e foge de qualquer luz.',weak:'QUALQUER GOLPE',spr:()=>LARVA},
 {id:'queen',n:'RAINHA-NINHO',hab:'LENDA DOS SOBREVIVENTES',note:'Ninguém a viu de perto. Os sobreviventes juram que ela ainda canta nas ruínas.',weak:'DESCONHECIDA',spr:()=>QUEEN},
 {id:'zaaz',n:'ZAAZ',hab:'SUBSOLO DO POÇO',note:'O ser maligno de Gondolákia. Muda de forma em três fases, cada uma pedindo uma máscara.',weak:'USE AS 3 MÁSCARAS EM SEQUÊNCIA',spr:()=>ZAAZ[0]},
 {id:'zaaz_as',n:'ZAAZ ASTRAL',hab:'FENDA ASTRAL',note:'A forma final de Zaaz, rápida e brilhante. O espelho do tempo é o melhor aliado.',weak:'USE O ESPELHO TEMPORAL',spr:()=>ZAAZA[0]}];
const bk=e=>e.k==='boss'?'boss_'+e.v+(e.sh?'s':''):e.k==='zaaz'?(e.as?'zaaz_as':'zaaz'):e.k;
function drawSprFit(c,x,y,w,h){const k=Math.min(w/c.width,h/c.height,1);const dw=Math.round(c.width*k),dh=Math.round(c.height*k);g.drawImage(c,x+Math.round((w-dw)/2),y+Math.round((h-dh)/2),dw,dh)}
/* ===== EXPANSÃO: entrada, canções, amuletos ===== */
let inMode='kb',menuTab=0,menuRow=0,amI=0,bookI=0,bookFlip=null;
const SONGS=[
 {id:'wake',n:'MELODIA DO DESPERTAR',seq:['l','u','r','l','u','r'],d:'ACORDA ESTÁTUAS E ABRE SELOS'},
 {id:'storm',n:'CANÇÃO DA TEMPESTADE INVERSA',seq:['a','d','u','a','d','u'],d:'CHUVA QUENTE NO MUNDO INVERTIDO'},
 {id:'spec',n:'CANTIGA DOS ESPECTROS',seq:['r','l','d','r','l','d'],d:'ACALMA ESPÍRITOS E MONSTROS'},
 {id:'mirror',n:'SERENATA DO ESPELHO',seq:['u','r','d','u','r','d'],d:'VAI PRA UMA CORUJA JÁ ATIVADA'},
 {id:'elegy',n:'ELEGIA DAS ÁGUAS',seq:['d','r','u','d','r','u'],d:'UMA CANÇÃO SECRETA DO LAGO',secret:1}];
const KONAMI=['u','u','d','d','l','r','l','r','b','a'];
const AMUS=[
 {id:'ser',n:'AMULETO DA SERENIDADE',d:'PARADO POR 2S: REGENERA 1/4 DE CORAÇÃO POR SEGUNDO'},
 {id:'arc',n:'AMULETO ARCANO',d:'COM A VIDA CHEIA, A ESPADA DISPARA ENERGIA'},
 {id:'mag',n:'AMULETO DO ÍMÃ',d:'ATRAI CRISTAIS, CORAÇÕES E MAGIA À DISTÂNCIA'},
 {id:'plu',n:'AMULETO DA PLUMA',d:'ANDA UM POUCO MAIS RÁPIDO E GASTA MENOS MAGIA'},
 {id:'con',n:'AMULETO DO CONTRA-ATAQUE',d:'AO LEVAR DANO, SOLTA UMA ONDA QUE EMPURRA INIMIGOS'}];
const AMUIC=[
 mk(16,16,p=>{p.ball(8,8,6.5,6.5,'#2e8a58');p.ball(8,8,4.5,4.5,'#7ae09a');p.r(7,4,2,8,'#f0fff0');p.r(4,7,8,2,'#f0fff0')}),
 mk(16,16,p=>{p.ball(8,8,6.5,6.5,'#5a2a9a');p.ball(8,8,4.5,4.5,'#c070ff');p.r(7,2,2,12,'#fff');p.r(2,7,12,2,'#fff');p.d(5,5,'#ffe9ff');p.d(10,10,'#ffe9ff')}),
 mk(16,16,p=>{p.r(3,3,4,9,'#d8457c');p.r(9,3,4,9,'#d8457c');p.r(3,10,10,4,'#d8457c');p.r(3,2,4,3,'#e8e8f8');p.r(9,2,4,3,'#e8e8f8');p.r(4,4,1,7,'#ff9ac0');p.d(12,1,'#fff');p.d(2,1,'#fff')}),
 mk(16,16,p=>{for(let i=0;i<10;i++){p.r(3+i,12-i,3,2,i%3?'#8fe0e8':'#bff6ff')}p.r(10,2,4,2,'#d8f8ff');p.r(2,12,3,3,'#a87a30');p.r(6,6,3,1,'#fff');p.r(5,8,3,1,'#fff')}),
 mk(16,16,p=>{p.ball(8,8,6,6,'#e8883a');p.ball(8,8,4,4,'#ffd34d');for(const[x,y,w,h]of[[7,0,2,3],[7,13,2,3],[0,7,3,2],[13,7,3,2]])p.r(x,y,w,h,'#ff6a3a');p.r(7,7,2,2,'#fff')})];
const amuName=id=>(AMUS.find(a=>a.id===id)||{n:'---'}).n;
function ownAmus(){return AMUS.filter(a=>S.amus&&S.amus[a.id])}
/* texto de tinta (sem sombra) para as páginas do livro */
const inkText=(t,x,y,c,al='left')=>{const w=textW(t);x=Math.round(al==='center'?x-w/2:al==='right'?x-w:x);drawStr(g,t,x,Math.round(y)+1,c)};
function wrapInk(t,w){return wrapText(t,w)}
/* ícone de tecla/botão conforme o dispositivo ativo */
function symIcon(s,x,y){
 x=Math.round(x);y=Math.round(y);
 if(inMode==='pad'){
  if(s==='a'||s==='b'){const c=s==='a'?'#38b85a':'#d8483c';ell(x+6,y+6,6,6,shade(c,.7));ell(x+6,y+6,5,5,c);ell(x+5,y+4,2,2,shade(c,1.4));text(s.toUpperCase(),x+5,y+4,5,'#fff')}
  else{rect(x+4,y,5,13,'#3a3f5a');rect(x,y+4,13,5,'#3a3f5a');rect(x+5,y+1,3,11,'#555c82');rect(x+1,y+5,11,3,'#555c82');
   const pos={u:[4,0],d:[4,8],l:[0,4],r:[8,4]}[s];rect(x+pos[0],y+pos[1],5,5,'#ffd34d');arrow(x+pos[0],y+pos[1],s,'#2c2348')}
 }else{
  rect(x,y,13,13,'#2c2348');rect(x+1,y+1,11,10,'#e8e0c0');rect(x+1,y+11,11,1,'#a89a70');
  if(s==='a')text('Z',x+5,y+3,5,'#2c2348');else if(s==='b')text('X',x+5,y+3,5,'#2c2348');else arrow(x+4,y+3,s,'#2c2348')}}
const inLabel=()=>inMode==='pad'?'CONTROLE: D-PAD, A E B':'TECLADO: SETAS, Z (A) E X (B)';
const tabHint=()=>inMode==='pad'?'LB/RB: ABAS  START: VOLTAR':'Q/E: ABAS  START: VOLTAR';
/* ===== OTAMATONE ANCESTRAL ===== */
let oto=null,gold=false,tkBuf=[],tkMsg=0;try{gold=localStorage.getItem('lm_gold')==='1'}catch(e){}
const STAT=[[1,2,4,'PRAÇA DO POÇO'],[21,2,4,'PRAÇA EM RUÍNAS'],[52,5,4,'ENTRADA DAS MARÉS'],[29,3,8,'ÁTRIO SECO']];
const OTON={d:330,l:392,r:440,u:523,a:587,b:698},OTOY={d:0,l:1,r:2,u:3,a:4,b:5};
function otoTone(f){audio();if(!ac||muted)return;const t=ac.currentTime,o=ac.createOscillator(),l=ac.createOscillator(),lg=ac.createGain(),a=ac.createGain();
 o.type=gold?'sine':'triangle';o.frequency.setValueAtTime(f*.9,t);o.frequency.exponentialRampToValueAtTime(f,t+.1);
 l.frequency.value=5.5;lg.gain.value=f*.014;l.connect(lg);lg.connect(o.frequency);
 a.gain.setValueAtTime(.0001,t);a.gain.linearRampToValueAtTime(.13,t+.03);a.gain.exponentialRampToValueAtTime(.001,t+.6);
 o.connect(a).connect(ac.destination);o.start(t);l.start(t);o.stop(t+.65);l.stop(t+.65)}
const goldOf=(()=>{const m=new Map();return c=>{let r=m.get(c);if(!r){r=tint(c,'#ffd34d',.7);m.set(c,r)}return r}})();
function otoOpen(){if(P.form!==0){say('Só dá pra tocar na forma humana (1).',2.5);return}
 P.roll=false;P.spin=0;P.shield=false;P.atk=0;P.elec=false;oto={buf:[],idle:0,flash:0,name:'',shk:0,pick:null};sfx.item()}
function otoClose(){oto=null}
function otoKnown(){return SONGS.filter(s=>S.songs&&S.songs[s.id])}
function otoUpdate(dt){
 const o=oto;if(o.pend){o.pend.t-=dt;if(o.pend.t<=0){const id=o.pend.id;o.pend=null;otoSong(id);if(!oto)return}}o.idle+=dt;o.flash=Math.max(0,o.flash-dt);o.shk=Math.max(0,o.shk-dt);
 if(o.pick){const L=o.pick;if(pressed.u)L.i=(L.i+L.l.length-1)%L.l.length;if(pressed.d)L.i=(L.i+1)%L.l.length;
  if(pressed.b||pressed.st){o.pick=null;return}
  if(pressed.a){const s=L.l[L.i];oto=null;sfx.solve();flash=.8;loadRoom(s[0],s[1],s[2]+1);return}return}
 if(pressed.st||pressed.bk){otoClose();return}
 if(o.idle>9&&o.buf.length)o.buf=[];
 for(const k of['d','l','r','u','a','b'])if(pressed[k]){o.buf.push(k);if(o.buf.length>10)o.buf.shift();o.idle=0;o.shk=.35;otoTone(OTON[k]);
  const n=o.buf.length,b=o.buf;
  if(n>=10&&KONAMI.every((x,i)=>b[n-10+i]===x)){o.buf=[];otoKonami();return}
  for(const s of otoKnown()){const q=s.seq;if(n>=q.length&&q.every((x,i)=>b[n-q.length+i]===x)){o.buf=[];o.flash=1.4;o.name=s.n;o.pend={id:s.id,t:.38};break}}}}
function otoKonami(){oto.flash=1.6;oto.name='???';gold=true;try{localStorage.setItem('lm_gold','1')}catch(e){}
 for(let i=0;i<44;i++)parts.push({x:rnd(0,240),y:rnd(-60,0),vx:rnd(-6,6),vy:rnd(40,90),l:rnd(2.5,3.8),c:['#7af0ff','#ffd34d','#ff7ab0','#7aff9a'][i%4],s:2,gr:0});
 setTimeout(()=>{sfx.solve();setTimeout(sfx.item,200)},200);
 if(!S.sec)S.sec={};if(!S.sec.konami){S.sec.konami=1;S.cit=Math.min(999,S.cit+30);say('Uma chuva de cristais! +30 CITRINOS... e o Otamatone ficou DOURADO!',4)}else say('Chuva de cristais!',2)}
function otoSong(id){
 if(!oto&&id!=='mirror')return;
 if(id==='wake'){let n=0;const owl=S.owl=S.owl||{};
  R.grid.forEach((row,j)=>row.forEach((c,i)=>{const X=i*T+8,Y=j*T+8;if(dist(P.x,P.y,X,Y)>70)return;
   if(c==='Ö'&&!owl[room]){owl[room]=1;n++;burst(X,Y-6,24,['#9ff8ff','#fff','#ffe066'],70,.7)}
   if(c==='§'&&!S.f.seal3){S.f.seal3=true;n++;shake=.5;burst(X,Y,40,['#9ff8ff','#fff','#a28cbc'],90,.8)}}));
  say(n?'As runas brilharam! Algo despertou.':'Nada respondeu por aqui...',3);if(n)sfx.solve()}
 else if(id==='storm'){if(!R.cor){say('A tempestade só responde no Mundo Refletido.',3)}else{S.rainT=9;say('Uma chuva quente cai sobre o mundo invertido...',3.5)}}
 else if(id==='spec'){let n=0;for(const e of enemies)if(e.k!=='boss'&&e.k!=='zaaz'){e.pause=10;n++;burst(e.x,e.y-12,10,['#c070ff','#fff'],40,.7)}say(n?'Os monstros adormeceram por 10 segundos...':'A cantiga ecoou, mas ninguém ouviu.',3)}
 else if(id==='mirror'){const owl=S.owl||{},l=STAT.filter(s=>owl[s[0]]);
  if(!l.length){say('Nenhuma coruja de pedra foi despertada ainda.',3);return}if(oto)oto.pick={l,i:0}}
 else if(id==='elegy'){if(room===window.ALR&&!S.f.alt){S.f.alt=true;oto=null;shake=.6;flash=.8;sfx.solve();burst(120,70,50,['#9ff8ff','#fff','#ffe066'],100,.9);
   dialogOpen(['O altar de cristal vibrou com a Elegia das Águas!','Uma luz envolve você...'],()=>heartUp())}
  else say(room===window.ALR?'O altar já cumpriu seu destino.':'A água ondulou, ao longe...',3)}}
function otoTick(dt){
 const b=$('bOt');if(b){const v=S.otama?'':'none';if(b.style.display!==v)b.style.display=v}
 if(S.rainT>0&&state==='play'){S.rainT-=dt;for(let k=0;k<3;k++)parts.push({x:rnd(0,240),y:-4,vx:-4,vy:rnd(110,150),l:1.3,c:'#8fd8ff',s:1,gr:0})}
 if(room===window.ALR&&!S.songs.elegy&&state==='play'&&!cs&&!dialog){S.songs.elegy=true;say('Gravuras antigas! Você anotou a ELEGIA DAS ÁGUAS (aba CANÇÕES).',4.5)}}
function drawOtamatone(x,y,s,vib,open){
 const col=gold?'#ffd34d':'#f4f4ff',dk=gold?'#b8861a':'#2c2348';
 rect(x+3,y+8,4,Math.round(30*s),dk);rect(x+4,y+8,2,Math.round(30*s),gold?'#ffe9a0':'#6a6a90');
 ell(x+5+vib,y+4,10,10,dk);ell(x+5+vib,y+4,9,9,col);
 ell(x+1+vib,y+2,1.4,1.4,dk);ell(x+9+vib,y+2,1.4,1.4,dk);rect(x+vib+2,y+(open?6:7),6,open?4:1,dk);
 rect(x+vib-6,y+4,3,2,'#ff9ab0');rect(x+vib+13,y+4,3,2,'#ff9ab0')}
function drawOto(){
 const o=oto;if(!o||state!=='play')return;
 rect(0,HUD,240,160,'rgba(14,8,32,.6)');
 rect(0,92,240,84,'#1b1745');rect(0,92,240,1,'#f6c95c');rect(0,175,240,1,'#8a5428');
 const vib=o.shk>0?Math.round(Math.sin(time*60)*1.2):0;drawOtamatone(10,96,1.3,vib,o.shk>0);
 for(let i=0;i<5;i++)rect(40,104+i*7,190,1,gold?'#ffe066':'#f6c95c');
 o.buf.forEach((k,i)=>{const x=52+i*17,y=132-OTOY[k]*5.6;ell(x,y,3,2.4,'#ffe9a0');rect(x+2,y-9,1,9,'#ffe9a0');if(i===o.buf.length-1&&o.shk>0)glow(x,y,10,'rgba(255,240,160,.5)');symIcon(k,x-6,138)});
 text('OTAMATONE ANCESTRAL',120,95,6,'#ffe9a0','center');
 ['d','l','r','u','a','b'].forEach((k,i)=>{symIcon(k,22+i*17,162)});
 text(inMode==='pad'?'START: GUARDAR':'ENTER: GUARDAR',230,165,5,'#9ff8ff','right');
 if(o.flash>0){const n=o.name;text(n,120,82,8,'#fff4d8','center');g.globalAlpha=Math.min(1,o.flash);rect(0,HUD,240,2,'#ffe066');g.globalAlpha=1}
 if(o.pick){const L=o.pick;box(40,30,160,16+L.l.length*10);text('IR PARA QUAL CORUJA?',120,35,6,'#f6c95c','center');
  L.l.forEach((s,i)=>text((i===L.i?'> ':'  ')+s[3],52,46+i*10,6,i===L.i?'#fff':'#9ff8ff'))}}

const MENUTABS=[['ITENS E MÁSCARAS',4,108],['CANÇÕES',114,62],['MAPA',178,58]];
function menuHeader(){
 MENUTABS.forEach(([n,x,w],i)=>{const on=menuTab===i;rect(x,2,w,12,on?'#f6c95c':'#3a2e66');rect(x+1,3,w-2,11,on?'#2a2f78':'#1b1745');text(n,x+w/2,6,6,on?'#ffe9a0':'#8a7ab0','center')});
 rect(4,14,232,1,'#f6c95c')}
function menuFooter(){
 box(4,159,232,17);
 text('VIDA '+(P.hp/2)+'/'+(P.max/2)+'   MAGIA '+(P.mp|0)+'/'+(S.mpMax||100)+'   CITRINOS '+S.cit,10,162,6,'#fff4d8');
 text(tabHint(),10,169,5,'#9ff8ff');text(CLOUD.user?'NUVEM: ON':'NUVEM: OFF',230,169,5,CLOUD.user?'#62e07a':'#7a6a9a','right')}
function maskStatus(i){const ow=S.masks[i];if(!ow)return['---','#7a6a9a'];if(i===0)return S.curse?['BLOQUEADO','#ff7a8a']:['LIVRE','#9ff8ff'];if(S.bless[i])return['ABENÇOADA','#ffe066'];if(S.curse)return['MALDITA','#c070ff'];return['LIVRE','#9ff8ff']}
function drawMenuItems(){
 box(4,16,130,100);text('ITENS',10,19,6,'#f6c95c');
 for(let i=0;i<ITEMS.length;i++){const id=ITEMS[i].id,own=S.items[id],cx=8+(i%3)*41,cy=26+(i/3|0)*36,sel=menuRow===0&&menuI===i,ea=S.equip===id,eb=S.eqB===id;
  rect(cx,cy,38,34,sel&&Math.floor(time*4)%2?'#ffd34d':ea||eb?'#62e07a':'#4a3a6a');rect(cx+1,cy+1,36,32,'#1d1432');rect(cx+2,cy+2,34,30,'#241a40');
  if(own)g.drawImage(iconOf(id),cx+3,cy+1,32,32);else text('?',cx+19,cy+13,9,'#6a5a8a','center');
  if(own&&ea){rect(cx+27,cy+2,9,9,'#2d8a48');text('A',cx+29,cy+4,5,'#fff')}
  if(own&&eb){rect(cx+2,cy+2,9,9,'#b03a3a');text('B',cx+4,cy+4,5,'#fff')}
  if(own&&id==='pot')text(S.pots+'/3',cx+36,cy+27,6,'#fff','right')}
 const it=ITEMS[menuI],own=S.items[it.id],eqA=ITEMS.find(t=>t.id===S.equip),eqB=ITEMS.find(t=>t.id===S.eqB);
 text(own?(it.id==='bomb'&&S.items.rbomb?'BOMBA REMOTA':it.n):'???',10,99,7,'#ffd34d');
 text('[A] '+(eqA?eqA.n:'---')+'   [B] '+(eqB?eqB.n:'---'),10,107,5,'#9ff8ff');
 // amuleto
 box(4,118,130,32);const sa=menuRow===1?AMUS[amI]:null,cur=AMUS.find(a=>a.id===S.am);
 text('AMULETO: '+(cur?cur.n.replace('AMULETO ','').replace('DO ','').replace('DA ',''):'NENHUM'),10,121,6,cur?'#62e07a':'#8a7ab0');
 for(let i=0;i<AMUS.length;i++){const a=AMUS[i],own=S.amus&&S.amus[a.id],x=10+i*24,y=129,sel=menuRow===1&&amI===i,eq=S.am===a.id;
  rect(x,y,21,19,sel&&Math.floor(time*4)%2?'#ffd34d':eq?'#62e07a':'#4a3a6a');rect(x+1,y+1,19,17,'#1d1432');
  if(own){img(AMUIC[i],x+2,y+1)}else text('?',x+10,y+6,6,'#5a4a7a','center')}
 // painel de máscaras
 box(138,16,98,134);text('MÁSCARAS',144,19,6,'#f6c95c');
 const n=MASKN.length,rh=Math.floor(124/n);
 for(let i=0;i<n;i++){const y=27+i*rh,ow=S.masks[i],curm=P.form===i,[st,col]=maskStatus(i);
  rect(141,y,92,rh-2,curm?'#2a2f78':'#1b2060');if(curm)rect(141,y,2,rh-2,'#ffd34d');
  const fy=y+Math.floor((rh-2-22)/2);rect(145,fy,22,22,'#4a3a6a');rect(146,fy+1,20,20,'#12163f');
  g.globalAlpha=ow?1:.3;img(MASKIC[i],148,fy+3);g.globalAlpha=1;
  text(ow?MASKN[i]:'???',172,y+Math.floor(rh/2)-6,6,curm?'#ffe9a0':'#fff4d8');text(st,172,y+Math.floor(rh/2)+2,5,col)}
 // descrição
 const dtxt=menuRow===1?(S.amus&&S.amus[sa.id]?sa.d:'AMULETO AINDA NÃO ENCONTRADO'):'A: EQUIPAR NO BOTÃO A     B: EQUIPAR NO BOTÃO B';
 text(dtxt,10,152,5,'#fff4d8')}
function drawMenuSongs(){
 box(4,16,232,141);text('CANÇÕES DO OTAMATONE',10,19,6,'#f6c95c');
 if(!S.otama){text('VOCÊ AINDA NÃO TEM O OTAMATONE ANCESTRAL.',120,70,6,'#fff4d8','center');text('UM ESPÍRITO MÚSICO O GUARDA NA GRUTA RESSONANTE...',120,82,5,'#9ff8ff','center');return}
 const list=SONGS.filter(s=>!s.secret||S.songs[s.id]);
 list.forEach((s,i)=>{const y=27+i*24,got=S.songs[s.id];rect(8,y,224,22,'#1b2060');rect(8,y,2,22,got?'#ffd34d':'#4a3a6a');
  text(got?s.n:'???',14,y+3,6,got?'#ffe9a0':'#6a5a8a');text(got?s.d:'AINDA NÃO APRENDIDA',14,y+12,5,got?'#9ff8ff':'#5a4a7a');
  s.seq.forEach((k,j)=>{if(got)symIcon(k,146+j*14,y+4);else text('?',152+j*14,y+8,6,'#5a4a7a','center')})});
 text(inLabel(),10,148,5,'#9ff8ff')}
function drawMenuMap(){
 box(4,16,232,141);const zk=R.az||R.z,zr=rooms.map((r,k)=>[r,k]).filter(([r])=>(r.az||r.z)===zk);text(ZN[zk]||'MAPA',10,19,6,'#f6c95c');
 const mw=Math.max(...zr.map(([r])=>(r.amp||r.mp)[0]))+1,mh=Math.max(...zr.map(([r])=>(r.amp||r.mp)[1]))+1,cw=Math.min(40,Math.floor(216/mw)),ch=Math.min(26,Math.floor(120/mh)),ox=10+Math.floor((216-cw*mw)/2),oy=30;
 zr.forEach(([r,k])=>{if(!S.visited[k])return;const m=r.amp||r.mp,x=ox+m[0]*cw,y=oy+m[1]*ch,cur=k===room;
  rect(x,y,cw-2,ch-2,cur&&Math.floor(time*4)%2?'#ffd34d':'#6a58a8');rect(x+1,y+1,cw-4,ch-4,cur?'#4a3a90':'#2a2060');
  if(r.chest&&!S.f['ch'+k])rect(x+3,y+ch-7,4,3,'#ffd34d');if(r.en&&r.en.some(e=>e[0]==='boss'||e[0]==='zaaz')&&!S.dead[k]){rect(x+cw-9,y+3,5,5,'#ff4c68');rect(x+cw-8,y+4,1,1,'#fff')}
  const ex=r.exits||{};if(ex.n)rect(x+cw/2-2,y-1,3,1,'#9ff8ff');if(ex.s)rect(x+cw/2-2,y+ch-2,3,1,'#9ff8ff');if(ex.w)rect(x-1,y+ch/2-2,1,3,'#9ff8ff');if(ex.e)rect(x+cw-2,y+ch/2-2,1,3,'#9ff8ff')})}
function drawMenu(){
 g.drawImage(MENUBG,0,0);menuHeader();
 if(menuTab===0)drawMenuItems();else if(menuTab===1)drawMenuSongs();else drawMenuMap();
 menuFooter()}
function menuUpdate(){
 const nt=3;
 if(pressed.next||pressed.sel){menuTab=(menuTab+1)%nt;sfx.tink();return}
 if(pressed.prev){menuTab=(menuTab+nt-1)%nt;sfx.tink();return}
 if(pressed.map){if(menuTab===2){state='play';sfx.lever()}else{menuTab=2;sfx.tink()}return}
 if(pressed.bk){state='book';sfx.tink();return}
 if(menuTab===0){
  if(menuRow===0){const n=ITEMS.length;
   if(pressed.l){menuI=(menuI+n-1)%n;sfx.tink()}if(pressed.r){menuI=(menuI+1)%n;sfx.tink()}
   if(pressed.u&&menuI>=3){menuI-=3;sfx.tink()}else if(pressed.u){menuI+=3;sfx.tink()}
   if(pressed.d){if(menuI<3){menuI+=3;sfx.tink()}else{menuRow=1;amI=Math.min(AMUS.length-1,menuI-3);sfx.tink()}}
   const eq=sl=>{const id=ITEMS[menuI].id;if(!S.items[id]){sfx.hurt();return}const o=sl==='a'?'eqB':'equip',m=sl==='a'?'equip':'eqB';if(S[o]===id)S[o]=S[m];S[m]=id;sfx.item()};
   if(pressed.a)eq('a');if(pressed.b)eq('b')}
  else{const n=AMUS.length;
   if(pressed.l){amI=(amI+n-1)%n;sfx.tink()}if(pressed.r){amI=(amI+1)%n;sfx.tink()}
   if(pressed.u){menuRow=0;menuI=3+Math.min(2,amI);sfx.tink()}
   if(pressed.a||pressed.b){const a=AMUS[amI];if(!S.amus||!S.amus[a.id])sfx.hurt();else{S.am=S.am===a.id?'':a.id;sfx.item()}}}}
 if(pressed.st){state='play';sfx.lever()}}
/* ===== bestiário em livro ===== */
const BOOKSPOT={x:221,y:0};
function bookIcon(x,y){rect(x,y+2,14,12,'#5a2a1a');rect(x+1,y+3,12,10,'#8a4a2a');rect(x+2,y+3,5,10,'#e9d9a6');rect(x+8,y+3,4,10,'#e9d9a6');rect(x+7,y+3,1,10,'#7a3a20');rect(x+3,y+5,3,1,'#b89a5a');rect(x+3,y+7,3,1,'#b89a5a');rect(x+9,y+5,2,1,'#b89a5a');rect(x+9,y+7,2,1,'#b89a5a');rect(x+6,y,3,5,'#c02a3a')}
function bookOpen(){if(state!=='play'||cs||dialog||P.swap)return;state='book';bookFlip=null;sfx.tink()}
function bookGo(d){if(bookFlip)return;const n=BEST.length;bookFlip={t:0,d,from:bookI,to:(bookI+d+n)%n};noise(.16,.07,3800);tone(900,.06,'triangle',.03,-300,.02)}
function bookUpdate(){
 if(bookFlip){bookFlip.t+=1/60*1.0;if(bookFlip.t>=.4){bookI=bookFlip.to;bookFlip=null}}
 else{
  if(pressed.r)bookGo(1);else if(pressed.l)bookGo(-1);
  else if(pressed.d){bookI=(bookI+5)%BEST.length;noise(.12,.05,3800)}else if(pressed.u){bookI=(bookI+BEST.length-5)%BEST.length;noise(.12,.05,3800)}}
 if(pressed.bk||pressed.st||pressed.b){state='play';sfx.lever()}}
function drawPageFace(side,i){
 // coordenadas locais: 0..108 (esq: x=0 é a borda externa, 108 a lombada; dir: 0 é a lombada)
 const b=BEST[i],seen=S.bes[b.id];
 rect(0,0,108,156,'#e9d9a6');rect(0,0,108,2,'#d2bd86');rect(0,154,108,2,'#d2bd86');
 for(let k=0;k<12;k++)rect(side==='L'?107-k:k,0,1,156,`rgba(120,80,30,${(.16-k*.012).toFixed(3)})`);
 const ox=side==='L'?0:108-0;// cantoneiras
 for(const[cx,cy,sx,sy]of[[0,0,1,1],[107,0,-1,1],[0,155,1,-1],[107,155,-1,-1]]){if((side==='L'&&cx===107)||(side==='R'&&cx===0))continue;rect(cx,cy,sx>0?7:-7,1,'#d8a830');rect(cx,cy,1,sy>0?7:-7,'#d8a830')}
 if(side==='L'){
  inkText('#'+String(i+1).padStart(2,'0'),8,7,'#7a3a20');inkText(String(i+1)+'/'+BEST.length,100,7,'#a8884a','right');
  rect(8,18,90,100,'#7a5a30');rect(9,19,88,98,'#e0cd94');rect(10,20,86,96,'#c9b27a');rect(11,21,84,94,'#d6c28a');
  for(let k=0;k<4;k++){rect(8+k,18+k,1,1,'#e9d9a6')}
  const c=b.spr(),k=Math.max(1,Math.min(Math.floor(76/c.width),Math.floor(82/c.height),4)),w=c.width*k,h=c.height*k,x=Math.round(53-w/2),y=Math.round(70-h/2+8);
  ell(53,y+h+2,Math.min(30,w/2+3),4,'rgba(70,40,20,.35)');
  if(seen){g.drawImage(c,x,y,w,h)}else{g.globalAlpha=.78;g.drawImage(tint(c,'#2a1a10',1),x,y,w,h);g.globalAlpha=1;inkText('?',53,y+h/2-4,'#e9d9a6','center')}
  inkText(seen?'ENTRADA REGISTRADA':'AINDA NÃO ENCONTRADO',53,126,seen?'#5a3a1a':'#8a6a3a','center');
  inkText('- '+(i+1)+' -',54,146,'#a8884a','center')}
 else{
  inkText(seen?b.n:'??????',54,10,'#3a2210','center');rect(10,19,88,1,'#7a5a30');rect(10,21,88,1,'#b89a5a');
  if(seen){
   inkText('HABITAT',10,28,'#7a3a20');wrapInk(b.hab,92).forEach((l,j)=>inkText(l,10,36+j*7,'#3a2210'));
   const ny=48;inkText('ANOTAÇÕES',10,ny,'#7a3a20');wrapInk(b.note,92).forEach((l,j)=>inkText(l,10,ny+8+j*7,'#3a2210'));
   inkText('FRAQUEZA',10,112,'#7a3a20');wrapInk(b.weak,92).forEach((l,j)=>inkText(l,10,120+j*7,'#8a5a10'))}
  else{inkText('AINDA NÃO ENCONTRADO.',54,60,'#8a6a3a','center');inkText('EXPLORE O MUNDO!',54,70,'#8a6a3a','center')}
  inkText('- '+(i+1)+' -',54,146,'#a8884a','center')}
}
function drawBook(){
 rect(0,0,240,176,'#1a0f24');for(let j=0;j<176;j+=3)rect(0,j,240,1,'rgba(60,30,50,.25)');
 rect(5,3,230,163,'#3a1a10');rect(6,4,228,161,'#5a2a1a');rect(8,6,224,157,'#4a2014');
 for(const[x,y]of[[5,3],[229,3],[5,160],[229,160]])rect(x,y,6,6,'#d8a830');
 // páginas de baixo
 const pg=(side,i,tx,sx)=>{g.save();g.translate(tx,8);g.scale(sx,1);drawPageFace(side,i);g.restore()};
 const f=bookFlip,i0=bookI;
 if(!f){pg('L',i0,10,1);pg('R',i0,122,1)}
 else{const k=f.t/.4,n=f.d>0;
  if(n){pg('R',f.to,122,1);pg('L',f.from,10,1);
   if(k<.5){const s=1-2*k;pg('R',f.from,122,s);rect(122,8,Math.round(108*s),156,'rgba(60,30,10,'+(.25*k).toFixed(2)+')')}
   else{const s=2*k-1;pg('L',f.to,118-108*s,s)}}
  else{pg('L',f.to,10,1);pg('R',f.from,122,1);
   if(k<.5){const s=1-2*k;pg('L',f.from,118-108*s,s)}
   else{const s=2*k-1;pg('R',f.to,122,s)}}}
 // lombada e marcador
 rect(117,8,6,156,'#2a1208');rect(118,8,1,156,'#6a3a20');rect(121,8,1,156,'#6a3a20');
 rect(114,4,6,28,'#c02a3a');rect(115,4,1,28,'#e0505a');for(let k=0;k<3;k++){rect(114+k,32+k,1,1,'#c02a3a');rect(119-k,32+k,1,1,'#c02a3a')}
 text(inMode==='pad'?'D-PAD: VIRAR    B OU START: FECHAR':'ESQ/DIR: VIRAR    B OU START: FECHAR',120,168,5,'#d8c8a0','center')}
/* ===== cena cinematográfica da máscara (estilo Majora) ===== */
const HFACE=mk(50,42,p=>{
 p.ball(25,24,18,16,'#ffd0a1');
 p.e(25,12,20,10,'#f0742e');p.r(6,16,38,3,'#5a4468');p.r(9,10,8,7,'#ffd34d');p.r(33,10,8,7,'#ffd34d');
 p.e(16,26,4.5,5.5,'#ffffff');p.e(34,26,4.5,5.5,'#ffffff');p.r(15,25,3,6,'#2c2348');p.r(33,25,3,6,'#2c2348');
 p.r(10,21,10,2,'#5a3a2a');p.r(30,21,10,2,'#5a3a2a');p.r(24,29,3,4,'#e8a878');p.e(11,33,3,2,'#ff9a8a');p.e(39,33,3,2,'#ff9a8a');p.r(21,37,9,1,'#a84a4a')},true,true);
const CINE={buf:null,bx:null};
function cineCtx(){if(!CINE.buf){CINE.buf=canvas(240,176);CINE.bx=CINE.buf.getContext('2d');CINE.bx.imageSmoothingEnabled=false}return CINE.bx}
const MCOL=[['#ffd34d','#ff8a30'],['#8fe86a','#e85a8c'],['#e8d060','#e86aa8'],['#6ff5e4','#d8457c']];
function drawMaskCine(){
 const c=cs;if(!c||c.kind!=='mask'||state!=='play')return;const t=c.t;if(t<.5)return;
 const bx=cineCtx(),col=MCOL[c.m]||MCOL[1];
 const ov=Math.min(1,(t-.5)/.7),out=t>5.9?Math.max(0,1-(t-5.9)/.7):1;
 if(out<=0)return;
 g.save();g.globalAlpha=1;
 if(t<1.2||t>5.9){g.globalAlpha=Math.min(ov,out);}
 // fundo
 bx.clearRect(0,0,240,176);bx.fillStyle='#07040f';bx.fillRect(0,0,240,176);
 const zt=Math.max(0,Math.min(1,(t-1.2)/2.0)),ez=zt*zt*(3-2*zt);
 const hit=t>=3.2,st=Math.max(0,t-3.2);
 // raios de fundo
 bx.save();bx.translate(120,88);bx.rotate(t*.35);for(let i=0;i<14;i++){bx.rotate(Math.PI*2/14);bx.fillStyle=i%2?'rgba('+(hit?'255,80,200':'120,80,255')+',.10)':'rgba(255,255,255,.03)';bx.beginPath();bx.moveTo(0,0);bx.lineTo(300,-24);bx.lineTo(300,24);bx.closePath();bx.fill()}bx.restore();
 const grad=bx.createRadialGradient(120,88,10,120,88,150);grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(1,'rgba(0,0,0,.65)');bx.fillStyle=grad;bx.fillRect(0,0,240,176);
 // rosto
 const fs=4*(0.35+0.65*ez),fw=HFACE.width*fs,fh=HFACE.height*fs,fx=120-fw/2,fy=92-fh/2+(hit?Math.sin(t*40)*(st<.5?2:1):0);
 bx.globalAlpha=Math.min(1,zt*3);bx.drawImage(HFACE,Math.round(fx),Math.round(fy),Math.round(fw),Math.round(fh));bx.globalAlpha=1;
 // máscara vindo do fundo
 const mk0=Math.max(0,Math.min(1,(t-1.7)/1.5)),mz=mk0*mk0;
 const ms=hit?5.2:(0.5+mz*4.7),mw=16*ms,mx=hit?120:120+(1-mz)*-70,my=hit?96:92+(1-mz)*-60;
 if(t>=1.7){
  const mm=MASKIC[c.m];bx.globalAlpha=Math.min(1,(t-1.7)*2);
  if(!hit){bx.save();bx.translate(mx,my);bx.rotate((1-mz)*-5.5);bx.drawImage(mm,-mw/2,-mw/2,mw,mw);bx.restore()}
  else{bx.drawImage(mm,Math.round(mx-mw/2),Math.round(my-mw/2),Math.round(mw),Math.round(mw))}
  bx.globalAlpha=1}
 if(hit){
  // olhos brilhando
  const ge=Math.min(1,st/.5),ga=ge*(.7+.3*Math.sin(t*30));
  for(const ex of[-.19,.19]){const gx=120+ex*mw,gy=96-mw*.1,gr=bx.createRadialGradient(gx,gy,0,gx,gy,22);gr.addColorStop(0,'rgba(255,255,255,'+ga+')');gr.addColorStop(.35,col[0]+'');gr.addColorStop(1,'rgba(0,0,0,0)');bx.globalAlpha=ga;bx.fillStyle=gr;bx.fillRect(gx-24,gy-24,48,48);bx.globalAlpha=1}
  // boca do grito
  const mo=Math.min(1,st/.45)*(.85+.15*Math.sin(t*26)),mxm=120,mym=96+mw*.34;
  bx.fillStyle='#12040c';bx.beginPath();bx.ellipse(mxm,mym,9+mo*13,2+mo*15,0,0,Math.PI*2);bx.fill();
  bx.fillStyle='#8a1030';bx.beginPath();bx.ellipse(mxm,mym+mo*5,5+mo*8,1+mo*8,0,0,Math.PI*2);bx.fill();
  bx.fillStyle='#e8507a';bx.beginPath();bx.ellipse(mxm,mym+mo*8,3+mo*5,mo*3,0,0,Math.PI*2);bx.fill()}
 // blit com ondas horizontais
 const amp=hit?Math.min(1,st/.5)*(st>2.2?Math.max(.3,1-(st-2.2)/1.2):1)*7:0;
 g.imageSmoothingEnabled=false;
 if(amp>.1){for(let r=0;r<176;r++){const dx=Math.round(Math.sin(r*.22+t*22)*amp*(.4+.6*Math.sin(r*.05+t*3)));g.drawImage(CINE.buf,0,r,240,1,dx,r,240,1)}}
 else g.drawImage(CINE.buf,0,0);
 // ondas sonoras
 if(hit){const wc=Math.min(1,st/.3);for(let k=0;k<6;k++){const ph=((st*1.6)+k/6)%1,r=ph*170,al=(1-ph)*.6*wc;if(al<=0)continue;g.strokeStyle='rgba(255,'+(200-k*20)+',255,'+al.toFixed(3)+')';g.lineWidth=2;g.beginPath();g.ellipse(120,96+16*5.2*.34,r*1.1,r*.7,0,0,Math.PI*2);g.stroke()}}
 // flash negativo no impacto
 if(t>=3.2&&t<3.2+.45){const k=Math.floor((t-3.2)*30)%2===0?1:.55;g.globalCompositeOperation='difference';g.fillStyle='rgba(255,255,255,'+k+')';g.fillRect(0,0,240,176);g.globalCompositeOperation='source-over'}
 if(t>=3.2+.45&&t<3.2+.65){g.globalCompositeOperation='difference';g.fillStyle='rgba(255,255,255,.35)';g.fillRect(0,0,240,176);g.globalCompositeOperation='source-over'}
 // vinheta final
 if(t>5.9){g.globalAlpha=1}
 g.restore();
 if(t>=1.2&&t<3.2){const k=(t-1.2)/2;text('...',120,164,8,'rgba(255,255,255,'+(.3+.3*Math.sin(t*8))+')','center')}
}
function drawWheel(){rect(0,HUD,240,160,'rgba(10,6,30,.6)');const cx=120,cy=96,pos=[[0,-34],[42,0],[0,34],[-42,0]],nm=['HUMANO','BROTO','PEDRA','MARÉ'];
 pos.forEach(([dx,dy],i)=>{const x=cx+dx,y=cy+dy,on=P.form===i,own=S.masks[i]&&!(i===0&&S.curse);rect(x-11,y-11,22,22,on?'#f6c95c':'#4a3a6a');rect(x-10,y-10,20,20,'#1d1432');g.globalAlpha=own?1:.3;img(MASKIC[i],x-8,y-8);g.globalAlpha=1;text(nm[i],x,y+(dy>0?13:dy<0?-19:12),6,'#fff4d8','center');arrow(x-2,y+(dy>0?-18:dy<0?14:-18)+(dy===0?0:0),['u','r','d','l'][i],'#ffd34d')});
 text('TROCAR',cx,cy-2,7,'#ffd34d','center')}
function selLogic(dt){
 if(keys.sel){selHold+=dt;if(selHold>.22&&!selUsed)wheel=true}
 if(wheel)for(const[k,n]of[['u',0],['r',1],['d',2],['l',3]])if(pressed[k]){wheel=false;selUsed=true;want(n)}
 if(!keys.sel){if(selHold>0&&selHold<=.22&&!selUsed)cycle(1);selHold=0;selUsed=false;wheel=false}}
function hurt(n,sx,sy){
 if(P.inv>0||state!=='play')return;
 P.hp-=n;P.inv=1.2;P.idleT=0;shake=.25;sfx.hurt();burst(P.x,P.y-8,12,['#ff4c68','#fff'],70,.4);
 if(S.am==='con'&&P.hp>0){parts.push({ring:1,x:P.x,y:P.y-8,l:.4});sfx.punch();for(const e of enemies){const d=dist(P.x,P.y,e.x,e.y);if(d<46&&e.k!=='boss'&&e.k!=='zaaz'&&!hiddenBoss(e)){const a=Math.atan2(e.y-P.y,e.x-P.x);moveEnemy(e,Math.cos(a)*18,Math.sin(a)*18);e.inv=Math.max(e.inv||0,.2)}}}
 if(sx!==undefined&&!P.roll){const a=Math.atan2(P.y-sy,P.x-sx),nx=P.x+Math.cos(a)*8,ny=P.y+Math.sin(a)*8;if(!blocked(nx,ny)&&!hazard(tileAt(nx,ny))){P.x=nx;P.y=ny}}
 if(P.hp<=0){state='dead'}
}
function fallBack(wet){
 if(wet){sfx.splash();burst(P.x,P.y,24,['#aee8ff','#4aa8e0','#fff'],70,.6,90)}else burst(P.x,P.y,14,['#6a5488','#c9a878'],40,.5);
 P.roll=false;P.fall=.5;
}
function dialogOpen(lines,onEnd){dialog={lines,i:0,n:0,onEnd}}
function interact(){
 const[dx,dy]=DV[P.dir];
 for(const reach of[9,15]){
  const x=P.x+dx*reach,y=P.y-2+dy*reach,c=tileAt(x,y),i=x/T|0,j=y/T|0;
  if(c==='Ö'){const owl=S.owl=S.owl||{};if(!owl[room]){owl[room]=1;sfx.solve();burst(i*T+8,j*T+4,24,['#ffe066','#fff'],70,.7);say('A coruja de pedra acordou! Com a Serenata do Espelho você volta aqui.',4)}else say('A coruja dorme com os olhos brilhando.',2.5);return true}
  if(c==='Å'){say(F('alt')?'O altar brilha, em paz.':'O altar de cristal dorme. As gravuras mostram uma canção...',3.5);return true}
  if(c==='§'){say(S.f.seal3?'O selo está aberto.':'Um selo musical. Ele reage ao som do Otamatone...',3.5);return true}
  if(c==='Ø'){if(P.form!==0){say('Volte à forma humana (1) pra ouvir o espírito.',3);return true}
   if(S.otama)dialogOpen(['Toque com o coração, '+heroName+'.','As canções ficam no START (aba CANÇÕES). Toque o Otamatone com O, RT ou o botão OTAMATONE.']);
   else if(!S.f.q8bd)dialogOpen(['Uuuu... quem desperta os músicos da gruta?','Sinto o cheiro da forja apagada. Derrote o guardião de lá e volte.']);
   else dialogOpen(['Você venceu a escuridão da forja! A música ainda tem esperança.','Receba o OTAMATONE ANCESTRAL, o instrumento dos espíritos!','Eu te ensino 4 canções. Cada uma é uma sequência de botões (veja no START).','O selo do Átrio Seco responde à MELODIA DO DESPERTAR...'],()=>{S.otama=true;S.songs=Object.assign(S.songs||{},{wake:1,storm:1,spec:1,mirror:1});sfx.solve();flash=.9;burst(P.x,P.y-12,40,['#ffe066','#9ff8ff','#fff'],100,.9);say('OTAMATONE ANCESTRAL! (tecla O / RT / botão OTAMATONE)',5)});
   return true}
  if(c==='N'){talk('sabio');return true}
  if(c==='n'&&R.npc&&R.npc[i+','+j]){talk(R.npc[i+','+j]);return true}
  if(c==='v'){if(!F('l2')){setF('l2');sfx.lever();setTimeout(sfx.solve,250);say('Um portão rangeu, em outra sala...',4)}else say('A alavanca já foi puxada',2);return true}
  if(c==='V'){if(!F('lv')){setF('lv');sfx.lever();setTimeout(sfx.solve,250);say('O portão se abriu!',3);for(let b=0;b<ROWS;b++)for(let a=0;a<COLS;a++)if(R.grid[b][a]==='G'&&a%2)burst(a*T+8,b*T+8,10,['#fff2a8','#a28cbc'],60)}return true}
  if(c==='C'){const k='ch'+room;if(!S.f[k]){S.f[k]=true;sfx.item();burst(i*T+8,j*T+8,40,['#ffd34d','#fff'],80,1);
   chestGive(R.chest);if(R.chest==='bow'){S.items.bow=true;dialogOpen(['Você achou o ARCO DE LUZ!','Equipe no menu START (só na forma humana). Ele acerta cristais e alvos distantes!'])}}return true}
  if(c==='k'){say('Um cristal selado... acerte de longe!',2);return true}
  if(c==='b'&&R.sec&&R.sec[i+','+j]){secret(i,j);return true}
  if(c==='b'&&room===0&&i===13&&j===1){if(!S.medal){S.medal=true;sfx.item();burst(i*T+8,j*T+8,40,['#e8eef8','#aab4c8','#fff'],80,1);dialogOpen(['Você mexeu na moita e achou uma MEDALHA DE PRATA escondida!','Gravado nela: "2º LUGAR - TORNEIO DE MORTAL KOMBAT". Parabéns, campeão(ã)!','Prata brilha mais que ouro de longe. (Easter egg secreto desbloqueado!)'])}else say('A moita guarda só lembranças do torneio... FLAWLESS!',3);return true}
 }
 return false;
}
function attack(slot){const it0=slot==='b'?S.eqB:S.equip;
 if(P.cd>0||(P.fly>0&&P.form!==1)||P.dive>0||P.roll||P.spin>0)return;
 const[dx,dy]=DV[P.dir],f=P.form;
 if(f===0){const it=it0;if(!it||!S.items[it])return;P.tool=it;
  if(it==='sword'){P.atk=.22;P.cd=.28;sfx.sword();strike(P.x+dx*13,P.y-6+dy*13,14,1,'sword');if(S.am==='arc'&&P.hp>=P.max)shots.push({mine:true,beam:1,x:P.x+dx*10,y:P.y-7+dy*10,vx:dx*170,vy:dy*170,l:.75})}
  else if(it==='bow'){if(P.mp<6)return say('Sem magia!',1);P.mp-=6;P.atk=.2;P.cd=.4;sfx.blade();shots.push({mine:true,arrow:1,x:P.x+dx*9,y:P.y-7+dy*9,vx:dx*190,vy:dy*190,l:.9})}
  else if(it==='bomb'&&S.items.rbomb){if(bombs.filter(b=>b.r).length>=2){detonateRemote();P.cd=.3;return}if(bombs.length>2)return;if(P.mp<10)return say('Sem magia!',1);P.mp-=10;P.cd=.4;P.atk=.15;sfx.tink();bombs.push({x:P.x+dx*10,y:P.y+dy*6+2,t:999,r:1})}
  else if(it==='bomb'){if(bombs.length>1)return;if(P.mp<15)return say('Sem magia!',1);P.mp-=15;P.cd=.5;P.atk=.15;sfx.tink();bombs.push({x:P.x+dx*10,y:P.y+dy*6+2,t:1})}
  else if(it==='mirror'){useMirror()}
  else if(it==='pot'){if(S.pots<=0)return;if(P.hp>=P.max)return say('Sua vida já está cheia!',1.5);S.pots--;S.items.pot=S.pots>0;P.hp=Math.min(P.max,P.hp+6);P.cd=.6;sfx.item();burst(P.x,P.y-10,26,['#ff7a8a','#fff','#ffd0d8'],60,.7,-30);say('Glub glub! +3 corações. Potes restantes: '+S.pots,2);if(!S.items.pot){if(S.equip==='pot')S.equip=S.items.sword?'sword':'';if(S.eqB==='pot')S.eqB=''}}}
 if(f===1){
  if(slot==='a'&&!P.fly){P.spin=.5;P.cd=.85;P.atk=0;let ax=(keys.r?1:0)-(keys.l?1:0),ay=(keys.d?1:0)-(keys.u?1:0);if(!ax&&!ay){ax=dx;ay=dy}const m=Math.hypot(ax,ay)||1;P.sv={x:ax/m,y:ay/m};sfx.fly();burst(P.x,P.y-4,10,['#8fd65a','#cfff9a','#fff'],70,.35)}
  else{if(shots.filter(s=>s.mine).length>2)return;P.atk=.2;P.cd=.35;sfx.bubble();shots.push({mine:true,air:P.fly>0,x:P.x+dx*9,y:P.y-7+dy*9,vx:dx*130,vy:dy*130,l:1})}}
 if(f===2){P.atk=.3;P.cd=.5;sfx.punch();const x=P.x+dx*17,y=P.y-6+dy*17;strike(x,y,15,3,'punch');shake=.1;dust(x,y+6);
  for(const[a,b]of[[0,0],[dy*7,dx*7],[-dy*7,-dx*7],[-dx*6,-dy*6]]){const i=(x+a)/T|0,j=(y+b)/T|0;if(R.grid[j]&&R.grid[j][i]==='R'){R.grid[j][i]=R.out?',':'.';sfx.break();setTimeout(sfx.solve,300);shake=.35;burst(i*T+8,j*T+8,40,['#b08a6c','#7a5a4a','#e0c4a0'],100,.8,160);say('A rocha rachada foi destruída!',2)}}}
 if(f===3){if(blades.length)return;P.atk=.25;P.cd=.3;sfx.blade();const sh={k:0};for(const s of[1,-1])blades.push({t:0,s,dx,dy,x:P.x,y:P.y-7,ox:P.x,oy:P.y-7,hit:new Set(),sh})}
}
function strike(x,y,r,dmg,kind){jarsAt(x,y,r*.6);for(const e of enemies){const er=e.k==='boss'?19:e.k==='zaaz'?10:8;if(dist(x,y,e.x,e.y-7)<r+er)damage(e,dmg,kind)}}
function damage(e,dmg,kind,air){
 if(e.inv>0||e.hp<=0)return;
 const heavy=kind==='punch'||kind==='roll'||kind==='bomb'||kind==='blade'||kind==='arrow'||kind==='elec';
 if(e.k==='beetle'&&!heavy&&kind!=='spin'){sfx.tink();e.inv=.25;burst(e.x,e.y-8,6,['#fff','#cfe0ff'],60,.2);say('Blindado! Use o giro do Broto (A), lâmina, flecha, soco ou bomba',2);return}
 if(hiddenBoss(e))return;
 if(e.k==='zaaz')return hitZaaz(e,kind,air,heavy);
 if(e.k==='boss'&&e.v==='fire'&&e.stun<=0){if(!heavy){sfx.tink();e.inv=.25;say('A armadura é dura demais! Soco ou rolamento (Pedregulho)',1.8);return}e.shell--;e.inv=.7;sfx.break();shake=.25;burst(e.x,e.y-14,18,['#ff7a1a','#5a4a52'],90,.6,100);if(e.shell<=0){e.stun=7;sfx.solve();say('Armadura quebrada! Ataque o núcleo!',3)}return}
 if(e.k==='boss'&&e.v==='air'){if(!air){sfx.tink();e.inv=.25;burst(e.x,e.y-14,6,['#fff','#a8e060'],60,.2);say('Espinhos! O ponto fraco fica no alto: voe pela flor (Broto) e atire (A ou B)',3);return}e.stun=.9;shake=.2}
 e.hp-=dmg;e.inv=e.k==='boss'?(e.v==='air'?.7:.35):.3;sfx.hit();burst(e.x,e.y-8,10,['#fff','#ffe36a'],70,.35);
 if(e.k!=='boss'&&e.k!=='spit'){const a=Math.atan2(e.y-P.y,e.x-P.x);moveEnemy(e,Math.cos(a)*7,Math.sin(a)*7)}
 if(e.hp<=0)die(e);
}

function updatePlayer(dt){
 P.inv-=dt;P.cd-=dt;P.atk-=dt;if(window.god&&P.inv<1)P.inv=1;
 if(P.fall>0){P.fall-=dt;if(P.fall<=0){P.x=P.safe.x;P.y=P.safe.y;P.inv=0;hurt(1)}return}
 if(P.swap){updateSwap(dt);return}
 if(mir){updateMir(dt);return}
 for(let n=1;n<=4;n++)if(pressed[n]||pressed['m'+(n-1)])want(n-1);
 if(P.swap)return;
 if(pressed.R){P.x=P.entry.x*T+8;P.y=P.entry.y*T+10;P.safe={x:P.x,y:P.y};P.roll=false;P.fly=P.air=P.dive=P.z=0}
 let ix=(keys.r?1:0)-(keys.l?1:0),iy=(keys.d?1:0)-(keys.u?1:0);const m=Math.hypot(ix,iy)||1;ix/=m;iy/=m;
 const moving=ix||iy;
 if(S.am==='ser'){const still=!moving&&P.atk<=0&&P.cd<=0&&!P.roll&&!(P.spin>0)&&P.fly<=0&&P.inv<=0&&P.hp<P.max;if(still){P.idleT=(P.idleT||0)+dt;if(P.idleT>2){P.rg=(P.rg||0)+dt*.5;if(P.rg>=1){P.rg-=1;P.hp=Math.min(P.max,P.hp+1);sfx.tink();burst(P.x,P.y-8,6,['#9ff8c8','#fff'],30,.4,-20)}}}else{P.idleT=0;P.rg=0}}
 if(moving&&P.atk<=0){if(ix&&!iy)P.dir=ix<0?'left':'right';else if(iy&&!ix)P.dir=iy<0?'up':'down';else if(!((P.dir==='left'&&ix<0)||(P.dir==='right'&&ix>0)||(P.dir==='up'&&iy<0)||(P.dir==='down'&&iy>0)))P.dir=ix<0?'left':'right'}
 const here=tileAt(P.x,P.y),swim=P.form===3&&water(here);
 // mergulho na flor
 if(P.dive>0){P.dive-=dt;if(P.dive<=0){P.fly=3.2;P.z=4;sfx.fly();burst(P.x,P.y,30,['#ffd45c','#ff8f5e','#a8e86a'],100,.8)}return}
 let usedB=false;
 if(pressed.b&&!P.fly&&!P.air){
  if(P.form===1&&dist(P.x,P.y,(P.x/T|0)*T+8,(P.y/T|0)*T+8)<12&&here==='F'){P.x=(P.x/T|0)*T+8;P.y=(P.y/T|0)*T+10;P.dive=.55;sfx.step();dust(P.x,P.y);return}
  usedB=interact();if(!usedB&&here==='F'&&P.form!==1)say('Só o Broto (2) cabe nessa flor',2);
 }
 if(dialog)return;
 if(S.eqB&&!S.items[S.eqB])S.eqB='';if(S.items.shield&&!S.eqB&&S.equip!=='shield')S.eqB='shield';
 if(P.form===0&&S.items.rbomb&&bombs.some(b=>b.r)&&((pressed.a&&S.equip!=='bomb')||(pressed.b&&!usedB&&S.eqB!=='bomb')))detonateRemote();
 if(pressed.a)attack('a');
 if(pressed.b&&!usedB&&(P.form===0||P.form===1))attack('b');
 P.shield=P.form===0&&!usedB&&P.atk<=0&&!!S.items.shield&&((S.eqB==='shield'&&keys.b)||(S.equip==='shield'&&keys.a));
 // escudo elétrico
 P.elec=P.form===3&&P.mp>1&&(keys.b||swim||P.atk>0);
 if(P.elec){P.mp-=dt*(keys.b?16:P.atk>0?10:4)*(S.am==='plu'?.7:1);if(keys.b||P.atk>0)for(const e of enemies)if(dist(P.x,P.y-7,e.x,e.y-7)<(e.k==='boss'?32:e.k==='zaaz'?26:19))damage(e,1,'elec');if(Math.random()<.4)burst(P.x+rnd(-11,11),P.y-8+rnd(-12,10),1,['#9ff8ff','#fff'],20,.2)}
 // rolamento
 if(P.form===2){
  if(keys.b&&!usedB&&!P.roll&&P.mp>10){P.roll=true;const[a,b]=DV[P.dir];P.rv={x:a*45,y:b*45}}
  if(P.roll&&!P.air&&(!keys.b||P.mp<=0))P.roll=false;
 }
 let vx=0,vy=0;
 if(P.spin>0){
  P.spin-=dt;const k=1-Math.max(0,P.spin)/.5,sp2=62+k*88;vx=P.sv.x*sp2;vy=P.sv.y*sp2;P.anim+=dt*26;strike(P.x,P.y-7,12,1,'spin');
  if(Math.random()<.7)parts.push({x:P.x+rnd(-7,7),y:P.y-6+rnd(-6,6),vx:-P.sv.x*30+rnd(-14,14),vy:-P.sv.y*30+rnd(-14,14),l:.4,c:Math.random()<.5?'#8fd65a':'#cfff9a',s:2,gr:0});
  if(P.spin<=0){P.spin=0;dust(P.x,P.y+2)}
 }else if(P.roll){
  if(!P.air){P.mp-=dt*13*(S.am==='plu'?.7:1);const[a,b]=moving?[ix,iy]:DV[P.dir];P.rv.x+=a*230*dt;P.rv.y+=b*230*dt;const s=Math.hypot(P.rv.x,P.rv.y);if(s>155){P.rv.x*=155/s;P.rv.y*=155/s}if(moving){const k=Math.pow(.15,dt);if(!ix)P.rv.x*=k;if(!iy)P.rv.y*=k}if(Math.random()<.5)dust(P.x,P.y+2);P.stepT-=dt;if(P.stepT<=0){P.stepT=.12;sfx.roll()}strike(P.x,P.y-7,11,2,'roll')}
  vx=P.rv.x;vy=P.rv.y;P.anim+=dt*Math.hypot(vx,vy)/9;
 }else{
  let sp=[72,64,50,66][P.form];if(swim)sp=S.fins?104:88;if(P.shield)sp=32;if(P.atk>0&&P.form!==1)sp*=.3;if(P.fly>0)sp=58;if(S.am==='plu')sp*=1.1;
  vx=ix*sp;vy=iy*sp;
  if(moving){P.anim+=dt*8;P.stepT-=dt;if(P.stepT<=0&&!P.fly){P.stepT=P.form===2?.36:.26;if(swim){sfx.splash();burst(P.x,P.y,5,['#cdf2ff','#fff'],30,.4)}else{sfx.step();dust(P.x-ix*4,P.y+2)}if(P.form===2){shake=Math.max(shake,.04);sfx.roll()}}}else P.anim=0;
 }
 if(!P.roll&&!(P.spin>0)){
  if(vx&&!vy&&blocked(P.x+vx*dt,P.y)){for(let n=1;n<=6;n++){let ok=0;for(const sg of[-1,1])if(!blocked(P.x+vx*dt,P.y+sg*n)){P.y+=sg*Math.min(n,70*dt);ok=1;break}if(ok)break}}
  if(vy&&!vx&&blocked(P.x,P.y+vy*dt)){for(let n=1;n<=6;n++){let ok=0;for(const sg of[-1,1])if(!blocked(P.x+sg*n,P.y+vy*dt)){P.x+=sg*Math.min(n,70*dt);ok=1;break}if(ok)break}}
 }
 if(!blocked(P.x+vx*dt,P.y))P.x+=vx*dt;else if(P.spin>0){P.spin=0;shake=.1;sfx.tink();burst(P.x+P.sv.x*5,P.y-6,6,['#cfff9a','#fff'],50,.25)}else if(P.roll){if(Math.abs(P.rv.x)>90){shake=.2;sfx.punch()}P.rv.x*=-.45}
 if(!blocked(P.x,P.y+vy*dt))P.y+=vy*dt;else if(P.spin>0){P.spin=0;shake=.1;sfx.tink();burst(P.x+P.sv.x*5,P.y-6,6,['#cfff9a','#fff'],50,.25)}else if(P.roll){if(Math.abs(P.rv.y)>90){shake=.2;sfx.punch()}P.rv.y*=-.45}
 // porta do chefe
 if(R.door&&!F('dr')&&dist(P.x,P.y,R.door[0]*T+8,R.door[1]*T+8)<19){if(R.door[2].every(n=>F(n))){setF('dr');sfx.solve();burst(R.door[0]*T+8,R.door[1]*T+8,30,['#ffd34d','#fff'],70);say('A porta do chefe se abriu!',3)}else say(R.door[3],1.5)}
 // voo e salto
 if(P.fly>0){P.fly-=dt;P.z=Math.min(18,P.z+dt*60)*(P.fly<.4?P.fly/.4:1);if(Math.random()<.25)parts.push({x:P.x+rnd(-8,8),y:P.y-20,vx:rnd(-10,10),vy:18,l:.7,c:'#8fd65a',s:2,gr:0});if(P.fly<=0){P.fly=0;P.z=0;dust(P.x,P.y)}}
 if(P.air>0){P.air-=dt;P.z=Math.sin(Math.PI*(1-P.air/.55))*20;if(P.air<=0){P.air=0;P.z=0;shake=.2;dust(P.x,P.y);sfx.punch()}}
 if(R.pick&&!S.masks[R.pick[0]]&&!P.fly&&!P.air&&dist(P.x,P.y-4,R.pick[1]*T+8,R.pick[2]*T+8)<12){startCut(R.pick[0],R.pick[1]*T+8,R.pick[2]*T+8);return}
 // saídas
 const ex=R.exits;let go=null;
 if(P.y<7&&ex.n)go=ex.n;else if(P.y>ROWS*T-3&&ex.s)go=ex.s;else if(P.x<5&&ex.w)go=ex.w;else if(P.x>COLS*T-5&&ex.e)go=ex.e;
 if(go){const f=P.form,r=P.roll;loadRoom(...go);P.form=f;return}
 P.x=clamp(P.x,4,COLS*T-4);P.y=clamp(P.y,5,ROWS*T-2);
 const c=tileAt(P.x,P.y);
 if(c==='Y'&&F('bd')&&S.blessAt<=0&&S.fragAt<=0&&!P.fly){const f=P.form;sfx.fly();burst(P.x,P.y-8,30,['#fff','#9ff8ff','#c070ff'],90,.7);loadRoom(...(R.back||[1,5,3]));P.form=f;return}
 if(c==='U'&&R.dropTo){const f=P.form;sfx.splash();burst(P.x,P.y-6,36,['#bfe8ff','#fff','#2a6ac0'],100,.8);loadRoom(...R.dropTo);P.form=f;shake=.4;return}
 if(c==='Q'&&wopen()){const f=P.form;sfx.fly();if(R.ruin)loadRoom(31,7,8);else loadRoom(12,7,1);P.form=f;return}
 if((c==='i'||c==='j')&&F('fd')&&P.form===3&&!P.fly&&!P.air){const cx=(c==='j'?1:-1)*38*dt;if(!blocked(P.x+cx,P.y))P.x+=cx}
 if(!P.air&&!P.fly){
  if(P.roll&&((c==='<'&&P.rv.x<-95)||(c==='>'&&P.rv.x>95))){P.air=.55;P.rv.x=Math.sign(P.rv.x)*150;P.rv.y=0;P.y=clamp(P.y,6*T+8,9*T-3);sfx.fly()}
  else if(water(c)){if(P.form!==3)fallBack(true)}
  else if(hazard(c))fallBack(false);
  else if(![[-6,-3],[6,-3],[0,-7],[0,4]].some(([a,b])=>hazard(tileAt(P.x+a,P.y+b))||water(tileAt(P.x+a,P.y+b))))P.safe={x:P.x,y:P.y};

  if(c==='H'&&!F('hv')){if(P.form===2){setF('hv');sfx.punch();setTimeout(sfx.solve,300);shake=.5;say('As grades se abriram!',3)}else say('Leve demais... precisa de peso (3)',1)}
 }
 const idle=!P.roll&&!P.elec;if(idle)P.mp+=dt*(S.amulet?15:9);P.mp=clamp(P.mp,0,S.mpMax||100);
}

/* ================= INIMIGOS ================= */
function moveEnemy(e,dx,dy){
 const ok=(x,y)=>{if(e.k==='jelly'){const c=tileAt(x,y);return c==='D'||c==='E'||c==='i'||c==='j'}if(e.v==='sea')return x>18&&x<COLS*T-18&&y>20&&y<ROWS*T-16&&[[-12,-4],[12,-4],[-12,2],[12,2]].every(([a,b])=>tileAt(x+a,y+b)==='W');const w=e.k==='boss'||e.k==='zaaz'?16:6,fl=e.k==='zaaz';return x>18&&x<COLS*T-18&&y>20&&y<ROWS*T-16&&![[-w,-4],[w,-4],[-w,2],[w,2]].some(([a,b])=>{const c=tileAt(x+a,y+b);return solid(c)||(!fl&&(hazard(c)||water(c)))})};
 let m=true;if(ok(e.x+dx,e.y))e.x+=dx;else m=false;if(ok(e.x,e.y+dy))e.y+=dy;else m=false;return m;
}
function updateEnemies(dt){
 for(const e of enemies){
  e.t+=dt;e.inv-=dt;const d=dist(e.x,e.y,P.x,P.y),a=Math.atan2(P.y-e.y,P.x-e.x);
  if(e.k==='slime'||e.k==='beetle'){const sp=e.k==='beetle'?22:28;if(d<75)moveEnemy(e,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);else{if(e.t>1.6){e.t=0;const r=rnd(0,6.28);e.vx=Math.cos(r)*18;e.vy=Math.sin(r)*18}if(!moveEnemy(e,e.vx*dt,e.vy*dt)){e.vx*=-1;e.vy*=-1}}}
  if(e.k==='jelly'){const wet=F('fd');if(wet&&d<80)moveEnemy(e,Math.cos(a)*24*dt,Math.sin(a)*24*dt);else if(wet)moveEnemy(e,Math.cos(e.t)*12*dt,Math.sin(e.t*1.3)*12*dt)}
  if(e.k==='spit'){e.shoot-=dt;if(e.shoot<=0&&d<120){e.shoot=2.4;sfx.tink();shots.push({x:e.x,y:e.y-8,vx:Math.cos(a)*68,vy:Math.sin(a)*68,l:3})}}
  if(e.k==='boss'){
   if(e.v==='fire'){
    if(e.stun>0){e.stun-=dt;if(e.stun<=0){e.shell=3;say('A armadura de pedra cresceu de novo!',2)}moveEnemy(e,Math.sin(e.t*5)*14*dt,0)}
    else{const sp=18+(e.mx-e.hp)*(14/e.mx);moveEnemy(e,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);e.shoot-=dt;if(e.shoot<=0){e.shoot=e.hp<e.mx/2?2.2:3;sfx.break();for(let k=-2;k<=2;k++){const b=a+k*.4;shots.push({x:e.x,y:e.y-6,vx:Math.cos(b)*62,vy:Math.sin(b)*62,l:3.5})}}}
   }else if(e.v==='air'){
    if(e.stun>0){e.stun-=dt;moveEnemy(e,Math.sin(e.t*8)*10*dt,0)}
    else{const sp=14+(e.mx-e.hp)*2;moveEnemy(e,Math.cos(a)*sp*dt,Math.sin(a)*sp*dt);e.shoot-=dt;if(e.shoot<=0){e.shoot=e.hp<e.mx/2?2:2.8;sfx.break();for(let k=-2;k<=2;k++){const b=a+k*.45;shots.push({x:e.x,y:e.y-6,vx:Math.cos(b)*60,vy:Math.sin(b)*60,l:3.5})}}}
   }else{
    e.cy-=dt;
    if(e.up){moveEnemy(e,Math.cos(a)*16*dt,Math.sin(a)*16*dt);e.shoot-=dt;if(e.shoot<=0){e.shoot=1.8;sfx.bubble();for(let k=-1;k<=1;k++){const b=a+k*.35;shots.push({x:e.x,y:e.y-6,vx:Math.cos(b)*66,vy:Math.sin(b)*66,l:3})}}
     if(e.cy<=0){e.up=false;e.cy=2.6;sfx.splash();burst(e.x,e.y-6,24,['#aee8ff','#fff'],70,.5,90)}}
    else{moveEnemy(e,Math.cos(a)*44*dt,Math.sin(a)*44*dt);if(e.cy<=0){e.up=true;e.cy=5;e.shoot=1;sfx.splash();shake=.3;burst(e.x,e.y-6,30,['#aee8ff','#fff'],90,.6,90);parts.push({ring:1,x:e.x,y:e.y-6,l:.4});if(d<26)hurt(1,e.x,e.y)}}
   }
  }
  if(e.k==='zaaz')zaazAI(e,dt);
  const hidden=(e.k==='jelly'&&!F('fd'))||hiddenBoss(e);
  if(!hidden&&!P.fly&&!P.air&&!P.roll&&!(P.spin>0)&&!P.fall&&P.dive<=0&&dist(P.x,P.y-6,e.x,e.y-6)<(e.k==='boss'?(e.stun>0?15:22):e.k==='zaaz'?(e.z>8?0:11):10)){if(!(P.elec&&keys.b))hurt(e.k==='boss'&&e.stun<=0?2:1,e.x,e.y)}
 }
 enemies=enemies.filter(e=>e.hp>0);
 for(const s of shots){
  s.x+=s.vx*dt;s.y+=s.vy*dt;s.l-=dt;
  if(s.mine){for(const e of enemies)if(!hiddenBoss(e)&&dist(s.x,s.y,e.x,e.y-7)<(e.k==='boss'?21:e.k==='zaaz'?13:10)){damage(e,1,s.arrow?'arrow':s.beam?'sword':'bubble',s.air);s.l=0}if(tileAt(s.x,s.y)==='k'||tileAt(s.x,s.y+4)==='k'){hitCrystal(s.x,tileAt(s.x,s.y)==='k'?s.y:s.y+4);s.l=0}if(tileAt(s.x,s.y)==='J'||tileAt(s.x,s.y+4)==='J'){jarsAt(s.x,s.y+(tileAt(s.x,s.y)==='J'?0:4),0);s.l=0}if(solid(tileAt(s.x,s.y+4)))s.l=0;if(s.l<=0)burst(s.x,s.y,8,['#aef4ff','#fff'],45,.3)}
  else{
   if(P.shield){const[a,b]=DV[P.dir];if(dist(s.x,s.y,P.x+a*7,P.y-7+b*7)<9&&s.vx*a+s.vy*b<0){s.l=0;sfx.tink();burst(s.x,s.y,10,['#fff','#ffd34d'],70,.3);continue}}
   if(dist(s.x,s.y,P.x,P.y-7)<7&&!P.fly&&!P.air){s.l=0;if(P.roll||P.elec&&keys.b){sfx.tink()}else hurt(1,s.x-s.vx,s.y-s.vy)}
   if(tileAt(s.x,s.y)==='#')s.l=0;
  }
 }
 shots=shots.filter(s=>s.l>0);
 for(const b of blades){b.t+=dt*1.45;const k=Math.sin(Math.PI*Math.min(b.t,1)),side=Math.sin(Math.PI*2*Math.min(b.t,1))*.5*b.s*30+k*b.s*10,u=Math.max(0,(b.t-.5)*2);b.x=b.ox+(P.x-b.ox)*u+b.dx*k*70-b.dy*side;b.y=b.oy+(P.y-7-b.oy)*u+b.dy*k*70+b.dx*side;
  for(const e of enemies)if(!b.hit.has(e)&&!hiddenBoss(e)&&dist(b.x,b.y,e.x,e.y-7)<(e.k==='boss'?22:e.k==='zaaz'?14:11)){b.hit.add(e);damage(e,1,'blade')}
  jarsAt(b.x,b.y,4);if(!b.sh.k&&tileAt(b.x,b.y)==='k'){b.sh.k=1;hitCrystal(b.x,b.y)}
  for(const o of drops)if(dist(b.x,b.y,o.x,o.y)<10){o.x=P.x;o.y=P.y}}
 blades=blades.filter(b=>b.t<1);
 for(const o of drops){o.t-=dt;if(S.am==='mag'&&o.t>0){const d=dist(P.x,P.y,o.x,o.y);if(d<84&&d>9){const a=Math.atan2(P.y-o.y,P.x-o.x),v=(110-d)*1.1;o.x+=Math.cos(a)*v*dt;o.y+=Math.sin(a)*v*dt}}if(dist(P.x,P.y,o.x,o.y)<10){o.t=0;sfx.item();if(o.k==='h')P.hp=Math.min(P.max,P.hp+2);else if(o.k[0]==='c'){S.cit=Math.min(999,S.cit+(+o.k.slice(1)));sfx.crys()}else P.mp=Math.min(S.mpMax||100,P.mp+40)}}
 drops=drops.filter(o=>o.t>0);
 for(const b of bombs){b.t-=dt;if(b.t<=0){b.dead=1;sfx.break();shake=.35;burst(b.x,b.y-4,40,['#fff','#ffcf45','#ff7a30','#444'],120,.6);parts.push({ring:1,x:b.x,y:b.y-4,l:.4});nestsAt(b.x,b.y-4,28,3);for(const e of enemies)if(!hiddenBoss(e)&&dist(b.x,b.y-4,e.x,e.y-7)<(e.k==='boss'?34:26))damage(e,3,'bomb');
  for(let dj=-2;dj<=2;dj++)for(let di=-2;di<=2;di++){const ii2=(b.x/T|0)+di,jj2=((b.y-4)/T|0)+dj;if(R.grid[jj2]&&R.grid[jj2][ii2]==='J')breakJar(ii2,jj2)}
  for(let dj=-1;dj<=1;dj++)for(let di=-1;di<=1;di++){const ii=(b.x/T|0)+di,jj=((b.y-4)/T|0)+dj;if(ii>=0&&ii<COLS&&jj>=0&&jj<ROWS&&R.grid[jj][ii]==='R'&&dist(ii*T+8,jj*T+8,b.x,b.y-4)<30){R.grid[jj][ii]=R.out?',':'.';burst(ii*T+8,jj*T+8,30,['#b08a6c','#7a5a4a','#e0c4a0'],100,.8,160);say('A rocha foi pelos ares!',2);setTimeout(sfx.solve,250)}}}}
 bombs=bombs.filter(b=>!b.dead);
}

/* ================= DESENHO ================= */
const img=(c,x,y)=>g.drawImage(c,Math.round(x),Math.round(y));
const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(Math.round(x),Math.round(y),w,h)};
function ell(x,y,rx,ry,c){g.fillStyle=c;x=Math.round(x);y=Math.round(y);for(let j=Math.floor(-ry);j<ry;j++){const k=(j+.5)/ry,w=Math.round(rx*Math.sqrt(Math.max(0,1-k*k)));if(w>0)g.fillRect(x-w,y+j,w*2,1)}}
function ring(x,y,rx,ry,c){const n=Math.max(12,(rx+ry)*4|0);for(let k=0;k<n;k++){const a=k/n*6.283;rect(x+Math.cos(a)*rx,y+Math.sin(a)*ry,1,1,c)}}
function line(x0,y0,x1,y1,c,s=1){const n=Math.ceil(Math.max(Math.abs(x1-x0),Math.abs(y1-y0)))||1;for(let k=0;k<=n;k++)rect(x0+(x1-x0)*k/n,y0+(y1-y0)*k/n,s,s,c)}
function glow(x,y,r,c){const gr=g.createRadialGradient(x,y,0,x,y,r);gr.addColorStop(0,c);gr.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=gr;g.fillRect(x-r,y-r,r*2,r*2)}
const shadow=(x,y,r)=>{ell(x,y+1,r,r*.42,'rgba(30,16,50,.22)');ell(x,y+1,r*.7,r*.28,'rgba(30,16,50,.22)')};
/* fonte bitmap 3x5, no mesmo tamanho de pixel dos sprites */
const FONT={A:'010101111101101',B:'110101110101110',C:'011100100100011',D:'110101101101110',E:'111100110100111',F:'111100110100100',G:'011100101101011',H:'101101111101101',I:'111010010010111',J:'001001001101010',K:'101101110101101',L:'100100100100111',M:'1000111011101011000110001',N:'10011101101110011001',O:'010101101101010',P:'110101110100100',Q:'010101101111011',R:'110101110101101',S:'011100010001110',T:'111010010010010',U:'101101101101111',V:'101101101101010',W:'1000110001101011101110001',X:'101101010101101',Y:'101101010010010',Z:'111001010100111',0:'111101101101111',1:'010110010010111',2:'110001010100111',3:'110001010001110',4:'101101111001001',5:'111100110001110',6:'011100111101111',7:'111001010010010',8:'111101111101111',9:'111101111001110','.':'000000000000010',',':'000000000010100','!':'010010010000010','?':'110001010000010',':':'000010000010000','-':'000000111000000','—':'000000111000000','(':'010100100100010',')':'010001001001010','/':'001001010100100',"'":'010010000000000','▼':'000111111010000'};
function glyph(ch){const d=ch.normalize('NFD'),b=d[0].toUpperCase(),m=FONT[b];return{m,w:m?m.length/5:2,acc:d.charCodeAt(1)}}
const textW=t=>[...t].reduce((n,c)=>n+glyph(c).w+1,-1);
function drawStr(x2,t,x,y,c){x2.fillStyle=c;for(const ch of t){const{m,w,acc}=glyph(ch);if(m)for(let i=0;i<m.length;i++)if(m[i]==='1')x2.fillRect(x+i%w,y+(i/w|0),1,1);
 const P2=(a,b)=>x2.fillRect(x+a,y+b,1,1);if(acc===769){P2(2,-2);P2(1,-1)}if(acc===768){P2(0,-2);P2(1,-1)}if(acc===770){P2(1,-2);P2(0,-1);P2(2,-1)}if(acc===771){P2(0,-1);P2(1,-2);P2(2,-2)}if(acc===807){P2(1,5);P2(0,6)}x+=w+1}}
const bigCache={};
function bigText(t,c){ // dobra a fonte e arredonda os cantos (Scale2x) mantendo pixel 1:1
 const k=t+c;if(bigCache[k])return bigCache[k];const w=textW(t)+2,h=11,a=canvas(w,h),ax=a.getContext('2d');drawStr(ax,t,1,3,'#fff');
 const s=ax.getImageData(0,0,w,h).data,A=(i,j)=>i<0||j<0||i>=w||j>=h?0:s[(j*w+i)*4+3]>0;
 return bigCache[k]=mk(w*2,h*2,p=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){const e=A(i,j),B=A(i,j-1),D=A(i-1,j),F=A(i+1,j),H=A(i,j+1);let q=[e,e,e,e];if(!e&&B!==H&&D!==F)q=[D===B?D:e,B===F?F:e,D===H?D:e,H===F?F:e];q.forEach((v,n)=>{if(v)p.d(i*2+n%2,j*2+(n>>1),c)})}})}
function text(t,x,y,s=7,c='#fff4d8',al='left'){
 if(s>=12){const b=bigText(t,c);g.drawImage(b,Math.round(al==='center'?x-b.width/2:x),Math.round(y-4));return}
 const w=textW(t);x=Math.round(al==='center'?x-w/2:al==='right'?x-w:x);y=Math.round(y)+1;drawStr(g,t,x+1,y+1,'#1b1030');drawStr(g,t,x,y,c)}
function wrapText(t,w){const out=[''];for(const word of t.split(' ')){const n=out[out.length-1]?out[out.length-1]+' '+word:word;if(textW(n)>w&&out[out.length-1])out.push(word);else out[out.length-1]=n}return out}

const tintA=(a,col,al)=>a.map(c=>tint(c,col,al));
const TH={t:{wall:WALL,floor:FLOOR,tg:'rgba(255,140,50,.28)',amb:'rgba(40,20,80,.2)'},
 '1':{wall:tint(WALL,'#2c8a3a',.3),floor:tintA(FLOOR,'#58b048',.2),tg:'rgba(190,255,130,.26)',amb:'rgba(30,50,60,.2)'},
 '2':{wall:tint(WALL,'#a02a12',.5),floor:tintA(FLOOR,'#c0502a',.32),tg:'rgba(255,110,40,.34)',amb:'rgba(70,20,10,.22)'},
 '3':{wall:tint(WALL,'#2a5ac8',.5),floor:tintA(FLOOR,'#3a8ae0',.3),tg:'rgba(110,230,255,.28)',amb:'rgba(10,30,90,.24)'},
 f:{wall:tint(WALL,'#5a1a9a',.55),floor:tintA(FLOOR,'#7a3ab8',.32),tg:'rgba(210,120,255,.3)',amb:'rgba(40,10,70,.26)'}};

/* ===== texturas v2 ===== */
let DECO=[];
const mkRng=sd=>{let q=sd;return()=>(q=(q*16807)%2147483647)/2147483647};
const PAL={t:{base:'#c9a878',hi:'#e2c898',lo:'#a98860',grout:'#8a6c48',ac:'#82a850',wall:'#6a5a78'},
 '1':{base:'#8aa070',hi:'#acc48c',lo:'#647a50',grout:'#3e5230',ac:'#4f9a48',wall:'#46663c'},
 '2':{base:'#7a4a42',hi:'#a46c5a',lo:'#523028',grout:'#2a1410',ac:'#ff7a2a',wall:'#5a2a22'},
 '3':{base:'#6a98b8',hi:'#90c4e0',lo:'#46708c',grout:'#243e58',ac:'#9ad8ff',wall:'#2c4c7c'},
 f:{base:'#6a4a90',hi:'#8e70b8',lo:'#483068',grout:'#24143a',ac:'#d090ff',wall:'#44286c'}};
function mkFloor(P,i){const r=mkRng(100+i*31);return tile(p=>{
 p.r(0,0,16,16,P.grout);
 for(let row=0;row<2;row++){const y0=row*8,sx=(row+(i>>1))%2?4:0;
  for(let bx=-1;bx<3;bx++){const x0=sx+bx*8,c=shade(P.base,.92+r()*.14);
   p.r(x0+1,y0+1,7,7,c);p.r(x0+1,y0+1,7,1,P.hi);p.r(x0+1,y0+1,1,7,shade(P.hi,.92));p.r(x0+1,y0+7,7,1,P.lo);p.r(x0+7,y0+1,1,7,P.lo);
   if(r()<.5)p.d(x0+2+(r()*4|0),y0+2+(r()*4|0),shade(P.base,1.12));if(r()<.4)p.d(x0+2+(r()*4|0),y0+3+(r()*3|0),shade(P.base,.8))}}
 if(i===2){p.r(3,4,1,4,P.lo);p.r(4,7,3,1,P.lo);p.r(6,8,1,2,P.lo);if(P.ac==='#ff7a2a')p.d(4,6,P.ac)}
 if(i===3){if(P.ac==='#ff7a2a'){p.r(9,10,3,1,'#ff7a2a');p.d(10,9,'#ffd060')}else{p.e(5,11,3,1.6,P.ac);p.d(4,10,shade(P.ac,1.3))}}
})}
function mkWallFace(P,i){const r=mkRng(200+i*13);return tile(p=>{
 p.r(0,0,16,16,shade(P.wall,.55));
 for(let row=0;row<3;row++){const y0=row*5,sx=(row+i)%2?4:0;for(let bx=-1;bx<3;bx++){const x0=sx+bx*8,c=shade(P.wall,.95+r()*.2);
  p.r(x0+1,y0+1,7,4,c);p.r(x0+1,y0+1,7,1,shade(P.wall,1.45));p.r(x0+7,y0+1,1,4,shade(P.wall,.75));p.r(x0+1,y0+4,7,1,shade(P.wall,.72))}}
 p.r(0,15,16,1,shade(P.wall,.35));p.r(0,13,16,2,shade(P.wall,.5));
 if(P.ac!=='#ff7a2a'&&i)p.e(3+(r()*8|0),1,3,1.6,P.ac);
 if(P.ac==='#ff7a2a'&&i)p.r(5,6,3,1,'#ff7a2a');
})}
function mkWallTop(P,i){const r=mkRng(300+i*7);return tile(p=>{p.r(0,0,16,16,shade(P.wall,.42));for(let k=0;k<22;k++)p.d(r()*16|0,r()*16|0,shade(P.wall,.55+r()*.3));p.r(0,15,16,1,shade(P.wall,.3))})}
const mkGrass=(i,fl)=>{const r=mkRng(500+i*19);return tile(p=>{p.r(0,0,16,16,'#63b24c');
 for(let k=0;k<5;k++)p.e(r()*16|0,r()*16|0,3+(r()*2|0),2,'#5aa844');for(let k=0;k<5;k++)p.e(r()*16|0,r()*16|0,2,1.5,'#74c456');
 for(let k=0;k<20;k++)p.d(r()*16|0,r()*16|0,['#56a044','#78c658','#6dbc50','#4c9440'][r()*4|0]);
 for(let k=0;k<3;k++){const x=r()*13|0,y=r()*12|0;p.d(x,y+1,'#3f8638');p.d(x+1,y,'#a2dc68');p.d(x+2,y+1,'#3f8638')}
 const fc=[null,null,null,['#fff3f8','#ffc83c'],['#ff7fa0','#ffd0da'],['#ffe05a','#fff6b0']][i%6];
 if(fl){for(let k=0;k<4;k++){const x=1+(r()*13|0),y=1+(r()*13|0),c=[['#ff5a7a','#ffd0da'],['#ffe05a','#fff6b0'],['#fff3f8','#ffc83c'],['#a888ff','#e8d8ff']][k];p.d(x,y,c[0]);p.d(x+1,y,c[0]);p.d(x,y+1,c[0]);p.d(x+1,y+1,c[1])}}
 else if(fc){const x=3+(r()*8|0),y=3+(r()*8|0);p.d(x,y,fc[0]);p.d(x+1,y,fc[0]);p.d(x,y+1,fc[0]);p.d(x-1,y+1,fc[0]);p.d(x,y+2,fc[0]);p.d(x,y+1,fc[1])}})};
const GRASS6=[0,1,2,3,4,5].map(i=>mkGrass(i,false)),FGRASS=[0,1,2].map(i=>mkGrass(10+i,true));
const COBBLE=[0,1].map(i=>{const r=mkRng(700+i);return tile(p=>{p.r(0,0,16,16,'#8a806c');
 for(let row=0;row<3;row++){const y0=row*5+(row?0:0),sx=(row+i)%2?3:0;for(let bx=-1;bx<3;bx++){const w=5+(r()*2|0),x0=sx+bx*6,c=shade('#c4baa4',.9+r()*.2);p.r(x0+1,y0+1,w,4,c);p.r(x0+1,y0+1,w,1,'#e0d8c4');p.r(x0+1,y0+4,w,1,'#a09680')}}
 p.d(2,14,'#6a9c4c');p.d(9,15,'#6a9c4c')})});
const PLANK=[0,1].map(i=>tile(p=>{p.r(0,0,16,16,'#6a4a2a');for(let k=0;k<4;k++){const y=k*4;p.r(0,y,16,3,['#b08450','#a87a48','#b88c58','#a47644'][(k+i)%4]);p.r(0,y,16,1,'#c8a070');p.r(0,y+3,16,1,'#6a4a2a');p.d(1,y+1,'#4a3220');p.d(14,y+1,'#4a3220');p.r(4+k*3,y+1,3,1,'#9a6c3c')}}));
const HEDGE=[0,1].map(i=>{const r=mkRng(900+i);return tile(p=>{p.r(0,0,16,16,'#235a2c');for(let k=0;k<12;k++)p.ball(r()*16|0,r()*14|0,3.6,3,k%3?'#318040':'#4a9c4c');for(let k=0;k<14;k++)p.d(r()*16|0,r()*14|0,'#8fd070');p.r(0,13,16,3,'#16401e')})});
const TREE=[0,1].map(a=>mk(24,32,p=>{p.r(9,18,6,13,'#7a4a2a');p.r(9,18,2,13,'#9a6a3a');p.r(13,18,2,13,'#5a3418');p.e(12,31,6,1.5,'#5a3418');
 p.ball(12,12,11,10,'#2f8a40');p.ball(7,10,6,5,'#3fa04c');p.ball(17,9,6,5,'#3fa04c');p.ball(12,6,6,5,'#58b858');p.ball(9,5,3,2.5,'#8fd878');
 p.e(12,19,9,2.5,'#256a34');if(a)for(const[x,y]of[[6,13],[16,15],[11,9],[19,10],[9,17]]){p.d(x,y,'#ff4c4c');p.d(x+1,y,'#c02a2a');p.d(x,y-1,'#ffb0b0')}}));
const HOUSE=['#c4503a','#4a6ab8'].map((rc,v)=>mk(48,46,p=>{
 p.r(2,22,44,22,'#ecdcb4');p.r(2,22,44,2,'#c8b88c');p.r(2,42,44,2,'#a89868');for(const x of[2,22,44])p.r(x,22,2,22,'#8a5a38');p.r(2,32,44,1,'#8a5a38');
 p.r(20,30,9,14,'#6a4020');p.r(21,31,7,13,'#8a5a30');p.r(22,32,2,12,'#a87a44');p.d(26,38,'#ffd34d');
 for(const x of[7,33]){p.r(x,27,9,8,'#5a3a1c');p.r(x+1,28,7,6,'#9ad8ff');p.r(x+1,28,3,3,'#d8f4ff');p.r(x+4,28,1,6,'#5a3a1c');p.r(x+1,31,7,1,'#5a3a1c');p.r(x-1,35,11,2,'#8a5a38');p.d(x+1,34,'#ff7fa0');p.d(x+4,34,'#ffd34d')}
 for(let k=0;k<22;k++){const hw=Math.min(24,10+k*1.4),x0=Math.round(24-hw);p.r(x0,k,Math.round(hw*2),1,k%4===3?shade(rc,.7):shade(rc,1.05-k*.006));if(k%4===0)for(let x=x0+2;x<24+hw-2;x+=4)p.d(x,k+1,shade(rc,.8))}
 p.r(0,21,48,2,shade(rc,.55));p.r(34,0,6,10,'#8a6a5a');p.r(34,0,6,2,'#a88a7a');p.r(33,0,8,1,'#5a4034')}));
const STALL=['#e04a4a','#4a8ae0','#e0a030'].map(ac=>mk(16,24,p=>{p.r(1,13,14,9,'#a8743c');p.r(1,13,14,2,'#c8945c');p.r(1,21,14,2,'#6a4420');p.r(1,8,1,14,'#6a4420');p.r(14,8,1,14,'#6a4420');
 for(let x=0;x<16;x++)p.r(x,2,1,6,x%4<2?ac:'#fff4e0');p.r(0,8,16,2,shade(ac,.7));
 for(let k=0;k<4;k++)p.ball(3+k*3,12,1.8,1.8,['#ff5a4a','#ffd34d','#7ad05a','#ff9a3a'][(k+ac.length)%4])}));
const FENCE=tile(p=>{p.r(0,6,16,2,'#c8945c');p.r(0,11,16,2,'#c8945c');p.r(0,6,16,1,'#e8b880');for(const x of[1,11]){p.r(x,3,3,12,'#a8743c');p.r(x,3,1,12,'#c8945c');p.r(x,3,3,1,'#e8b880')}});
const JARBIG=mk(12,14,p=>{p.r(3,0,6,2,'#8a5a30');p.ball(6,8,5.5,5.5,'#c4743c');p.r(2,6,8,1,'#8a4a24');p.r(2,10,8,1,'#8a4a24');p.d(4,6,'#f0b878');p.d(4,7,'#f0b878');p.r(4,2,4,1,'#6a3a1c')});
const deco=(x0,y0,w,h,y,fn)=>({x0,x1:x0+w,y0,y,fn});
for(const z of['t','1','2','3','f']){const P=PAL[z];Object.assign(TH[z],{floor:[0,1,2,3].map(i=>mkFloor(P,i)),wallF:[0,1].map(i=>mkWallFace(P,i)),wallT:[0,1].map(i=>mkWallTop(P,i))})}
Object.assign(PAL,{r:{base:'#6a5a7a',hi:'#8a7a9a',lo:'#4a3a5a',grout:'#2a1a3a',ac:'#9a6aca',wall:'#4a3a5e'},
 c1:{base:'#7a8078',hi:'#9aa098',lo:'#585e58',grout:'#2c302c',ac:'#8a7a5a',wall:'#3e443e'},
 c2:{base:'#4a3a3e',hi:'#6a565a',lo:'#2e2226',grout:'#140c10',ac:'#ff7a2a',wall:'#2e2024'},
 c3:{base:'#a8c8d8',hi:'#e0f4ff',lo:'#7aa0b8',grout:'#5a7a94',ac:'#ffffff',wall:'#3a5a78'},
 a:{base:'#5a4a8a',hi:'#9a8ada',lo:'#3a2a6a',grout:'#1a1040',ac:'#9ff8ff',wall:'#2a1a5a'}});
const TH2={r:{tg:'rgba(180,120,255,.2)',amb:'rgba(60,20,90,.2)'},c1:{tg:'rgba(200,200,160,.18)',amb:'rgba(30,30,40,.3)'},c2:{tg:'rgba(180,70,40,.2)',amb:'rgba(40,12,20,.3)'},c3:{tg:'rgba(180,230,255,.25)',amb:'rgba(20,50,90,.25)'},a:{tg:'rgba(255,255,255,.25)',amb:'rgba(30,10,70,.3)'}};
for(const z in TH2){const P2=PAL[z];TH[z]=Object.assign({wall:TH.t.wall},TH2[z],{floor:[0,1,2,3].map(i=>mkFloor(P2,i)),wallF:[0,1].map(i=>mkWallFace(P2,i)),wallT:[0,1].map(i=>mkWallTop(P2,i))})}
TH.q=TH.r;TH.n1=TH['1'];TH.n2=TH['2'];TH.n3=TH['3'];
const RGRASS=GRASS6.map(c=>tint(tint(c,'#8a7040',.55),'#2a1040',.28)),RCOB=COBBLE.map(c=>tint(c,'#5a4a78',.5)),RHEDGE=HEDGE.map(c=>tint(c,'#3a1a50',.6)),DTREE=TREE.map(c=>tint(tint(c,'#7a5a38',.65),'#201030',.3)),RHOUSE=HOUSE.map(c=>tint(c,'#302040',.5));
const ZAAZA=zaazSpr(true);
const wopen=()=>R.ruin?S.astralOpen:S.wellOpen;
function waterFx(x,y,i,j){const G=R.grid,nb=(a,b)=>water(G[j+b]&&G[j+b][i+a]);
 if(!nb(-1,0))rect(x,y,1,16,'rgba(212,248,255,.85)');if(!nb(1,0))rect(x+15,y,1,16,'rgba(212,248,255,.85)');if(G[j+1]&&!nb(0,1))rect(x,y+14,16,2,'rgba(212,248,255,.7)');
 const w=Math.sin(time*1.5+i*1.7+j*2.3);if(w>.4)rect(x+4+(w*3|0),y+10,5,1,'rgba(180,240,255,.35)');
 if(R.out&&(i*7+j*3)%9===0){const k=Math.sin(time+i)*.6;ell(x+8,y+8+k,4,2.4,'#3f9a48');rect(x+8,y+6,1,2,'#2a7a38');if((i+j)%2)ell(x+10,y+7+k,1.5,1.2,'#ff9ac0')}}
function drawTitleBG(){const t=time;skyBG([10,6,34],[104,44,96]);starsBG(t,70);
 ell(196,34,17,17,'#f0e8d0');ell(191,29,3,3,'#d8d0b0');ell(201,40,4,4,'#d8d0b0');
 g.globalCompositeOperation='lighter';glow(196,34,44,'rgba(255,240,200,.16)');glow(40,60,34,'rgba(255,220,100,.28)');g.globalCompositeOperation='source-over';star4(40,60,6+Math.sin(t*3),'#ffe066','#fff');
 for(let x=0;x<240;x++){const h=122+Math.sin(x/23)*8+Math.sin(x/7)*2|0;rect(x,h,1,176-h,'#2a1a48');rect(x,h,1,1,'#4a3270')}
 for(const[x,w,h]of[[150,16,10],[170,12,8],[188,18,12],[210,14,9]]){rect(x,136-h,w,h,'#0e0620');for(let k=0;k<w+2;k++){const r=Math.max(0,(w/2+2)-Math.abs(k-w/2))*.7|0;rect(x-1+k,136-h-r,1,r,'#0e0620')}rect(x+w/2-1,136-h+3,3,3,Math.floor(t*1.3+x)%7?'#ffcf5a':'#7a5a2a')}
 for(let x=0;x<240;x++){const h=142+Math.sin(x/13+1)*5|0;rect(x,h,1,176-h,'#160c2c')}
 rect(0,0,240,176,'rgba(10,4,24,.28)')}
function drawWell(){const cx=120,cy=82;
 rect(98,52,3,32,'#7a4a2a');rect(139,52,3,32,'#7a4a2a');rect(96,50,48,4,'#9a6a3a');rect(96,50,48,1,'#c89a5a');
 ell(cx,cy+4,25,14,'#4a3d60');ell(cx,cy+2,24,13,'#8a7aa0');ell(cx,cy,24,12,'#a89cc4');
 for(let k=0;k<14;k++){const a=k*.45;rect(cx+Math.cos(a)*21,cy+Math.sin(a)*10,2,1,'#7a6a98')}
 ell(cx,cy+1,19,9,'#4a3d60');
 if(wopen()){ell(cx,cy+1,17,8,'#14082a');for(let k=0;k<4;k++)rect(cx-12+k*2,cy-3+k*2,24-k*4,2,['#5a3a9a','#4a2a8a','#3a1a7a','#2a0a5a'][k]);g.globalCompositeOperation='lighter';glow(cx,cy,32+Math.sin(time*4)*3,'rgba(180,100,255,.4)');g.globalCompositeOperation='source-over'}
 else{ell(cx,cy+1,17,8,'#1c4a8a');ell(cx,cy+1,12,5,'#2a6ac0');rect(cx-6+Math.sin(time*2)*3,cy,5,1,'#9ad8ff');rect(cx+2,cy+2,3,1,'#9ad8ff');
  rect(cx,54,1,16,'#c8a878');rect(cx-3,70,7,5,'#6a4a2a');rect(cx-3,70,7,1,'#9a7a4a')}}
const FXD={
 cave(){const cx=120;ell(cx,10,36,22,'#4a4a3a');ell(cx,8,32,18,'#5e5e48');for(const[a,b,w]of[[-26,6,5],[-18,12,4],[16,3,6],[24,10,5],[-6,0,7],[8,2,5]])ell(cx+a,b,w,3,'#4a8a3a');
  ell(cx,17,13,15,'#0a0610');ell(cx,19,9,11,'#000');for(let k=-4;k<=4;k++){const sw=Math.sin(time*1.5+k)*1.5;rect(cx+k*6+sw,0,2,12+Math.abs(k)%3*5,k%2?'#6a4a2a':'#3a7a3a');rect(cx+k*6+sw,10+Math.abs(k)%3*5,3,2,'#8aca5a')}
  g.globalCompositeOperation='lighter';glow(cx,22,16,'rgba(120,255,160,.12)');g.globalCompositeOperation='source-over'},
 fort(){const D='#26262e',L='#3a3a46',H='#5a5a6a';
  for(const[x0,x1]of[[0,96],[144,240]]){rect(x0,0,x1-x0,64,D);for(let j=0;j<64;j+=8)rect(x0,j,x1-x0,1,L);for(let i=x0;i<x1;i+=16){rect(i+((i/16|0)%2)*8,0,1,64,L)}rect(x0,62,x1-x0,2,'#14141a')}
  for(const tx of[8,168]){rect(tx,0,64,64,'#1e1e26');rect(tx,0,64,3,H);for(let i=0;i<64;i+=16)rect(tx+i,0,8,6,'#14141a');for(const wx of[tx+12,tx+44]){rect(wx,18,8,14,'#0a0610');rect(wx+1,19+0,6,12,Math.floor(time*3+wx)%3?'#ff7a1a':'#ffb040');rect(wx+3,19,2,12,'#0a0610')}}
  rect(92,0,56,16,D);rect(92,14,56,3,H);for(let k=0;k<7;k++)rect(96+k*7,14,3,Math.min(30,8+k%2*0+16),'#6a6a84');rect(96,30,48,2,'#6a6a84');
  rect(92,0,5,64,L);rect(143,0,5,64,L);rect(120,2,8,8,'#c0392b');rect(122,4,4,4,'#ffd34d')},
 chapel(){const x=128,y=48;rect(x,y+16,48,32,'#8a8a98');for(let j=0;j<32;j+=6)rect(x,y+16+j,48,1,'#6a6a7a');for(let k=0;k<12;k++)rect(x-2+k*2,y+16-k*1.3,52-k*4,2,'#6a4a5a');rect(x-2,y+14,52,2,'#4a3a4a');rect(x+18,y+26,12,22,'#3a2a30');ell(x+24,y+27,6,6,'#3a2a30');rect(x+23,y+30,2,18,'#1c1018');
  rect(x+34,y+4,12,16,'#9a9aa8');rect(x+34,y+4,12,2,'#c0c0d0');ell(x+40,y+12,3,3,'#ffd34d');rect(x+39,y-6,2,9,'#d8d8e8');rect(x+36,y-3,8,2,'#d8d8e8');rect(x+5,y+26,6,9,'#14141e');ell(x+8,y+26,3,3,'#14141e');
  for(const k of[0,1,2,3,4,5])rect(x+2+k*8,y+46,4,2,'#4a8a3a');rect(x,y+46,48,3,'#6a6a7a');ell(x+24,y+52,26,3,'rgba(160,230,255,.35)')}};
function drawTiles(){
 const th=TH[R.z],fl=F('fd');DECO=[];
 for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){
  const c=R.grid[j][i],x=i*T,y=j*T,v=(i*7+j*13+room*3)%11,vi=v<7?v%2:v<9?2:3;
  if(c==='#'){const bl=R.grid[j+1]&&R.grid[j+1][i];if(R.out)img((R.ruin?RHEDGE:HEDGE)[(i+j)%2],x,y);else img(bl&&bl!=='#'?th.wallF[(i+j)%2]:th.wallT[(i*3+j)%2],x,y);continue}
  const grassy=c==='Ö'||c==='Ø'||c==='Å'||c==='§'||c===','||c==='T'||c==='h'||c==='f'||c==='s'||c==='J'||c===';'||c==='b'||c==='u'||c==='N'||c==='n'||c==='O'||c==='Q'||(R.out&&(c==='V'||c==='R'||c==='F'||c==='Y'||c==='K'||c==='U'));
  if(c===':')img((R.ruin?RCOB:COBBLE)[v%2],x,y);else if(c==='p')img(PLANK[v%2],x,y);else if(c===';')img(FGRASS[v%3],x,y);else if(grassy)img((R.ruin?RGRASS:GRASS6)[v%6],x,y);else img(th.floor[vi],x,y);
  const up=R.grid[j-1]&&R.grid[j-1][i];
  if(up==='#'&&!hazard(c)&&c!=='W'){rect(x,y,16,3,'rgba(20,10,40,.3)');rect(x,y+3,16,2,'rgba(20,10,40,.14)')}
  if(R.grid[j][i-1]==='#'&&!hazard(c))rect(x,y,2,16,'rgba(20,10,40,.15)');if(R.grid[j][i+1]==='#'&&!hazard(c))rect(x+14,y,2,16,'rgba(20,10,40,.15)');
  if(c==='T')DECO.push(deco(x-4,y-16,24,32,y+16,()=>{shadow(x+8,y+14,9);img((R.ruin?DTREE:TREE)[(i+j)%2],x-4,y-16)}));
  if(c==='h'&&R.grid[j][i-1]!=='h'&&up!=='h')DECO.push(deco(x,y-14,48,46,y+32,()=>img((R.ruin?RHOUSE:HOUSE)[(i+j)%2],x,y-14)));
  if(c==='s')DECO.push(deco(x,y-8,16,24,y+16,()=>{shadow(x+8,y+14,8);img(STALL[(i+j)%3],x,y-8)}));
  if(c==='f')img(FENCE,x,y);
  if(c==='M'){const z=R.z,pu=Math.sin(time*3+i+j);
   if(z==='c3'){rect(x,y,16,16,'#7ab8d8');rect(x,y,16,2,'#e0f8ff');rect(x,y+14,16,2,'#4a88b0');rect(x+2,y+3,5,1,'#fff');rect(x+8,y+9,5,1,'#d8f0ff');rect(x+4,y+5,1,6,'#b8e0f4');rect(x+11,y+2,1,5,'#b8e0f4')}
   else if(z==='c2'){rect(x,y,16,16,'#1e1624');rect(x+1,y+1,14,14,'#2e2438');rect(x+2,y+2,12,1,'#4a3a5a');rect(x+3,y+6,10,1,'#ff7a1a');rect(x+7,y+7,1,6,'#ff7a1a')}
   else{rect(x,y,16,16,'#1c1c18');for(let k=0;k<4;k++){rect(x+2+k*4,y+3+(k%2)*3,2,12-(k%2)*3,'#3a3a2e');rect(x+3+k*4,y+1+(k%2)*3,1,4,'#5a5a44')}}
   g.globalCompositeOperation='lighter';rect(x,y,16,16,`rgba(150,60,220,${(.12+.08*pu).toFixed(3)})`);g.globalCompositeOperation='source-over'}
  if(c==='J'){shadow(x+8,y+14,6);img(JARBIG,x+2,y+1)}
  if(c==='P'||(c==='D'&&!fl)){rect(x,y,16,16,'#1d1233');rect(x+2,y+9,3,1,'#33234f');rect(x+10,y+4,2,1,'#33234f');if(up&&up!==c){rect(x,y,16,5,c==='D'?'#6a7d9a':'#7a5f58');rect(x,y+5,16,2,'#46345a');rect(x+4,y,1,5,'#46345a')}}
  if(water(c)){rect(x,y,16,16,'#2f82cc');rect(x,y+8,16,8,'#2874bc');for(let k=0;k<2;k++){const wx=(i*5+k*8+time*(6+k*3))%13,wy=3+k*8+Math.sin(time*2+i+k)*1.5;rect(x+wx,y+wy,4,1,'#7fd4f2');rect(x+wx+1,y+wy-1,2,1,'#d4f8ff')}if(up&&!water(up))rect(x,y,16,2,'#d4f8ff');waterFx(x,y,i,j)}
  if((c==='E'||c==='i'||c==='j')&&!fl){rect(x,y,16,16,'rgba(50,110,150,.3)');rect(x+3,y+5,2,1,'#e8dcc0');rect(x+10,y+11,2,1,'#e8dcc0');rect(x+6,y+12,1,1,'#ff9ab0')}
  if((c==='i'||c==='j')&&fl){const dr=c==='j'?1:-1;for(let k=0;k<2;k++){const ax=x+(((k*8+time*18*dr)%16)+16)%16;rect(ax,y+7,4,1,'rgba(225,250,255,.9)');rect(ax+(dr>0?3:0),y+6,1,3,'rgba(225,250,255,.9)')}}
  if(c==='Z'&&R.z==='c2'){rect(x,y,16,16,'#2a1418');rect(x+2,y+3,5,2,'#4a2428');rect(x+9,y+9,5,2,'#4a2428');if((i*3+j*5+Math.floor(time*2))%5===0)rect(x+5,y+7,3,2,'#ff7a2a');if(up&&up!=='Z')rect(x,y,16,2,'#5a2a2a')}else if(c==='Z'){rect(x,y,16,16,'#9a2208');for(let k=0;k<3;k++){const wx=(i*5+k*7+time*(5+k*2))%12,wy=2+k*5+Math.sin(time*2+i+k*2)*1.2;rect(x+wx,y+wy,5,2,'#ff8a1e');rect(x+wx+1,y+wy,3,1,'#ffd860')}if(up&&up!=='Z')rect(x,y,16,2,'#ff5a14');if((i*5+j*3)%4===0){const q=Math.sin(time*.8+i+j)*.5;rect(x+4,y+6+q,6,3,'#4a1208');rect(x+5,y+6+q,3,1,'#7a2a14')}}
  if(c==='^'){rect(x,y,16,16,'#5c4a72');for(const[a,b]of[[1,2],[9,2],[5,9],[13,9]]){rect(x+a,y+b+4,3,2,'#9a9cb8');rect(x+a+1,y+b,1,4,'#e8eaff')}}
  if(c==='R'){shadow(x+8,y+13,8);img(ROCK,x,y)}
  if(c==='b'){shadow(x+8,y+13,8);img(BUSH,x,y)}
  if(c==='u'){shadow(x+8,y+13,8);g.globalCompositeOperation='lighter';glow(x+8,y+8,14+Math.sin(time*4+i)*2,'rgba(200,60,255,.3)');g.globalCompositeOperation='source-over';img(NEST[Math.floor(time*2+i)%2],x,y-1)}
  if(c==='F'){glow(x+8,y+8,16,'rgba(255,190,90,.35)');img(FLOWER,x-2,y-1+Math.sin(time*3+i))}
  if(c==='N'){shadow(x+8,y+14,7);img(elder,x-2,y-9+(Math.sin(time*2)>0?1:0));if(!dialog&&(!S.seen['sabio'+phase()]||qReady('sabio')))text('!',x+8,y-17+Math.sin(time*5),9,'#ffd34d','center')}
  if(c==='n'&&R.npc){const id=R.npc[i+','+j];if(id){if(id==='dev2'){g.globalCompositeOperation='lighter';glow(x+8,y+2+Math.sin(time*3)*2,15,'rgba(120,255,255,'+(.35+.15*Math.sin(time*5)).toFixed(2)+')');g.globalCompositeOperation='source-over'}
  shadow(x+8,y+14,6);img(NPCS[id][Math.floor(time*2+i)%2],x+1,y-6+(id==='dev2'?Math.round(Math.sin(time*3)*2):0));if(!dialog&&(!S.seen[id+phase()]||qReady(id)))text('!',x+8,y-14+Math.sin(time*5),9,'#ffd34d','center')}}
  if(c==='Ö'){const on=S.owl&&S.owl[room];shadow(x+8,y+14,6);rect(x+3,y+4,10,10,'#7a7a8e');rect(x+4,y+3,8,2,'#9a9aae');rect(x+3,y+2,2,3,'#8a8a9e');rect(x+11,y+2,2,3,'#8a8a9e');rect(x+5,y+14,6,1,'#5a5a6e');
   ell(x+5.5,y+7.5,2,2,on?'#ffe066':'#3a3a4a');ell(x+10.5,y+7.5,2,2,on?'#ffe066':'#3a3a4a');rect(x+7,y+9,2,2,on?'#ffb84d':'#5a5a6e');if(on){glow(x+8,y+8,14,'rgba(255,224,102,.3)')}}
  if(c==='Ø'){g.globalCompositeOperation='lighter';glow(x+8,y+4+Math.sin(time*3)*2,18,'rgba(160,120,255,.4)');g.globalCompositeOperation='source-over';const yy=y+Math.round(Math.sin(time*3)*2);ell(x+8,yy+6,6,7,'#dcd0ff');rect(x+2,yy+9,12,5,'#dcd0ff');for(let k=0;k<3;k++)rect(x+2+k*4,yy+14,2,2,'#dcd0ff');ell(x+6,yy+5,1.3,1.8,'#2c2348');ell(x+10,yy+5,1.3,1.8,'#2c2348');ell(x+8,yy+9,1.5,1.2,'#2c2348');if(!dialog&&!S.otama&&S.f.q8bd)text('!',x+8,y-10+Math.sin(time*5),9,'#ffd34d','center')}
  if(c==='Å'){const on=F('alt');rect(x+2,y+10,12,5,'#5a5a78');rect(x+4,y+6,8,5,'#7a7aa0');g.globalCompositeOperation='lighter';glow(x+8,y+3,on?20:12,on?'rgba(255,240,160,.5)':'rgba(120,230,255,.35)');g.globalCompositeOperation='source-over';rect(x+6,y-2,4,8,on?'#ffe066':'#7af0ff');rect(x+7,y-4,2,3,on?'#fff4b0':'#c8fdff');
   if(!on)['d','r','u','d','r','u'].forEach((k,n)=>arrow(x-40+n*14+6,y-26,k,'#9ff8ff'))}
  if(c==='§'){const on=S.f.seal3;rect(x,y,16,16,'#3a3450');rect(x+1,y+1,14,14,on?'#2a2640':'#554e72');rect(x+3,y+3,10,10,on?'#1d1a2e':'#3a3450');if(!on){rect(x+7,y+4,2,8,'#9ff8ff');rect(x+4,y+7,8,2,'#9ff8ff');glow(x+8,y+8,12,'rgba(120,230,255,.25)')}else rect(x+3,y+3,10,10,'#120e22')}
  if(c==='V'){shadow(x+8,y+13,7);rect(x+3,y+9,10,5,'#4a3d60');rect(x+4,y+9,8,2,'#8a76a8');line(x+7,y+9,x+(F('lv')?12:2),y+2,'#c98a4a',2);ell(x+(F('lv')?13:3),y+2,2.5,2.5,F('lv')?'#62e07a':'#ff5a68')}
  if(c==='G'||c==='B'||c==='X'){const open=c==='G'?F('lv'):c==='B'?F('hv'):enemies.length===0;if(open){for(let k=2;k<16;k+=4)rect(x+k,y+13,2,2,'#4a4660')}else{rect(x,y+1,16,3,'#6a6488');for(let k=1;k<16;k+=4){rect(x+k,y+1,3,14,'#524c72');rect(x+k,y+1,1,14,'#b8b4d8')}}}
  if(c==='L'){if(F('dr')){rect(x+1,y,14,16,'#241634')}else{rect(x,y,16,16,'#8a3a52');rect(x+2,y+2,12,14,'#b04c60');rect(x+7,y,2,16,'#5c2440');ell(x+8,y+8,4,4,'#ffd34d');rect(x+7,y+7,2,4,'#5c2440')}}
  if(c==='g'){if(F('k')){rect(x+2,y+11,12,4,'#6a5a7a');rect(x+4,y+9,4,3,'#7a6a8a')}else{rect(x,y,16,16,'#6a5a7a');rect(x,y,16,2,'#9a8aaa');rect(x,y+14,16,2,'#4a3a5a');rect(x+7,y+2,2,12,'#3a2a4a');ell(x+8,y+8,3,3,'#ff9030');ell(x+8,y+8,1.5,1.5,'#ffe060')}}
  if(c==='k'){const on=R.z==='3'?fl:F('k'),col=on?'#6ff5e4':'#b890ff',hi=on?'#d8fff8':'#efe0ff',lo=on?'#2a9a9a':'#6a3ab8';shadow(x+8,y+13,6);
   g.globalCompositeOperation='lighter';glow(x+8,y+7,18+Math.sin(time*4)*2,on?'rgba(110,245,228,.3)':'rgba(180,140,255,.3)');g.globalCompositeOperation='source-over';
   for(let k=0;k<13;k++){const w=Math.max(1,Math.round(6-Math.abs(k-5)*.9));rect(x+8-w,y+1+k,w*2,1,k<6?col:lo)}rect(x+6,y+3,2,5,hi)}
  if(c==='Y'&&F('bd')){const zl=R.z.slice(-1),col=zl==='1'?'#8fe86a':zl==='2'?'#ff9a3a':'#6ff5e4';ell(x+8,y+9,9,4,'#1d1432');for(let k=0;k<3;k++){const r=3+k*2.5+((time*10)%2.5);ring(x+8,y+9,r+2,r*.5+1,col)}ell(x+8,y+9,4,1.6,col);g.globalCompositeOperation='lighter';glow(x+8,y+6,20,'rgba(200,255,240,.3)');g.globalCompositeOperation='source-over'}
  if(c==='S'){ell(x+8,y+9,7,5,'#4a3d60');ell(x+8,y+7,5,3.5,'#ff6a5e')}
  if(c==='H'){rect(x-1,y+1,18,15,'#4a3d60');rect(x+1,y+(F('hv')?5:2),14,10,F('hv')?'#62a07a':'#a8a0c8');rect(x+4,y+(F('hv')?8:5),8,3,'#4a3d60')}
  if(c==='<'||c==='>'){for(let k=0;k<16;k++){const h=c==='<'?15-k:k;rect(x+k,y,1,16,`rgb(${120+h*7},${80+h*6},${60+h*3})`)}const o=(time*14)%6;for(let k=0;k<2;k++){const ax=c==='<'?x+12-k*6-o:x+3+k*6+o,s=c==='<'?1:-1;rect(ax,y+7,2,2,'#fff2a8');rect(ax+s*2,y+5,2,2,'#fff2a8');rect(ax+s*2,y+9,2,2,'#fff2a8')}}
  if(c==='q'){shadow(x+8,y+14,7);rect(x+4,y+10,8,5,'#3a3a4a');rect(x+3,y+7,10,4,'#5a5a6a');rect(x+3,y+7,10,1,'#8a8a9a');const fl=Math.sin(time*9+i*3);ell(x+8,y+3,3.5+fl*.6,5+fl,'#ff7a1a');ell(x+8,y+4,2,3.2,'#ffe36a');g.globalCompositeOperation='lighter';glow(x+8,y+3,22,'rgba(255,130,40,.28)');g.globalCompositeOperation='source-over';if(Math.random()<.2)parts.push({x:x+8+rnd(-3,3),y:y+2,vx:rnd(-6,6),vy:rnd(-30,-14),l:rnd(.4,.9),c:'#ffb040',s:1,gr:0})}
  if(c==='U'){const t=time*2.4;ell(x+8,y+8,15,12,'rgba(40,110,190,.55)');ell(x+8,y+8,11,9,'#1c4a8a');ell(x+8,y+8,8,6.5,'#2a6ac0');for(let k=0;k<9;k++){const a=t+k*.7,r=2+(k%3)*2.4+((t*2+k)%2);rect(x+8+Math.cos(a+r*.3)*r*1.4,y+8+Math.sin(a+r*.3)*r*.9,2,1,'#bfe8ff')}ell(x+8,y+8,3,2.4,'#06122e')}
  if(c==='v'){rect(x+2,y+11,12,4,'#4a3d60');rect(x+2,y+11,12,1,'#8a76a8');const on=F('l2');rect(x+7,y+(on?4:5),2,7,'#c8a070');rect(on?x+10:x+4,y+(on?2:3),3,3,on?'#62e07a':'#ff5a4a')}
  if(c==='A'){const on=F('l2');rect(x,y,16,2,'#6a6a84');for(let k=0;k<4;k++)rect(x+1+k*4,y+(on?0:2),2,on?3:13,'#8a8aa8');if(!on){rect(x,y+13,16,2,'#6a6a84');rect(x,y+7,16,1,'#6a6a84')}}
  if(c==='C'){const op=S.f['ch'+room];shadow(x+8,y+13,9);img(CHEST[op?1:0],x,y);if(!op){glow(x+8,y+6,20,'rgba(255,220,90,.35)');if(Math.random()<.05)burst(x+rnd(2,14),y+rnd(0,10),1,['#fff6a0'],8,.6)}}
 }
 DECO.sort((a,b)=>a.y-b.y);for(const d of DECO)d.fn();
 if(R.well)drawWell();
 if(R.lake&&!F('lkd')){const X=R.lake[0]*T+8,Y=R.lake[1]*T+8;g.globalCompositeOperation='lighter';glow(X,Y,14+Math.sin(time*4)*3,'rgba(150,255,255,.55)');g.globalCompositeOperation='source-over';for(let k=0;k<3;k++)ring(X,Y,4+((time*8+k*4)%12),2+((time*8+k*4)%12)*.4,'rgba(200,255,255,.6)')}
 if(R.fx)for(const f of R.fx)FXD[f]();
}
function torches(){return R.out?[]:[[40,8],[88,8],[152,8],[200,8]]}
function lav(){if(R.hz===undefined)R.hz=R.map.some(r=>r.includes('Z'));return R.hz}
function drawPlayer(){
 if(cs&&cs.kind==='mask'&&cs.t>=99){drawCutHero();return}
 if(P.swap){drawSwap();return}
 if(P.fall>0){const k=1-P.fall*2;g.save();g.beginPath();g.rect(P.x-16,P.y-40,32,42);g.clip();if(Math.floor(time*20)%2)img(SPR[P.form].down[0],P.x-8,P.y-21+k*22);g.restore();return}
 if(P.dive>0){const k=P.dive/.55;g.save();g.beginPath();g.rect(P.x-16,P.y-40,32,40);g.clip();img(SPR[1].down[0],P.x-8,P.y-21+(1-k)*20);g.restore();return}
 const sw=P.form===3&&water(tileAt(P.x,P.y))&&!P.fly,big=P.form===2,y=P.y-P.z;
 if(!sw)shadow(P.x,P.y+1,(big?11:7)*(1-P.z/50));
 if(P.inv>0&&Math.floor(time*16)%2)return;
 const[dx,dy]=DV[P.dir];
 if(P.spin>0){const o=['down','right','up','left'],sp=SPR[1][o[Math.floor(P.anim)%4]][0];glow(P.x,y-8,16,'rgba(170,255,120,.28)');img(sp,P.x-sp.width/2,y-sp.height+3);const a=P.anim*1.3;for(let q=0;q<3;q++){const w=a+q*2.094;rect(P.x+Math.cos(w)*11-1,y-9+Math.sin(w)*5-1,3,2,'#cfff9a')}ring(P.x,y-8,13,2,'rgba(200,255,150,.55)');return}
 if(P.roll){img(ROLL[Math.floor(P.anim)%4],P.x-9,y-15);return}
 const fr=P.atk>0?(P.atk/[.22,.2,.3,.25][P.form]>.55?4:5):P.anim?Math.floor(P.anim)%4:time%3.4<.14?6:0,s=SPR[P.form][P.dir][fr];
 const sword=()=>{const base=Math.atan2(dy,dx),a=base-1.4+(1-P.atk/.22)*2.8,cx=P.x,cy=y-8;
  for(let k=0;k<26;k++){const q=a-k*.035;for(let r=12+(k/3|0);r<21;r++)rect(cx+Math.cos(q)*r,cy+Math.sin(q)*r,1,1,k<9?'rgba(230,252,255,.85)':'rgba(190,235,255,.45)')}
  const X=r=>cx+Math.cos(a)*r,Y=r=>cy+Math.sin(a)*r;line(X(5),Y(5),X(8),Y(8),'#8a5428',2);line(X(9),Y(9),X(20),Y(20),'#8fb4d8',2);line(X(9),Y(9),X(21),Y(21),'#eefaff');line(X(9)-Math.sin(a)*2,Y(9)+Math.cos(a)*2,X(9)+Math.sin(a)*2,Y(9)-Math.cos(a)*2,'#ffd34d')};
 const shield=()=>{const sx=P.x+dx*8,sy=y-8+dy*6;ell(sx,sy,dx?3.5:6,6,'#3a2448');ell(sx,sy,dx?2.5:5,5,'#4f86d8');ell(sx,sy,dx?1:2,2,'#ffd34d')};
 if(P.dir==='up'){if(P.atk>0&&P.form===0&&P.tool==='sword')sword();if(P.shield)shield()}
 if(sw){g.save();g.beginPath();g.rect(P.x-20,y-30,40,30);g.clip();img(s,P.x-8,y-16+Math.sin(time*5));g.restore();ring(P.x,y,9+Math.sin(time*6),3,'#d4f8ff')}
 else img(s,P.x-s.width/2,y-s.height+3);
 if(P.form===1&&P.fly>0){const w=Math.sin(time*40)*5;ell(P.x-8,y-22,7,2+Math.abs(w)/3,'#8fd65a');ell(P.x+8,y-22,7,2+Math.abs(w)/3,'#6cbc48')}
 if(P.dir!=='up'){if(P.atk>0&&P.form===0&&P.tool==='sword')sword();if(P.shield)shield()}
 if(P.form===0&&S.items.shield&&!P.shield&&P.atk<=0&&P.dir==='down'){ell(P.x+8,y-6,3,4,'#4f86d8');rect(P.x+7,y-7,2,2,'#ffd34d')}
 if(P.atk>0&&P.atk<.17&&P.form===2){const k=Math.sin(P.atk/.3*3.14);ell(P.x+dx*(10+k*9),y-10+dy*(8+k*9),5.5,5.5,'#3a3458');ell(P.x+dx*(10+k*9)-1,y-11+dy*(8+k*9),4,4,'#a3a7c2')}
 if(P.elec){const big2=keys.b||P.atk>0;glow(P.x,y-9,22,'rgba(90,240,255,.35)');let px,py;for(let k=0;k<=16;k++){const a=k/16*6.283,r=(big2?15:12)+rnd(-2.5,2.5),X=P.x+Math.cos(a)*r,Y=y-9+Math.sin(a)*r;if(k)line(px,py,X,Y,big2?'#c8fdff':'rgba(160,250,255,.7)');px=X;py=Y}}
}
const COLOSDORM=tint(COLOS[0],'#7a7a84',.78),SCOLOSDORM=tint(SCOLOS[0],'#7a7a84',.6);
function bossIntroFx(e,t){
 if(e.v==='air'){
  if(t>1.5&&!e.f1){e.f1=1;sfx.scream();burst(e.x,38,16,['#a8e060','#fff'],60,.5)}
  if(t>2.3&&!e.f2){e.f2=1;sfx.fly()}
  if(t>3.4&&!e.f3){e.f3=1;shake=.5;sfx.break();burst(e.x,e.y-2,26,['#a8e060','#6a5a4a','#fff'],90,.6,60)}
 }else if(e.v==='fire'){
  if(t>.5&&t<2.7)shake=Math.max(shake,.1+t*.06);
  if(t>1.2&&Math.random()<.4)parts.push({x:e.x+rnd(-14,14),y:e.y-rnd(4,30),vx:rnd(-8,8),vy:rnd(-30,-10),l:.6,c:'#ff9030',s:1,gr:0});
  if(t>2.7&&!e.f1){e.f1=1;flash=.9;shake=.9;sfx.break();sfx.scream();burst(e.x,e.y-18,40,['#ff7a1a','#ffd060','#3a3244'],110,.7,60)}
 }else{
  if(t<3.0){if(Math.random()<.2+t*.35)parts.push({x:e.x+rnd(-14,14),y:e.y-rnd(0,6),vx:rnd(-6,6),vy:rnd(-40,-14),l:.7,c:'#d0f0ff',s:Math.random()<.4?2:1,gr:60});if(t>2)shake=Math.max(shake,.12)}
  if(t>3.0&&!e.f1){e.f1=1;sfx.splash();sfx.scream();shake=.7;burst(e.x,e.y-6,44,['#aee8ff','#fff','#2a6ab8'],120,.8,110);parts.push({ring:1,x:e.x,y:e.y-6,l:.4})}
  if(t>3.9&&!e.f2){e.f2=1;sfx.splash();shake=.5;burst(e.x,e.y-2,30,['#aee8ff','#fff'],90,.6,100);parts.push({ring:1,x:e.x,y:e.y-4,l:.4})}
 }}
function drawBossIntro(e){
 const t=e.introT,sp=(e.sh?BOSSSH:BOSS)[e.v],x=e.x,y=e.y,f=Math.floor(time*4)%2;
 if(e.v==='air'){
  if(t<1.5){const sw=Math.round(Math.sin(time*2)*1.5);g.save();g.translate(x+sw,16);g.scale(1,-1);g.drawImage(sp[2],-24,-44);g.restore()}
  else if(t<2.3){const sw=Math.round(Math.sin(time*14)*1);g.save();g.translate(x+sw,16);g.scale(1,-1);g.drawImage(sp[Math.floor(time*8)%2],-24,-44);g.restore();g.globalCompositeOperation='lighter';glow(x-5,34,8,'rgba(255,230,120,.5)');glow(x+5,34,8,'rgba(255,230,120,.5)');g.globalCompositeOperation='source-over'}
  else if(t<3.4){const u=(t-2.3)/1.1,e2=u*u*(3-2*u),cy=38+(y-14-38)*e2;shadow(x,y+1,20*e2);g.save();g.translate(x,cy);g.rotate(Math.PI*(1-e2));g.drawImage(sp[Math.floor(time*12)%2],-24,-22);g.restore()}
  else{shadow(x,y+1,20);img(sp[f],x-24,y-36+(t<3.7?3:0))}
 }else if(e.v==='fire'){
  shadow(x,y+1,20);
  if(t<2.7){const jx=t>.5?Math.round(rnd(-1,1)*Math.min(2,t*.8)):0;img(e.sh?SCOLOSDORM:COLOSDORM,x-24+jx,y-36);
   if(t>.9){g.globalCompositeOperation='lighter';const a=Math.min(.7,(t-.9)*.35)*(.7+Math.sin(time*18)*.3);glow(x,y-17,10+t*5,`rgba(${e.sh?'180,110,255':'255,140,40'},${a})`);if(t>1.6){rect(x-5,y-27,3,2,e.sh?'#c8a8ff':'#ffb040');rect(x+2,y-27,3,2,e.sh?'#c8a8ff':'#ffb040')}g.globalCompositeOperation='source-over'}}
  else img(sp[f],x-24,y-36+(t<3.1?2:0));
 }else{
  if(t<3.0){for(let k=0;k<3;k++){const q=(time*(2+t)+k*.37)%1;ring(x,y-1,4+q*(10+t*3),2+q*(4+t),`rgba(210,245,255,${(1-q)*.7})`)}
   for(let k=0;k<5+t*3;k++){const a=k*1.7+time*(1+t),r=3+(k%4)*3;ell(x+Math.cos(a)*r*2,y-2-((time*30+k*9)%(10+t*5)),1.5,1.5,'rgba(220,248,255,.85)')}}
  else if(t<3.9){const u=(t-3.0)/.9,hgt=Math.sin(u*Math.PI)*52;shadow(x,y+1,20*(1-hgt/70));g.save();g.translate(x,y-14-hgt);g.rotate((u-.5)*-.5);g.drawImage(sp[Math.floor(time*10)%2],-24,-22);g.restore();ring(x,y-1,6+u*24,2+u*8,'rgba(230,250,255,.7)')}
  else{shadow(x,y+1,20);img(sp[f],x-24,y-36)}
 }}
let lkT=0;
function lakeCheck(dt){
 if(!R.lake||F('lkd')||cs||dialog||state!=='play'){lkT=0;return}
 const X=R.lake[0]*T+8,Y=R.lake[1]*T+8;
 if(P.form===3&&keys.b&&P.mp>1&&dist(P.x,P.y,X,Y)<20){lkT+=dt;if(Math.random()<.6)parts.push({x:X+rnd(-10,10),y:Y+rnd(-6,6),vx:0,vy:-20,l:.5,c:'#9ff8ff',s:1,gr:0});if(lkT>1.3){lkT=0;lakeSpirit()}}else lkT=Math.max(0,lkT-dt)}
function lakeSpirit(){
 setF('lkd');sfx.solve();
 startScene({len:3.4,draw:t=>{const X=R.lake[0]*T+8,Y=HUD+R.lake[1]*T+8,a=Math.min(1,t/1.2);g.globalCompositeOperation='lighter';glow(X,Y,24+t*8,`rgba(120,240,255,${.5*a})`);g.globalCompositeOperation='source-over';g.globalAlpha=a*.85;const sp=NPCS.dev2[Math.floor(time*3)%2];g.drawImage(sp,X-14,Math.round(Y-44+Math.sin(time*3)*2-t*4),28,44);g.globalAlpha=1},
  upd:(dt,t)=>{shake=Math.max(shake,.1);if(Math.random()<.5)parts.push({x:rnd(80,160),y:rnd(40,90),vx:0,vy:-25,l:.7,c:'#9ff8ff',s:1,gr:0})},
  done:()=>dialogOpen(['Espírito da Água: Há muito tempo ninguém soltava a faísca da Maré aqui...','Espírito da Água: Você honrou este lago. Aceite meu presente, '+NM()+'.'],()=>{if(P.max<18)heartUp();else{S.mpMax=Math.min(200,(S.mpMax||100)+25);P.mp=S.mpMax;sfx.item();flash=.5;say('AMULETO MÁGICO! Magia máxima aumentou!',5)}})})}
function startFlee(e){fl={e,t:0,v:e.v,sh:e.sh,x:e.x,y:e.y,boom:R.z==='f',n:0,len:R.z==='f'?2.2:1.5};sfx.scream();shake=.6;if(fl.v==='sea'&&!fl.boom){sfx.splash();burst(e.x,e.y-6,30,['#aee8ff','#fff'],100,.7,100);parts.push({ring:1,x:e.x,y:e.y-6,l:.4})}}
function updateFlee(dt){
 const c=fl;c.t+=dt;c.n+=dt;const k=c.t/c.len;
 if(c.boom){shake=Math.max(shake,.15+k*.5);if(c.n>.06){c.n=0;const a=rnd(0,6.28),r=rnd(0,16);burst(c.x+Math.cos(a)*r,c.y-18+Math.sin(a)*r*.8,8,['#fff','#ffe36a','#c9a8ff','#ff4c68'],90,.6);if(Math.random()<.4)sfx.hit()}
  if(c.t>=1.7&&!c.b2){c.b2=1;flash=1;shake=1.1;sfx.solve();sfx.item();setTimeout(sfx.solve,350);burst(c.x,c.y-18,120,['#fff','#ffe36a','#c9a8ff','#ff4c68','#6ff5e4'],190,1.1);parts.push({ring:1,x:c.x,y:c.y-18,l:.4});parts.push({ring:1,x:c.x,y:c.y-18,l:.4})}}
 else if(c.v==='fire'){if(c.n>.07){c.n=0;burst(c.x+rnd(-14,14),c.y-rnd(8,36)*(1-k),5,c.sh?['#26222e','#8a50d8','#6a6a78']:['#3a3244','#2e2838','#5a4a52','#ff7a1a'],70,.8,220)}shake=Math.max(shake,.25)}
 else if(c.v==='sea'){if(c.n>.08){c.n=0;burst(c.x+rnd(-12,12),c.y-4,6,['#aee8ff','#fff'],60,.5,120);if(k<.5)parts.push({ring:1,x:c.x+rnd(-8,8),y:c.y-2,l:.3})}}
 else{if(c.n>.07){c.n=0;burst(c.x+rnd(-14,14),Math.max(20,c.y-36-k*(c.y-10)),4,['#a8e060','#6aa84a','#fff'],50,.6,40)}if(k>.8&&!c.b2){c.b2=1;shake=.4;sfx.break();burst(c.x,18,26,['#6aa84a','#a8e060','#3a5a2a'],80,.8,80)}}
 if(c.t>=c.len){fl=null;bossDown(c.e)}}
function drawFlee(){
 const c=fl,k=Math.min(1,c.t/c.len),sp=(c.sh?BOSSSH:BOSS)[c.v],x=c.x,y=c.y,f=Math.floor(time*8)%2;
 if(c.boom){if(c.t>=1.7)return;shadow(x,y+1,20);g.globalAlpha=Math.floor(time*30)%2?1:.55;img(sp[2+f],x-24+Math.round(rnd(-2,2)),y-36+Math.round(rnd(-1,1)));g.globalAlpha=1;g.globalCompositeOperation='lighter';glow(x,y-18,18+k*30,`rgba(255,255,255,${.15+k*.45})`);g.globalCompositeOperation='source-over';return}
 if(c.v==='air'){const yy=y-36-k*(y-12);g.save();g.beginPath();g.rect(0,16,240,200);g.clip();shadow(x,y+1,20*(1-k));img(sp[f],x-24+Math.round(Math.sin(c.t*20)*1),yy);g.restore()}
 else if(c.v==='fire'){const sh=Math.max(1,Math.floor(44*(1-k))),jx=Math.round(rnd(-1,1)*(1-k)*2);shadow(x,y+1,20*(1-k*.5));g.drawImage(sp[2],0,0,48,sh,x-24+jx,y-36+(44-sh),48,sh)}
 else{const sh=Math.max(1,Math.floor(44*(1-k))),up=Math.sin(Math.min(1,k*3)*Math.PI)*6;g.drawImage(sp[2],0,0,48,sh,x-24,y-36+(44-sh)-up,48,sh);ring(x,y-1,6+k*18,2+k*6,`rgba(230,250,255,${1-k})`)}
}
function drawEnemy(e){
 if(e.introT!=null&&e.k==='boss')return drawBossIntro(e);
 const f=Math.floor(time*4+e.t)%2;
 if(e.k==='jelly'&&!F('fd'))return;
 if(e.k==='zaaz')return drawZaaz(e,f);
 if(hiddenBoss(e)){for(let k=0;k<3;k++)ring(e.x,e.y-2,6+((time*14+k*5)%16),2.5+((time*14+k*5)%16)*.3,'rgba(210,245,255,.6)');return}
 if(e.k!=='jelly')shadow(e.x,e.y+1,e.k==='boss'?20:8);
 g.globalAlpha=e.inv>0&&Math.floor(time*20)%2?.35:1;
 if(e.k==='slime')img((R.z==='t'||R.z==='1'||R.z==='n1'||R.z==='n2'?SLIME:SLIME2)[f],e.x-9,e.y-13);
 if(e.k==='beetle')img(beetle[f],e.x-10,e.y-14);
 if(e.k==='spit')img(spitter[f],e.x-9,e.y-17);
 if(e.k==='jelly'){ell(e.x,e.y+1,8,3,'rgba(200,245,255,.4)');img(jelly[f],e.x-9,e.y-13+Math.sin(time*3+e.t)*2)}
 if(e.k==='boss'){if(e.stun>0)glow(e.x,e.y-20,28,'rgba(255,220,80,.5)');img((e.sh?BOSSSH:BOSS)[e.v][(e.stun>0?2:0)+f],e.x-24,e.y-36);if(e.v==='air'&&e.stun<=0){const pz=2+Math.sin(time*6)*1.5;glow(e.x,e.y-38,10+pz,'rgba(255,230,120,.55)');ell(e.x,e.y-38,2.5,2.5,'#fff2a8')}}
 g.globalAlpha=1;
}
function drawZaaz(e,f){
 const z=Math.round(e.z),x=e.x,y=e.y;shadow(x,y+1,9*(1-z/50));
 g.globalAlpha=e.inv>0&&e.pause<=0&&Math.floor(time*20)%2?.35:1;
 g.globalCompositeOperation='lighter';glow(x,y-14-z,28,e.ph===1?'rgba(110,220,255,.25)':e.ph===2?'rgba(170,170,190,.2)':'rgba(255,100,255,.3)');g.globalCompositeOperation='source-over';
 img((e.as?ZAAZA:ZAAZ)[f],x-16,y-37-z+(e.ph===3?Math.round(Math.sin(time*4)*1.5):0));
 if(e.ph===1){const r=17+Math.sin(time*8)*1;ring(x,y-14-z,r,r+3,'#9ff8ff');ring(x,y-14-z,r-1,r+2,'rgba(190,250,255,.6)');for(let k=0;k<e.c;k++)ell(x-8+k*8,y-42-z,2.5,2.5,'#9ff8ff')}
 if(e.ph===2){for(let k=0;k<6;k++){const a=k*1.047+time*1.2,px=x+Math.cos(a)*15,py=y-14-z+Math.sin(a)*13;ell(px,py,4,3.5,'#5a5a6e');ell(px-1,py-1,3,2.5,'#a8a8bc')}for(let k=0;k<e.c;k++)ell(x-8+k*8,y-42-z,2.5,2.5,'#c8c8d8')}
 if(e.ph===3){ring(x,y-44-z,6+Math.sin(time*5),3,'rgba(255,170,255,.8)');ell(x,y-33-z,2.5,2.5,'#ff4c68');ell(x,y-33-z,1,1,'#fff');for(let k=0;k<e.c;k++)ell(x-8+k*8,y-47-z,2.5,2.5,'#ff9aff')}
 g.globalAlpha=1}
function render(){
 g.setTransform(1,0,0,1,0,0);g.imageSmoothingEnabled=false;
 rect(0,0,240,176,'#150e24');
 g.save();g.translate(shake>0?rnd(-2,2)|0:0,HUD+(shake>0?rnd(-2,2)|0:0));
 drawTiles();
 if(R.nickel)drawNickel();
 fisheye();
 if(R.pick)drawPick();
 for(const b of bombs)warped(b.x,b.y,()=>drawBomb(b));
 for(const o of drops)if(o.t>3||Math.floor(time*10)%2)warped(o.x,o.y,()=>{shadow(o.x,o.y+2,5);o.k[0]==='c'?drawGem(o.x-3*(o.k==='c20'?2:1),o.y-8+Math.sin(time*5)*1.5,o.k):img(o.k==='h'?HEART[0]:JAR,o.x-5,o.y-9+Math.sin(time*5)*1.5)});
 [...enemies.map(e=>[e.y,()=>warped(e.x,e.y,()=>drawEnemy(e))]),...(fl?[[fl.y,()=>warped(fl.x,fl.y,drawFlee)]]:[]),[P.fly||P.air?999:P.y,()=>warped(P.x,P.y,drawPlayer)]].sort((a,b)=>a[0]-b[0]).forEach(a=>a[1]());
 if(!P.fly)for(const d of DECO)if(P.y<d.y&&P.y>d.y0+6&&P.x>d.x0-4&&P.x<d.x1+4)warped(P.x,P.y,d.fn);
 if(cs&&cs.kind==='mask')drawCutMask();
 for(const s of shots)warped(s.x,s.y,()=>{if(s.beam){const ux=s.vx/170,uy=s.vy/170;line(s.x-ux*9,s.y-uy*9,s.x,s.y,'#bff6ff',2);line(s.x-ux*5,s.y-uy*5,s.x,s.y,'#fff');rect(s.x-1,s.y-1,3,3,'#9ff8ff')}else if(s.arrow){const ux=s.vx/190,uy=s.vy/190;line(s.x-ux*7,s.y-uy*7,s.x,s.y,'#fff4c0');rect(s.x-1,s.y-1,2,2,'#ffd34d')}else if(s.mine){ell(s.x,s.y,5,5,'rgba(120,230,255,.55)');ell(s.x,s.y,3.5,3.5,'rgba(190,250,255,.7)');rect(s.x-2,s.y-3,2,2,'#fff')}else{ell(s.x,s.y,4,4,'#4a1c38');ell(s.x,s.y,3,3,'#ff8a4a');rect(s.x-1,s.y-2,2,2,'#ffe9a0')}});
 for(const b of blades)warped(b.x,b.y,()=>{const a=time*28*b.s,c=Math.cos(a)*6,d=Math.sin(a)*6;line(b.x-c,b.y-d,b.x+c,b.y+d,'#1d7a86',2);line(b.x,b.y,b.x+c,b.y+d,'#6ff5e4');rect(b.x+c,b.y+d,2,2,'#fff')});
 if(cs&&cs.kind==='bless')drawBless();
 for(const p of parts){warped(p.x,p.y,()=>{if(p.ring){const r=(.4-p.l)*90+2,c=`rgba(255,250,210,${p.l*2.5})`;ring(p.x,p.y,r,r,c);ring(p.x,p.y,r-1,r-1,c)}else rect(p.x,p.y,p.s,p.s,p.c)})}
 // iluminação
 const outside=!!R.out,th=TH[R.z];
 rect(0,0,240,160,R.ruin?'rgba(70,20,110,.34)':outside?'rgba(255,170,80,.07)':th.amb);
 if(outside)for(let k=0;k<3;k++){const cx=((time*4+k*100)%340)-50,cy=30+k*52;ell(cx,cy,42,15,'rgba(20,30,70,.07)');ell(cx+16,cy+6,28,10,'rgba(20,30,70,.06)')}
 if(!outside&&R.z==='1'){g.globalCompositeOperation='lighter';for(let k=0;k<3;k++){const x0=30+k*80+Math.sin(time*.5+k)*6;g.fillStyle='rgba(255,255,170,.045)';g.beginPath();g.moveTo(x0,0);g.lineTo(x0+22,0);g.lineTo(x0+22-46,160);g.lineTo(x0-46,160);g.closePath();g.fill()}g.globalCompositeOperation='source-over'}
 g.globalCompositeOperation='lighter';
 for(const[x,y]of torches())if(R.grid[0][x/T|0]==='#'){glow(x,y+4,34+Math.sin(time*9+x)*3,th.tg)}
 glow(P.x,P.y-10,44,'rgba(255,200,120,.11)');
 if(lav()&&R.z!=='c2')for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++)if(R.grid[j][i]==='Z')glow(i*T+8,j*T+8,22,'rgba(255,110,30,.2)');
 g.globalCompositeOperation='source-over';
 for(const[x,y]of torches())if(R.grid[0][x/T|0]==='#'){const f=Math.sin(time*13+x);rect(x-1,y+2,3,6,'#7a4a2a');ell(x+.5,y,2.5,3.5+f*.6,'#ff8a30');ell(x+.5,y+1,1.2,2,'#ffe680')}
 const v=g.createRadialGradient(120,80,70,120,80,160);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(20,8,40,.45)');g.fillStyle=v;g.fillRect(0,0,240,160);
 g.restore();
 vision();
 drawHUD();
 if(wheel)drawWheel();
 if(fade>0)rect(0,HUD,240,160,`rgba(15,8,28,${fade})`);
 drawMir();drawCard();drawScene();drawMaskCine();drawOto();
 if(msg&&!dialog&&state==='play'&&!(cs&&(cs.kind==='scene'||(cs.kind==='mask'&&cs.t>.5)))){const l=wrapText(msg.t,222),h=l.length*9+4,top=P.y>120?HUD+2:176-h-2;rect(5,top,230,h,'rgba(27,16,48,.82)');l.forEach((s,i)=>text(s,120,top+3+i*9,7,'#fff4d8','center'))}
 if(dialog){const top=P.y>90?HUD+4:122;rect(6,top,228,50,'#f6c95c');rect(8,top+2,224,46,'#2b2142');wrapText(dialog.lines[dialog.i].slice(0,dialog.n|0),212).forEach((s,i)=>text(s,14,top+7+i*9,8));if(Math.floor(time*3)%2)text('A ▼',226,top+38,7,'#ffd34d','right')}
 if(state==='menu')drawMenu();
 if(state==='book')drawBook();
 if(state==='shop')drawShop();
 if(state==='title'||state==='name'||state==='dead'||state==='win'){if(state==='title'||state==='name')drawTitleBG();else rect(0,0,240,176,'rgba(18,10,34,.86)');
  if(state==='title'){text('A LENDA DAS',120,20,13,'#fff4d8','center');text('TRÊS MÁSCARAS',120,40,18,'#f6c95c','center');SPR.forEach((s,i)=>{const c0=s.down[Math.floor(time*5+i)%4],c=gold?goldOf(c0):c0,x=57+i*42;shadow(x,101,10);g.drawImage(c,x-c.width/2,104-c.height)});FACE.forEach((c,i)=>img(gold?goldOf(c):c,49+i*42,108));if(tkMsg>0){tkMsg-=1/60;text('SKIN DOURADA DESBLOQUEADA!',120,115,6,'#ffe066','center')}drawTitleMenu()}
  if(state==='name')drawName();
  if(state==='dead'){text('VOCÊ DESMAIOU...',120,60,14,'#ff7a8a','center');text('A OU START PARA CONTINUAR',120,92,8,'#fff4d8','center')}
  if(state==='win'){text('A LENDA COMPLETA!',120,36,15,'#f6c95c','center');text('Zaaz foi derrotado e o Níquel está a salvo.',120,64,7,'#fff4d8','center');text('OBRIGADO POR JOGAR!',120,76,7,'#ffd34d','center');SPR.forEach((s,i)=>{const c=s.down[Math.floor(time*6+i)%4],x=57+i*42;g.drawImage(c,x-c.width/2,118-c.height-Math.abs(Math.sin(time*5+i))*6)});text('A para jogar de novo',120,140,8,'#9ff8ff','center')}
 }
 if(flash>0)rect(0,0,240,176,'rgba(255,255,255,'+Math.min(1,flash)+')');
}

/* ================= CUTSCENES ================= */
let card=null;
const ZSUB={q:'Tudo igual, só que quebrado',r:'O tempo se partiu ao meio',c1:'Tudo aqui perdeu a cor',c2:'O fogo da forja se apagou',c3:'Um gelo que não derrete',n1:'Como era antes da ruptura',n2:'Como era antes da ruptura',n3:'Como era antes da ruptura',a:'Onde o tempo termina','1':'O verde esconde a máscara do vento','2':'Fogo e pedra guardam a força','3':'As águas guardam segredos',f:'O Níquel dorme lá embaixo'};
const BOSSN={air:['REI-FOLHA','Guardião do Templo do Bosque'],fire:['COLOSSO DE MAGMA','Senhor das Cavernas da Forja'],sea:['LEVIATÃ ABISSAL','Fera do Santuário das Marés'],airs:['SOMBRA DO REI-FOLHA','O guardião corrompido'],fires:['COLOSSO APAGADO','A forja sem fogo'],seas:['LEVIATÃ CONGELADO','O abismo de gelo']};
function startScene(o){cs=Object.assign({kind:'scene',t:0},o);P.roll=false;P.spin=0;P.shield=false;P.atk=0;P.elec=false;dialog=null}
function updateScene(dt){const c=cs;if(pressed.st&&c.t>.6)c.t=c.len;if(c.upd)c.upd(dt,c.t);if(c.t>=c.len){cs=null;if(c.done)c.done()}}
function skyBG(top,bot){for(let j=0;j<176;j+=2){const k=j/176;rect(0,j,240,2,`rgb(${top[0]+(bot[0]-top[0])*k|0},${top[1]+(bot[1]-top[1])*k|0},${top[2]+(bot[2]-top[2])*k|0})`)}}
function starsBG(t,n=64){for(let i=0;i<n;i++){const x=(i*97)%240,y=(i*53)%120,tw=Math.sin(t*2+i)>.2;rect(x,y,1,1,tw?'#fff':'#7a7ab8');if(i%9===0&&tw)rect(x-1,y,3,1,'rgba(255,255,255,.45)')}}
function star4(x,y,r,c,c2){x=Math.round(x);y=Math.round(y);for(let k=-r;k<=r;k++){const w=Math.max(0,Math.round((r-Math.abs(k))/3));rect(x-w,y+k,w*2+1,1,c);rect(x+k,y-w,1,w*2+1,c)}rect(x-1,y-1,3,3,c2)}
function drawNickel(){const x=120,y=20+Math.round(Math.sin(time*2)*1.5);rect(x-9,y+13,18,5,'#4a3d60');rect(x-9,y+13,18,1,'#8a76a8');rect(x-6,y+18,12,2,'#33274c');
 g.globalCompositeOperation='lighter';glow(x,y+4,28+Math.sin(time*3)*3,'rgba(255,220,100,.5)');g.globalCompositeOperation='source-over';star4(x,y+4,7,'#ffe066','#fff')}
function introScene(done){return{len:22,full:true,fadeIn:1,done,draw:drawIntro,caps:[
 [.5,4.5,'Muito além do mar existe GONDOLÁKIA, uma terra exilada do mundo.'],
 [4.5,9,'Lá, um ser antigo dormia preso num cristal... e o selo começou a rachar.'],
 [9.5,14,'O cristal se partiu. Seu nome era ZAAZ.'],
 [14,18,'Ele busca o NÍQUEL, a relíquia ancestral que realiza qualquer desejo.'],
 [18,22,'Só um '+NM()+' com as três máscaras poderá impedi-lo...']]}}
function drawIntro(t){
 skyBG([8,4,26],[70,26,80]);starsBG(t);
 const mx=t<14?190:60;ell(mx,34,15,15,'#e8e0c8');ell(mx-4,30,3,3,'#d0c8a8');ell(mx+5,40,4,4,'#d0c8a8');
 for(let x=0;x<240;x++){const h=132+Math.sin(x/17)*6+Math.sin(x/5)*2|0;rect(x,h,1,176-h,'#1a0e2c');rect(x,h,1,1,'#4a2a6a')}
 const cx=120,cy=116;
 if(t<9.1){const sh=t>7.5?Math.round(Math.sin(t*60)*(t-7.5)):0,x=cx+sh;
  g.globalCompositeOperation='lighter';glow(x,cy-4,34+Math.sin(t*4)*3,'rgba(180,90,255,.4)');g.globalCompositeOperation='source-over';
  for(let k=0;k<26;k++){const w=Math.max(1,Math.round(9-Math.abs(k-13)*.7));rect(x-w,cy-22+k,w*2,1,k<13?'#9a60e0':'#6a30b0')}
  rect(x-4,cy-18,3,14,'#d8b8ff');ell(x,cy-8,3,6,'rgba(255,160,255,.35)');
  const n=Math.min(8,Math.floor(Math.max(0,t-3)*1.5));for(let k=0;k<n;k++){const a=k*.8+.3,l=6+k*1.4;line(x,cy-8,x+Math.cos(a)*l,cy-8+Math.sin(a)*l,'#fff')}}
 else{const u=t-9.1;
  if(u<.5)rect(0,0,240,176,`rgba(255,255,255,${1-u*2})`);
  for(let k=0;k<16;k++){const a=k*.9,v=30+k%4*12;rect(cx+Math.cos(a)*v*u,cy-8+Math.sin(a)*v*u+u*u*50,2,2,k%2?'#d8b8ff':'#9a60e0')}
  if(t<14){const zy=Math.max(58,cy-8-u*15),f=Math.floor(t*4)%2,sp=ZAAZ[f];
   g.globalCompositeOperation='lighter';glow(cx,zy-10,40+Math.sin(t*6)*4,'rgba(255,90,255,.4)');g.globalCompositeOperation='source-over';
   g.drawImage(sp,0,0,sp.width,sp.height,cx-sp.width,Math.round(zy-sp.height*1.15),sp.width*2,sp.height*2)}
  else{const u2=t-14,zx=cx+u2*16,zy=58-u2*4,sp=ZAAZ[Math.floor(t*4)%2];g.drawImage(sp,Math.round(zx-16),Math.round(zy-37));
   const sw=Math.min(1,u2/2);g.globalAlpha=sw;g.globalCompositeOperation='lighter';
   for(let k=0;k<5;k++)rect(200-1+k*0,40,2,100,`rgba(255,230,120,${.06+k*.02})`);glow(200,34,36+Math.sin(t*4)*4,'rgba(255,220,100,.5)');g.globalCompositeOperation='source-over';
   star4(200,34,9+Math.sin(t*5),'#ffe066','#fff');g.globalAlpha=1;
   for(const[x,y,w,h]of[[190,126,8,8],[200,122,10,12],[212,128,8,6]])rect(x,y,w,h,'#0e0620')}}
}
function drawBossCard(t,key,v){const a=Math.min(.6,t*1.2),nm=BOSSN[key]||['CHEFE',''];v=v||key;
 rect(0,HUD,240,160,`rgba(10,4,24,${a})`);
 g.globalCompositeOperation='lighter';glow(120,70,60,'rgba(255,90,90,.18)');g.globalCompositeOperation='source-over';
 g.globalAlpha=Math.min(1,t*2);const sp=(key.endsWith('s')?BOSSSH:BOSS)[v][0];g.drawImage(sp,0,0,sp.width,sp.height,72,30+Math.round(Math.sin(t*3)*2),96,88);
 text(nm[0],120,126,13,'#ff9aa8','center');text(nm[1].toUpperCase(),120,140,6,'#fff4d8','center');g.globalAlpha=1}
function zaazReveal(as){return{len:9.5,draw:t=>{rect(0,HUD,240,160,`rgba(20,0,30,${Math.min(.4,t*.4)})`);g.globalCompositeOperation='lighter';glow(120,40,40+Math.sin(t*5)*5,'rgba(255,220,100,.35)');glow(120,60,50,'rgba(255,60,255,.15)');g.globalCompositeOperation='source-over';if(t<3)shake=Math.max(shake,.08)},
 caps:as?[[.3,3.2,'Zaaz Astral: Os Fragmentos... você os reuniu pra mim. Obrigado!'],[3.4,6.4,'Zaaz Astral: Agora eu sou o próprio tempo! Ninguém me detém!'],[6.6,9.5,'Zaaz Astral: Mostre as máscaras... e o seu espelho quebrado!']]:[[.3,3.2,'Zaaz: Você chegou até aqui... pequeno '+NM()+'.'],[3.4,6.4,'Zaaz: O NÍQUEL é meu! Com ele eu refaço o mundo!'],[6.6,9.5,'Zaaz: Mostre o poder das suas máscaras... se for capaz!']]}}
function drawScene(){const c=cs;if(!c||c.kind!=='scene'||state!=='play')return;const t=c.t;
 if(c.full)rect(0,0,240,176,'#000');
 if(c.draw)c.draw(t);
 const bh=Math.round(18*Math.min(1,t/.4)*Math.min(1,Math.max(0,(c.len-t)/.4)));
 rect(0,0,240,bh,'#000');rect(0,176-bh,240,bh,'#000');
 if(c.caps)for(const[a,b,tx]of c.caps)if(t>=a&&t<b){const n=Math.min(tx.length,Math.floor((t-a)*34)),l=wrapText(tx.slice(0,n),226),y0=176-bh+Math.round((18-l.length*9)/2);l.forEach((q,i)=>text(q,120,y0+i*9,7,'#fff4d8','center'))}
 if(c.fadeIn&&t<.8)rect(0,0,240,176,`rgba(0,0,0,${1-t/.8})`);
 if(c.len-t<.5&&c.full)rect(0,0,240,176,`rgba(0,0,0,${1-(c.len-t)/.5})`);
 if(t>1.5&&t<c.len-1&&Math.floor(time*2)%2)text('START: PULAR',4,bh+3,6,'#9a8aba')}
function drawCard(){if(!card||cs)return;const t=card.t,a=Math.max(0,Math.min(1,t/.5,(3.2-t)/.5));if(a<=0)return;g.globalAlpha=a;rect(0,56,240,34,'rgba(10,6,30,.72)');rect(0,56,240,1,'#f6c95c');rect(0,89,240,1,'#f6c95c');text(card.n.toUpperCase(),120,64,12,'#ffe066','center');text(card.s.toUpperCase(),120,81,6,'#fff4d8','center');g.globalAlpha=1}
const CRED=[['A LENDA COMPLETA!',13,'#ffe066'],['',7],['Zaaz Astral foi selado de vez',7],['e a linha do tempo está inteira.',7],['',7],['- PERSONAGENS -',7,'#f6c95c'],['Humano, Broto, Pedregulho e Maré',7],['',7],['- A VILA DO POÇO -',7,'#f6c95c'],['Sábio, Guarda, Padeira, Menino,',7],['Ferreiro e Pescadora',7],['',7],['- IDEIA E DIREÇÃO -',7,'#f6c95c'],['VOCÊ',9,'#fff'],['',7],['- PROGRAMAÇÃO E PIXEL ART -',7,'#f6c95c'],['Cláudio',9,'#fff'],['',7],['MEDALHA',7,'#d8e0f0'],['',7],['OBRIGADO POR JOGAR!',13,'#ffe066']];
function drawCredits(t){skyBG([12,14,50],[255,150,90]);starsBG(t,30);
 for(let x=0;x<240;x++){const h=140+Math.sin(x/19)*5|0;rect(x,h,1,176-h,'#1a1230')}
 const off=Math.min(t*17,176-70+(CRED.length-1)*14-88+70);
 CRED.forEach(([tx,sz,c],i)=>{const y=176-t*17+i*14;const yy=Math.max(y,88-(CRED.length-1-i)*14+0);if(!tx)return;if(tx==='MEDALHA'){if(!S.medal)return;tx='Medalha de prata de Mortal Kombat'}text(tx,120,Math.round(Math.max(y,88-(CRED.length-1-i)*14)),sz,c||'#fff4d8','center')})}
function openWell(){startScene({len:4.4,draw:t=>{const a=Math.min(1,t/1.5);rect(0,HUD,240,160,`rgba(10,4,24,${a*.5})`);g.globalCompositeOperation='lighter';rect(113,HUD,14,84,`rgba(190,120,255,${a*.25})`);rect(117,HUD,6,84,`rgba(255,240,255,${a*.4})`);glow(120,98,34+Math.sin(t*9)*4,`rgba(200,130,255,${a*.5})`);g.globalCompositeOperation='source-over'},
 upd:(dt,t)=>{shake=Math.max(shake,.15+t*.06);if(Math.random()<.5)parts.push({x:rnd(90,150),y:rnd(60,100),vx:rnd(-10,10),vy:rnd(-40,-15),l:.7,c:'#d8b8ff',s:1,gr:0});if(t>1.9&&!cs.open){cs.open=1;S.wellOpen=true;flash=1;sfx.solve();burst(120,82,60,['#fff','#c070ff','#6ff5e4'],120,1)}},
 caps:[[.2,2,'A terra começa a tremer...'],[2.2,4.4,'O velho poço da vila despertou!']],
 done:()=>{S.wellOpen=true;dialogOpen(['Uma escadaria desce pra escuridão...','Era ali que o Níquel estava escondido o tempo todo! E tem passos lá embaixo... ZAAZ invadiu!','Desça pelo poço. Use as três máscaras: Maré na água e na magia, Pedregulho na pedra, Broto no ar!'])}})}
function startTwist(){dialogOpen(['Zaaz: Ha... ha ha HA! Você achou que tinha vencido?','Zaaz: Quebrar a linha temporal era impossível... mas ao me destruir aqui, você partiu o tempo ao meio!','Zaaz se desfaz numa onda de luz roxa que engole tudo...'],()=>startScene({len:7,full:true,fadeIn:1,draw:drawTwist,caps:[[.4,3.5,'O tempo se parte ao meio...'],[3.8,7,'E o mundo inteiro vira o seu reflexo sombrio.']],upd:(dt,t)=>{if(t<5)shake=Math.max(shake,.12+t*.03);if(!cs.s1&&t>3.4){cs.s1=1;sfx.scream();flash=.8}},done:wakeRuin}))}
function wakeRuin(){S.act=2;state='play';loadRoom(20,5,5);P.hp=P.max;P.mp=S.mpMax||100;P.form=0;fade=1;flash=1;
 dialogOpen(['Velho Sábio: Você acordou... Olhe ao redor. Este já não é o nosso mundo.','Velho Sábio: Quando Zaaz caiu, o tempo se partiu ao meio. Este é o MUNDO CORROMPIDO, o reflexo sombrio do nosso.','Velho Sábio: E o NÍQUEL se quebrou em 3 FRAGMENTOS TEMPORAIS, escondidos no Bosque Cinzento, na Forja Apagada e no Abismo Congelado.','Velho Sábio: Leve o ESPELHO TEMPORAL. Equipe no menu (START) e aperte A: ele troca de mundo no MESMO lugar onde você está.','Velho Sábio: O que bloqueia aqui pode estar livre lá, e vice-versa. Reúna os 3 Fragmentos, '+NM()+'!'],()=>{S.items.mirror=true;S.equip='mirror';sfx.item();say('Você recebeu o ESPELHO TEMPORAL! Já está equipado: aperte A (forma humana).',7)})}
function drawTwist(t){skyBG([20,0,40],[110,30,140]);const cx=120,cy=86;
 for(let k=0;k<18;k++){const a=k*.349+t*.8;line(cx,cy,cx+Math.cos(a)*200,cy+Math.sin(a)*200,k%2?'rgba(190,100,255,.25)':'rgba(255,255,255,.1)')}
 for(let k=0;k<5;k++){const r=((t*40+k*30)%150);ring(cx,cy,r,r*.8,`rgba(220,160,255,${Math.max(0,.6-r/250).toFixed(2)})`)}
 const sp=t>3.5?Math.min(1,(t-3.5)/2.5)*26:0;
 for(const h of[-1,1]){g.save();g.beginPath();if(h<0){g.moveTo(0,0);g.lineTo(240,0);g.lineTo(0,176)}else{g.moveTo(240,176);g.lineTo(240,0);g.lineTo(0,176)}g.closePath();g.clip();g.translate(h*sp,-h*sp*.6);
  ring(cx,cy,26,26,'#ffe9a0');ring(cx,cy,27,27,'#c8a040');for(let k=0;k<12;k++){const a=k*.5236;rect(cx+Math.cos(a)*22,cy+Math.sin(a)*22,2,2,'#ffe9a0')}
  const a1=t*(3+t*3),a2=a1/12;line(cx,cy,cx+Math.cos(a1)*20,cy+Math.sin(a1)*20,'#fff');line(cx,cy,cx+Math.cos(a2)*13,cy+Math.sin(a2)*13,'#ffd34d',2);g.restore()}
 if(t>3.4&&t<4)rect(0,0,240,176,`rgba(255,255,255,${(1-(t-3.4)/.6).toFixed(2)})`);
 for(let k=0;k<8;k++){const y=(k*23+t*90)%176;rect(0,y,240,2,'rgba(255,60,255,.12)');if(k%3===0)rect(((t*60)%40)-20,y,240,1,'rgba(255,255,255,.2)')}}
const FRAGC={bosque:['#8fe86a','O FRAGMENTO DO BOSQUE'],forja:['#ff9a3a','O FRAGMENTO DA FORJA'],abismo:['#6ff5e4','O FRAGMENTO DO ABISMO']};
function startFragment(){const k=S.fragK,fc=FRAGC[k]||FRAGC.bosque;
 startScene({len:5,upd:(dt,t)=>{if(!cs.s1){cs.s1=1;flash=.8;sfx.item();burst(120,86,50,[fc[0],'#fff'],110,.9)}if(Math.random()<.5)parts.push({x:rnd(100,140),y:rnd(90,110),vx:rnd(-10,10),vy:rnd(-40,-15),l:.8,c:fc[0],s:1,gr:0})},
  draw:t=>{rect(0,HUD,240,160,`rgba(10,6,30,${Math.min(.65,t)})`);g.globalCompositeOperation='lighter';glow(120,80,40+Math.sin(t*6)*4,fc[0]+'66');g.globalCompositeOperation='source-over';
   star4(120,Math.round(92-Math.min(t,2)*8),10+Math.round(Math.sin(t*5)*1.5),fc[0],'#fff')},
  caps:[[.3,2.6,fc[1]+'!'],[2.6,5,'Fragmentos temporais: '+S.fragN+'/3']],
  done:()=>say(S.fragN>=3?'Os 3 Fragmentos! Volte à Praça em Ruínas: o poço vai despertar.':'Fragmento obtido! Pegue o portal brilhante pra voltar à Praça em Ruínas.',7)})}
function openAstral(){startScene({len:4.6,draw:t=>{const a=Math.min(1,t/1.5);rect(0,HUD,240,160,`rgba(10,4,24,${a*.55})`);g.globalCompositeOperation='lighter';rect(113,HUD,14,84,`rgba(140,250,255,${a*.25})`);rect(117,HUD,6,84,`rgba(255,255,255,${a*.45})`);glow(120,98,34+Math.sin(t*9)*4,`rgba(150,240,255,${a*.5})`);g.globalCompositeOperation='source-over'},
 upd:(dt,t)=>{shake=Math.max(shake,.15+t*.06);if(Math.random()<.5)parts.push({x:rnd(90,150),y:rnd(60,100),vx:rnd(-10,10),vy:rnd(-40,-15),l:.7,c:'#9ff8ff',s:1,gr:0});if(t>1.9&&!cs.open){cs.open=1;S.astralOpen=true;flash=1;sfx.solve();burst(120,82,60,['#fff','#9ff8ff','#ff9aff'],120,1)}},
 caps:[[.2,2,'Os três Fragmentos vibram...'],[2.2,4.6,'O poço se abre para a Fenda Astral!']],
 done:()=>{S.astralOpen=true;dialogOpen(['Uma escadaria de luz desce pro vazio...','Lá embaixo espera o ZAAZ ASTRAL, a forma verdadeira dele.','Use as 3 máscaras e o Espelho. Restaure a linha do tempo!'])}})}
function startEnding(){dialogOpen(['Zaaz Astral: Não... a linha do tempo... se fecha?!','Os três Fragmentos voam e se unem: o NÍQUEL brilha inteiro outra vez!','O tempo se costura. O mundo corrompido some como um sonho ruim...','Tudo volta ao lugar. Graças a você, '+NM()+'!'],()=>startScene({len:30,full:true,fadeIn:1,draw:drawCredits,done:()=>{state='win'}}))}
/* ================= VISÕES DAS MÁSCARAS ================= */
let visionOn=true,visT=1;
const LUT=new Int32Array(240*160);
const STONE=(()=>{const c=canvas(240,160),x=c.getContext('2d');let q=99;const r=()=>(q=(q*16807)%2147483647)/2147483647;
 x.fillStyle='#808080';x.fillRect(0,0,240,160);
 for(let n=0;n<2600;n++){const v=60+r()*140|0;x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(r()*240|0,r()*160|0,1+(r()*2|0),1)}
 for(let n=0;n<34;n++){let a=r()*240,b=r()*160;for(let k=0;k<18;k++){x.fillStyle='#2e2e2e';x.fillRect(a|0,b|0,1,1);x.fillStyle='#c8c8c8';x.fillRect(a|0,(b|0)+1,1,1);a+=r()*3-1;b+=r()*3-1.5}}
 return c})();
let fk=1,lutK=0;
function fisheye(){ // distorce só o cenário; os sprites continuam com pixels 1:1
 fk=visionOn&&P.form===3?1-.2*visT:1;if(fk===1)return;
 if(lutK!==fk){lutK=fk;for(let j=0;j<160;j++)for(let i=0;i<240;i++){const dx=i+.5-120,dy=j+.5-80,k=fk+(1-fk)*((dx/120)**2+(dy/80)**2)/2;LUT[j*240+i]=clamp(80+dy*k|0,0,159)*240+clamp(120+dx*k|0,0,239)}}
 const src=g.getImageData(0,HUD,240,160),out=g.createImageData(240,160),a=new Uint32Array(src.data.buffer),b=new Uint32Array(out.data.buffer);
 for(let i=0;i<b.length;i++)b[i]=a[LUT[i]];g.putImageData(out,0,HUD);
}
function warped(x,y,fn){
 if(fk===1)return fn();let X=x,Y=y-6;const sx=x-120,sy=y-86;
 for(let n=0;n<8;n++){const k=fk+(1-fk)*(((X-120)/120)**2+((Y-80)/80)**2)/2;X=120+sx/k;Y=80+sy/k}
 g.save();g.translate(Math.round(X-x),Math.round(Y-y+6));fn();g.restore();
}
function blend(mode,color,alpha=1){g.globalCompositeOperation=mode;g.globalAlpha=alpha;rect(0,0,240,160,color);g.globalCompositeOperation='source-over';g.globalAlpha=1}
function edge(inner,color){const v=g.createRadialGradient(P.x,P.y-10,inner,P.x,P.y-10,inner+120);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,color);g.fillStyle=v;g.fillRect(0,0,240,160)}
function vision(){
 if(!visionOn||!P.form||(cs&&cs.kind==='bless'))return;
 g.save();g.setTransform(1,0,0,1,0,HUD);
 // a visão se abre em círculo a partir do '+NM()+'
 g.beginPath();g.rect(0,0,240,160);g.clip();
 if(visT<1&&P.form!==3){g.beginPath();g.arc(P.x,P.y-8,visT*visT*300+4,0,7);g.clip()}
 if(P.form===1){ // tudo vermelho e laranja
  blend('color','#ff5a14',.88);blend('multiply','#ffb070',.75);blend('screen','#4a0800',.55);
  g.globalCompositeOperation='lighter';glow(P.x,P.y-10,70,'rgba(255,170,40,.3)');
  for(const e of enemies)glow(e.x,e.y-8,18,'rgba(255,230,90,.4)');
  for(let n=0;n<22;n++){const x=(n*47+Math.sin(time+n)*12+240)%240,y=160-((n*29+time*(12+n%5*4))%170);rect(x,y,n%3?1:2,n%3?1:2,n%2?'#ffd24a':'#ff8a2a')}
  g.globalCompositeOperation='source-over';edge(55,'rgba(90,0,0,.7)');
 }
 if(P.form===2){ // tudo vira pedra
  blend('saturation','#808080',1);blend('multiply','#d9d3c8',1);
  g.globalCompositeOperation='overlay';g.globalAlpha=.85;g.drawImage(STONE,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
  // sentido de pedra: o que o peso resolve brilha
  g.globalCompositeOperation='lighter';
  for(let j=0;j<ROWS;j++)for(let i=0;i<COLS;i++){const c=R.grid[j][i];if(c==='R'||(c==='H'&&!F('hv')))glow(i*T+8,j*T+8,17,`rgba(255,160,40,${.45+Math.sin(time*5)*.2})`)}
  g.globalCompositeOperation='source-over';edge(60,'rgba(15,12,10,.75)');
 }
 if(P.form===3){ // olho de peixe
  blend('multiply','#a4e4ff',.85);
  g.globalCompositeOperation='lighter';
  for(let k=0;k<6;k++)for(let x=0;x<240;x++)rect(x,k*30+Math.sin(x/22+time*2+k)*7,1,1,'rgba(120,230,255,.2)');
  for(let n=0;n<10;n++){const r=1.5+n%3;ring((n*53+Math.sin(time*2+n)*5)%240,165-((n*37+time*(18+n%4*6))%175),r,r,'rgba(220,250,255,.6)')}
  g.globalCompositeOperation='source-over';
  const v=g.createRadialGradient(120,80,72,120,80,142);v.addColorStop(0,'rgba(0,20,40,0)');v.addColorStop(.7,'rgba(0,25,55,.55)');v.addColorStop(1,'rgba(0,8,22,.98)');g.fillStyle=v;g.fillRect(0,0,240,160);
 }
 g.restore();
}
function ellH(x,y){rect(x-1,y-8,2,4,'#c0392b');rect(x+2,y-8,2,4,'#2a5ac8');ell(x+1,y+1,5,5,'#8a94ac');ell(x+1,y+1,4,4,'#d8e0f0');rect(x,y-1,2,5,'#8a94ac');rect(x-1,y,4,1,'#fff')}
function drawHUD(){
 rect(0,0,240,HUD,'#2b2142');rect(0,HUD-2,240,1,'#f6c95c');rect(0,HUD-1,240,1,'#8a5428');
 for(let i=0;i<P.max/2;i++){const v=P.hp-i*2,x=3+i*6;for(const[a,b]of[[1,0],[3,0],[0,1],[1,1],[2,1],[3,1],[4,1],[0,2],[1,2],[2,2],[3,2],[4,2],[1,3],[2,3],[3,3],[2,4]])rect(x+a,1+b,1,1,v>=2||(v===1&&a<=2)?'#ff4c68':'#3a2848');if(v>=1)rect(x+1,2,1,1,'#ffc0cc')}
 rect(3,10,50,4,'#120a20');rect(4,11,Math.round(P.mp/(S.mpMax||100)*48),2,P.mp<20?'#e8a040':'#4ee08a');
 for(const[k,x,id]of[['B',58,S.eqB],['A',75,S.equip]]){rect(x,0,17,16,'#4a3a6a');rect(x+1,1,15,14,'#1d1432');if(id&&S.items[id]){g.globalAlpha=P.form===0?1:.35;img(iconOf(id),x+1,0);g.globalAlpha=1;if(id==='pot')text('x'+S.pots,x+16,9,6,'#fff','right')}text(k,x+2,1,5,'#ffd34d')}
 for(let i=0;i<4;i++){const x=93+i*17,on=P.form===i,own=S.masks[i];
  rect(x-1,0,17,16,on?'#f6c95c':own?(S.curse&&i>0?'#a050ff':'#4a3a6a'):'#2a2040');rect(x,1,16,14,on?'#6b4f9c':'#1d1432');
  if(own){img(FACE[i],x,0);text(String(i+1),x+13,8,6,'#fff')}else text('?',x+8,5,7,'#6a5a8a','center');
  if(i===0&&S.curse){rect(x+1,10,5,4,'#a050ff');rect(x+2,8,3,2,'#a050ff');rect(x+3,11,1,2,'#12081e')}
  if(S.bless[i])rect(x+13,1,2,2,'#ffe066')}

 if(S.medal&&!enemies.some(e=>e.k==='boss'||e.k==='zaaz')){ellH(160,8)}
 if(S.act===2&&!enemies.some(e=>e.k==='boss'||e.k==='zaaz'))[['bosque','#8fe86a'],['forja','#ff9a3a'],['abismo','#6ff5e4']].forEach(([k,c0],n)=>{const x=185+n*8,y=8,c=S.frag[k]?c0:'#3a2a5a';rect(x-3,y,7,1,c);rect(x-2,y-1,5,3,c);rect(x-1,y-2,3,5,c);rect(x,y-3,1,7,c)})
 if(!enemies.some(e=>e.k==='boss'||e.k==='zaaz')){drawGem(161,5,'c1');text(String(S.cit),169,5,6,'#ffe066')}
 const bs=enemies.find(e=>e.k==='boss'||e.k==='zaaz');
 if(bs){const fr=bs.k==='zaaz'?1-((bs.ph-1)*bs.cm+(bs.cm-bs.c))/(3*bs.cm):bs.hp/bs.mx;text(bs.k==='zaaz'?(bs.as?'ASTRAL':'ZAAZ'):bs.sh?'SOMBRA':bs.v==='air'?'REI':bs.v==='fire'?'COLOSSO':'LEVIATÃ',bs.k==='zaaz'?162:bs.v==='sea'?162:170,3,6,'#ff9aa8');rect(184,4,52,6,'#120a20');rect(185,5,Math.ceil(50*Math.max(0,fr)),4,'#ff4c68')}

 else{bookIcon(BOOKSPOT.x,BOOKSPOT.y)}
}


sfx.crys=()=>{tone(1568,.06,'square',.08);tone(2093,.08,'triangle',.08,0,.05);tone(2637,.14,'sine',.09,0,.1)};
/* ===== loja da Rua da Feira ===== */
let shopI=0,shopMsg='';
const SHOP=[{n:'REFIL DE POTE DE CURA',p:20,ok:()=>S.pots<3,buy:()=>addPot(1)},{n:'BOLSA DE MAGIA MAIOR',p:50,ok:()=>(S.mpMax||100)<150,buy:()=>{S.mpMax=150;P.mp=150}},{n:'CONTÊINER DE CORAÇÃO',p:80,ok:()=>P.max<18,buy:()=>heartUp()}];
function openShop(){state='shop';shopI=0;shopMsg=''}
function shopUpdate(){if(pressed.u)shopI=(shopI+SHOP.length-1)%SHOP.length;if(pressed.d)shopI=(shopI+1)%SHOP.length;
 if(pressed.a){const it=SHOP[shopI];if(!it.ok()){shopMsg='ESGOTADO';sfx.hurt()}else if(S.cit<it.p){shopMsg='CITRINOS INSUFICIENTES';sfx.hurt()}else{S.cit-=it.p;it.buy();shopMsg='OBRIGADO!';sfx.item()}}
 if(pressed.b||pressed.st){state='play';sfx.lever()}}
function drawShop(){rect(0,HUD,240,160,'rgba(10,6,30,.7)');box(14,28,212,112);text('LOJA DA FEIRA',120,33,8,'#ffd34d','center');
 SHOP.forEach((it,i)=>{const y=48+i*20,sel=i===shopI,ok=it.ok();rect(20,y-2,200,17,sel?'#2a2f78':'#1b2060');if(sel)rect(20,y-2,2,17,'#ffd34d');
  text(it.n,28,y+1,7,ok?'#fff4d8':'#7a6a9a');if(ok){drawGem(184,y+1,'c1');text(String(it.p),214,y+1,7,S.cit>=it.p?'#ffe066':'#ff7a8a','right')}else text('ESGOTADO',214,y+1,6,'#7a6a9a','right')});
 drawGem(28,112,'c1');text(String(S.cit),38,112,7,'#ffe066');text(shopMsg,120,112,7,'#9ff8ff','center');text('A: COMPRAR   B: SAIR',120,126,6,'#9ff8ff','center')}
/* ================= TRILHA SONORA (chiptune) ================= */
const NN={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
const nfq=(t,sh=0)=>{const m=/^([A-G])([#b]?)(\d)$/.exec(t),mi=12*(+m[3]+1)+NN[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0)+sh;return 440*Math.pow(2,(mi-69)/12)};
function parseTr(str,sh=0){const tk=str.trim().split(/\s+/),ev=[];tk.forEach((t,i)=>{if(t==='.'){if(ev.length)ev[ev.length-1].n++}else ev.push({i,f:nfq(t,sh),n:1})});return{ev,len:tk.length}}
const THEMES=(()=>{
 const V=['C5 . E5 . G5 . E5 .  A4 . C5 . E5 . C5 .  F4 . A4 . C5 . A4 .  G4 . B4 . D5 . G5 .  E5 . D5 . C5 . G4 .  A4 . B4 . C5 . E5 .  F5 . E5 . D5 . C5 .  D5 . . . G4 . . .',
  'C3 . G3 . C3 . G3 .  A2 . E3 . A2 . E3 .  F2 . C3 . F2 . C3 .  G2 . D3 . G2 . D3 .  C3 . G3 . C3 . G3 .  A2 . E3 . A2 . E3 .  F2 . C3 . F2 . C3 .  G2 . . . G2 . . .'];
 const D=['A4 . . C5 . E5 . D5  C5 . . . B4 . . .  A4 . . C5 . E5 . F5  E5 . . . G#4 . . .  F4 . . A4 . C5 . B4  A4 . . . G4 . . .  F4 . . E4 . D4 . E4  A4 . . . . . . .',
  'A2 . . . A2 . . .  G2 . . . G2 . . .  F2 . . . F2 . . .  E2 . . . E2 . . .  F2 . . . F2 . . .  E2 . . . E2 . . .  D2 . . . D2 . . .  A2 . . . . . . .'];
 const B=['E5 G5 B5 G5 E5 G5 B5 G5  C5 E5 G5 E5 C5 E5 G5 E5  D5 F#5 A5 F#5 D5 F#5 A5 F#5  B4 D5 F#5 D5 B4 D5 F#5 B5  E5 . B5 . A5 . G5 .  F#5 . E5 . D5 . E5 .  C5 . G5 . F5 . E5 .  B4 . D5 . E5 . . .',
  'E2 E2 E3 E2 E2 E2 E3 E2  C2 C2 C3 C2 C2 C2 C3 C2  D2 D2 D3 D2 D2 D2 D3 D2  B1 B1 B2 B1 B1 B1 B2 B1  E2 E2 E3 E2 E2 E2 E3 E2  C2 C2 C3 C2 C2 C2 C3 C2  D2 D2 D3 D2 D2 D2 D3 D2  B1 B1 B2 B1 B1 B1 B2 B1'];
 const mk2=(arr,st,mw,bw,mv,bv)=>{const m=parseTr(arr[0]),b=parseTr(arr[1]);return{step:st,len:Math.max(m.len,b.len),tr:[{ev:m.ev,w:mw,v:mv},{ev:b.ev,w:bw,v:bv}]}};
 const T={village:mk2(V,.3,'triangle','square',.05,.028),dungeon:mk2(D,.34,'triangle','square',.045,.03),boss:mk2(B,.15,'square','sawtooth',.03,.03)};
 // mundo corrompido: o tema da vila de trás pra frente, uma oitava abaixo e desafinado
 const vm=parseTr(V[0],-12),pit=vm.ev.map(e=>e.f).reverse();
 const cm=vm.ev.map((e,k)=>({i:e.i,n:e.n+1,f:pit[k]*(k%2?Math.pow(2,-1/12):1)}));
 const cb=[{i:0,n:16,f:nfq('A1')},{i:16,n:16,f:nfq('Eb2')},{i:32,n:16,f:nfq('F1')},{i:48,n:16,f:nfq('E2')}];
 T.corrupt={step:.42,len:64,tr:[{ev:cm,w:'sawtooth',v:.022},{ev:cb,w:'sine',v:.06}]};
 return T})();
const BGM={cur:null,i:0,nt:0};
function bgmWant(){
 if(state!=='play')return 'village';
 if(enemies.some(e=>e.k==='boss'||e.k==='zaaz'))return 'boss';
 if(R.ruin||R.cor)return 'corrupt';
 return R.z==='t'?'village':'dungeon'}
function bgmTick(){if(!ac||muted||ac.state!=='running')return;const w=bgmWant(),th=THEMES[w];
 if(BGM.cur!==w){BGM.cur=w;BGM.i=0;BGM.nt=ac.currentTime+.08}
 if(BGM.nt<ac.currentTime-.3)BGM.nt=ac.currentTime+.05;
 while(BGM.nt<ac.currentTime+.3){for(const tr of th.tr)for(const e of tr.ev)if(e.i===BGM.i)tone(e.f,e.n*th.step*.92,tr.w,tr.v,0,BGM.nt-ac.currentTime);BGM.nt+=th.step;BGM.i=(BGM.i+1)%th.len}}
/* ================= LOOP ================= */
function update(dt){
 time+=dt;visT=Math.min(1,visT+dt*1.8);shake-=dt;fade-=dt*3;flash=Math.max(0,flash-dt*2);if(msg&&(msg.d-=dt)<=0)msg=null;
 if(pressed.v){visionOn=!visionOn;syncOpts();visT=0;say(visionOn?'Visão da máscara ligada':'Visão da máscara desligada',1.5)}
 if(pressed.m){muted=!muted;syncOpts();say(muted?'Som desligado':'Som ligado',1.5)}
 if(state==='menu'){menuUpdate();return}
 if(state==='book'){bookUpdate();return}
 if(state==='shop'){shopUpdate();return}
 if(state==='title'){titleUpdate();return}if(state==='name'){nameUpdate();return}
 if(state!=='play'){if(pressed.a||pressed.st){if(state==='dead'){P.hp=P.max;P.mp=S.mpMax||100;P.inv=1.5;P.fall=0;const f=P.form;loadRoom(room,P.entry.x,P.entry.y);P.form=water(tileAt(P.x,P.y))?3:f}else{if(state==='win'){state='title';tI=0;return}reset();S.win=false}state='play'}return}
 for(const p of parts){p.l-=dt;if(!p.ring){p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=p.gr*dt}}parts=parts.filter(p=>p.l>0);
 if(R.out&&!R.ruin&&Math.random()<dt*2.5)parts.push({x:rnd(0,240),y:-3,vx:rnd(-18,-4),vy:rnd(12,24),l:7,c:Math.random()<.5?'#a8e060':'#ffb454',s:2,gr:0});
 if(!R.out){const z=R.z;if(z==='2'&&Math.random()<dt*7)parts.push({x:rnd(0,240),y:160,vx:rnd(-6,6),vy:rnd(-42,-18),l:rnd(2,3.5),c:Math.random()<.5?'#ff9030':'#ffd060',s:1,gr:0});
  if(z==='3'&&Math.random()<dt*5)parts.push({x:rnd(0,240),y:160,vx:rnd(-4,4),vy:rnd(-20,-9),l:rnd(3,5),c:'#bfeaff',s:1,gr:0});
  if(z==='1'&&Math.random()<dt*4)parts.push({x:rnd(0,240),y:rnd(0,160),vx:rnd(-4,4),vy:rnd(-4,4),l:rnd(2,4),c:'#e8ffb0',s:1,gr:0});
  if((z==='c1'||z==='c3')&&Math.random()<dt*5)parts.push({x:rnd(0,240),y:-3,vx:rnd(-6,2),vy:rnd(10,20),l:9,c:z==='c3'?'#ffffff':'#8a8a7a',s:z==='c3'&&Math.random()<.4?2:1,gr:0});
  if(z==='f'&&Math.random()<dt*5)parts.push({x:rnd(0,240),y:160,vx:rnd(-4,4),vy:rnd(-24,-10),l:rnd(3,5),c:Math.random()<.5?'#d090ff':'#6ff5e4',s:1,gr:0})}
 else if(R.ruin){if(Math.random()<dt*14)parts.push({x:rnd(0,240),y:-3,vx:rnd(-10,-2),vy:rnd(10,24),l:9,c:Math.random()<.5?'#9a8aa8':'#6a5a7a',s:Math.random()<.4?2:1,gr:0})}
 else if(Math.random()<dt*1.2)parts.push({x:rnd(0,240),y:rnd(20,150),vx:rnd(-6,6),vy:rnd(-6,6),l:rnd(3,5),c:'#fff6a0',s:1,gr:0});
 if(S.blessAt>0){S.blessAt-=dt;if(S.blessAt<=0)startBless()}
 if(S.endAt>0){S.endAt-=dt;if(S.endAt<=0)startEnding()}
 if(S.twistAt>0){S.twistAt-=dt;if(S.twistAt<=0)startTwist()}
 if(S.fragAt>0&&!cs&&!dialog){S.fragAt-=dt;if(S.fragAt<=0)startFragment()}
 if(R.ruin&&R.well&&!S.astralOpen&&S.fragN>=3&&!cs&&!dialog&&S.fragAt<=0&&S.blessAt<=0&&state==='play')openAstral()
 if(room===1&&!S.wellOpen&&S.bless[1]&&S.bless[2]&&S.bless[3]&&!cs&&!dialog&&S.blessAt<=0&&state==='play')openWell();
 if(fl)updateFlee(dt);
 lakeCheck(dt);otoTick(dt);
 if(card){card.t+=dt;if(card.t>3.2)card=null}
 if(cs){updateCut(dt);return}
 if(dialog){const L=dialog.lines[dialog.i];if(dialog.n<L.length){dialog.n+=dt*45;if(Math.random()<.3)sfx.talk()}if(pressed.a||pressed.b){if(dialog.n<L.length)dialog.n=L.length;else if(++dialog.i>=dialog.lines.length){const f=dialog.onEnd;dialog=null;if(f)f()}else dialog.n=0}return}
 if(oto){otoUpdate(dt);return}
 if(pressed.ot&&S.otama&&!P.swap&&P.fall<=0&&!wheel&&!P.roll){otoOpen();return}
 if(pressed.bk&&!P.swap&&P.fall<=0&&!wheel){bookOpen();return}
 if(pressed.map&&!P.swap&&P.fall<=0&&!wheel){state='menu';menuTab=2;menuRow=0;sfx.lever();return}
 if(pressed.st&&!P.swap&&P.fall<=0&&!wheel){state='menu';menuTab=0;menuRow=0;menuI=Math.max(0,ITEMS.findIndex(t=>t.id===S.equip));sfx.lever();return}
 selLogic(dt);
 if(!wheel&&!P.swap){if(pressed.prev)cycle(-1);if(pressed.next)cycle(1)}
 if(wheel){updateEnemies(dt*.12);return}
 updatePlayer(dt);if(state==='play'&&!dialog)updateEnemies(dt);
}
let last=performance.now();
function step(dt){update(dt);for(const k in pressed)delete pressed[k]}
function portrait(){return innerHeight>innerWidth}
function loop(now){$('hash').style.display=state==='title'&&!cfgOpen?'block':'none';const dt=Math.min(.033,Math.max(0,(now-last)/1000));last=now;pollPad();bgmTick();autoSave(dt);
 if(portrait()||cfgOpen){for(const k in pressed)delete pressed[k];if(cfgOpen)$('padInfo').textContent=padName?'('+padName+')':'(nenhum detectado)'}else step(dt);
 render();requestAnimationFrame(loop)}
function fit(){const w=innerWidth-6,h=innerHeight-6;let n=Math.floor(Math.min(w/240,h/176)),cw,ch;
 if(n>=2){cw=240*n;ch=176*n}else{const f=Math.min(w/240,h/176);cw=240*f;ch=176*f}
 cv.style.width=cw+'px';cv.style.height=ch+'px'}
addEventListener('resize',fit);
/* ===== configurações ===== */
const $=id=>document.getElementById(id);
const opt={ctl:matchMedia('(pointer:coarse)').matches,pad:true};
try{const o=JSON.parse(localStorage.getItem('lm_opt')||'null');if(o){opt.ctl=!!o.ctl;opt.pad=o.pad!==false;if(o.vis===false)visionOn=false;if(o.snd===false)muted=true}}catch(e){}
function syncOpts(){$('btnG').textContent=CLOUD.user?'Sair da conta Google':'Entrar com Google';$('ui').classList.toggle('off',!opt.ctl);$('optCtl').checked=opt.ctl;$('optPad').checked=opt.pad;$('optVis').checked=visionOn;$('optSnd').checked=!muted;gpOn=opt.pad;
 if(!gpOn)for(const k in gpPrev)if(gpPrev[k]){up(k);gpPrev[k]=false}
 try{localStorage.setItem('lm_opt',JSON.stringify({ctl:opt.ctl,pad:opt.pad,vis:visionOn,snd:!muted}))}catch(e){}}
function setCfg(v){cfgOpen=v;$('panel').style.display=v?'flex':'none';$('cfg').classList.toggle('on',v);if(v){for(const k in keys)keys[k]=false;syncOpts()}}
$('cfg').addEventListener('pointerdown',e=>{e.preventDefault();audio();tryLock();setCfg(!cfgOpen)});
$('btnClose').onclick=()=>setCfg(false);$('btnLog').onclick=()=>{$('logm').style.display='flex'};$('logClose').onclick=()=>{$('logm').style.display='none'};
$('optCtl').onchange=e=>{opt.ctl=e.target.checked;syncOpts()};
$('optPad').onchange=e=>{opt.pad=e.target.checked;syncOpts()};
$('optVis').onchange=e=>{visionOn=e.target.checked;visT=0;syncOpts()};
$('optSnd').onchange=e=>{muted=!e.target.checked;syncOpts()};
$('btnRoom').onclick=()=>{if(state==='play'&&!cs){P.x=P.entry.x*T+8;P.y=P.entry.y*T+10;P.safe={x:P.x,y:P.y};P.roll=false;P.fly=P.air=P.dive=P.z=0}setCfg(false)};
$('btnG').onclick=()=>{cloudToggle();setCfg(false)};
$('btnNew').onclick=()=>{setCfg(false);tI=0;nameBuf='';nI=0;state='name'};
$('btnFs').onclick=()=>{try{const el=document.documentElement;Promise.resolve(el.requestFullscreen&&el.requestFullscreen()).catch(()=>{}).then(()=>screen.orientation&&screen.orientation.lock&&screen.orientation.lock('landscape')).catch(()=>{})}catch(e){}setCfg(false)};
/* ===== admin ===== */
let admOk=false;
const hold=v=>{cfgOpen=v};
function showPw(){$('pwIn').value='';$('pwErr').textContent='';$('pw').style.display='flex';hold(true);setTimeout(()=>$('pwIn').focus(),50)}
let aZ='t',aSel=null,aHov=null,aRun=0;
const AL=7,AW=105,AH=70,AG=4;
const ACOL={M:'#7a3ac8','#':'#3a2c58','.':'#a08a6a',',':'#5aa046',':':'#b8b0a0',';':'#7ac058',T:'#2c6a38',h:'#a8603a',f:'#8a6a3a',s:'#d8903a',J:'#b98a5a',p:'#9a7040',W:'#2f82cc',D:'#1d1233',P:'#1d1233',Z:'#e0501a',R:'#b08a6c',b:'#3f9448',N:'#5a6fc4',n:'#e0a030',C:'#ffd34d',F:'#ff8f5e',k:'#b890ff',G:'#6a6488',B:'#6a6488',X:'#6a6488',L:'#b04c60',Y:'#6ff5e4',O:'#4a3d60',Q:'#14082a',g:'#6a5a7a',V:'#c98a4a',H:'#a8a0c8',E:'#3a6a8a',i:'#3a6a8a',j:'#3a6a8a','<':'#a06a4a','>':'#a06a4a','^':'#9a9cb8'};
const zoneRooms=z=>rooms.map((r,i)=>[r,i]).filter(([r])=>(r.az||r.z)===z);
function aGeom(z){const rs=zoneRooms(z),w=Math.max(...rs.map(([r])=>(r.amp||r.mp)[0]))+1,h=Math.max(...rs.map(([r])=>(r.amp||r.mp)[1]))+1;return{rs,W:w*(AW+AG)+AG,H:h*(AH+AG)+AG}}
const aOrg=r=>{const m=r.amp||r.mp;return[AG+m[0]*(AW+AG),AG+m[1]*(AH+AG)]};
function aDraw(){if($('adm').style.display==='none'){aRun=0;return}
 const c=$('aCv'),G=aGeom(aZ);if(c.width!==G.W)c.width=G.W;if(c.height!==G.H)c.height=G.H;const x=c.getContext('2d');
 x.fillStyle='#0a0618';x.fillRect(0,0,G.W,G.H);
 for(const[r,i]of G.rs){const[ox,oy]=aOrg(r);
  for(let j=0;j<10;j++)for(let k=0;k<15;k++){x.fillStyle=ACOL[r.map[j][k]]||'#888';x.fillRect(ox+k*AL,oy+j*AL,AL,AL)}
  x.strokeStyle=i===room?'#ffd34d':'#4a3a6a';x.lineWidth=i===room?2:1;x.strokeRect(ox-.5,oy-.5,AW+1,AH+1);
  x.font='bold 7px monospace';x.fillStyle='#000';x.fillText(i+'. '+r.name,ox+3,oy+9);x.fillStyle='#fff';x.fillText(i+'. '+r.name,ox+2,oy+8);
  if(i===room){x.fillStyle='#ff4c68';x.fillRect(ox+(P.x/T|0)*AL+1,oy+(P.y/T|0)*AL+1,5,5)}}
 const t=performance.now()/1000;
 for(const[a,col]of[[aHov,'rgba(255,255,255,.65)'],[aSel,'#ffd34d']]){if(!a)continue;const[ox,oy]=aOrg(rooms[a.i]),cx=ox+a.tx*AL+AL/2,cy=oy+a.ty*AL+AL/2,b=Math.sin(t*7)*2.5;
  x.fillStyle=col;x.strokeStyle='#000';x.lineWidth=1;x.beginPath();x.moveTo(cx,cy-2+b);x.lineTo(cx-6,cy-14+b);x.lineTo(cx+6,cy-14+b);x.closePath();x.fill();x.stroke()}
 requestAnimationFrame(aDraw)}
function aHit(e){const c=$('aCv'),b=c.getBoundingClientRect(),X=(e.clientX-b.left)/b.width*c.width,Y=(e.clientY-b.top)/b.height*c.height;
 for(const[r,i]of zoneRooms(aZ)){const[ox,oy]=aOrg(r),tx=Math.floor((X-ox)/AL),ty=Math.floor((Y-oy)/AL);if(tx>=0&&tx<15&&ty>=0&&ty<10)return{i,tx,ty}}return null}
const itemSet=(id,v)=>{S.items[id]=v;if(id==='rbomb'&&v)S.items.bomb=true;const q=id==='rbomb'?'bomb':id;if(v&&q==='shield'&&!S.eqB)S.eqB='shield';else if(v&&!S.equip&&q!=='shield')S.equip=q;if(!v&&id!=='rbomb'){if(S.equip===id)S.equip='';if(S.eqB===id)S.eqB=''}};
const AIT=[['Espada',()=>S.items.sword,v=>itemSet('sword',v)],['Escudo',()=>S.items.shield,v=>itemSet('shield',v)],['Arco de Luz',()=>S.items.bow,v=>itemSet('bow',v)],['Bomba',()=>S.items.bomb,v=>itemSet('bomb',v)],['Bomba remota',()=>S.items.rbomb,v=>itemSet('rbomb',v)],['Espelho Temporal',()=>S.items.mirror,v=>itemSet('mirror',v)],
 ['Potes de cura (3)',()=>S.pots>0,v=>{S.pots=0;S.items.pot=false;if(S.equip==='pot')S.equip='';if(v)addPot(3)}],
 ['Máscara Broto',()=>S.masks[1],v=>{S.masks[1]=v;if(!v&&P.form===1)P.form=0}],['Máscara Pedregulho',()=>S.masks[2],v=>{S.masks[2]=v;if(!v&&P.form===2)P.form=0}],['Máscara Maré',()=>S.masks[3],v=>{S.masks[3]=v;if(!v&&P.form===3)P.form=0}],
 ['Bênção do Ar',()=>S.bless[1],v=>S.bless[1]=v],['Bênção do Fogo',()=>S.bless[2],v=>S.bless[2]=v],['Bênção da Água',()=>S.bless[3],v=>S.bless[3]=v],['Maldição ativa',()=>S.curse,v=>S.curse=v],
 ['Amuleto de Estrela',()=>S.amulet,v=>S.amulet=v],['Barbatanas',()=>S.fins,v=>S.fins=v],['Poço aberto',()=>S.wellOpen,v=>S.wellOpen=v]];
function buildItems(){const d=$('aItems');d.innerHTML='';AIT.forEach(([n,get,set])=>{const l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';c.checked=!!get();c.onchange=()=>{set(c.checked);if(state==='title'){state='play';cs=null;dialog=null}};l.append(c,' '+n);d.appendChild(l)})}
function buildTabs(){const d=$('aTabs');d.innerHTML='';for(const z of['t','1','2','3','f','r','g1','g2','g3','a','q']){const b=document.createElement('button');b.textContent=ZN[z];b.style.cssText='font-size:12px;padding:5px 8px;'+(z===aZ?'outline:2px solid #ffd34d':'');b.onclick=()=>{aZ=z;aSel=null;$('aAsk').style.display='none';buildTabs()};d.appendChild(b)}}
function openAdm(){
 $('pw').style.display='none';$('adm').style.display='flex';hold(true);$('aGod').checked=!!window.god;
 aZ=R.az||R.z;aSel=null;aHov=null;$('aAsk').style.display='none';buildItems();buildTabs();if(!aRun){aRun=1;aDraw()}}
function closeAdm(){$('adm').style.display='none';hold(false)}
function tp(i,tx,ty){
 state='play';dialog=null;cs=null;msg=null;if(!S.items.sword){S.items.sword=true;S.equip='sword'}
 const r=rooms[i],ok=(a,b)=>'.,:;p'.includes(r.map[b][a])&&!(r.pick&&r.pick[1]===a&&r.pick[2]===b);
 const gx=tx===undefined?7:tx,gy=ty===undefined?7:ty;let bx=7,by=7,bd=1e9;
 for(let b=1;b<9;b++)for(let a=1;a<14;a++)if(ok(a,b)){const d=Math.abs(a-gx)+Math.abs(b-gy);if(d<bd){bd=d;bx=a;by=b}}
 loadRoom(i,bx,by);P.hp=P.max;closeAdm()}
$('aCv').addEventListener('pointermove',e=>{aHov=aHit(e)});
$('aCv').addEventListener('pointerleave',()=>{aHov=null});
$('aCv').addEventListener('pointerdown',e=>{const h=aHit(e);aHov=h;if(h){aSel=h;$('aAskT').textContent='Teleportar pra cá? ('+rooms[h.i].name+')';$('aAsk').style.display='block'}});
$('aYes').onclick=()=>{if(aSel){const q=aSel;aSel=null;$('aAsk').style.display='none';tp(q.i,q.tx,q.ty)}};
$('aNo').onclick=()=>{aSel=null;$('aAsk').style.display='none'};
$('hash').addEventListener('pointerdown',e=>{e.preventDefault();showPw()});
$('btnAdm').onclick=()=>{setCfg(false);admOk?openAdm():showPw()};
$('pwNo').onclick=()=>{$('pw').style.display='none';hold(false)};
$('pwOk').onclick=()=>{if($('pwIn').value==='#09090#'){admOk=true;openAdm()}else{$('pwErr').textContent='Senha incorreta';sfx.hurt()}};
$('pwIn').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')$('pwOk').click()});
$('pwIn').addEventListener('keyup',e=>e.stopPropagation());
$('aClose').onclick=closeAdm;
$('aGod').onchange=e=>{window.god=e.target.checked};
$('aAll').onclick=()=>{S.masks=[true,true,true,true];S.bless=[false,true,true,true];S.curse=false;S.items={sword:true,bow:true,bomb:true,rbomb:true,pot:true,shield:true,mirror:true};S.pots=Math.max(S.pots,3);S.amulet=true;S.fins=true;S.otama=true;S.songs=Object.assign(S.songs||{},{wake:1,storm:1,spec:1,mirror:1});cs=null;if(!S.equip)S.equip='sword';P.hp=P.max;P.mp=S.mpMax||100;if(state==='title'){state='play';dialog=null}say('Modo criativo: tudo liberado!',3);closeAdm()};
$('aDone').onclick=()=>{for(const z of['1','2','3'])S.f[z+'bd']=true;S.f['1k']=true;S.f['1dr']=true;S.f['1lv']=true;S.f['2k']=true;S.f['2hv']=true;S.f['3lv']=true;S.masks=[true,true,true,true];S.bless=[false,true,true,true];S.curse=false;S.items={sword:true,bow:true,bomb:true,rbomb:true,pot:true,shield:true,mirror:true};S.pots=Math.max(S.pots,3);S.amulet=true;S.fins=true;S.otama=true;S.songs=Object.assign(S.songs||{},{wake:1,storm:1,spec:1,mirror:1});cs=null;S.equip=S.equip||'sword';S.wellOpen=true;P.hp=P.max;if(state==='title'){state='play';dialog=null}say('Dungeons concluídas! O poço está aberto.',3);closeAdm()};
fit();syncOpts();reset(true);cloudInit();
requestAnimationFrame(loop);
