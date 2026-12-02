'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const head=fs.readFileSync(path.join(__dirname,'background-analytics-head.html'),'utf8');
const result={updated:[],alreadyConfigured:[],excluded:[]};
for(const name of fs.readdirSync(root).filter(name=>name.endsWith('.html'))){
  const file=path.join(root,name);let html=fs.readFileSync(file,'utf8');
  if(html.includes('id="azrar-background-bridge"')){result.alreadyConfigured.push(name);continue;}
  const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)];
  const tracking=scripts.find(match=>!match[1].includes('ld+json')&&match[2].includes('googletagmanager.com/gtag/js?id=G-2559V4GJ25'));
  if(!tracking){
    if(html.includes('G-2559V4GJ25'))throw new Error('Unrecognized analytics loader in '+name);
    result.excluded.push(name);continue;
  }
  const advertisingOffset=tracking[0].indexOf('  var scriptsLoaded = false;');
  const replacement=advertisingOffset<0?head:head+'<script>(function(){\n'+tracking[0].slice(advertisingOffset);
  html=html.replace(tracking[0],replacement).replaceAll('GTM-WXHDB8R','GTM-5V5KN5FB');
  html=html.replace(/frame-src ([^;]*);/,function(directive,sources){return sources.includes("'self'")?directive:"frame-src 'self' "+sources+';';});
  if(!/frame-src [^;]*'self'/.test(html))throw new Error('Missing same-origin sandbox permission in '+name);
  fs.writeFileSync(file,html);
  result.updated.push(name);
}
console.log(JSON.stringify(result));
