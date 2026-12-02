const S=require('../scene.js'),zlib=require('zlib'),fs=require('fs');
const fb=S.makeFB(),seats=S.seats(70),cols=['#2d5bd1','#d33a3a','#22a6b3','#f08c2e','#8a5cc2','#e8c33a'];
const deps=seats.map((s,i)=>({id:i,seat:s,presente:i%23!==5,cor:cols[i%6],skin:['#e0b48e','#c68a5b','#9c6640'][i%3],hair:['#2a1d14','#a8a8a8','#5a3a1e'][i%3]}));
S.draw(fb,deps,{tick:0,sel:deps[10],hover:deps[40],anim:false});
const sc=3,W=S.W*sc,H=S.H*sc,raw=Buffer.alloc((W*4+1)*H);
for(let y=0;y<H;y++){raw[y*(W*4+1)]=0;for(let x=0;x<W;x++){const k=((y/sc|0)*S.W+(x/sc|0))*4,o=y*(W*4+1)+1+x*4;raw[o]=fb.d[k];raw[o+1]=fb.d[k+1];raw[o+2]=fb.d[k+2];raw[o+3]=255}}
const crc=(b)=>{let c,t=[];for(let n=0;n<256;n++){c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;t[n]=c>>>0}let r=0xffffffff;for(const x of b)r=t[(r^x)&255]^(r>>>8);return(r^0xffffffff)>>>0};
const chunk=(ty,data)=>{const l=Buffer.alloc(4);l.writeUInt32BE(data.length);const td=Buffer.concat([Buffer.from(ty),data]);const c=Buffer.alloc(4);c.writeUInt32BE(crc(td));return Buffer.concat([l,td,c])};
const ih=Buffer.alloc(13);ih.writeUInt32BE(W,0);ih.writeUInt32BE(H,4);ih[8]=8;ih[9]=6;
fs.writeFileSync(process.argv[2],Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',ih),chunk('IDAT',zlib.deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
