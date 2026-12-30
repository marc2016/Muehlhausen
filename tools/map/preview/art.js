// Pixel art from the approved drafts, drawn in code: houses, trees, people and cars.
const mk=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingEnabled=false;return[c,g]};
const R=(g,x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x|0,y|0,w|0,h|0)};
const hash=(x,y,s=0)=>{let n=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,69069);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967296};
const noise=(x,y,k,s=0)=>{x/=k;y/=k;const a=Math.floor(x),b=Math.floor(y),f=t=>t*t*(3-2*t),u=f(x-a),v=f(y-b);const L=(p,q,t)=>p+(q-p)*t;return L(L(hash(a,b,s),hash(a+1,b,s),u),L(hash(a,b+1,s),hash(a+1,b+1,s),u),v)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));
function line(g,x0,y0,x1,y1,w,c){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++)R(g,Math.round(x0+(x1-x0)*i/n),Math.round(y0+(y1-y0)*i/n),w,w,c)}
function disc(g,cx,cy,rx,ry,c){for(let y=-ry;y<=ry;y++){const w=Math.round(rx*Math.sqrt(Math.max(0,1-(y*y)/(ry*ry+.5))));R(g,cx-w,cy+y,2*w+1,1,c)}}
function outline(c,col='#3a2118'){const w=c.width,h=c.height,[o,g]=mk(w+2,h+2);const d=c.getContext('2d').getImageData(0,0,w,h).data,a=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>40;g.fillStyle=col;
for(let y=-1;y<=h;y++)for(let x=-1;x<=w;x++)if(!a(x,y)&&(a(x-1,y)||a(x+1,y)||a(x,y-1)||a(x,y+1)))g.fillRect(x+1,y+1,1,1);g.drawImage(c,1,1);return o}
const FONT={M:'101111111101101',U:'101101101101111','Ü':'101000101101111',H:'101101111101101',L:'100100100100111',A:'010101111101101',S:'111100111001111',E:'111100110100111',N:'111101101101101',G:'111100101101111',T:'111010010010010',O:'111101101101111',F:'111100110100100'};
const text=(g,s,x,y,c)=>[...s].forEach((ch,i)=>[...(FONT[ch]||'')].forEach((b,k)=>b==='1'&&R(g,x+i*4+k%3,y+(k/3|0),1,1,c)));

const SEASONS={
fruehling:{n:'Frühling',g:['#6fb544','#7ec24c','#94d35a','#4f9438'],leaf:[['#3f8a35','#58a83c','#7cc64a','#a8e066'],['#c96a94','#e58fb0','#f6b6cb','#ffe0ea']],fl:['#fff','#ffe14d','#f08ac0','#8fa5ff'],path:['#d9b06a','#c99a55','#ecca8a','#a5763d']},
sommer:{n:'Sommer',g:['#55a53a','#64b341','#7cc64c','#3c8430'],leaf:[['#246b34','#35863a','#51a542','#82c84f'],['#2e7836','#44963b','#66b445','#9cd658']],fl:['#ff5a47','#ffd23c','#fff','#5a7cf0'],path:['#dcb673','#cda05c','#efd197','#a87a42']},
herbst:{n:'Herbst',g:['#a8963c','#b7a545','#cdb956','#7f7030'],leaf:[['#9c3b1e','#c9561f','#ea8429','#ffb845'],['#a8671a','#d2912a','#edb93b','#ffe06a']],fl:['#e2702a','#c94420','#f2b93a','#8c4a9c'],path:['#c79a5c','#b5864a','#dcb377','#8d6233']},
winter:{n:'Winter',g:['#dfeaf6','#eaf2fb','#fbfdff','#b7cbe2'],leaf:null,fl:null,path:['#c9cfdb','#b6bfd0','#e2e8f1','#8d9ab2']}};
const TIMES={tag:{n:'Tag',a:null,h:'10:20'},abend:{n:'Abend',a:[232,160,138],h:'18:40',lit:1},nacht:{n:'Nacht',a:[72,84,150],h:'21:10',lit:1}};

