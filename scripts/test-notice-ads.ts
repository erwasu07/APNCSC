import assert from 'node:assert/strict';
import {SARKARI_DATA, isPublishedSarkariItem} from '../src/data/sarkariData';
import {auditNotice, activePortalFailure} from '../src/utils/noticeAdAudit';
import {resolvePostPortalUrl} from '../src/components/post/postHelpers';
import {renderPostSubstantiveHtml} from '../src/serverContentRenderer';
const fixture = {id:'sample', title:'Example', category:'results' as const,postDate:'21/12/2026',
  shortInfo:'Short text', summary:'Short text', officialLink:'https://ssc.gov.in/notice.pdf'};
assert.equal(auditNotice(fixture).wordCount,2);
assert.equal(auditNotice({...fixture,faq:[{question:'Which date?',answer:'Tomorrow morning.'}]}).wordCount,6);
assert.equal(auditNotice({...fixture,officialLink:'javascript:alert(1)'}).source,undefined);
const full={...fixture,summary:Array.from({length:250},(_,i)=>'word'+i).join(' ')};
assert.deepEqual(auditNotice(full).holds,[]);
assert.ok(auditNotice({...full,publicationStatus:'draft'}).holds.length);
assert.ok(auditNotice({...full,editorialReviewRequired:true}).holds.length);
assert.equal(activePortalFailure('central_fallback',4),false);
assert.equal(activePortalFailure('failing',1),true);
const live=SARKARI_DATA.filter(isPublishedSarkariItem);
const audits=live.map(item=>auditNotice(item));
for(const post of live.filter(p=>auditNotice(p).directory)){
  const url=auditNotice(post).directory!;
  assert.equal(resolvePostPortalUrl(post),url);
  const html=renderPostSubstantiveHtml(post);
  assert.ok(html.includes(url)&&html.includes('Visit official portal'),post.id);
}
console.log({published:live.length,short:audits.filter(a=>a.wordCount<250).length,
  portalOnly:audits.filter(a=>a.directory).length,missing:audits.filter(a=>!a.source).length,
  guardMatches:audits.filter(a=>a.holds.length).length});
