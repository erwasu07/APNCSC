import assert from 'node:assert/strict';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {load} from 'cheerio';
import express from 'express';
import {once} from 'node:events';
import {mkdtempSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {registerComments} from '../src/server/articleComments';
import {SARKARI_DATA} from '../src/data/sarkariData';
import {renderCategorySubstantiveHtml,renderPostSubstantiveHtml} from '../src/serverContentRenderer';
import {ApplyButton,Comments} from '../src/components/ArticleCommunity';
import {assistedArticle} from '../src/utils/assistedArticle';

async function test(){
  for(const tab of ['results','answer_keys','admit_cards']){
    const $=load(renderCategorySubstantiveHtml('jobs',SARKARI_DATA,[],[],tab));
    assert.equal($('.cd-mast').length,1);
    assert.equal($('.cd-nav a[aria-current=page]').attr('href'),'/jobs?tab='+tab);
  }
  const sample=SARKARI_DATA.find(p=>p.id==='jkssb-advt-12-of-2026-178-posts')!;
  const $=load(renderPostSubstantiveHtml(sample,SARKARI_DATA));
  assert.equal($('.community-follow a[target=_blank][rel~=noopener]').length,3);
  assert.equal($('img[src="/er-wasu.webp"]').length,1);
  assert.equal(assistedArticle({...sample,isCancelled:true}),undefined);
  const cta=load(renderToStaticMarkup(createElement(ApplyButton,{service:'PAN & ID'})));
  assert.equal(cta('a').attr('href'),'/apply?service=PAN%20%26%20ID');
  assert.match(renderToStaticMarkup(createElement(Comments,{topic:'post:one'})),/Post comment/);
  const dir=mkdtempSync(join(tmpdir(),'csc-comments-'));
  const app=express();
  app.use(express.json());
  registerComments(app,()=>join(dir,'db.json'),topic=>['post:one','post:two'].includes(topic),(_req,res)=>res.sendStatus(403));
  const server=app.listen(0,'127.0.0.1');
  await once(server,'listening');
  try{
    const addr=server.address();
    assert(addr && typeof addr!=='string');
    const base='http://127.0.0.1:'+addr.port+'/api/article-comments/post:';
    const send=(text:string)=>fetch(base+'one',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:'Reader',text})});
    assert.equal((await send('<script>')).status,400);
    assert.equal((await send('How can I apply?')).status,201);
    assert.equal((await send('Too soon')).status,429);
    const saved=await (await fetch(base+'one')).json();
    assert.equal(saved.comments[0].text,'How can I apply?');
    assert.equal((await (await fetch(base+'two')).json()).comments.length,0);
    assert.equal((await fetch(base+'missing')).status,404);
    assert.equal((await fetch(base+'one/'+saved.comments[0].id,{method:'DELETE'})).status,403);
    console.log('Classic tabs, follow links, portrait, assisted filing and comment checks passed');
  }finally{
    server.close();
    rmSync(dir,{recursive:true,force:true});
  }
}
test().catch(e=>{console.error(e);process.exitCode=1});