/* Bäume */
function blob(w,h,cs,p,seed){const[c,g]=mk(w,h),id=g.createImageData(w,h),pl=p.map(rgb);
for(let y=0;y<h;y++)for(let x=0;x<w;x++){let best=-9,l=0;for(const[cx,cy,r]of cs){const dx=(x-cx)/r,dy=(y-cy)/r,q=1-dx*dx-dy*dy+(hash(x>>1,y>>1,seed)-.5)*.28;if(q>0){const li=(-dx*.5-dy*.85)*.62+q*.25+(cy<h/2?.06:-.06);if(best<0||li>l){l=li;best=q}}}
if(best>0){l+=(hash(x>>1,(y+(x&1))>>1,seed+3)-.5)*.42;const k=l>.5?3:l>.2?2:l>-.12?1:0,i=(y*w+x)*4;id.data.set([...pl[k],255],i)}}
g.putImageData(id,0,0);return c}
function tree(season,kind,seed){const S=SEASONS[season],[c,g]=mk(58,74);
const tr=(x,w,y0)=>{R(g,x,y0,w,72-y0,'#7a4a2a');R(g,x,y0,2,72-y0,'#a06a3c');R(g,x+w-2,y0,2,72-y0,'#573019');R(g,x-2,69,w+4,3,'#7a4a2a');R(g,x-2,71,3,2,'#573019');R(g,x+w,71,3,2,'#573019')};
if(kind==='tanne'){R(g,26,62,6,10,'#6b3f22');const p=season==='winter'?['#274f45','#35675a','#e8f1fa','#fff']:['#1d5240','#2a6b4a','#3b8652','#5aa65c'];
for(let i=0;i<5;i++){const y0=2+i*11,hw=9+i*4;for(let y=0;y<18;y++){const w=Math.round(hw*(y+2)/19)-((y%4)==3?1:0);R(g,29-w,y0+y,w*2,1,p[y<4?3:y<8?2:y<14?1:0]);if(y<14)R(g,29+(w>>1),y0+y,w-(w>>1),1,p[y<4?2:y<8?1:0])}}
return outline(c,'#17332c')}
if(season==='winter'){tr(26,7,34);const br=(x,y,a,l,w)=>{const X=x+Math.cos(a)*l,Y=y+Math.sin(a)*l;line(g,x,y,X,Y,w,w>1?'#7a4a2a':'#8d5b38');if(l>7)R(g,X-1,Y-1,3,1,'#fff');for(let i=0;i<l;i+=2)if(Math.abs(Math.cos(a))>.35)R(g,x+Math.cos(a)*i,y+Math.sin(a)*i-1,2,1,'#f4f9ff');if(l>5){br(X,Y,a-.5-hash(l,x,seed)*.25,l*.7,w>2?w-1:1);br(X,Y,a+.45+hash(x,l,seed)*.25,l*.68,w>2?w-1:1)}};
br(29,38,-1.57,13,4);br(28,44,-2.5,13,3);br(30,43,-.65,13,3);return outline(c,'#3f2a26')}
const p=S.leaf[kind==='bluete'?1:kind==='gelb'?1:0];
if(kind==='weide'){tr(23,12,36);R(g,21,34,16,6,'#7a4a2a');R(g,21,34,16,2,'#a06a3c');g.drawImage(blob(58,50,[[29,18,15],[15,24,11],[43,24,11],[21,14,11],[37,14,11]],p,seed),0,7);return outline(c,'#22331c')}
tr(25,8,42);g.drawImage(blob(58,60,[[29,17,15],[16,26,13],[42,26,13],[29,34,16],[18,38,11],[40,38,11]],p,seed),0,0);return outline(c,season==='herbst'?'#4d2415':kind==='bluete'?'#6b2f4c':'#1c3a22')}
function bush(season,seed){const S=SEASONS[season],p=season==='winter'?['#a9bfd8','#cddcec','#eef5fc','#ffffff']:S.leaf[0],c=blob(24,18,[[8,11,7],[16,11,7],[12,8,7]],p,seed),g=c.getContext('2d');if(S.fl)for(let i=0;i<5;i++)R(g,5+hash(i,seed)*14,4+hash(seed,i)*9,2,2,S.fl[seed%4]);return outline(c,season==='winter'?'#6f86a5':'#1f3a20')}

