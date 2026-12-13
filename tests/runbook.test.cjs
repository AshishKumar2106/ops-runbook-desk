'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const core=require('../core.js');
const docs=require('../corpus.js');
const index=core.indexRunbooks(docs);
const cases=[
 ['CSV import has duplicate lot and depot rows','import-duplicates.md'],
 ['Dashboard total differs from filtered report','report-totals-mismatch.md'],
 ['Transaction is stuck pending approval','missing-approval.md'],
 ['scheduled report missing','scheduled-report.md'],
 ['accounting month locked','period-closed.md'],
 ['item on hand but cannot issue stock reserved','stock-unavailable.md']
];
for(const [query,file] of cases)test('ranks '+file+' first for '+query,()=>{
 const result=core.search(index,query);
 assert.equal(result.abstained,false);
 assert.equal(result.hits[0].row.name,file);
 assert.ok(result.hits[0].score>=8);
});
test('abstains on empty, underspecified and unrelated issues',()=>{
 for(const q of ['', 'report', 'scheduled backup laptop','printer without toner','the weather is sunny today']){
  assert.equal(core.search(index,q).abstained,true,q);
  assert.equal(core.search(index,q).hits.length,0,q);
 }
});
test('every excerpt and section resolves exactly against corpus lines',()=>{
 for(const [query] of cases){
  for(const hit of core.search(index,query).hits){
   const lines=docs.find(x=>x.name===hit.row.name).markdown.split('\n');
   assert.equal(lines[hit.row.start-1],'## '+hit.row.heading);
   assert.ok(hit.quotes.length);
   for(const quote of hit.quotes)assert.equal(lines[quote.line-1],quote.text);
  }
 }
});
test('markdown handoff includes checklist, notes and pinned references',()=>{
 const md=core.incidentMarkdown({reference:'T-104',summary:'Report differs',owner:'Reporting owner',notes:'Tax comparison pending',checklist:[{label:'Verified',done:true},{label:'Escalate',done:false}],sources:['report-totals-mismatch.md:2–4 · Spot the mismatch']});
 assert.match(md,/- Reference: T-104/);
 assert.match(md,/- \[x\] Verified/);
 assert.match(md,/- \[ \] Escalate/);
 assert.match(md,/report-totals-mismatch.md:2–4/);
 assert.match(md,/Tax comparison pending/);
 assert.match(core.incidentMarkdown({}),/No evidence pinned/);
});

class El {
 constructor(tag='div'){this.tag=tag;this.children=[];this.events={};this.dataset={};this.value='';this.textContent='';}
 append(...items){this.children.push(...items);}
 replaceChildren(){this.children=[];}
 addEventListener(name,fn){this.events[name]=fn;}
 setAttribute(k,v){this[k]=v;}
 fire(name){this.events[name]({preventDefault(){}});}
 showModal(){this.open=true;}
 scrollIntoView(){this.scrolled=true;}
 click(){if(this.events.click)this.fire('click');}
 remove(){}
}
function browserFixture(saved=null){
 const root=path.join(__dirname,'..');
 const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
 const dom=Object.fromEntries([...html.matchAll(/id="([^"]+)"/g)].map(m=>[m[1],new El()]));
 const sample=new El('button');sample.dataset.query=cases[0][0];
 const body=new El('body');let state=saved,download;
 const window=vm.createContext({document:{getElementById:id=>dom[id],querySelectorAll:()=>[sample],createElement:tag=>new El(tag),createTextNode:t=>t,body},
 localStorage:{getItem:()=>state,setItem:(_,v)=>{state=v;}},URL:{createObjectURL:blob=>{download=blob;return 'blob:test';},revokeObjectURL(){}},Blob,setTimeout:fn=>fn(),RunbookDesk:core,RUNBOOKS:docs});
 vm.runInContext(fs.readFileSync(path.join(root,'app.js'),'utf8'),window);
 return {dom,sample,body,stored:()=>state,download:()=>download};
}
test('sample search opens cited section and pins evidence without duplicates',()=>{
 const {dom,sample,stored}=browserFixture();
 sample.click();
 assert.match(dom['result-status'].textContent,/matching sections/);
 const card=dom.results.children[0];
 const [source,pin]=card.children.at(-1).children;
 source.click();assert.equal(dom['source-dialog'].open,true);
 assert.equal(dom['source-title'].textContent,'Imported rows show duplicates');
 assert.ok(dom['source-lines'].children.some(x=>x.dataset.focus==='true'));
 pin.click();pin.click();
 assert.equal(JSON.parse(stored()).sources.length,1);
 assert.equal(dom.pins.children.length,1);
});
test('worksheet edits persist, export includes text, and confirmed clear resets worksheet',async()=>{
 let f=browserFixture();
 f.dom.reference.value='T-42';f.dom.reference.fire('input');
 f.dom.notes.value='Awaiting workflow owner';f.dom.notes.fire('input');
 const check=f.dom.checklist.children[0].children[0]; check.checked=true;check.fire('change');
 f=browserFixture(f.stored());assert.equal(f.dom.notes.value,'Awaiting workflow owner');
 f.dom.download.click();
 assert.equal(f.body.children.at(-1).download,'T-42.md');
 assert.match(await f.download().text(),/- \[x\] Confirmed affected/);
 assert.match(await f.download().text(),/Awaiting workflow owner/);
 f.dom.clear.click();assert.equal(f.dom['reset-dialog'].open,true);
 f.dom['reset-dialog'].fire('close');assert.equal(f.dom.notes.value,'Awaiting workflow owner');
 f.dom['reset-dialog'].returnValue='clear';f.dom['reset-dialog'].fire('close');assert.equal(f.dom.notes.value,'');
});
