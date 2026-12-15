const http=require('node:http'),fs=require('node:fs'),path=require('node:path')
const api={'/roblox/avatar':'https://thumbnails.roblox.com/v1/users/avatar-bust?userIds=1890616571&size=150x150&format=Png&isCircular=false'}
for(const name of ['friends','followers'])api['/roblox/'+name]='https://friends.roblox.com/v1/users/1890616571/'+name+'/count'
const files={'/cover.jpg':'image/jpeg','/MidNight.m4a':'audio/mp4','/index.html':'text/html; charset=utf-8','/noir.png':'image/png','/Sakura.gif':'image/gif'}
const server=http.createServer(async(req,res)=>{
 const url=req.url==='/'?'/index.html':req.url
 if(Object.hasOwn(files,url)){res.setHeader('Content-Type',files[url]);return fs.createReadStream(path.join(__dirname,url.slice(1))).pipe(res)}
 if(!Object.hasOwn(api,url)){res.writeHead(404);return res.end()}
 try{const r=await fetch(api[url],{signal:AbortSignal.timeout(6000)});if(!r.ok)throw Error()
 const data=await r.json();res.writeHead(200,{'Content-Type':'application/json','Cache-Control':'max-age=120'});res.end(JSON.stringify(data))}
 catch{res.writeHead(502);res.end()}
})
if(require.main===module)server.listen(8765,'127.0.0.1',()=>console.log('http://127.0.0.1:8765'))
module.exports=server
