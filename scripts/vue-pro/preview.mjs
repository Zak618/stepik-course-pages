// Loopback, GET/HEAD only. Never serves private snapshots or authoring sources.
import {createServer} from 'node:http';
import {readFile, realpath} from 'node:fs/promises';
import {resolve, extname} from 'node:path';
import {fileURLToPath} from 'node:url';
const root = fileURLToPath(new URL('../../',import.meta.url));
const folder = 'courses/308151-vue-pro/';
const port = 8848;
const mime = {'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json; charset=utf-8','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'};
const shared = new Set(['base.css','embedded.css','embedded.js','interactions.js'].map(x => 'shared/course-introductions/' + x));
createServer(async (req,res) => {
  const send = (status,type,body) => {res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(req.method === 'HEAD' ? undefined : body);};
  try {
    if (!['localhost:' + port,'127.0.0.1:' + port].includes(req.headers.host)) return send(403,'text/plain','Forbidden');
    if (!['GET','HEAD'].includes(req.method)) return send(405,'text/plain','Read only');
    const url = new URL(req.url,'http://' + req.headers.host);
    const name = url.pathname === '/' ? folder + 'introduction/01-welcome.html' : decodeURIComponent(url.pathname).slice(1);
    const courseFile = name.startsWith(folder) && /\.(html|css|js|json)$/.test(name) && !name.includes('..');
    const asset = name === 'assets/go-mini-course-catalog.js' || /^assets\/course-covers\/\d+\.png$/.test(name);
    if (!courseFile && !shared.has(name) && !asset) return send(404,'text/plain','Not found');
    const absolute = resolve(root,name);
    if (!absolute.startsWith(root) || await realpath(absolute) !== absolute) return send(404,'text/plain','Not found');
    send(200,mime[extname(name)] || 'text/plain',await readFile(absolute));
  } catch {send(404,'text/plain','Not found');}
}).listen(port,'127.0.0.1',() => console.log('Vue (pro) local preview http://localhost:' + port + '/ · Stepik unchanged'));
