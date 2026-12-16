const fs=require('node:fs')
const id='1890616571'
async function outfit(){
 const get=async(url,opts={})=>{
  const r=await fetch(url,{...opts,signal:AbortSignal.timeout(12000)})
  if(!r.ok)throw Error(url.split('?')[0]+' '+r.status)
  return r.json()
 }
 let assets
 for(const version of ['v1','v2']){
  try{
   const data=await get('https://avatar.roblox.com/'+version+'/users/'+id+'/avatar')
   if(Array.isArray(data.assets)){assets=data.assets
    const emote=15610015346
    if(!assets.some(a=>a.id===emote)&&(data.emotes?.some(e=>e.assetId===emote)||[90451873203405,93922024554064,137522681436102,101013447676041,125097285933389].every(id=>assets.some(a=>a.id===id)))){
     assets.push({id:emote,name:'Yungblud Happier Jump',assetType:{name:'EmoteAnimation'}})
    }
    break}
  }catch(e){console.warn(e.message)}
 }
 if(!assets)throw Error('Avatar unavailable')
 const items=assets.filter(a=>Number.isSafeInteger(a.id)&&a.assetType?.name!=='AvatarSpawnEffect'&&(!/animation|emote/i.test(a.assetType?.name||'')||a.id===15610015346)).map(a=>({id:a.id,name:a.name,type:a.assetType?.name}))
 if(!items.length)return []
 const ids=items.map(a=>a.id).join(',')
 const thumbs=get('https://thumbnails.roblox.com/v1/assets?assetIds='+ids+'&returnPolicy=PlaceHolder&size=150x150&format=Png&isCircular=false').then(j=>{
  for(const a of items){const src=j.data.find(x=>x.targetId===a.id)?.imageUrl;if(/^https:\/\/[\w.-]+\.rbxcdn\.com\//.test(src))a.image=src}
 }).catch(e=>console.warn(e.message))
 const url='https://catalog.roblox.com/v1/catalog/items/details'
 const options={method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:items.map(a=>({itemType:'Asset',id:a.id}))})}
 try{
  let r=await fetch(url,{...options,signal:AbortSignal.timeout(12000)})
  if(r.status===403&&r.headers.has('x-csrf-token')){
   options.headers['x-csrf-token']=r.headers.get('x-csrf-token')
   r=await fetch(url,{...options,signal:AbortSignal.timeout(12000)})
  }
  if(!r.ok)throw Error('Catalog '+r.status)
  const {data}=await r.json()
  for(const a of items){
   const d=data.find(x=>x.id===a.id)
   if(!d)continue
   a.creator=d.creatorName
   if(d.priceStatus==='Off Sale'||d.isForSale===false)a.offSale=true
   else if(Number.isInteger(d.price))a.price=d.price
   else if(d.priceStatus==='Free')a.price=0
   else if(d.priceStatus)a.status=d.priceStatus
  }
 }catch(e){console.warn(e.message)}
 for(let i=0;i<items.length;i+=5)await Promise.allSettled(items.slice(i,i+5).map(async a=>{
  if(a.creator&&(a.price!=null||a.offSale))return
  const d=await get('https://economy.roblox.com/v2/assets/'+a.id+'/details')
  a.creator??=d.Creator?.Name
  if(d.IsForSale===false)a.offSale=true
  else if(Number.isInteger(d.PriceInRobux))a.price=d.PriceInRobux
  else if(d.IsPublicDomain)a.price=0
 }))
 await thumbs
 return items
}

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
 try{out.outfit=await outfit()}catch(e){console.warn(e.message)}
 let last={}
 try{last=JSON.parse(fs.readFileSync('roblox.json','utf8'))}catch{}
 if(last.user===id)for(let k of ['friends','followers','following','avatar'])out[k]??=last[k]
 if(last.user===id&&Array.isArray(last.outfit)){
  out.outfit??=last.outfit
  for(const a of out.outfit){
   const old=last.outfit.find(x=>x.id===a.id)
   if(old){a.image??=old.image;a.creator??=old.creator}
  }
 }
 if(!out.outfit&&!Number.isInteger(out.friends))throw Error('No public data returned')
 fs.writeFileSync('roblox.json',JSON.stringify({...out,updated:new Date().toISOString()},null,2)+'\n')
}
update()

