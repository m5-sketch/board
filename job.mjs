// reads public counts and adds one locked line; it only holds the locking half of the key, so it can't open anything
import fs from 'fs';import{publicEncrypt,randomBytes,createCipheriv}from'crypto';
const list=(process.env.LIST||'').trim().split(',').map(x=>x.split('=')),v=[];let bad=0;
const un=s=>s.replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
// YouTube's public list fails on and off, sometimes for minutes: keep trying for about 4 minutes, taking turns between a channel's two lists
const read=async id=>{for(let i=0;i<24;i++){if(i)await new Promise(r=>setTimeout(r,10000));try{const r=await fetch('https://www.youtube.com/feeds/videos.xml?'+(i%2?'playlist_id=UU'+id.slice(2):'channel_id='+id),{signal:AbortSignal.timeout(9000)});if(r.ok){const t=await r.text();if(t.includes('<feed'))return t}}catch(e){}}return''};
const got=await Promise.all(list.map(([,id])=>read(id)));
for(const[n,[ch]]of list.entries()){const t=got[n];
if(!t){bad++;continue}for(const e of t.split('<entry>').slice(1)){const g=p=>(e.match(p)||[])[1];v.push({yt:g(/<yt:videoId>([^<]*)/),ch,t:un(g(/<title>([^<]*)/)||''),out:Date.parse(g(/<published>([^<]*)/)),views:+g(/views="(\d+)"/)||0})}}
if(!v.length){console.log('nothing could be read');process.exit(1)}
const k=randomBytes(32),iv=randomBytes(12),c=createCipheriv('aes-256-gcm',k,iv),b=Buffer.concat([iv,c.update(JSON.stringify({t:Date.now(),v})),c.final(),c.getAuthTag()]);
const w=publicEncrypt({key:fs.readFileSync(new URL('lock.pem',import.meta.url)),oaepHash:'sha256'},k).toString('base64')+'.'+b.toString('base64');
const old=fs.existsSync('h.txt')?fs.readFileSync('h.txt','utf8').trim().split('\n').filter(Boolean):[];
fs.writeFileSync('h.txt',[...old,w].slice(-120).join('\n')+'\n');console.log('done'+(bad?', '+bad+' not read':''));