/* Häuser */
function wall(g,x,y,w,h,t){
if(t==='ziegel'||t==='stein'){const br=t==='ziegel',bh=br?4:7,bw=br?8:11;R(g,x,y,w,h,br?'#8c4030':'#76806a');for(let r=0;r*bh<h;r++)for(let i=-1;i*bw<w;i++){let a=x+i*bw+(r%2)*(bw>>1),b=Math.max(a,x),e=Math.min(a+bw-1,x+w),k=hash(i,r,w);if(e>b){const H=Math.min(bh-1,h-r*bh);R(g,b,y+r*bh,e-b,H,br?(k<.3?'#b0553d':k<.7?'#bd6246':'#cb7253'):(k<.3?'#98a386':k<.7?'#a8b295':'#b7c0a3'));R(g,b,y+r*bh,e-b,1,br?'#d6846a':'#ccd3b8')}}return}
R(g,x,y,w,h,'#f4e8cc');for(let i=0;i<w*h/22;i++)R(g,x+hash(i,w)*w,y+hash(w,i)*h,2,1,'#e6d5b1')}
const BEAM='#5a3420',BL='#7c4c2c';
const beamH=(g,x,y,w)=>{R(g,x,y,w,3,BEAM);R(g,x,y,w,1,BL)},beamV=(g,x,y,h)=>{R(g,x,y,3,h,BEAM);R(g,x,y,1,h,BL)};
function timber(g,x,y,w,h,step){const n=Math.max(2,Math.round(w/step));for(let i=0;i<=n;i++)beamV(g,x+Math.round(i*(w-3)/n),y,h);beamH(g,x,y,w);beamH(g,x,y+(h>>1),w);beamH(g,x,y+h-3,w);const s=(w-3)/n;line(g,x+2,y+h-4,x+s,y+(h>>1)+2,2,BEAM);line(g,x+w-4,y+h-4,x+w-s-2,y+(h>>1)+2,2,BEAM)}
function win(g,x,y,lit,sh,snow,w=11,h=12){R(g,x-2,y-2,w+4,h+4,'#5a3420');R(g,x-1,y-1,w+2,h+2,'#fff8e6');R(g,x,y,w,h,lit?'#ffc94d':'#5b93b5');if(lit)R(g,x+1,y+1,w-2,h/2,'#ffe695');else{R(g,x,y,w,3,'#86bdd6');line(g,x+2,y+h-4,x+5,y+h-7,1,'#c6e8f2')}R(g,x+(w>>1),y,1,h,'#fff8e6');R(g,x,y+(h>>1)-1,w,1,'#fff8e6');
if(sh)for(const X of[x-7,x+w+2]){R(g,X,y-2,5,h+4,sh);for(let i=0;i<h+3;i+=3)R(g,X+1,y-1+i,3,1,'rgba(255,255,255,.28)')}
R(g,x-3,y+h+1,w+6,2,snow?'#fff':'#c9a06a')}
function flowers(g,x,y,w,c){R(g,x,y,w,4,'#8a4b20');R(g,x,y,w,1,'#b86d35');for(let i=0;i<w;i+=3){R(g,x+i,y-2,2,3,'#3f8a35');R(g,x+i,y-3-(i%2),2,2,c[(i/3|0)%c.length])}}
function door(g,x,y,w,h,c,arch){R(g,x-2,y-2,w+4,h+2,'#4a2a18');R(g,x,y,w,h,c);for(let i=0;i<w;i+=4)R(g,x+i,y,1,h,'rgba(0,0,0,.28)');R(g,x,y,w,1,'rgba(255,255,255,.3)');if(arch){R(g,x+(w>>1),y,1,h,'#2e1a10');for(const Y of[y+4,y+h-6])R(g,x,Y,w,2,'rgba(0,0,0,.3)');line(g,x+2,y+h-7,x+(w>>1)-3,y+7,1,'rgba(255,255,255,.25)');line(g,x+w-3,y+h-7,x+(w>>1)+3,y+7,1,'rgba(255,255,255,.25)')}R(g,x+w-4,y+(h>>1),2,2,'#ffd75e')}
const ROOF={rot:['#8f3626','#b84a30','#d2643f','#6b2519'],braun:['#6d4432','#8b5a3f','#a87350','#4c2d22'],schiefer:['#4a5670','#5f6d8a','#7c8ba8','#343d52'],snow:['#cbd9ea','#e8f0f9','#fff','#a4b8d1']};
function rpix(x,v,p){const r=Math.floor(v/6),m=((v%6)+6)%6,o=(x+(r%2)*4)%8;return m===5?p[3]:o===0?p[0]:m===0?p[2]:hash(x>>3,r)<.18?p[0]:p[1]}
function chimney(g,x,y,snow){R(g,x,y,10,18,'#a34e38');for(let i=3;i<18;i+=4)R(g,x,y+i,10,1,'#7c3626');R(g,x+7,y,3,18,'#8c4030');R(g,x-1,y,12,3,snow?'#fff':'#c98a70');R(g,x+2,y,6,1,'#3a2118')}
function giebel(o){const{w,wh,D,season,lit}=o,ov=6,sl=.72,W=w+ov*2,cx=W/2,gh=Math.round(w/2*sl),H=D+gh+wh+8,top=D+gh+4,[c,g]=mk(W,H),sn=season==='winter',p=ROOF[sn?'snow':o.roof],yr=x=>D+Math.round(Math.abs(x+.5-cx)*sl);
wall(g,ov,D,w,H-D,o.mat||'fach');if(!o.mat){timber(g,ov,top,w,H-top,o.step||16);beamH(g,ov,D+gh-10-(gh>>2),w);for(let i=-2;i<=2;i++)beamV(g,cx-1+i*15,D,gh+4);line(g,cx-16,top,cx-31,top-18,2,BEAM);line(g,cx+14,top,cx+29,top-18,2,BEAM)}
R(g,ov,H-5,w,5,'#8b957c');for(let i=0;i<w;i+=9)R(g,ov+i,H-5,1,5,'#66705a');
if(o.tor){door(g,cx-15,H-36,30,36,'#3f7a4e',1)}else door(g,cx-7,H-25,14,25,o.dc||'#a5432c');
const L=[];const ws=o.tor?[cx-41,cx+30]:[cx-(w>>1)+10,cx+(w>>1)-21];for(const X of ws){win(g,X,H-26,lit,o.tor?null:o.sh,sn);L.push([X+5,H-18]);if(!sn)flowers(g,X-3,H-9,17,SEASONS[season].fl)}
win(g,cx-5,D+(gh>>1)-(o.tor?2:4),lit,null,sn);L.push([cx,D+(gh>>1)+3]);if(o.tor)for(const X of[cx-27,cx+16])win(g,X,top-15,lit&&X<cx,null,sn,9,9);
for(let x=0;x<W;x++)g.clearRect(x,0,1,yr(x));
for(let x=0;x<W;x++){const Y=yr(x),lf=x<cx,q=lf?p:[p[3],p[0],p[1],p[3]];for(let y=Y-D;y<Y;y++)R(g,x,y,1,1,rpix(lf?x:W-x,y-Y+D*4,q));R(g,x,Y,1,1,sn?'#fff':'#e9c48b');R(g,x,Y+1,1,2,sn?'#cfdeee':'#b07c48');if(x>=ov&&x<W-ov)R(g,x,Y+3,1,3,'rgba(60,30,20,.35)')}
R(g,cx-1,0,2,D,p[2]);if(!sn)for(let y=2;y<D;y+=6)R(g,cx-1,y,2,1,p[3]);const[C,G]=mk(W,H+10);G.drawImage(c,0,10);chimney(G,cx+14,D*.3+10|0,sn);
return{c:outline(C),L:L.map(l=>[l[0]+1,l[1]+11]),smoke:[cx+20,D*.3+8|0],w:W,h:H+10,ov}}
function traufe(o){const{w,wh,D,season,lit}=o,ov=6,W=w+ov*2,H=D+wh,[c,g]=mk(W,H+12),sn=season==='winter',p=ROOF[sn?'snow':o.roof],y0=12+D;
wall(g,ov,y0,w,wh,o.mat||'fach');if(!o.mat)timber(g,ov,y0,w,wh,o.step||15);if(o.base){wall(g,ov,y0+wh-o.base,w,o.base,'stein')}else{R(g,ov,y0+wh-5,w,5,'#8b957c');for(let i=0;i<w;i+=9)R(g,ov+i,y0+wh-5,1,5,'#66705a')}
const L=[],dx=ov+o.door;door(g,dx,y0+wh-26,14,26,o.dc||'#3f6f8a');R(g,dx+3,y0+wh-22,8,7,lit?'#ffc94d':'#86bdd6');R(g,dx-3,y0+wh-31,20,3,sn?'#fff':'#8a4b20');
for(const X of o.wins){win(g,ov+X,y0+wh-26,lit,o.sh,sn);L.push([ov+X+5,y0+wh-18]);if(!sn)flowers(g,ov+X-3,y0+wh-10,17,SEASONS[season].fl)}
if(o.up)for(const X of o.up){win(g,ov+X,y0+8,lit&&X%2,null,sn,10,10)}
for(let y=0;y<D;y++)for(let x=0;x<W;x++)R(g,x,12+y,1,1,rpix(x,y,p));R(g,0,12,W,2,p[2]);R(g,0,12,2,D,sn?'#fff':'#c98f58');R(g,W-2,12,2,D,sn?'#cfdeee':'#8a5a32');R(g,0,12+D,W,2,sn?'#fff':'#7a4a2a');R(g,ov,14+D,w,3,'rgba(60,30,20,.38)');
if(o.gaube)for(const X of o.gaube){const x=ov+X,y=12+D-24;for(let i=0;i<13;i++)R(g,x+11-i,y-6+(i*.6|0),i*2+1,1,p[i%3?1:2]);R(g,x,y+2,23,16,'#f4e8cc');beamV(g,x,y+2,16);beamV(g,x+20,y+2,16);win(g,x+7,y+5,lit,null,sn,9,9);L.push([x+11,y+9]);for(let i=0;i<14;i++){R(g,x+11-i,y-7+(i*.7|0),2,3,p[2]);R(g,x+11+i,y-7+(i*.7|0),2,3,p[0])}}
chimney(g,W-28,0,sn);
if(o.sign){const tw=o.sign.length*4+5,x=dx+7-(tw>>1),y=y0+wh-42;R(g,x,y,tw,10,'#4a2410');R(g,x+1,y+1,tw-2,8,'#f0c065');text(g,o.sign,x+3,y+3,'#4a2410')}
return{c:outline(c),L:L.map(l=>[l[0]+1,l[1]+1]),smoke:[W-23,0],w:W,h:H+12,ov}}
function wheel(a){const[c,g]=mk(50,50),q=25;for(let i=0;i<8;i++){const t=a+i*Math.PI/4;line(g,q,q,q+Math.cos(t)*20,q+Math.sin(t)*20,2,'#8a5a32')}
for(let i=0;i<120;i++){const t=i*Math.PI/60;R(g,q+Math.cos(t)*20,q+Math.sin(t)*20,2,2,'#6b4024');R(g,q+Math.cos(t)*14,q+Math.sin(t)*14,1,1,'#7a4a2a')}
for(let i=0;i<16;i++){const t=a+i*Math.PI/8;line(g,q+Math.cos(t)*17,q+Math.sin(t)*17,q+Math.cos(t)*23,q+Math.sin(t)*23,2,'#b07c48')}disc(g,q,q,3,3,'#4a2a18');R(g,q-1,q-1,2,2,'#c9a06a');return outline(c)}

