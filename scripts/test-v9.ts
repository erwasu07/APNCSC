import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {planRecovery,readerDescription,recoverClosing,reviewedPosts} from '../src/server/recoveryV9';
import {readPages} from '../src/server/pageOcr';

async function test() {
  const now=new Date('2026-12-22T12:59:58Z');
  const valid='Applications must be received on or before 27 December 2026';
  assert.equal(recoverClosing(valid,now)?.value,'27/12/2026');
  for(const text of [valid+' and '+valid,valid+' Last date 30/12/2026','Exam date 24/12/2026',
      valid+' for hard copies',valid.replace('27','21'),valid.replace('27','32')])
    assert.equal(recoverClosing(text,now),undefined);
  const title='Interview schedule PHDGY 2026';
  assert.equal(readerDescription(title,'IGNOU','unrelated content '.repeat(12),'exam_schedule'),undefined);
  assert.match(readerDescription(title,'IGNOU',(title+' ').repeat(5),'exam_schedule')!,/programme/);
  const result=await readPages([Buffer.from('x')],async(_,mode)=>({
    text:'Printed dates on the notice',confidence:mode==='3'?90:70
  }),async image=>Buffer.from(image));
  assert.equal(result.metrics.pages[0].attempts.length,3);
  assert.equal(result.confidence,90);
  const cli=process.argv[2];
  if (cli) {
    const audit=JSON.parse(fs.readFileSync(cli,'utf8'));
    const records=audit.drafts.map((r:any)=>({id:r.postId,org:r.org,title:r.title,category:r.currentCategory,
      noticeCategoryLabel:r.currentNoticeCategoryLabel,publicationStatus:'draft'}));
    const {actions}=planRecovery(audit.drafts,records,new Date(audit.auditedAt));
    console.error('Review preview from '+audit.auditedAt+' · '+records.length+' drafts');
    for(const a of actions) console.error(a.kind,a.title,a.changes.map(c=>c.field+' '+c.before+' → '+c.after).join(', '));
  }
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'csc-v9-'));
  process.env.CSC_DATA_DIR=dir;
  delete process.env.CSC_V8_SELECTIVE_PUBLISH;
  try {
    const db=await import('../src/dbServer');
    const {recoverDraftsV9,auditExistingAutoSyncDrafts}=await import('../src/server/dailyAutoUpdater');
    assert.equal(path.resolve(db.getResolvedDataDir()),dir);
    const store=db.getDb();
    const base={id:'holiday',publicationStatus:'draft',org:'University of Kashmir',category:'exam_forms',
      title:'Winter Vacations in Main Campus and Off-site Campuses',postDate:'18/12/2026',
      officialNotificationUrl:'https://www.kashmiruniversity.net/events/v9holiday.pdf'};
    const pub={...base,id:'published',title:'Historical archive',publicationStatus:'published',officialNotificationUrl:'https://www.kashmiruniversity.net/events/v9old.pdf'};
    const tender={...base,id:'tender',title:'Tender for renewal of software licences',officialNotificationUrl:'https://www.kashmiruniversity.net/events/v9bid.pdf'};
    const old={...base,id:'exam',title:'Schedule of UGC-NET December 2026 Examination to be held on 21 December 2026',officialNotificationUrl:'https://www.kashmiruniversity.net/events/v9exam.pdf'};
    const copy={...base,id:'copy',title:'Notification of semester examinations 2026',officialNotificationUrl:pub.officialNotificationUrl};
    const rows:any[]=[base,pub,tender,old,copy];
    const plan=planRecovery([{postId:'exam',officialUrl:old.officialNotificationUrl} as any],rows,now);
    assert.equal(plan.actions[0].kind,'Archive');
    const moved=reviewedPosts(plan,rows,{ids:['exam'],token:plan.token,approve:true});
    assert.equal(moved[3].v9Hold,'archive');
    store.customPosts=rows;
    db.saveDb(store);
    const file=db.getResolvedDbPath();
    const original=fs.readFileSync(file);
    const preview=await recoverDraftsV9() as ReturnType<typeof planRecovery>;
    assert.ok(original.equals(fs.readFileSync(file)));
    for(const [id,kind] of [['holiday','Category'],['tender','Quarantine'],['copy','Quarantine']])
      assert.equal(preview.actions.find(a=>a.id===id)?.kind,kind,id);
    assert.ok(!preview.actions.find(a=>a.id==='published'));
    const approval={token:preview.token,ids:['holiday','tender'],approve:true};
    for(const bad of [{approve:false},{token:'old'},{ids:['published']},{ids:['holiday','holiday']},{ids:[]}])
      await assert.rejects(recoverDraftsV9({...approval,...bad}));
    assert.ok(original.equals(fs.readFileSync(file)));
    const backupFolder=path.join(dir,'recovery-backups');
    fs.writeFileSync(backupFolder,'blocked');
    await assert.rejects(recoverDraftsV9(approval));
    assert.ok(original.equals(fs.readFileSync(file)));
    fs.unlinkSync(backupFolder);
    const receipt=await recoverDraftsV9(approval) as {backup:string};
    assert.ok(original.equals(fs.readFileSync(path.join(backupFolder,receipt.backup))));
    const saved=JSON.parse(fs.readFileSync(file,'utf8')).customPosts;
    assert.equal(saved[0].category,'academic_calendar');
    assert.equal(saved[0].publicationStatus,'draft');
    assert.equal(saved[2].v9Hold,'quarantine');
    assert.throws(()=>db.upsertCustomSarkariPost({...tender,publicationStatus:'published'}),/Restore/);
    assert.deepEqual(saved[1],pub);
    assert.deepEqual(saved.slice(3),rows.slice(3));
    await assert.rejects(recoverDraftsV9(approval));
    const audit=await auditExistingAutoSyncDrafts({liveCheckUrls:false});
    assert.equal(audit.drafts.find(x=>x.postId==='tender')?.v9Hold,'quarantine');
    const after=await recoverDraftsV9() as ReturnType<typeof planRecovery>;
    assert.equal(after.actions.find(a=>a.id==='tender')?.kind,'Restore');
    await recoverDraftsV9({token:after.token,ids:['tender'],approve:true});
    assert.deepEqual(JSON.parse(fs.readFileSync(file,'utf8')).customPosts[2],tender);
    console.error('PASS V9 preview, selection, backup failure, archive, quarantine, restore, stale approvals, source evidence and OCR');
  } finally { fs.rmSync(dir,{force:true,recursive:true}); }
}
test().catch(error=>{console.error(error);process.exitCode=1;});
