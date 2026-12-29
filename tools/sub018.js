// Adesivos da SUB 018 conforme a identidade da festa. Uso: node sub018.js <pasta de saída>
const{chromium}=require('playwright'),fs=require('fs'),path=require('path');
const out=process.argv[2];fs.mkdirSync(out,{recursive:true});
const LG=require('./logos-sub018.json'),L='#dcff00',K='#050505',W='#ffffff',V='#4a2bd6',O='#f1efe9';
// Disco de vinil: reflexos opostos, anel do rótulo e furo; "vs" recorta o reflexo onde outro disco passa por cima
let uid=0;
function disc(x,y,r,vs){
  const id='m'+uid++,p=(a,q)=>`${x+q*Math.cos(a*Math.PI/180)} ${y+q*Math.sin(a*Math.PI/180)}`;
  const w=(a,b)=>`<path fill="#000" d="M${p(a+7,r*.43)}A${r*.43} ${r*.43} 0 0 1 ${p(b-7,r*.43)}L${p(b,r*.9)}A${r*.9} ${r*.9} 0 0 0 ${p(a,r*.9)}Z"/>`;
  return`<mask id="${id}" maskUnits="userSpaceOnUse" x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}"><circle cx="${x}" cy="${y}" r="${r}" fill="#fff"/>${w(-74,-20)}${w(106,160)}${vs?`<circle cx="${vs[0]}" cy="${vs[1]}" r="${vs[2]}" fill="#fff"/>`:''}<circle cx="${x}" cy="${y}" r="${r*.34}" fill="#000"/><circle cx="${x}" cy="${y}" r="${r*.165}" fill="#fff"/></mask><rect x="${x-r}" y="${y-r}" width="${2*r}" height="${2*r}" mask="url(#${id})"/>`;
}
const DS={sub018:()=>disc(3630,502,210,[3581,823,211])+disc(3581,823,211,[3630,502,210]),submundo:()=>disc(2765,264,192),session:()=>disc(2095,745,200)};
const logo=(k,c,w)=>`<svg style="display:block;width:${w}px" viewBox="0 0 ${LG[k].w} ${LG[k].h}" fill="${c}"><path fill-rule="evenodd" d="${LG[k].d.join('')}"/>${DS[k]()}</svg>`;
const globe=(c,s,sw=20)=>`<svg style="display:block;width:${s}px" viewBox="-220 -220 440 440" fill="none" stroke="${c}" stroke-width="${sw}"><g transform="rotate(-14)"><circle r="200"/>${[62,140].map(r=>`<ellipse rx="${r}" ry="200"/>`).join('')}${[-125,-45,45,125].map(y=>{const q=Math.sqrt(200*200-y*y);return`<path d="M${-q} ${y}Q0 ${y+38} ${q} ${y}"/>`}).join('')}</g></svg>`;
const ast=c=>`<svg style="display:block;width:900px" viewBox="-460 -460 920 920" fill="${c}">${[0,45,90,135].map((a,i)=>`<path transform="rotate(${a})" d="M-${430+i*6} -72L${436-i*7} -82L${428+i*5} 80L-${436-i*4} 74Z"/>`).join('')}</svg>`;
const bars=[4,2,8,3,3,2,2,5,14,3,3,2,3,2,13,4,5,2,2,3,2,2,8];
const bar=(c,w,h)=>{const u=w/bars.reduce((a,b)=>a+b);let x=0;return`<svg style="display:block" width="${w}" height="${h}" fill="${c}">${bars.map((b,i)=>{const r=i%2?'':`<rect x="${x*u}" width="${b*u}" height="${h}"/>`;x+=b;return r}).join('')}</svg>`};
const haz=(w,h)=>`<div style="width:${w}px;height:${h}px;background:repeating-linear-gradient(-55deg,${K} 0 34px,${L} 34px 68px)"></div>`;
// Tarjas: uma por linha, na largura do texto
const tj=(ls,bg,c,z,al='flex-start',rot=0,ex='')=>`<div style="display:flex;flex-direction:column;align-items:${al};transform:rotate(${rot}deg)">${ls.map((t,i)=>`<div class="t" style="background:${bg};color:${c};font-size:${z}px;padding:.05em .16em .07em;margin-top:${i?-1:0}px;${ex}">${t}</div>`).join('')}</div>`;
const fit=(ls,w,c,g=14)=>`<div style="width:${w}px;color:${c}">${ls.map((t,i)=>`<div class="t f" style="margin-top:${i?g:0}px"><span>${t}</span></div>`).join('')}</div>`;
const box=(h,bg,p,ex='')=>`<div style="background:${bg};padding:${p};${ex}">${h}</div>`;
const col='display:flex;flex-direction:column;align-items:center;';
const sw=t=>`<i class="s">${t}</i>`;
const S={
'logo-branco':logo('sub018',W,1000),
'logo-verde':logo('sub018',L,1000),
'logo-preto':logo('sub018',K,1000),
'logo-tarja':box(logo('sub018',K,860),L,'70px 74px'),
'submundo':logo('submundo',W,1000),
'submundo-tarja':box(logo('submundo',K,820),L,'64px 80px'),
'sub-session':logo('session',W,960),
'hoje-tem':box(fit(['HOJE TEM'],800,K)+`<div style="margin:26px 0 34px">${logo('sub018',K,800)}</div><div class="t" style="background:${K};color:${L};font-size:92px;padding:.14em 0 .16em;width:690px;text-align:center">CHEGA CEDO</div><div class="t" style="background:#0ff5cf;color:${K};font-size:44px;padding:.16em 0;width:520px;text-align:center;border-radius:40px;margin-top:-14px">E FICA ATÉ O FINAL</div>`,L,'64px 60px 56px',col),
'eu-vou':tj(['EU VOU','PRA SUB'],L,K,260,'flex-start',-5),
'tem-baile':`<div style="transform:rotate(-4deg);${col}">${tj(['HOJE TEM'],K,L,180)}<div style="margin-top:-8px">${tj(['BAILE'],L,K,330)}</div></div>`,
'ate-de-manha':fit(['ATÉ DE','MANHÃ'],860,W,86),
'ultimo-lote':`<div style="transform:rotate(3deg)">${haz(900,54)}${box(fit(['ÚLTIMO LOTE'],800,L),K,'38px 50px 44px')}${haz(900,54)}</div>`,
'esgotado':box(`<div style="width:900px"><div class="w f"><span>ÚLTIMO L${sw('O')}TE</span></div><div class="w f" style="margin-top:56px"><span>ESG${sw('O')}TADO</span></div></div>`,O,'84px 60px 60px','color:#6b0007;'),
'sold-out':`<div class="t" style="color:${L};background:${K};font-size:210px;padding:.3em .62em .34em;border-radius:50%;box-shadow:inset 0 0 0 16px ${K},inset 0 0 0 24px ${L};transform:rotate(-6deg)">SOLD OUT</div>`,
'na-pista':`<div style="background:${L};padding:70px 84px 76px;position:relative"><div class="t" style="font-style:italic;font-weight:800;font-size:200px;line-height:.98;color:${K}">NOS VEMOS<br><span style="color:#7d9100">NA PISTA</span></div><b style="position:absolute;right:36px;top:34px;width:330px;height:80px;border:solid ${K};border-width:9px 9px 0 0"></b><b style="position:absolute;left:36px;bottom:34px;width:330px;height:80px;border:solid ${K};border-width:0 0 9px 9px"></b></div>`,
'garantido':`<div style="${col}transform:rotate(-3deg)">${box(fit(['INGRESSO','GARANTIDO'],760,K,20),L,'48px 52px')}<div class="t" style="background:${K};color:${L};font-size:78px;padding:.16em .5em .2em;margin-top:-24px">TE VEJO NA SUB 018</div></div>`,
'vendas-abertas':tj(['VENDAS','OFICIALMENTE','ABERTAS'],K,'#ffc9a8',190),
'evoluiu':`<div style="background:${K};padding:34px 0 44px 50px"><div class="t" style="color:${W};font-size:136px;padding-right:50px">O QUE JÁ ERA BOM. EVOLUIU.</div><div style="height:18px;background:${L};margin-top:26px"></div></div>`,
'nao-dirija':`<div style="${col}">${tj(['SE BEBER,'],K,W,200)}${tj(['NÃO DIRIJA!'],L,K,230)}</div>`,
'selo-baile':`<div style="${col}transform:rotate(-10deg)"><div style="background:${L};border-radius:50%;padding:26px">${globe(K,520,17)}</div><div class="t" style="background:${L};color:${K};font-size:190px;padding:.1em .28em .14em;border-radius:34px;margin-top:-170px">TEM BAILE</div></div>`,
'globo-verde':globe(L,860,19),
'globo-branco':globe(W,860,19),
'asterisco-verde':ast(L),
'asterisco-roxo':ast(V),
'disco':`<svg width="860" viewBox="-205 -205 410 410" style="display:block"><circle r="202" fill="${L}"/><g fill="${K}">${disc(0,0,190)}</g></svg>`,
'codigo':box(`${bar(K,700,300)}<div class="t" style="font-size:92px;margin-top:20px;display:flex;justify-content:space-between;color:${K}">${[...'SUB018'].map(c=>`<span>${c}</span>`).join('')}</div>`,L,'44px 50px 34px'),
'mira':`<div style="display:flex;gap:50px;align-items:center"><svg width="290" viewBox="-110 -110 220 220" fill="none" stroke="${W}" stroke-width="10"><circle r="58"/><path d="M-108 0h216M0-108v216"/><circle r="9" fill="${W}"/></svg>${globe(W,290,20)}<svg width="290" viewBox="-110 -110 220 220" fill="none" stroke="${W}" stroke-width="10"><path d="M-104 0Q-60-82 0-82T104 0Q60 82 0 82T-104 0ZM-104 0h208M0-104v208"/><ellipse rx="42" ry="82"/><path d="M-78-42h156M-78 42h156"/></svg></div>`,
'bolha':`<svg width="820" viewBox="0 0 820 820" style="display:block"><defs><clipPath id="b"><circle cx="410" cy="410" r="400"/></clipPath></defs><circle cx="410" cy="410" r="400" fill="#f03ad9"/><g clip-path="url(#b)" fill="${W}" font-family="Barlow Condensed" font-weight="800" text-anchor="middle">${[-1,0,1,2].map(i=>`<text x="410" y="${240+i*225}" font-size="300" textLength="${[620,860,900,700][i+1]}" lengthAdjust="spacingAndGlyphs" transform="rotate(-9 410 410)">${i%2?'018 018':'SUB SUB'}</text>`).join('')}</g></svg>`,
'fita':'<div style="width:980px;height:250px"></div>',
};
(async()=>{const b=await chromium.launch(),p=await b.newPage({viewport:{width:1500,height:1300},deviceScaleFactor:1.5});
await p.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:ital,wght@0,700;0,800;1,800&family=Familjen+Grotesk:wght@600&family=Pinyon+Script&display=block"><style>body{margin:0;background:transparent}#x{width:1500px;height:1300px;display:grid;place-items:center}
.t{font:700 100px/1 'Barlow Condensed';white-space:nowrap;-webkit-text-stroke:.012em currentColor;paint-order:stroke;stroke-linejoin:round}
.f{line-height:.76}.f span{display:inline-block}
.w{font:600 100px/1 'Familjen Grotesk';letter-spacing:-.02em;white-space:nowrap}.s{font:400 1.22em/.6 'Pinyon Script';margin:0 -.02em 0 -.14em;-webkit-text-stroke:.012em currentColor;letter-spacing:0}</style><div id="x"></div>`,{waitUntil:'networkidle'});
await p.evaluate(()=>Promise.all(["700 40px 'Barlow Condensed'","800 40px 'Barlow Condensed'","italic 800 40px 'Barlow Condensed'","600 40px 'Familjen Grotesk'","40px 'Pinyon Script'"].map(f=>document.fonts.load(f,'AÚÃ'))));
for(const[k,v]of Object.entries(S)){await p.evaluate(h=>{const x=document.querySelector('#x');x.innerHTML=h;for(const l of x.querySelectorAll('.f')){const s=l.firstChild,w=l.clientWidth;l.style.fontSize=100*w/s.offsetWidth+'px'}},v);await p.waitForTimeout(60);await p.screenshot({path:path.join(out,`sub018-${k}.png`),omitBackground:true})}
await b.close();console.log(Object.keys(S).length)})();
