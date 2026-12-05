
'use strict';
(function(){const html=document.documentElement,lang=html.lang==='en'?'en':'ar',ar=lang==='ar';html.dataset.lang=lang;const query=new URLSearchParams(location.search),requested=query.get('lang');if(requested&&requested!==lang&&['ar','en'].includes(requested)){const alt=document.querySelector('link[rel="alternate"][hreflang="'+requested+'"]');if(alt){const u=new URL(alt.href);if(u.pathname!==location.pathname){for(const [key,value] of query){if(key.startsWith('utm_')||['gclid','fbclid','msclkid'].includes(key))u.searchParams.set(key,value);}u.hash=location.hash;location.replace(u.href);return;}}}
// Only explicitly tagged AZRAR campaign IDs are forwarded to the Store.
const campaignKey = 'azrar_store_campaign';
const campaignId = query.get('utm_id');
const taggedVisit = [...query.keys()].some(key => key.startsWith('utm_') || ['gclid','fbclid','msclkid'].includes(key));
const validCampaign = value => typeof value === 'string' && /^azrar-[a-z0-9][a-z0-9_-]{0,79}$/.test(value);
let storeCampaign = validCampaign(campaignId) ? campaignId : '';
try {
  if (taggedVisit) {
    sessionStorage.removeItem(campaignKey);
    if (storeCampaign) sessionStorage.setItem(campaignKey, JSON.stringify({id: storeCampaign, time: Date.now()}));
  } else if (document.referrer && new URL(document.referrer).origin === location.origin) {
    const saved = JSON.parse(sessionStorage.getItem(campaignKey) || 'null');
    if (saved && Date.now() - saved.time < 30 * 60 * 1000 && validCampaign(saved.id)) storeCampaign = saved.id;
  } else {
    sessionStorage.removeItem(campaignKey);
  }
} catch { /* Direct tagged links also work when browser storage is disabled. */ }
if (storeCampaign) {
  for (const button of document.querySelectorAll('a[data-method="store"]')) {
    const target = new URL(button.href);
    if (target.origin === 'https://apps.microsoft.com') {
      target.searchParams.set('cid', storeCampaign);
      button.href = target.href;
    }
  }
}
const language=document.querySelector('[data-language-link]');if(language&&location.hash){const u=new URL(language.href);u.hash=location.hash;language.href=u.href;}
const menu=document.querySelector('.site-menu-button'),nav=document.getElementById('site-navigation');function closeMenu(focus){if(!menu||!nav)return;menu.setAttribute('aria-expanded','false');nav.dataset.open='false';if(focus)menu.focus();}if(menu&&nav){menu.addEventListener('click',()=>{const open=menu.getAttribute('aria-expanded')==='true';if(open){closeMenu(true)}else{menu.setAttribute('aria-expanded','true');nav.dataset.open='true';nav.querySelector('a')?.focus();}});document.addEventListener('keydown',e=>{if(e.key==='Escape'&&menu.getAttribute('aria-expanded')==='true'){e.preventDefault();closeMenu(true);}});document.addEventListener('click',e=>{if(!e.target.closest('.global-header')&&menu.getAttribute('aria-expanded')==='true')closeMenu(false);});nav.addEventListener('click',e=>{if(e.target.closest('a'))closeMenu(false);});window.matchMedia('(min-width:1051px)').addEventListener('change',e=>{if(e.matches)closeMenu(false);});}
const pendingAnalytics=[];
function sendAnalytics(data){const params={send_to:'G-2559V4GJ25',site_language:lang,page_path:location.pathname,transport_type:'beacon'};if(data.method)params.method=data.method;if(data.plan)params.plan=data.plan;if(Number.isInteger(data.lesson))params.lesson_number=data.lesson;window.gtag('event',data.action,params);}
window.addEventListener('azrar:analytics-ready',()=>{while(pendingAnalytics.length)sendAnalytics(pendingAnalytics.shift());});
window.azrarTrack=function(action,detail={}){const allowed=['download_open','download_select','activation_request','support_contact','lesson_start','plan_select','payment_instructions_view','payment_confirmation_email_open','order_form_open','trial_guide_open','company_request_prepared','company_request_email_open'];if(!allowed.includes(action))return;if (action === 'download_select') {
  if (detail.method === 'store') action = 'microsoft_store_click';
  if (detail.method === 'installer') action = 'github_installer_click';
}
const data={event:'azrar_action',action,language:lang,page:location.pathname};if(['store','installer','whatsapp','email'].includes(detail.method))data.method=detail.method;if(['solo','office','pro','enterprise'].includes(detail.plan))data.plan=detail.plan;if(Number.isInteger(detail.lesson)&&detail.lesson>=0&&detail.lesson<=13)data.lesson=detail.lesson;window.dataLayer=window.dataLayer||[];window.dataLayer.push(data);if(window.azrarAnalyticsReady&&typeof window.gtag==='function')sendAnalytics(data);else pendingAnalytics.push(data);};
document.addEventListener('click',e=>{const tagged=e.target.closest('[data-analytics]');if(tagged){window.azrarTrack(tagged.dataset.analytics,{method:tagged.dataset.method,plan:tagged.dataset.plan});return;}const a=e.target.closest('a[href]');if(!a)return;let u;try{u=new URL(a.href,location.href);}catch{return;}if(u.origin!==location.origin)return;const file=u.pathname.split('/').pop();if(/^download(?:-en)?\.html$/.test(file))window.azrarTrack('download_open');else if(/^lesson-(?:rental-cycle|owner-practical|owner-dashboard(?:-en)?)\.html$/.test(file))window.azrarTrack('trial_guide_open');});
document.querySelectorAll('[data-video-play]').forEach(button=>{const video=document.getElementById(button.dataset.videoPlay);if(!video)return;button.addEventListener('click',()=>{document.querySelectorAll('video').forEach(v=>{if(v!==video)v.pause()});if(!video.getAttribute('src')){video.src=button.dataset.videoSrc;video.load();}video.controls=true;video.play().catch(()=>{button.hidden=false;});});video.addEventListener('playing',()=>{button.hidden=true;window.azrarTrack('lesson_start',{lesson:0});});video.addEventListener('error',()=>{button.hidden=false;});});
document.querySelectorAll('[data-copy]').forEach(button=>button.addEventListener('click',async()=>{const status=button.parentElement.querySelector('.copy-result');try{await navigator.clipboard.writeText(button.dataset.copy);if(status)status.textContent=ar?'تم نسخ الرابط. افتحه على جهاز ويندوز.':'Link copied. Open it on your Windows PC.';}catch{if(status)status.textContent=(ar?'يمكنك نسخ الرابط يدويًا: ':'Copy this link manually: ')+button.dataset.copy;}}));
function normalize(t){return String(t).normalize('NFKD').replace(/[\u064B-\u065F\u0670]/g,'').toLowerCase().trim();}
const support=document.getElementById('support-search');if(support)support.addEventListener('input',()=>{let count=0;document.querySelectorAll('#help-topics .faq-entry').forEach(e=>{e.hidden=!normalize(e.textContent).includes(normalize(support.value));if(!e.hidden)count++});document.getElementById('support-result').textContent=count?(ar?'عرض '+count+' أسئلة':'Showing '+count+' questions'):(ar?'لا توجد نتيجة؛ يمكنك التواصل أدناه.':'No matches; contact details are below.');});
const category=document.getElementById('article-category');if(category){const cards=[...document.querySelectorAll('[data-article-category]')];const update=()=>{let n=0;cards.forEach(c=>{c.hidden=category.value!=='all'&&c.dataset.articleCategory!==category.value;if(!c.hidden)n++});const count=document.getElementById('article-count');if(count)count.textContent=(ar?'عرض ':'Showing ')+n+(ar?' مقالات':' articles');};category.addEventListener('change',update);update();}
const units=document.getElementById('roi-units'),rent=document.getElementById('roi-rent'),currency=document.getElementById('roi-currency');if(units&&rent&&currency){const calculate=()=>{const count=Number(units.value),amount=Number(rent.value),code=currency.value,rate={SAR:60,USD:16,JOD:12,AED:60}[code],hours=Math.round(count*2.5),annual=Math.round((hours*rate+count*amount*.025)*12),locale=ar?'ar':'en';document.getElementById('val-units').textContent=count.toLocaleString(locale);document.getElementById('val-rent').textContent=amount.toLocaleString(locale)+' '+code;document.getElementById('out-hours').textContent=hours.toLocaleString(locale);document.getElementById('out-savings').textContent=annual.toLocaleString(locale)+' '+code;};[units,rent,currency].forEach(e=>e.addEventListener('input',calculate));calculate();}
if('serviceWorker'in navigator&&location.protocol==='https:')window.addEventListener('load',()=>navigator.serviceWorker.register('sw.js').catch(()=>{}));
})();
