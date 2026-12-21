import assert from 'node:assert/strict';
import { load } from 'cheerio';
import { SARKARI_DATA } from '../src/data/sarkariData';
import {
  renderHomepageSubstantiveHtml,
  renderPostSubstantiveHtml,
} from '../src/serverContentRenderer';
import {
  isGenuineAdmitCardPost,
  isGenuineResultPost,
} from '../src/utils/noticeClassification';

const sample =
  SARKARI_DATA.find((p) => p.id === 'jkssb-advt-12-of-2026-178-posts') ||
  SARKARI_DATA[0];
const draft = {
  ...sample,
  id: 'classic-private-fixture',
  title: 'Test draft',
  publicationStatus: 'draft' as const,
};
const $ = load(renderHomepageSubstantiveHtml([...SARKARI_DATA, draft], []));
assert.equal($('.cd-mast').length, 1);
assert.equal($('.cd-columns > section').length, 5);
assert.ok($('.cd-tiles a').length <= 8);
assert.equal($('a[href*="classic-private-fixture"]').length, 0);
assert.equal(
  new Set(
    $('.cd-tiles a')
      .map((_, a) => $(a).attr('href'))
      .get(),
  ).size,
  $('.cd-tiles a').length,
);
for (const [index, accept] of [
  isGenuineResultPost,
  isGenuineAdmitCardPost,
].entries()) {
  $('.cd-panel')
    .eq(index)
    .find('.cd-row a')
    .each((_, a) => {
      const post = SARKARI_DATA.find(
        (p) => '/post/' + encodeURIComponent(p.id) === $(a).attr('href'),
      );
      assert.ok(post && accept(post));
    });
}
const post = load(renderPostSubstantiveHtml(sample, SARKARI_DATA));
assert.equal(post('h1').length, 1);
assert.equal(post('.cd-mast').length, 1);
assert.ok(
  post('article').text().includes('JKSSB') ||
    post('article').text().includes(sample.title.slice(0, 10)),
);
assert.equal(
  load(renderHomepageSubstantiveHtml([draft], []))('.cd-row').length,
  0,
);
console.log(
  'Classic SSR checks passed',
  $('.cd-tiles a').length,
  'featured links',
);
