import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { effectiveMode, timing, oncePerScan, verifiedSummary } from '../src/server/publishingV8';
import { evaluateSmartAutoPublishEligibility } from '../src/server/dailyAutoUpdater';
import { noticeDates } from '../src/server/noticeDates';
import { readPages } from '../src/server/pageOcr';

async function main() {
  const now = new Date('2026-12-22T12:08:57Z');
  const exam = (date: string) => ({ title: 'Examination to be held on ' + date, canonicalType: 'exam_schedule' });
  for (const date of ['13.12.2026','21 December 2026']) {
    assert.match(timing(exam(date),now).issues.join(), /Past examination/);
    assert.equal(verifiedSummary(exam(date),'UGC',now), undefined);
  }
  assert.deepEqual(timing(exam('22/12/2026'),now).issues, []);
  assert.match(timing(exam('22/12/2026'),new Date('2026-12-22T18:30Z')).issues.join(), /Past/);
  assert.match(verifiedSummary(exam('25 December 2026'),'UGC',now)!, /25\/12\/2026/);
  assert.match(timing({ title:'Instructions dated 13.12.2026', canonicalType:'exam_instructions' },now).issues.join(), /Verify/);
  assert.ok(timing({ title:'Registration for Masters Programme' },now).issues.length);
  const key = {title:'Tentative Answer Keys inviting challenges',canonicalType:'answer_key'};
  assert.ok(timing({...key,lastDate:'30/12/2026'},now).issues.length);
  assert.deepEqual(timing({...key,verifiedDates:noticeDates('Last date for objections 27 December 2026',now)},now).issues,[]);
  assert.deepEqual(timing({...key,title:'Final Answer Key'},now).issues,[]);
  assert.equal(effectiveMode('smart_auto_publish','0'),'draft_only');
  assert.equal(effectiveMode('smart_auto_publish','1'),'smart_auto_publish');
  assert.equal(effectiveMode('paused','1'),'paused');
  assert.equal(effectiveMode('draft_only','1'),'draft_only');
  const candidate = {
    title:'Shortlisted candidates for doctoral programme in computer science 2026',
    category:'results',stage:'result',canonicalType:'result',noticeCategoryLabel:'Results',org:'IGNOU',
    sourceId:'ignou',v8VerifiedDetail:true,confidence:98,publishedDateSource:'explicit_label',
    postDate:'21/12/2026',publishedDateMs:Date.parse('2026-12-21'),
    officialNotificationUrl:'https://www.ignou.ac.in/selection-2026.pdf',
    shortInfo:'The university released the list of shortlisted candidates for the doctoral programme in computer science.',
  };
  const gate = (change = {},decision='publish_new') => evaluateSmartAutoPublishEligibility({
    candidate:{...candidate,...change},evalRes:{decision},settings:{publishMode:'smart_auto_publish'},
    qualityGate:{passed:true,errors:[],warnings:[]},brokenLinkUrls:new Set(),articleWordCount:160,
    combinedUncertainReasons:[],
  } as any);
  assert.equal(gate().eligible,true,gate().failedChecks.join());
  for (const change of [{sourceId:'rrb-jammu'},{org:'Indian Army'},{category:'jobs'},
    {ocrUsed:true},{v8VerifiedDetail:false},{title:'Tender for software licence renewal'}])
    assert.equal(gate(change).eligible,false);
  for (const decision of ['duplicate_skip','update_existing']) assert.equal(gate({},decision).eligible,false);
  let count = 0;
  const cache = new Map<string,Promise<number>>();
  await Promise.all(Array.from({length:3},()=>oncePerScan(cache,'doc',async()=>++count)));
  assert.equal(count,1);
  const read = await readPages([Buffer.from('test')],async (_,psm)=>({
    text:'Notice details',confidence:psm==='6'?86:94
  }),async image=>Buffer.from(image));
  assert.equal(read.confidence,94);
  assert.equal(read.metrics.pages[0].attempts.length,2);
  console.log('PASS V8 timing, summary, selective gate, deduplication, PDF cache and OCR');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(),'csc-v8-'));
  try {
    const file = path.join(dir,'db.json');
    const draft = {id:'a',publicationStatus:'draft',category:'exam_forms',org:'University of Kashmir',
      title:'Winter Vacations in Main Campus'};
    const original = JSON.stringify({customPosts:[draft,{...draft,id:'b',publicationStatus:'published'},
      {...draft,id:'c',title:'Tender for procurement of equipment'}]});
    fs.writeFileSync(file,original);
    function run(...args:string[]) {
      return spawnSync(process.execPath,['--import','tsx','scripts/repair-drafts-v8.ts','--input',file,...args],
        {encoding:'utf8',env:{...process.env,CSC_DATA_DIR:dir}});
    }
    const preview=JSON.parse(run().stdout);
    assert.equal(preview.changedDrafts,1);
    assert.notEqual(run('--apply').status,0);
    assert.notEqual(run('--offline','--apply','--reviewed','stale').status,0);
    assert.equal(fs.readFileSync(file,'utf8'),original);
    const result=run('--offline','--apply','--reviewed',preview.snapshot);
    assert.equal(result.status,0,result.stderr);
    const backup=fs.readdirSync(dir).find(f=>f.endsWith('.bak.json'))!;
    assert.equal(fs.readFileSync(path.join(dir,backup),'utf8'),original);
    const posts=JSON.parse(fs.readFileSync(file,'utf8')).customPosts;
    assert.equal(posts[0].category,'academic_calendar');
    assert.equal(posts[0].publicationStatus,'draft');
    assert.deepEqual(posts.slice(1),JSON.parse(original).customPosts.slice(1));
    assert.equal(JSON.parse(run().stdout).changedDrafts,0);
    console.log('PASS temporary database preview, stale rejection, backup and idempotence');
  } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
main().catch(error=>{ console.error(error); process.exitCode=1; });
