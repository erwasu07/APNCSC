import type {Express, RequestHandler} from 'express';
import {randomUUID, createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {mkdirSync,readFileSync,appendFileSync} from 'node:fs';

type Row={id:string,date:string,text:string,name:string};
export function registerComments(app:Express, dbPath:()=>string, published:(topic:string)=>boolean, admin:RequestHandler){
  const route='/api/article-comments/:topic';
  const cooldown=new Map<string,number>();
  function file(topic:string){
    const dir=join(dirname(dbPath()),'article-comments');
    mkdirSync(dir,{recursive:true,mode:0o700});
    return join(dir,createHash('sha256').update(topic).digest('hex')+'.jsonl');
  }
  function read(path:string):Row[]{
    let data='';
    try{data=readFileSync(path,'utf8')}catch(e){if((e as NodeJS.ErrnoException).code!=='ENOENT')throw e}
    const rows=new Map<string,Row>();
    for(const line of data.split('\n')){
      if(!line)continue;
      const entry=JSON.parse(line);
      if(entry.remove)rows.delete(entry.remove);
      else rows.set(entry.id,entry);
    }
    return Array.from(rows.values()).reverse();
  }
  app.all(route,(req,res,next)=>{
    res.set('Cache-Control','private, no-store');
    if(req.params.topic.length>400 || !published(req.params.topic))return res.status(404).json({error:'Article unavailable.'});
    next();
  });
  app.get(route,(req,res)=>{
    res.json({comments:read(file(req.params.topic))});
  });
  app.post(route,(req,res)=>{
    const fail=(status:number,error:string)=>res.status(status).json({error});
    if(!req.is('application/json') || req.get('Sec-Fetch-Site')==='cross-site')return fail(403,'Please post from CSC Dost.');
    const name=typeof req.body?.name==='string'?req.body.name.trim():'';
    const text=typeof req.body?.text==='string'?req.body.text.trim():'';
    if(name.length<2||name.length>48||text.length<2||text.length>800||/[\r\n]/.test(name))
      return fail(400,'Enter a name of 2–48 characters and a comment of 2–800 characters.');
    if(/https?:|www\.|[<>]|(?:\d[ -]*){10}|\S+@\S+/i.test(name+' '+text)||/^(admin|er\.?\s*wasu|csc\s*dost)$/i.test(name))
      return fail(400,'Use your own nickname and omit links, markup and contact details.');
    const now=Date.now(), ip=req.ip||'guest';
    for(const [key,until] of cooldown)if(until<=now)cooldown.delete(key);
    if(cooldown.has(ip))return fail(429,'Please wait 20 seconds between comments.');
    const path=file(req.params.topic), rows=read(path);
    if(rows.length>=500)return fail(409,'This discussion is full.');
    if(rows.some(r=>r.name===name&&r.text===text))return fail(409,'That comment is already posted.');
    const entry={id:randomUUID(),date:new Date().toISOString(),name,text};
    appendFileSync(path,JSON.stringify(entry)+'\n',{mode:0o600});
    cooldown.set(ip,now+20000);
    res.status(201).json({comments:[entry,...rows]});
  });
  app.delete(route+'/:id',admin,(req,res)=>{
    const path=file(req.params.topic);
    if(!read(path).some(r=>r.id===req.params.id))return res.sendStatus(404);
    appendFileSync(path,JSON.stringify({remove:req.params.id})+'\n');
    res.sendStatus(204);
  });
}
