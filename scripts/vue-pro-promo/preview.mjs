import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {fileURLToPath} from 'node:url';
import {publicFiles,folder} from './build.mjs';
const root=fileURLToPath(new URL('../../',import.meta.url)),port=8849;
const allowed=new Set(publicFiles.map(f=>folder+'/'+f));
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8'};
createServer(async(req,res)=>{
  const send=(code,type,body)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:body);};
  try{
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return send(403,'text/plain','Forbidden');
    if(!['GET','HEAD'].includes(req.method))return send(405,'text/plain','Read only');
    const path=decodeURIComponent(new URL(req.url,'http://'+req.headers.host).pathname),name=path==='/'?folder+'/index.html':path.slice(1);
    if(path==='/'){res.writeHead(302,{Location:'/'+folder+'/index.html'});return res.end();}
    if(!allowed.has(name))return send(404,'text/plain','Not found');
    const absolute=resolve(root,name);if(await realpath(absolute)!==absolute)return send(404,'text/plain','Not found');
    send(200,mime[extname(name)],await readFile(absolute));
  }catch{send(404,'text/plain','Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Vue promo preview http://localhost:'+port+'/'));
