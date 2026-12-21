// Authority homepages for legacy posts. Never use them as notice URLs, dedup keys or date evidence.
const directories: [string, string[]][] = [
  ['www.rrbcdg.gov.in', ['job-rrb-ntpc-2026','admit-rpf-constable','syl-railway-alp']],
  ['ssc.gov.in', ['job-ssc-mts-2026','admit-ssc-chsl','res-ssc-gd','key-ssc-cpo','syl-ssc-mts']],
  ['www.ibps.in', ['job-ibps-po-2026']],
  ['www.joinindiannavy.gov.in', ['job-navy-ssr-mr-2026']],
  ['uppbpb.gov.in', ['job-up-police-si-2026','res-up-police']],
  ['upsc.gov.in', ['job-upsc-nda','admit-upsc-pre','syl-upsc-cse']],
  ['www.joinindianarmy.nic.in', ['job-agniveer-army']],
  ['neet.nta.nic.in', ['admit-neet-ug','key-neet-ug']],
  ['jeemain.nta.nic.in', ['admit-jee-mains']],
  ['ctet.nic.in', ['admit-ctet-july','key-ctet-july']],
  ['results.cbse.nic.in', ['res-cbse-12th']],
  ['jeeadv.ac.in', ['res-jee-adv']],
  ['cuet.nta.nic.in', ['res-cuet-ug']],
  ['ugcnet.nta.nic.in', ['key-ugc-net']],
  ['admission.uod.ac.in', ['adm-du-ug']],
  ['updeled.gov.in', ['adm-up-deled']],
];
const portals = new Map(directories.flatMap(([host, ids]) =>
  ids.map(id => [id, 'https://' + host + '/'] as const)));
export const noticePortal = (id: string) => portals.get(id);
