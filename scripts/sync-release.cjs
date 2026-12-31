'use strict';
// Published HTML is the source of truth. This step only copies release facts from
// site-data.json into it, in place, and verifies plan prices. It never rebuilds pages.
//   node scripts/sync-release.cjs          apply
//   node scripts/sync-release.cjs --check  fail if anything is out of sync
const fs=require('fs'),path=require('path');const root=path.resolve(__dirname,'..'),check=process.argv.includes('--check');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');const data=JSON.parse(read('site-data.json'));
const errors=[],changed=[];const downloads=['download.html','download-en.html'];
const current=(read('download.html').match(/releases\/download\/v([\d.]+)\//)||[])[1];
if(!current)errors.push('download.html: installer link not found');
const esc=s=>s.replace(/\./g,'\\.');
for(const p of fs.readdirSync(root).filter(f=>f.endsWith('.html'))){
  const before=read(p);
  let after=before.replace(/("softwareVersion"\s*:\s*")[^"]*"/g,'$1'+data.version+'"');
  if(downloads.includes(p)&&current){
    after=after.replace(/https:\/\/github\.com\/AZRAR-System\/azrar-releases\/releases\/download\/[^"]*\.exe/g,data.installer)
      .replace(new RegExp('(?<![\\d.])'+esc(current)+'(?!\\.?\\d)','g'),data.version);
    const size=Math.round(data.installerBytes/1048576);
    after=after.replace(/\d+(?= (?:MiB|ميبيبايت))/g,String(size));
  }
  if(after!==before){changed.push(p);if(!check)fs.writeFileSync(path.join(root,p),after);}
}
// Prices are verified, never rewritten: a price change is an owner decision made in the pages.
const offers=s=>[...s.matchAll(/<script\b[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/g)].flatMap(m=>{const j=JSON.parse(m[1]);return (j['@graph']||[j]).flatMap(n=>[n.offers||[]].flat().map(o=>({node:n,offer:o})));});
for(const plan of data.plans){
  for(const p of ['index.html','index-en.html']){const o=offers(read(p)).find(x=>x.offer.name===plan.name);if(!o||Number(o.offer.price)!==plan.price)errors.push(p+': '+plan.name+' offer does not match site-data.json');}
  const own=offers(read('plan-'+plan.id+'.html'));if(!own.length||own.some(x=>Number(x.offer.price)!==plan.price))errors.push('plan-'+plan.id+'.html: offer price mismatch');
  for(const p of ['pricing.html','pricing-en.html','index.html','index-en.html'])if(!read(p).includes('<strong dir="ltr">$'+plan.price+'</strong>'))errors.push(p+': $'+plan.price+' not shown');
  if(!read('pricing.md').includes('Annual price: $'+plan.price+'/year'))errors.push('pricing.md: $'+plan.price+' missing');
}
if(check&&changed.length)errors.push('out of sync with site-data.json: '+changed.join(', '));
console.log(JSON.stringify({version:data.version,changed:check?[]:changed,errors},null,2));if(errors.length)process.exitCode=1;
