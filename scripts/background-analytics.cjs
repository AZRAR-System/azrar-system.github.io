'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
const head=fs.readFileSync(path.join(__dirname,'background-analytics-head.html'),'utf8');
for(const name of ['index.html','index-en.html']){
  const file=path.join(root,name);let html=fs.readFileSync(file,'utf8');
  if(html.includes('id="azrar-background-bridge"'))continue;
  const tracking=html.match(/<script>[\s\S]*?<\/script>/)?.[0];
  if(!tracking||!tracking.includes('  var scriptsLoaded = false;'))throw new Error('Unrecognized analytics loader in '+name);
  const advertising=tracking.slice(tracking.indexOf('  var scriptsLoaded = false;'));
  html=html.replace(tracking,head+'<script>(function(){\n'+advertising);
  html=html.replace('frame-src https://www.googletagmanager.com',"frame-src 'self' https://www.googletagmanager.com");
  fs.writeFileSync(file,html);
}
