// Optional local preview only. Azure serves the same files directly.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path'),cp=require('node:child_process');
const root=__dirname,mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json','.gz':'application/octet-stream','.webp':'image/webp'};
const server=http.createServer((req,res)=>{try{
 if(!['GET','HEAD'].includes(req.method)){res.writeHead(405).end();return;}
 const name=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
 if(!/^\/(?:index\.html|app\.js|style\.css|datasets\.json|data\/(?:ios\/|pc\/)?(?:catalog|[a-f0-9]{32})\.json\.gz|data\/images\/[a-f0-9]{64}-(?:q\d+|lossless)\.webp|data\/sources\/[a-f0-9]{2}\.json\.gz)?$/.test(name)){res.writeHead(404).end();return;}
 const file=path.resolve(root,'.'+(name==='/'?'/index.html':name));
 if(!file.startsWith(path.resolve(root)+path.sep)){res.writeHead(403).end();return;}
 fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404).end();return;}
 res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':stat.size,'Cache-Control':name.startsWith('/data/images/')?'public,max-age=31536000,immutable':'no-cache','X-Content-Type-Options':'nosniff'});
 if(req.method==='HEAD')res.end();else fs.createReadStream(file).pipe(res);});
 }catch{res.writeHead(400).end();}});
let port=Number(process.env.PORT||8741);server.on('error',e=>{if(e.code==='EADDRINUSE')server.listen(++port,'127.0.0.1');else throw e;});
server.listen(port,'127.0.0.1',()=>{const url='http://127.0.0.1:'+port;console.log('Zone Atlas: '+url);if(process.argv.includes('--open'))cp.spawn('cmd.exe',['/c','start','',url],{windowsHide:true,stdio:'ignore'});});
