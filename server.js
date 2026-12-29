// Sticker Lab: servidor sem dependências (Node 18+)
const http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const PUB=path.join(__dirname,'public'),DATA=process.env.DATA_DIR||path.join(__dirname,'data'),UP=path.join(DATA,'uploads');
// Coleção → arquivo com o conteúdo inicial
const COLS={stickers:'catalog.json',fonts:'fonts.json',styles:'styles.json'};
const PASS=process.env.ADMIN_PASSWORD||crypto.randomBytes(6).toString('hex');
if(!process.env.ADMIN_PASSWORD)console.log('ADMIN_PASSWORD não definida. Senha desta execução: '+PASS);
fs.mkdirSync(UP,{recursive:true});
const db={},file=c=>path.join(DATA,c+'.json');
for(const c in COLS){if(!fs.existsSync(file(c)))fs.copyFileSync(path.join(PUB,COLS[c]),file(c));db[c]=JSON.parse(fs.readFileSync(file(c),'utf8'))}
const persist=(c,l)=>{fs.writeFileSync(file(c)+'.tmp',JSON.stringify(l,null,1));fs.renameSync(file(c)+'.tmp',file(c));db[c]=l};
const TYPES={'.html':'text/html; charset=utf-8','.png':'image/png','.js':'text/javascript; charset=utf-8','.ttf':'font/ttf','.otf':'font/otf','.json':'application/json','.webmanifest':'application/manifest+json'};
const UPURL=/^uploads\/[a-f0-9-]+\.(png|ttf|otf)$/;
const fail=(c,m)=>Object.assign(Error(m),{code:c});
const hash=s=>crypto.createHash('sha256').update(s).digest();
let misses=[];
function auth(q){
  misses=misses.filter(t=>t>Date.now()-6e4);
  if(misses.length>=10)throw fail(429,'Muitas tentativas. Espere um minuto.');
  let p='';try{p=decodeURIComponent(q.headers['x-admin']||'')}catch{}
  if(!crypto.timingSafeEqual(hash(p),hash(PASS))){misses.push(Date.now());throw fail(401,'Senha incorreta.')}
}
const body=(q,max)=>new Promise((y,n)=>{const c=[];let z=0;q.on('data',d=>{z+=d.length;if(z>max){n(fail(413,'Arquivo grande demais.'));q.resume();c.length=0}else c.push(d)});q.on('end',()=>y(Buffer.concat(c)));q.on('error',n)});
const drop=u=>{if(UPURL.test(u||'')&&!Object.values(db).some(l=>l.some(s=>s.url===u)))fs.rm(path.join(DATA,u),{force:true},()=>{})};
async function api(q,p){
  if(p==='data'&&q.method==='GET')return db;
  auth(q);
  if(p==='login'&&q.method==='POST')return{ok:true};
  if(p==='files'&&q.method==='POST'){
    const b=await body(q,15*2**20);
    if(b.length<100)throw fail(415,'Arquivo inválido.');
    const sig=b.toString('latin1',0,8);let ext;
    if(sig==='\x89PNG\r\n\x1a\n'){
      // canal alfa (tipo de cor 4 ou 6) ou transparência por paleta (tRNS)
      if(![4,6].includes(b[25])&&!b.includes('tRNS'))throw fail(415,'Este PNG não tem transparência.');
      ext='.png';
    }else if(sig.startsWith('OTTO'))ext='.otf';
    else if(sig.startsWith('\0\x01\0\0')||sig.startsWith('true'))ext='.ttf';
    else throw fail(415,'Envie um PNG ou uma fonte TTF ou OTF.');
    const url='uploads/'+crypto.randomUUID()+ext;await fs.promises.writeFile(path.join(DATA,url),b);return{url};
  }
  const m=p.match(/^(stickers|fonts|styles)\/([a-z0-9-]{1,80})$/);if(!m)throw fail(404,'Não encontrado.');
  const[,c,id]=m,old=db[c].find(s=>s.id===id);
  if(q.method==='DELETE'){persist(c,db[c].filter(s=>s!==old));drop(old?.url);return{ok:true}}
  if(q.method==='PUT'){
    let d;try{d=JSON.parse(await body(q,1e4))}catch(e){throw e.code?e:fail(400,'Dados inválidos.')}
    const t=(k,n)=>{const v=String(d?.[k]??'').trim().slice(0,n);if(!v)throw fail(400,'Preencha todos os campos.');return v};
    const s={id,event:t('event',40),at:Number(d.at)||Date.now()};
    if(c==='stickers')Object.assign(s,{name:t('name',60),category:t('category',40),url:t('url',100)});
    if(c==='fonts'){Object.assign(s,{family:t('family',60),weight:Number(d.weight)||400,italic:!!d.italic,url:t('url',100)});for(const k of['wmin','wmax','primaryAt'])if(Number(d[k]))s[k]=Number(d[k])}
    if(c==='styles'){if(!d.cfg||typeof d.cfg!=='object'||Array.isArray(d.cfg))throw fail(400,'Dados inválidos.');Object.assign(s,{text:t('text',120),cfg:d.cfg})}
    const now=db[c].find(x=>x.id===id);
    if(s.url&&s.url!==now?.url&&!(UPURL.test(s.url)&&s.url.endsWith('.png')===(c==='stickers')&&fs.existsSync(path.join(DATA,s.url))))throw fail(400,'Arquivo inválido.');
    persist(c,now?db[c].map(x=>x===now?s:x):[...db[c],s]);if(now&&now.url!==s.url)drop(now.url);return s;
  }
  throw fail(405,'Método não permitido.');
}
http.createServer(async(q,r)=>{
  r.setHeader('x-content-type-options','nosniff');
  try{
    const p=decodeURIComponent(new URL(q.url,'http://x').pathname);
    if(p.startsWith('/api/')){const j=await api(q,p.slice(5));r.setHeader('content-type','application/json');r.setHeader('cache-control','no-store');return r.end(JSON.stringify(j))}
    const up=p.startsWith('/uploads/'),root=up?UP:PUB,f=path.join(root,up?p.slice(9):p==='/'?'index.html':p);
    if(!f.startsWith(root+path.sep)||!TYPES[path.extname(f)])throw fail(404,'Não encontrado.');
    const b=await fs.promises.readFile(f).catch(()=>{throw fail(404,'Não encontrado.')});
    r.setHeader('content-type',TYPES[path.extname(f)]);
    r.setHeader('cache-control',up?'public,max-age=31536000,immutable':p.startsWith('/stickers/')?'public,max-age=86400':'no-cache');
    r.end(b);
  }catch(e){const c=Number.isInteger(e.code)?e.code:e instanceof URIError?400:500;if(c===500)console.error(e);r.statusCode=c;r.setHeader('content-type','application/json');r.end(JSON.stringify({error:c===500?'Erro no servidor.':e.message}))}
}).listen(process.env.PORT||3000,()=>console.log('Sticker Lab na porta '+(process.env.PORT||3000)));
