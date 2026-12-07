// Local prototype only. Explicit file allowlist, GET/HEAD, loopback binding.
import {createServer} from 'node:http';
import {readFile,realpath} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve,extname} from 'node:path';
const root=fileURLToPath(new URL('../../',import.meta.url)),folder='courses/135466-html-css-js/examples/onclick/',port=8850;
const production='courses/135466-html-css-js/examples/';
const manifest=JSON.parse(await readFile(resolve(root,production,'manifest.json'),'utf8'));
const stepIds=new Set(manifest.examples.map(x=>String(x.step)));
const publicFiles=new Set(['runtime/playground.js','runtime/playground.css','assets/landscape.svg','assets/destination.html',...manifest.examples.flatMap(x=>[x.page,'data/'+x.step+'.js'])]);
const files=new Set(['index.html','demo.html','demo.css','demo.js','example.js','preview.css','preview.js']);
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml'};
createServer(async(req,res)=>{
  const send=(code,type,body)=>{res.writeHead(code,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method==='HEAD'?undefined:body);};
  try{
    if(!['localhost:'+port,'127.0.0.1:'+port].includes(req.headers.host))return send(403,'text/plain','Forbidden');
    if(!['GET','HEAD'].includes(req.method))return send(405,'text/plain','Read only');
    const path=decodeURIComponent(new URL(req.url,'http://'+req.headers.host).pathname);
    if(path==='/all'||path.startsWith('/preview/')){
      const id=path.split('/').at(-1);if(path!=='/all'&&!stepIds.has(id))return send(404,'text/plain','Not found');
      return send(200,mime['.html'],await readFile(resolve(root,'.local-publication/html-css-js-examples-20261207/previews',path==='/all'?'index.html':id+'.html')));
    }
    if(path.startsWith('/'+production)&&publicFiles.has(path.slice(production.length+1)))return send(200,mime[extname(path)],await readFile(resolve(root,path.slice(1))));
    if(path==='/'){res.writeHead(302,{Location:'/'+folder+'index.html'});return res.end();}
    const file=path.startsWith('/'+folder)?path.slice(folder.length+1):'';
    if(!files.has(file))return send(404,'text/plain','Not found');
    const absolute=resolve(root,folder,file);if(await realpath(absolute)!==absolute)return send(404,'text/plain','Not found');
    send(200,mime[extname(file)],await readFile(absolute));
  }catch{send(404,'text/plain','Not found');}
}).listen(port,'127.0.0.1',()=>console.log('Local interactive example http://localhost:'+port+'/ · Stepik unchanged'));
