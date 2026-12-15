const fs=require('node:fs')
const id='1890616571'
async function update(){
 const out={user:id}
 await Promise.allSettled(['friends','followers','following','avatar'].map(async k=>{
 const url=k==='avatar'?'https://thumbnails.roblox.com/v1/users/avatar-bust?userIds='+id+'&size=150x150&format=Png&isCircular=false':'https://friends.roblox.com/v1/users/'+id+'/'+k+'/count'
 const r=await fetch(url,{signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error(r.status)
 const j=await r.json()
 if(k==='avatar'){let src=j.data?.[0]?.imageUrl;if(/^https:\/\/[\w.-]+\.rbxcdn\.com\//.test(src))out.avatar=src}
 else if(Number.isSafeInteger(j.count)&&j.count>=0)out[k]=j.count
 }))
 if(!Number.isInteger(out.followers)&&!Number.isInteger(out.friends))throw Error('No public counters returned')
 let last={}
 try{last=JSON.parse(fs.readFileSync('roblox.json','utf8'))}catch{}
 if(last.user===id)for(let k of ['friends','followers','following','avatar'])out[k]??=last[k]
 fs.writeFileSync('roblox.json',JSON.stringify({...out,updated:new Date().toISOString()},null,2)+'\n')
}
update()
