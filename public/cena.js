/* Plenário de bolso — cena em pixel art desenhada num buffer RGBA.
   Roda igual no navegador (putImageData) e no node (prévia em PNG). */
const SCENE=(()=>{
const W=384,H=256,MX=192,MY=66;
const hex=c=>{c=c.replace('#','');return[parseInt(c.slice(0,2),16),parseInt(c.slice(2,4),16),parseInt(c.slice(4,6),16)]};
function makeFB(){return{w:W,h:H,d:new Uint8ClampedArray(W*H*4),alpha:1}}
function px(fb,x,y,w,h,c){x|=0;y|=0;const[r,g,b]=typeof c==='string'?hex(c):c,a=fb.alpha;
  for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){const k=(j*W+i)*4,d=fb.d;
    if(a>=1){d[k]=r;d[k+1]=g;d[k+2]=b}else{d[k]=d[k]*(1-a)+r*a;d[k+1]=d[k+1]*(1-a)+g*a;d[k+2]=d[k+2]*(1-a)+b*a}d[k+3]=255}}
function shade(fb,x,y,w,h,f){for(let j=Math.max(0,y);j<Math.min(H,y+h);j++)for(let i=Math.max(0,x);i<Math.min(W,x+w);i++){const k=(j*W+i)*4,d=fb.d;d[k]*=f;d[k+1]*=f;d[k+2]*=f}}
/* assentos: leque voltado para a Mesa, 5 fileiras */
function seats(n){
  const R=[64,90,116,142,168],cnt=[8,11,15,17,19];
  const out=[];R.forEach((r,ri)=>{const c=cnt[ri];for(let k=0;k<c;k++){const a=(20+140*(k+.5)/c)*Math.PI/180;out.push({x:Math.round(MX+r*Math.cos(a)),y:Math.round(MY+14+r*Math.sin(a)*0.9),a,row:ri})}});
  out.sort((p,q)=>q.a-p.a||p.row-q.row);
  return out.slice(0,n);
}
function background(fb){
  /* cúpula invertida: teto côncavo com anéis de luz */
  px(fb,0,0,W,H,'#0d1d25');
  for(let y=0;y<92;y++){const t=y/92;px(fb,0,y,W,1,[13+8*t,29+16*t,37+16*t])}
  for(let ring=0;ring<5;ring++){const r=60+ring*38,yc=-30;for(let a=8;a<=172;a+=1){const t=a*Math.PI/180,x=MX+r*Math.cos(t)*1.5,y=yc+r*Math.sin(t)*.36;
    if(y>=0&&y<30)px(fb,x,y,1,1,ring%2?'#21414d':'#1c3a45')}
    for(let a=10;a<=170;a+=10-ring){const t=a*Math.PI/180,x=MX+r*Math.cos(t)*1.5,y=yc+r*Math.sin(t)*.36;if(y>=0&&y<30)px(fb,x,y,2,1,'#f3d98a')}}
  /* galerias do público, nas laterais altas */
  for(const side of[0,1]){const x0=side?276:0,x1=side?W:108;
    px(fb,x0,34,x1-x0,22,'#163541');
    for(let x=x0+3;x<x1-3;x+=6){const h=((x*7)%5);px(fb,x,40+(h%2),4,4,['#c8a07a','#8a6244','#e3c3a0','#5d4130'][h%4]);px(fb,x,44+(h%2),4,5,['#3d5a80','#7a7a7a','#9c4a4a','#4a7a5a','#c9b458'][h%5])}
    px(fb,x0,52,x1-x0,2,'#b9c6c9');px(fb,x0,54,x1-x0,2,'#5f7880')}
  /* painéis eletrônicos dos dois lados da Mesa */
  for(const x0 of[20,290]){px(fb,x0-2,6,78,32,'#2b2b2b');px(fb,x0,8,74,28,'#050a0c');
    for(let y=10;y<34;y+=3)for(let x=x0+2;x<x0+72;x+=3)px(fb,x,y,1,1,'#0f2a17')}
  /* parede de madeira atrás da Mesa */
  px(fb,112,20,160,58,'#5c3a1e');
  for(let x=114;x<270;x+=6){px(fb,x,20,4,58,'#74492a');px(fb,x,20,1,58,'#8a5a35')}
  px(fb,112,20,160,3,'#3b2412');
  /* brasão estilizado no centro da parede */
  px(fb,MX-9,26,18,18,'#2d6e3a');px(fb,MX-7,28,14,14,'#d9b23a');px(fb,MX-4,31,8,8,'#2a4fa3');
  for(let i=0;i<5;i++)px(fb,MX-3+((i*5)%7),32+((i*3)%6),1,1,'#ffffff');
  /* bandeira do Brasil num mastro */
  px(fb,122,24,1,40,'#c9c9c9');px(fb,123,25,20,13,'#2f8f46');
  px(fb,129,27,8,1,'#f2cc32');px(fb,127,28,12,1,'#f2cc32');px(fb,125,29,16,1,'#f2cc32');px(fb,125,30,16,3,'#f2cc32');px(fb,125,33,16,1,'#f2cc32');px(fb,127,34,12,1,'#f2cc32');px(fb,129,35,8,1,'#f2cc32');
  px(fb,130,29,6,5,'#23408e');px(fb,130,31,6,1,'#f0f0f0');
  /* carpete verde do plenário */
  px(fb,0,78,W,H-78,'#2f7d4e');
  for(let y=78;y<H;y+=4)for(let x=((y/4)%2)*4;x<W;x+=8)px(fb,x,y,2,2,'#2b7349');
  /* degraus em leque: o plenário sobe em anfiteatro */
  for(let ri=0;ri<6;ri++){const r=50+ri*26;for(let a=14;a<=166;a+=.35){const t=a*Math.PI/180,x=MX+r*Math.cos(t),y=MY+14+r*Math.sin(t)*.9;
    px(fb,x,y,2,2,'#3b9460');px(fb,x,y+2,2,1,'#245e3d')}}
  /* degraus e Mesa Diretora em dois níveis */
  px(fb,128,60,128,22,'#3e2a18');
  px(fb,134,56,116,4,'#8f6236');
  for(let i=0;i<7;i++){const cx=146+i*15;px(fb,cx,48,10,9,'#7a2633');px(fb,cx,48,10,2,'#9a3644')}
  px(fb,132,60,120,10,'#a06a38');px(fb,132,60,120,2,'#c58a4c');px(fb,132,69,120,1,'#5a381c');
  for(let x=140;x<250;x+=14)px(fb,x,62,6,1,'#e7d7b0');
  px(fb,146,72,92,8,'#8f5d30');px(fb,146,72,92,2,'#b77a42');
  /* tribuna */
  px(fb,MX-8,82,16,12,'#a06a38');px(fb,MX-8,82,16,2,'#c58a4c');px(fb,MX-1,77,2,6,'#222');px(fb,MX-2,76,4,2,'#555');
  px(fb,MX-14,94,28,3,'#6f4626');
  /* corredores radiais */
  for(const a of[56,92,124]){const r0=a*Math.PI/180;for(let t=56;t<186;t+=2){const x=MX+t*Math.cos(r0),y=MY+14+t*Math.sin(r0)*.9;if(y<H)px(fb,x-2,y,5,2,'#286a43')}}
}
function chair(fb,x,y){px(fb,x-5,y-10,10,9,'#1f5c3a');px(fb,x-5,y-10,10,2,'#2f7b50');px(fb,x-6,y-4,12,2,'#184a2f')}
function desk(fb,x,y){px(fb,x-7,y-15,14,4,'#c9a06a');px(fb,x-7,y-15,14,1,'#e3c08a');px(fb,x-7,y-11,14,1,'#7d5a34');px(fb,x-1,y-14,2,1,'#3a3a3a')}
function person(fb,s,d,tick,opts){
  const{x,y}=s;fb.alpha=opts.dim?.3:1;
  desk(fb,x,y);chair(fb,x,y);
  if(d.presente){
    const b=(opts.anim&&((tick+(d.ph||0))%5===0))?-1:0,oy=y-12+b;
    const skin=d.skin||'#d8a77f',hair=d.hair||'#2a1d14',shirt=d.cor||'#888';
    /* vista de costas, olhando para a Mesa */
    px(fb,x-3,oy,6,6,skin);px(fb,x-3,oy,6,4,hair);px(fb,x-4,oy+1,1,3,skin);px(fb,x+3,oy+1,1,3,skin);
    if(d.hl)px(fb,x-3,oy,6,1,d.hl);
    px(fb,x-5,oy+6,10,6,shirt);px(fb,x-5,oy+6,10,1,'#ffffff');px(fb,x-1,oy+6,2,1,'#e9e9e9');
    px(fb,x-5,oy+11,10,1,[20,20,20]);
  }else{
    px(fb,x-1,y-16,2,2,'#ff6b6b');
  }
  fb.alpha=1;
}
function marker(fb,s,tick,anim){const by=s.y-26+(anim?tick%2:0);px(fb,s.x-3,by,7,2,'#ffcc4d');px(fb,s.x-2,by+2,5,1,'#ffcc4d');px(fb,s.x-1,by+3,3,1,'#ffcc4d');px(fb,s.x,by+4,1,1,'#ffcc4d')}
function ring(fb,s,c){const x=s.x-7,y=s.y-17;px(fb,x,y,15,1,c);px(fb,x,y+20,15,1,c);px(fb,x,y,1,21,c);px(fb,x+14,y,1,21,c)}
function draw(fb,deps,state){
  background(fb);
  const order=[...deps].sort((a,b)=>a.seat.y-b.seat.y);
  for(const d of order){person(fb,d.seat,d,state.tick,{dim:state.dim&&state.dim(d),anim:state.anim});
    if(state.follow&&state.follow.has(d.id))px(fb,d.seat.x+4,d.seat.y-17,3,3,'#ffcc4d');}
  if(state.hover&&state.hover!==state.sel)ring(fb,state.hover.seat,'#ffcc4d');
  if(state.sel)marker(fb,state.sel.seat,state.tick,state.anim);
}
return{W,H,makeFB,draw,seats,background};
})();
if(typeof module!=='undefined')module.exports=SCENE;

