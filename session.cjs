function nextSnapshot(previous,data,now){
 if(!['online','idle','dnd','offline'].includes(data?.discord_status)||!Array.isArray(data.activities))return previous
 const game=data.discord_status!=='offline'&&data.activities.find(a=>a.type===0&&a.name&&!/^(spotify|wallpaper engine|visual studio code|custom status)$/i.test(a.name))
 const name=game?game.name.slice(0,100):''
 let start=Number(game?.timestamps?.start)||0
 if(start<1e11)start*=1000
 if(!Number.isFinite(start)||start>now+3000||start<=0)start=0
 let {active,last}=previous
 const same=active&&active.name===name&&(!start||Math.abs(start-active.start)<3000||active.estimated&&start<=active.seen)
 if(active&&!same){
  const live=now-active.seen<=20000&&data.discord_status!=='offline'
  const end=live?Math.max(active.seen,Math.min(now,start||now)):active.seen
  last={name:active.name,start:active.start,duration:Math.max(0,Math.floor((end-active.start)/1000)),end,approx:!live||active.estimated,minimum:!live||active.estimated}
 }
 active=name?{name,start:start||(same&&active.start)||now,seen:now,estimated:!start&&(!same||active.estimated)}:null
 return {active,last:last||null}
}
const fs=require('node:fs')
async function run(){
 const r=await fetch('https://api.lanyard.rest/v1/users/774597368246173696',{signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Discord status unavailable')
 const {data}=await r.json()
 if(data?.discord_user?.id!=='774597368246173696')throw Error('Unknown profile')
 const path='session.json',old=fs.existsSync(path)?fs.readFileSync(path,'utf8'):''
 const next=JSON.stringify(nextSnapshot(JSON.parse(old||'{}'),data,Date.now()))
 if(old===next){fs.unlinkSync(path);return}
 fs.writeFileSync(path,next)
}
run()
