// Shared by React and the server-rendered first paint.
export const classicCss = `
.cd-classic{color-scheme:light;color:#18213a;font:14px/1.5 Inter,Arial,sans-serif;background:white}
.cd-width{width:100%;margin:auto}
.cd-classic :is(a,button){display:inline-flex;align-items:center;justify-content:center;gap:8px;font-weight:600;cursor:pointer;text-decoration:none}
.cd-classic svg{flex:none}
.cd-classic button{background:none;border:0;color:inherit}
.cd-classic :is(a,button):hover{text-decoration:underline;text-underline-offset:3px}
.cd-mast{background:repeating-linear-gradient(135deg,#ffffff08 0 1px,transparent 1px 13px),repeating-linear-gradient(45deg,#ffffff08 0 1px,transparent 1px 13px),linear-gradient(110deg,#680c30,#991642,#680c30);border-top:4px solid #edb34c;color:white}
.cd-mast .cd-width{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;height:132px}
.cd-mast .cd-width>span{display:flex;gap:6px;align-items:center;color:#ffe3b0;font-weight:600}
.cd-mast .cd-width>a:last-child{justify-self:end;border:1px solid #ffffff88;border-radius:6px;padding:11px 15px;font-size:13px}
.cd-mast .cd-brand{font-size:49px;letter-spacing:1px;line-height:1;font-weight:800;gap:18px}
.cd-brand small{display:block;text-align:center;letter-spacing:3px;font-size:12px;margin-top:11px;color:#ffe1aa}
.cd-nav{background:#141b2e;color:white}
.cd-nav nav,.cd-tools,.cd-tools form,.cd-high,.cd-label,.cd-row,.cd-panel,.cd-service div{display:flex}
.cd-nav nav>*{flex:auto;height:49px;border-right:1px solid #ffffff26}
.cd-nav nav>*:hover,.cd-nav nav>a[aria-current=page]{background:#303a55;color:#ffdb8a}
.cd-tools{align-items:center;padding:16px 0;border-bottom:1px solid #dce1e9;gap:17px;font-size:13px;color:#134599}
.cd-tools b{color:#971840}
.cd-tools form{align-items:center;border:1px solid #bac5d4;padding:3px 3px 3px 13px;border-radius:7px;margin-right:auto;width:43%;gap:10px;color:#42536a}
.cd-tools input{flex:1;font-size:14px;background:white;color:#18213a;border:none;padding:4px}
.cd-tools form button{padding:9px 21px;border-radius:5px;background:#92143b;color:white}
.cd-modal{margin:auto;width:640px;max-height:78vh;padding:24px;color:#18213a;background:white;border:none;border-radius:14px}
.cd-modal::backdrop{background:#111a34a1}
.cd-modal div,.cd-modal a{display:flex;align-items:center;justify-content:space-between;gap:15px;padding:12px 0;border-bottom:1px solid #ddd;overflow-wrap:anywhere}
.cd-modal div{font-size:18px}
.cd-modal a{color:#164995}
.cd-board{padding:16px 0 30px}
.cd-board h1,.cd-service h2{text-align:center;font-size:20px;font-weight:700;color:#891137;margin:0 0 10px}
.cd-high{justify-content:center;gap:12px}
.cd-high a{display:block;max-width:32%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#164995;text-decoration:underline;text-underline-offset:3px}
.cd-label{justify-content:space-between;align-items:center;margin:16px 0 10px;font-size:16px}
.cd-label a{font-size:13px;color:#92143b}
.cd-tiles,.cd-columns{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:7px}
.cd-tiles a{position:relative;flex-direction:column;gap:4px;text-align:center;color:white;padding:11px 18px;border-radius:6px;overflow:hidden;background-image:repeating-radial-gradient(circle at 115% 140%,transparent 0 17px,#ffffff0c 18px 30px);min-height:91px}
.cd-tiles a:hover{filter:brightness(1.09)}
.cd-tiles small{font-size:12px;opacity:.93;max-width:90%;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cd-tiles strong{font-size:16px;line-height:1.3;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.cd-tiles svg{position:absolute;right:10px;top:12px}
.cd-columns{grid-template-columns:repeat(3,minmax(0,1fr));gap:16px;margin-top:21px}
.cd-panel{flex-direction:column;border:1px solid #a6264b;border-radius:7px;overflow:hidden}
.cd-panel h2{font-size:20px;line-height:1.25;text-align:center;position:relative;background:#92143b;padding:12px 18px;color:white;font-weight:700;margin:0}
.cd-panel h2 svg{color:#ffdfaa;position:absolute;left:16px;top:14px}
.cd-row{align-items:center;padding:11px 0;margin:0 13px;gap:6px;border-bottom:1px solid #ecedf2}
.cd-row a{color:#10469b;line-height:1.48;align-items:baseline;justify-content:start;flex:1;overflow-wrap:anywhere}
.cd-row a:before{content:"";width:5px;height:5px;background:#a31e42;flex:none;border-radius:50%;transform:translateY(-2px)}
.cd-row button{padding:6px;color:#748197}
.cd-row button[aria-pressed=true] svg{color:#92143b;fill:currentColor}
.cd-panel p{padding:20px}
.cd-panel .cd-all{background:#fcf5f6;padding:12px;color:#871237;margin-top:auto;width:100%}
.cd-stack{display:grid;gap:12px}
.cd-service{border:1px solid #dce1e9;padding:20px;border-radius:7px;margin-top:16px;text-align:center}
.cd-service div{gap:10px}
.cd-service div a{background:#f4f6fa;padding:12px;flex:auto;border-radius:5px}
.cd-service p{margin-top:18px;color:#576479}
.cd-service p a{color:#164995;margin-left:10px}
.cd-site .la-page{background:white;color-scheme:light}
.cd-site .la-page .la{--ink:#192338;--mut:#374962;--bg:white;--line:#aab4c1;--soft:#f3f6f9;--link:#164995;font-size:16px;background:white}
.cd-site .la .la-hero{background:#fff;border:1px solid #ccd3dc;border-radius:6px;padding:22px 26px}
.cd-site .la .la-hero:before{display:none}
.cd-site .la .la-hero>*{max-width:none;width:auto}
.cd-site .la .la-hero h1,.cd-site .la .la-hero h1 span{font-size:27px;color:#9e1233;line-height:1.3;letter-spacing:-.6px}
.cd-site .la .la-hero p{color:#223049;font-size:16px;max-width:none}
.cd-site .la .la-hero b{color:#075942;background:#eaf6f3}
.cd-site .la .la-grid{grid-template-columns:1fr;gap:16px}
.cd-site .la .la-grid>div{display:flex;flex-direction:column;gap:14px}
.cd-site .la .la-grid>aside{grid-template-columns:1fr 1fr;gap:14px}
.cd-site .la .la-grid>aside .la-about{grid-column:1/-1}
.cd-site .la .la-grid section{padding:18px;border-radius:4px;box-shadow:none}
.cd-site .la .la-grid h2{background:#eaf6f3;color:#075942;text-align:center;margin:-18px -18px 14px;padding:11px;font-size:20px;border-bottom:1px solid #aab4c1}
.cd-site .la .la-body-section + .la-body-section{padding-top:18px;border-top:1px solid #aab4c1}
.cd-site .la .la-grid section[aria-label="Official links"] h2{background:#891337;color:white}
.cd-site .la .la-grid .la-body{order:-2}
.cd-site .la .la-grid section:has(>.la-facts){order:-3}
.cd-site .la .la-grid section:has(>.la-step){order:-1}
.cd-site .la .la-table-wrap{border-radius:2px}
.cd-site .la .la-table :is(td,th){border:1px solid #aab4c1;padding:10px 13px;font-size:15px}
.cd-site .la .la-body-section:has(>h3+.la-table-wrap):has(>h2+.la-table-wrap){display:grid;grid-template-columns:1fr 1fr;column-gap:18px}
.cd-site .la .la-body-section:has(>h3+.la-table-wrap)>h3{grid-column:2;grid-row:1;text-align:center;font-size:20px;background:#eaf6f3;color:#075942;margin:-18px -18px 14px;padding:11px;border-bottom:1px solid #aab4c1}
.cd-site .la .la-body-section:has(>h3+.la-table-wrap)>h2+.la-table-wrap{grid-area:2/1}
.cd-site .la .la-body-section:has(>h3+.la-table-wrap)>h3+.la-table-wrap{grid-area:2/2}
.cd-site .la .la-body-section:has(>h3+.la-table-wrap)>:is(p,.la-alert){grid-column:1/-1}
.cd-site .la .la-grid aside .la-night{background:white;color:#192338}
.cd-site .la .la-grid aside .la-night label{color:#192338}
.cd-site .cd-jump{display:flex;justify-content:space-evenly;background:#f2f5fa;color:#164995;padding:13px 5px;margin-bottom:18px;border-radius:6px}
.cd-site .cd-jump:empty{display:none}
.cd-site .cd-jump button{font-size:15px;font-weight:600;cursor:pointer}
.cd-site .cd-jump button:last-child{color:#90133b}
.cd-site .cd-jump button:hover{text-decoration:underline}
.cd-site .la :is(.la-facts,.la-step){scroll-margin-top:62px}
.cd-site .la .la-hero{display:grid;grid-template-columns:148px 1fr;align-items:baseline;gap:12px}
.cd-site .la .la-hero h1,.cd-site .la .la-hero p{margin:0}
.cd-site .la .la-hero h1 span{display:inline}
.cd-site .la .la-hero:after{content:"Short information";grid-column:1;grid-row:2;font-weight:700;color:#941337;font-size:16px}
.cd-site .la .la-hero p{grid-column:2;grid-row:2}
.cd-site .la .la-grid h2{justify-content:center}
.cd-site .la .la-body-section:has(>h2+.la-table-wrap):has(>h3+.la-table-wrap)>.la-table-wrap{align-self:start}
.cd-site .la .la-grid .la-table td{color:#18213a;background:white}
.cd-site .la .la-grid .la-table .la-row-highlight td{color:#9c1238;background:#fff7f7}
.cd-site .la .la-grid .la-subcard{background:#f6f8fb;color:#18213a}
.cd-site .la .la-grid .la-subcard h3{color:#18213a}
.cd-site .la .la-body ul{list-style:disc}
.cd-site .la .la-body ol{list-style:decimal}
/* Keep four shortcuts and three notice columns across the full phone screen. */
.cd-mast .cd-width,.cd-tools,.cd-label,.cd-high{padding-inline:clamp(8px,1vw,20px)}
.cd-board .cd-row a{font-size:clamp(15px,1.13vw,18px)}
.cd-site .la-page .la{width:100%;max-width:1440px;padding-inline:0}
.cd-site .la :is(nav,.la-credit){padding-inline:12px}
.cd-site .la .la-grid{grid-template-columns:minmax(0,1fr)}
.cd-site .la .la-grid>div,.cd-site .la .la-body-section>*{min-width:0}
.cd-site .la .la-hero,.cd-site .la .la-grid section{border-radius:0}
.cd-site .la .la-grid .la-table{overflow-wrap:anywhere}
@media(max-width:1100px){
  .cd-tools{gap:10px;flex-wrap:wrap;justify-content:space-between}
  .cd-tools form{width:auto;flex:1;min-width:300px}
  .cd-tools input{min-width:0}
  .cd-tools b{display:none}
  .cd-service div{display:grid;grid-template-columns:repeat(4,minmax(0,1fr))}
  .cd-columns,.cd-stack{gap:7px}
  .cd-row{margin:0 7px;gap:2px}
  .cd-panel h2 svg,.cd-row a:before{display:none}
  .cd-panel h2{padding:14px 2px;font-size:18px}
  .cd-panel .cd-row a{font-size:17px;line-height:1.36}
  .cd-tiles{gap:5px}
  .cd-tiles a{padding:10px 7px;min-height:110px}
  .cd-tiles strong{-webkit-line-clamp:3}
  .cd-tiles small{font-size:14px;max-width:80%}
  .cd-tiles svg{right:4px}
  .cd-nav nav>*{font-size:14px;gap:3px}
  .cd-site .la .la-grid>aside{grid-template-columns:1fr}
  .cd-site .la .la-grid .la-table :is(td,th){padding:9px 6px;font-size:16px}
  .cd-site .la .la-hero{padding:15px;grid-template-columns:120px minmax(0,1fr)}
  .cd-site .la .la-hero p,.cd-site .la-page .la{font-size:18px}
  .cd-site .la .la-credit,.cd-site .la .la-links,.cd-site .cd-jump{flex-wrap:wrap;gap:10px}
  .cd-site .la .la-ctrl-row{flex-wrap:wrap}
}
@media(max-width:900px){
  .cd-mast .cd-width{height:110px}
  .cd-mast .cd-brand{font-size:38px;gap:10px}
  .cd-mast .cd-brand svg{width:69px;height:69px}
  .cd-mast .cd-width>a:last-child{padding:10px 8px}
  .cd-tools form{flex-basis:100%}
  .cd-tools{font-size:16px;padding-block:11px}
  .cd-tools input{font-size:18px}
  .cd-tools b{display:block}
  .cd-tools form button{font-size:16px}
  .cd-high a{min-width:0}
  .cd-panel .cd-all{font-size:15px;padding:12px 2px}
  .cd-service div{gap:5px}
  .cd-service{padding:13px 6px}
}
@media(max-width:719px){
  .cd-mast .cd-width{grid-template-columns:1fr auto}
  .cd-mast .cd-width>span{display:none}
  .cd-nav nav{flex-wrap:wrap}
  .cd-nav nav>*{padding-inline:6px}
  .cd-tools form{min-width:0}
}
@media(pointer:coarse){.cd-modal{width:min(94%,840px);font-size:21px}}
@media print{.cd-classic,.cd-site footer{display:none!important}.cd-site .la-page .la{width:auto;max-width:none}.cd-site .la .la-grid>aside{display:block}}
.cd-site{color-scheme:light;--bg-page:white;--bg-surface:white;--bg-subtle:#f4f6fa;--text-primary:#17243d;--text-secondary:#384960;--text-muted:#516077;--border-default:#d2dae6;color:#192338}
.cd-site main article:not(.la) h1,.cd-site main h1:not(.cm-h1){color:#90133b}
.cd-site main article:not(.la) h2{color:#801337}
.cd-site main article:not(.la) :is(.rounded-2xl,.rounded-3xl){border-radius:6px;box-shadow:none}
.cd-site .ssr-article-wrapper,.ssr-site-header~.ssr-article-wrapper{max-width:1440px!important}
.cd-site .community-author,.community-author{display:inline-flex;align-items:center;gap:10px;font-size:16px;font-weight:700;color:#192338}
.community-author img{border-radius:50%;border:1px solid #dce2eb}
.community-follow,.community-apply{display:flex;flex-wrap:wrap;justify-content:center;gap:12px;margin:18px auto;padding:10px;text-align:center}
.community-follow a,.community-apply a,.cd-site main .community-follow a,.cd-site main .community-apply a{display:inline-flex;justify-content:center;align-items:center;gap:10px;min-height:52px;padding:12px 22px;color:white;border-radius:40px;text-decoration:none;font:700 17px/1.4 Inter,Arial,sans-serif;transition:filter .18s,box-shadow .18s}
.community-follow a:hover,.community-apply a:hover{filter:brightness(.88);box-shadow:0 4px 10px #17243830}
.community-apply{flex-direction:column;align-items:center;gap:8px}
.community-apply a,.cd-site main .community-apply a{background:linear-gradient(110deg,#75102f,#a41544);border-radius:8px;min-height:58px;padding:14px 28px;box-shadow:0 3px 0 #56091f;font-size:19px}
.community-apply small{color:#43516a;font:15px/1.5 Inter,Arial,sans-serif}
.discussion,.cd-site main .discussion{background:white;color:#192338;max-width:1050px;margin:24px auto;padding:0;border:1px solid #d2d9e4;border-radius:8px;text-align:left;font:16px/1.5 Inter,Arial,sans-serif}
.discussion header,.discussion h2{display:flex;align-items:center;gap:10px}
.discussion header{justify-content:space-between;background:#891337;border-radius:7px 7px 0 0;padding:12px 18px}
.cd-site main article .discussion header h2,.cd-site main article:not(.la) .discussion header h2{font-size:21px;font-weight:700;margin:0;color:white}
.discussion form,.discussion>div{padding:18px;border-top:1px solid #dce2eb;overflow-wrap:anywhere}
.discussion label{display:block;font-weight:600;margin:12px 0}
.discussion :is(input,textarea){display:block;margin-top:5px;border:1px solid #99a7ba;width:100%;border-radius:5px;padding:11px;font-weight:400;color:#192338;background:#fff}
.discussion input{max-width:430px}
.discussion button{padding:11px 18px;background:#891337;color:white;font-weight:600;border-radius:6px;cursor:pointer}
.discussion header button{border:1px solid #ffffff99;padding:6px 12px}
.discussion button:disabled{opacity:.7}
.discussion time,.discussion [role=status]{font-size:15px;color:#43516a;margin-left:12px}
.discussion>div p{white-space:pre-wrap}
@media(max-width:800px){
 .community-follow{flex-direction:column;align-items:center}
 .community-follow a,.cd-site main .community-follow a,.cd-site main .community-apply a{width:min(100%,520px);min-height:74px;font-size:23px}
 .community-follow svg{width:32px;height:32px}
 .discussion,.cd-site main .discussion,.discussion :is(input,textarea,button){font-size:21px}
 .discussion button{min-height:62px}
 .cd-site main article:not(.la) :is(.text-sm,.text-base){font-size:18px;line-height:1.55}
}
.cd-site main [aria-label="Quick actions"]{bottom:0;max-width:none}
@media(max-width:540px){
 .cd-mast .cd-brand{font-size:24px;gap:6px}
 .cd-mast .cd-brand svg{width:42px;height:42px}
 .cd-mast .cd-width{height:80px}
 .cd-mast .cd-width>a:last-child{padding:8px 4px;font-size:12px}
 .cd-tools{flex-wrap:wrap}
 .cd-tools form{flex:1 0 100%}
 .cd-tools>div{display:flex;flex-wrap:wrap}
 .cd-tools b{display:none}
 .cd-nav nav>*{min-width:32%;height:40px}
}
@media print{.discussion,.community-follow,.community-apply{display:none!important}}
`
