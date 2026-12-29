// Motor tipográfico: lê fontes TTF/OTF e desenha texto com efeitos num canvas sempre transparente.
// Contorno, sombra, 3D e brilho são % do corpo da letra, então o estilo se mantém em qualquer tamanho.
const Tipo=(()=>{
const DEF={font:'',size:200,ls:0,lh:95,align:'center',b:false,i:false,rot:0,fill:'solid',c1:'#ffffff',c2:'#ff4d8d',dir:0,sw:0,sc:'#0b0b0d',sh:0,sb:0,shc:'#0b0b0d',gl:0,glc:'#2ff3ff',d:0,dc:'#0b0b0d',dx:1,warp:'none',wi:40,skew:0,op:100};
const RANGE={size:[60,400],ls:[-12,60],lh:[60,180],rot:[-45,45],sw:[0,25],sh:[0,30],sb:[0,50],gl:[0,100],d:[0,40],wi:[-100,100],skew:[-35,35],op:[10,100]};
const ENUM={align:['left','center','right'],fill:['solid','grad'],dir:[0,90,45],dx:[-1,0,1],warp:['none','arco','onda','bojo','cone']};
// Completa e valida uma configuração salva
function norm(c){
  const o={...DEF};c=c||{};
  for(const k in DEF){const v=c[k];if(v===undefined)continue;
    if(RANGE[k]){const n=Number(v);if(Number.isFinite(n))o[k]=Math.min(RANGE[k][1],Math.max(RANGE[k][0],n))}
    else if(ENUM[k]){if(ENUM[k].includes(v))o[k]=v}
    else if(typeof DEF[k]==='boolean')o[k]=!!v;
    else if(k==='font')o.font=String(v).slice(0,80);
    else if(/^#[0-9a-f]{6}$/i.test(v))o[k]=v}
  return o;
}
// Lê família, peso e itálico do próprio arquivo
function parse(buf){
  const v=new DataView(buf),bad=()=>{throw Error('Este arquivo não é uma fonte TTF ou OTF.')};
  if(buf.byteLength<100)bad();
  const sig=v.getUint32(0);if(![0x00010000,0x4f54544f,0x74727565].includes(sig))bad();
  const t={};try{
    for(let i=0,n=v.getUint16(4);i<n;i++){const p=12+i*16;t[String.fromCharCode(v.getUint8(p),v.getUint8(p+1),v.getUint8(p+2),v.getUint8(p+3))]=v.getUint32(p+8)}
    const names={};
    if(t.name!==undefined){const p=t.name,n=v.getUint16(p+2),s=p+v.getUint16(p+4);
      for(let i=0;i<n;i++){const r=p+6+i*12,pl=v.getUint16(r),id=v.getUint16(r+6),len=v.getUint16(r+8),off=s+v.getUint16(r+10);
        if(id!==1&&id!==16)continue;let x='';
        if(pl===1)for(let j=0;j<len;j++)x+=String.fromCharCode(v.getUint8(off+j));else for(let j=0;j+1<len;j+=2)x+=String.fromCharCode(v.getUint16(off+j));
        if(pl!==1||!names[id])names[id]=x}}
    const o=t['OS/2'];let weight=o!==undefined?v.getUint16(o+4):400;const italic=o!==undefined&&!!(v.getUint16(o+62)&1);
    if(weight<100||weight>1000)weight=400;
    const r={family:(names[16]||names[1]||'').replace(/[\0-\x1f"\\]/g,'').trim().slice(0,60),weight,italic,ext:sig===0x4f54544f?'otf':'ttf'};
    if(t.fvar!==undefined){const p=t.fvar,a=p+v.getUint16(p+4),n=v.getUint16(p+8),z=v.getUint16(p+10);
      for(let i=0;i<n;i++)if(v.getUint32(a+i*z)===0x77676874){r.wmin=v.getInt32(a+i*z+4)/65536;r.wmax=v.getInt32(a+i*z+12)/65536}}
    return r;
  }catch{bad()}
}
// Cada arquivo vira uma família própria: assim o navegador nunca inventa negrito ou itálico falso
const loaded=new Map();
const face=f=>'sl-'+(f.url||'').replace(/[^a-z0-9]/gi,'_');
function load(f){
  if(!loaded.has(f.url)){
    const d=f.wmax?{weight:`${f.wmin} ${f.wmax}`}:{};
    const add=async src=>{const x=new FontFace(face(f),src,d);await x.load();document.fonts.add(x)};
    const p=fetch(f.url).then(r=>{if(!r.ok)throw 0;return r.arrayBuffer()}).then(add).catch(()=>add(`url("${f.url}")`));
    p.catch(()=>loaded.delete(f.url));loaded.set(f.url,p);
  }
  return loaded.get(f.url);
}
const css=(f,px,b)=>`${f?.wmax?Math.round(b?Math.min(700,f.wmax):Math.min(f.wmax,Math.max(f.wmin,400))):400} ${px}px ${f?`"${face(f)}",`:''}sans-serif`;
const isBold=f=>f.weight>=600;
// Escolhe o arquivo certo e diz se a família tem negrito e itálico de verdade
function pick(fs,b,i){
  const vb=f=>f.wmax>=600&&f.wmin<600;
  const at=(b,i)=>fs.filter(f=>f.italic===i&&(vb(f)||isBold(f)===b)).sort((x,y)=>Math.abs(x.weight-(b?700:400))-Math.abs(y.weight-(b?700:400)))[0];
  const canB=fs.some(f=>vb(f))||(fs.some(isBold)&&fs.some(f=>!isBold(f))),canI=fs.some(f=>f.italic)&&fs.some(f=>!f.italic);
  b=b&&canB;i=i&&canI;
  return{f:at(b,i)||at(!b,i)||fs[0],canB,canI,b};
}
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=Math.max(1,Math.ceil(w));c.height=Math.max(1,Math.ceil(h));return c};
const meas=cv(1,1).getContext('2d');
// Letras que a fonte não tem: a largura muda conforme a fonte reserva
function missing(text,f){
  return[...new Set(text.replace(/\s/g,''))].filter(ch=>{const w=r=>{meas.font=`100px "${face(f)}",${r}`;return meas.measureText(ch).width};return w('monospace')!==w('serif')||w('monospace')!==w('sans-serif')});
}
/* text, configuração, {f,b} de pick() e lado maior desejado em px → canvas aparado */
function render(text,c,p,mode){
  const lines=text.replace(/\s+$/,'').split('\n');
  const layout=em=>{meas.font=css(p.f,em,p.b);const ls=em*c.ls/100;
    return lines.map(t=>{const g=[...t];if(!ls)return{t,w:meas.measureText(t).width};
      let s='';const xs=g.map((ch,i)=>{const x=meas.measureText(s+ch).width-meas.measureText(ch).width;s+=ch;return x+i*ls});
      return{g,xs,w:meas.measureText(t).width+ls*(g.length-1)}})};
  const base=layout(c.size),long=Math.max(1,...base.map(l=>l.w),c.size*(1+(lines.length-1)*c.lh/100));
  // O PNG final sai com pelo menos 2× o tamanho no Story, entre 1400 e 2400 px
  const s=mode==='export'?Math.min(2400/long,Math.max(2,1400/long)):Math.min(1.5,mode/long);
  const em=c.size*s,L=layout(em),W=Math.max(1,...L.map(l=>l.w)),lh=em*c.lh/100,H=em*1.1+lh*(lines.length-1);
  const sw=em*c.sw/100,pad=Math.ceil(em*.5+sw);
  // 1. contorno e preenchimento
  let F=cv(W+pad*2,H+pad*2),x=F.getContext('2d');
  x.font=css(p.f,em,p.b);x.textBaseline='alphabetic';x.lineJoin='round';x.lineCap='round';
  const each=fn=>L.forEach((l,i)=>{const X=pad+(c.align==='left'?0:c.align==='right'?W-l.w:(W-l.w)/2),Y=pad+em*.88+i*lh;l.g?l.g.forEach((ch,j)=>fn(ch,X+l.xs[j],Y)):fn(l.t,X,Y)});
  if(sw){x.strokeStyle=c.sc;x.lineWidth=sw*2;each((t,a,b)=>x.strokeText(t,a,b))}
  if(c.fill==='grad'){const cx=pad+W/2,cy=pad+H/2,a=c.dir*Math.PI/180,sx=c.dir===0?0:W/2*Math.sin(a),sy=c.dir===90?0:H/2*Math.cos(a);
    const g=x.createLinearGradient(cx-sx,cy-sy,cx+sx,cy+sy);g.addColorStop(.12,c.c1);g.addColorStop(.88,c.c2);x.fillStyle=g}else x.fillStyle=c.c1;
  each((t,a,b)=>x.fillText(t,a,b));
  // 2. distorção, coluna por coluna
  const k=c.wi/100;
  if(c.warp!=='none'&&k){
    const amp=c.warp==='arco'?Math.min(W*.22,em*1.6)*k:em*.3*k;
    const ex=Math.ceil(c.warp==='arco'||c.warp==='onda'?Math.abs(amp)*1.6:F.height*.35),O=cv(F.width,F.height+ex*2),o=O.getContext('2d');
    for(let i=0;i<F.width;i++){const u=(i-pad)/W*2-1,q=Math.max(-1.15,Math.min(1.15,u));let dy=0,z=1;
      if(c.warp==='arco')dy=amp*(q*q-.5);else if(c.warp==='onda')dy=-amp*Math.sin(u*Math.PI);
      else if(c.warp==='bojo')z=1+k*.6*(1-Math.min(1,q*q));else z=1+k*.5*q;
      z=Math.max(.2,z);const h=F.height*z;o.drawImage(F,i,0,1,F.height,i,ex+dy+(F.height-h)/2,1,h)}
    F=O;
  }
  // 3. volume 3D: a silhueta é repetida dobrando a distância a cada passo
  const n=Math.round(em*c.d/100*(c.dx?.75:1));
  if(n){
    const E=cv(F.width+n*2,F.height+n),e=E.getContext('2d');e.drawImage(F,n,0);
    for(let q=0;q<n;){const st=Math.min(q+1,n-q);e.drawImage(E,c.dx*st,st);q+=st}
    e.globalCompositeOperation='source-in';e.fillStyle=c.dc;e.fillRect(0,0,E.width,E.height);
    e.globalCompositeOperation='source-over';e.drawImage(F,n,0);F=E;
  }
  // 4. rotação, inclinação, brilho e sombra
  const r=c.rot*Math.PI/180,sk=Math.tan(-c.skew*Math.PI/180),w2=F.width+Math.abs(sk)*F.height,h2=F.height;
  const dist=em*c.sh/100,blur=em*c.sb/100,gl=em*c.gl/100*.55,m=Math.ceil(Math.max(dist+blur*1.3,gl*1.4)+4);
  const R=cv(Math.abs(w2*Math.cos(r))+Math.abs(h2*Math.sin(r))+m*2,Math.abs(w2*Math.sin(r))+Math.abs(h2*Math.cos(r))+m*2),y=R.getContext('2d');
  y.imageSmoothingQuality='high';y.translate(R.width/2,R.height/2);y.rotate(r);y.transform(1,0,sk,1,0,0);y.drawImage(F,-F.width/2,-F.height/2);
  let out=R;
  if(dist||blur||gl){
    out=cv(R.width,R.height);const o=out.getContext('2d'),far=R.width+50;
    const ghost=(col,b,d)=>{o.shadowColor=col;o.shadowBlur=b;o.shadowOffsetX=far+d;o.shadowOffsetY=d;o.drawImage(R,-far,0)};
    if(gl){ghost(c.glc,gl,0);ghost(c.glc,gl*.5,0);ghost(c.glc,gl*.2,0)}
    if(dist||blur)ghost(c.shc,blur,dist*.75);
    o.shadowColor='transparent';o.shadowBlur=o.shadowOffsetX=o.shadowOffsetY=0;o.drawImage(R,0,0);
  }
  // 5. apara as bordas vazias e aplica a opacidade
  const D=out.getContext('2d').getImageData(0,0,out.width,out.height).data,bw=out.width,bh=out.height;
  const px=new Uint32Array(D.buffer);let x0=bw,y0=-1,x1=-1,y1=-1;
  for(let j=0;j<bh;j++){const a=j*bw;let i=0;while(i<bw&&!px[a+i])i++;if(i===bw)continue;if(y0<0)y0=j;y1=j;if(i<x0)x0=i;let q=bw-1;while(!px[a+q])q--;if(q>x1)x1=q}
  if(y0<0)return null;
  const Z=cv(x1-x0+5,y1-y0+5),z=Z.getContext('2d');z.globalAlpha=c.op/100;z.drawImage(out,2-x0,2-y0);
  Z.unit=s;return Z;
}
return{DEF,RANGE,norm,parse,load,pick,missing,render,face,css};
})();