/* Figuren: d = 0 vorn, 1 links, 2 rechts, 3 hinten */
function person(p,d,f){const[c,g]=mk(18,31),s=f===1?1:f===3?-1:0,b=f%2?1:0,X=1,Y=b;
const dk='rgba(40,15,30,.22)',side=d===1||d===2;
if(side){R(g,X+5+s*2,24,4,5,p.pants);R(g,X+7-s*2,24,4,5,p.pants);R(g,X+5+s*2,28,5,2,p.shoe);R(g,X+7-s*2,28,5,2,p.shoe)}
else{R(g,X+4,23,4,6-(s>0?1:0),p.pants);R(g,X+9,23,4,6-(s<0?1:0),p.pants);R(g,X+4,28-(s>0?1:0),4,2,p.shoe);R(g,X+9,28-(s<0?1:0),4,2,p.shoe)}
R(g,X+(side?4:3),Y+13,side?9:11,11,p.shirt);R(g,X+(side?4:3),Y+21,side?9:11,2,p.pants);R(g,X+11,Y+13,2,10,dk);
if(p.apron&&d!==3)R(g,X+5,Y+16,7,8,'#fff3dc');
if(side){R(g,X+7+s,Y+14,3,7,p.shirt);R(g,X+7+s,Y+14,1,7,dk);R(g,X+7+s,Y+20,3,2,p.skin)}else for(const[a,k]of[[1,s],[14,-s]]){R(g,X+a,Y+14,2,6+k,p.shirt);R(g,X+a,Y+19+k,2,2,p.skin)}
R(g,X+3,Y+3,11,10,p.skin);R(g,X+4,Y+12,9,1,'rgba(150,60,30,.35)');
R(g,X+3,Y,11,4,p.hair);R(g,X+2,Y+1,13,3,p.hair);R(g,X+4,Y+1,5,1,p.hl);
if(d===0){R(g,X+2,Y+3,2,p.long?10:5,p.hair);R(g,X+13,Y+3,2,p.long?10:5,p.hair);R(g,X+4,Y+4,4,1,p.hair);R(g,X+6,Y+7,1,3,'#2b1a24');R(g,X+10,Y+7,1,3,'#2b1a24');R(g,X+4,Y+10,2,1,'#ef9a80');R(g,X+11,Y+10,2,1,'#ef9a80');if(p.beard){R(g,X+4,Y+10,9,4,p.hair);R(g,X+7,Y+11,3,1,'#a04a3a')}}
else if(d===3){R(g,X+2,Y+2,13,p.long?12:8,p.hair);R(g,X+5,Y+3,6,1,p.hl)}
else{R(g,X+2,Y+3,6,p.long?10:6,p.hair);R(g,X+11,Y+7,1,3,'#2b1a24');R(g,X+14,Y+9,1,1,p.skin);if(p.beard)R(g,X+8,Y+10,6,4,p.hair)}
if(p.scarf){R(g,X+3,Y+12,11,2,p.scarf);R(g,X+(d===3?8:4),Y+13,3,5,p.scarf)}
if(p.hat){R(g,X+1,Y+2,15,2,p.hat);R(g,X+3,Y-1,11,3,p.hat);R(g,X+3,Y+1,11,1,'rgba(0,0,0,.3)')}
let o=outline(c);if(d===1){const[m,h]=mk(o.width,o.height);h.scale(-1,1);h.drawImage(o,-o.width,0);o=m}return o}
const P={du:{skin:'#f2b88c',hair:'#8a4a24',hl:'#b86d35',shirt:'#e0563f',pants:'#3f5a94',shoe:'#5a3420',scarf:'#ffd24a'},
jule:{n:'Jule',skin:'#f6c9a4',hair:'#e0a83c',hl:'#ffd97a',shirt:'#4a9a8a',pants:'#7a4a6a',shoe:'#5a3420',long:1},
heinz:{n:'Heinz',skin:'#eab08a',hair:'#d9d9de',hl:'#fff',shirt:'#5a78b8',pants:'#5a4a3a',shoe:'#33241c',beard:1,hat:'#5a6a4a'},
mira:{n:'Mira',skin:'#a86a44',hair:'#2e1c22',hl:'#5a3a44',shirt:'#e8a13a',pants:'#3f6a4a',shoe:'#4a2a20',long:1},
wirt:{n:'Theo',skin:'#f0b890',hair:'#6b3520',hl:'#94522f',shirt:'#8c3a4a',pants:'#3a3440',shoe:'#2a1a18',beard:1,apron:1}};
function face(cv,p){const g=cv.getContext('2d');g.clearRect(0,0,48,48);for(let i=0;i<48;i++)R(g,0,i,48,1,i<16?'#9cc7d8':i<32?'#b4d6d6':'#cfe3c4');const dk='rgba(110,40,30,.28)';
if(p.long){disc(g,24,24,17,18,p.hair);R(g,8,24,33,18,p.hair)}
disc(g,24,50,20,13,p.shirt);disc(g,30,51,13,11,'rgba(0,0,0,.12)');if(p.apron)R(g,16,40,17,8,'#fff3dc');R(g,20,33,9,7,p.skin);R(g,20,36,9,2,dk);
disc(g,24,23,13,14,p.skin);for(let y=12;y<37;y++){const w=Math.round(13*Math.sqrt(Math.max(0,1-((y-23)/14)**2)));R(g,24+w-3,y,4,1,dk)}
if(p.beard){disc(g,24,33,11,7,p.hair);R(g,12,22,3,10,p.hair);R(g,34,22,3,10,p.hair);disc(g,20,34,5,2,p.hl)}
R(g,19,31,10,1,'#8c3a30');R(g,20,32,8,1,p.beard?'#c9705a':'#d98a70');
for(const x of[16,28]){R(g,x,20,6,6,'#fff');R(g,x+2,20,3,6,p.hair==='#2e1c22'?'#5a3420':'#3f6a94');R(g,x+3,22,2,3,'#1c1420');R(g,x+2,21,1,1,'#fff');R(g,x-1,19,8,1,'#3a2118');R(g,x-1,16,7,2,p.hair)}
R(g,24,26,2,3,dk);R(g,13,28,4,2,'rgba(240,110,90,.5)');R(g,31,28,4,2,'rgba(240,110,90,.5)');
disc(g,24,11,14,6,p.hair);for(let i=0;i<14;i++)R(g,11+i*2,13,2,3+hash(i,5)*4,p.hair);disc(g,20,8,7,2,p.hl);
if(p.hat){R(g,6,11,37,4,p.hat);disc(g,24,8,14,7,p.hat);R(g,10,9,29,2,'#3a3020')}}
/* Autos: d = 0 nach unten, 1 links, 2 rechts, 3 nach oben */
function auto(p,d,f,drv){const sd=d===1||d===2;if(sd){const[c,g]=mk(52,29);
R(g,14,1,22,3,p.r);R(g,12,3,27,2,p.r);R(g,10,5,31,8,p.m);R(g,13,5,11,7,'#8fd0e6');R(g,27,5,11,7,'#8fd0e6');R(g,38,8,2,4,'#8fd0e6');R(g,13,5,11,2,'#c8ecf5');R(g,27,5,11,2,'#c8ecf5');
if(drv){R(g,29,5,6,7,P.du.skin);R(g,28,4,7,3,P.du.hair);R(g,28,5,2,5,P.du.hair);R(g,33,8,1,2,'#2b1a24')}
R(g,1,12,49,10,p.m);R(g,2,11,46,2,p.r);R(g,1,18,49,4,p.d);R(g,25,12,1,8,p.d);R(g,20,14,4,1,p.d);R(g,0,20,51,2,'#c4c8d0');R(g,48,13,3,4,'#ffe695');R(g,0,13,3,4,'#d2342c');
for(const x of[11,39]){disc(g,x,22,6,6,p.d);disc(g,x,22,5,5,'#26242c');disc(g,x,22,2,2,'#c4c8d0');const a=f*.8;R(g,x+Math.cos(a)*3.4,22+Math.sin(a)*3.4,1,1,'#8a8f98')}
let o=outline(c,'#241a24');if(d===1){const[m,h]=mk(o.width,o.height);h.scale(-1,1);h.drawImage(o,-o.width,0);o=m}return o}
const[c,g]=mk(30,40),up=d===3;R(g,1,29,5,10,'#26242c');R(g,24,29,5,10,'#26242c');
R(g,5,0,20,2,p.r);R(g,3,2,24,12,p.r);R(g,4,3,2,9,'#fff8');R(g,3,13,24,9,p.m);R(g,5,14,20,7,'#8fd0e6');R(g,5,14,20,2,'#c8ecf5');
if(drv){const x=up?8:16;R(g,x,15,7,6,up?P.du.hair:P.du.skin);R(g,x,14,7,3,P.du.hair);if(!up){R(g,x+1,18,1,2,'#2b1a24');R(g,x+5,18,1,2,'#2b1a24')}}
R(g,1,21,28,15,p.m);R(g,2,21,26,2,p.r);R(g,1,31,28,5,p.d);if(!up){R(g,8,24,1,5,p.d);R(g,21,24,1,5,p.d)}
for(const x of[2,23])R(g,x,27,5,4,up?'#d2342c':'#ffe695');R(g,0,33,30,2,'#c4c8d0');R(g,9,29,12,6,'#fff');text(g,'UN',11,30,'#1c1c28');R(g,9,29,1,6,'#2f5ac0');return outline(c,'#241a24')}
const LACK=[{m:'#d2432f',r:'#ee6a4a',d:'#962a22'},{m:'#3f7fc0',r:'#66a8e0',d:'#2a5690'},{m:'#e8b030',r:'#ffd35c',d:'#b07a1c'}];
