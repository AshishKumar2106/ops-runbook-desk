'use strict';
const by=id=>document.getElementById(id);
const controls=['reference','owner','summary','notes'];
const steps=['Confirmed affected site, screen or job','Compared expected and actual behavior','Captured redacted evidence','Recorded next owner and action'];
const stateKey='ops-runbook-desk-worksheet-v1';
const emptyState=()=>({reference:'',owner:'',summary:'',notes:'',checklist:steps.map(label=>({label,done:false})),sources:[]});
let state=emptyState();
let storageAvailable=true;
try{
 const saved=JSON.parse(localStorage.getItem(stateKey)||'null');
 if(saved&&typeof saved==='object'){
  for(const k of controls)if(typeof saved[k]==='string')state[k]=saved[k].slice(0,10000);
  for(const item of state.checklist)item.done=saved.checklist?.find?.(x=>x?.label===item.label)?.done===true;
  if(Array.isArray(saved.sources))state.sources=[...new Set(saved.sources.filter(x=>typeof x==='string'&&x.length<500))].slice(0,50);
 }
}catch{storageAvailable=false;}
function make(tag,text,cls){const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;}
function button(name,fn,aria){const b=make('button',name,'quiet');b.type='button';if(aria)b.setAttribute('aria-label',aria);b.addEventListener('click',fn);return b;}
function save(message='Saved in this browser.'){
 try{localStorage.setItem(stateKey,JSON.stringify(state));storageAvailable=true;}catch{storageAvailable=false;}
 by('worksheet-status').textContent=storageAvailable?message:message.replace('Saved in this browser.','Changes apply in this tab only.')+' Browser storage is unavailable; export a backup.';
}
function renderWorksheet(){
 for(const id of controls)by(id).value=state[id];
 const boxes=by('checklist');boxes.replaceChildren();
 for(const entry of state.checklist){
  const label=make('label',undefined,'check');const input=make('input');input.type='checkbox';input.checked=entry.done;
  input.addEventListener('change',()=>{entry.done=input.checked;save();});
  label.append(input,make('span',entry.label));boxes.append(label);
 }
 renderPins();
}
function renderPins(){
 const list=by('pins');list.replaceChildren();
 if(!state.sources.length)list.append(make('li','No evidence pinned yet.','fine'));
 for(const entry of state.sources){
  const line=make('li',entry);
  line.append(button('Remove',()=>{
    state.sources=state.sources.filter(s=>s!==entry);renderPins();save('Evidence removed.');
  },'Remove evidence '+entry));list.append(line);
 }
}
for(const id of controls)by(id).addEventListener('input',()=>{state[id]=by(id).value;save();});
const map=new Map(RUNBOOKS.map(doc=>[doc.name,doc]));
const index=RunbookDesk.indexRunbooks(RUNBOOKS);
const library=by('library-list');
function openSource(name,start,end){
 const doc=map.get(name);if(!doc)return;
 const viewer=by('source-lines');viewer.replaceChildren();
 by('source-title').textContent=index.titles[name];
 doc.markdown.trimEnd().split(/\r?\n/).forEach((text,n)=>{
  const line=make('div',undefined,'source-line');line.append(make('span',String(n+1)),document.createTextNode(text||' '));
  if(start&&n+1>=start&&n+1<=end)line.dataset.focus='true';
  viewer.append(line);
 });
 by('source-dialog').showModal();
 if(start)viewer.children[start-1]?.scrollIntoView({block:'nearest',behavior:'instant'});
}
for(const [name,title] of Object.entries(index.titles)){
 const b=button(title,()=>openSource(name));b.append(make('span',name));library.append(b);
}
function runSearch(){
 const query=by('query').value;
 const view=by('results');view.replaceChildren();
 if(!query.trim()){
  by('result-status').textContent='Enter a symptom or error message first.';
  return;
 }
 const res=RunbookDesk.search(index,query);
 if(res.abstained){
  by('result-status').textContent='Not enough evidence.';
  const item=make('div',undefined,'empty');item.append(make('strong','No reliable match'),make('p',res.reason));view.append(item);return;
 }
 by('result-status').textContent=res.hits.length+' matching section'+(res.hits.length===1?'':'s')+'. Quotes are copied from the sample runbooks.';
 for(const {row,quotes,matched} of res.hits){
  const {heading,title,name,start,lines}=row;
  const end=lines.at(-1)?.line||start;
  const citation=name+':'+start+'–'+end+' · '+heading;
  const item=make('article',undefined,'card');
  item.append(make('small',title),make('h3',heading));
  const excerpts=quotes.length?quotes:lines.slice(0,1);
  for(const q of excerpts){
   const quote=make('blockquote',q.text);
   quote.append(make('span',name+':'+q.line));item.append(quote);
  }
  item.append(make('small','Matched terms: '+matched.join(', ')));
  const actions=make('div',undefined,'card-actions');
  actions.append(button('Read full source',()=>openSource(name,start,end)),button('Pin evidence',()=>{
   if(state.sources.includes(citation)){save('Already pinned.');return;}
   if(state.sources.length>=50){save('Worksheet pin limit reached. Remove a pin first.');return;}
   state.sources.push(citation);renderPins();save('Evidence pinned to worksheet.');
  }));
  item.append(actions);view.append(item);
 }
}
for(const b of document.querySelectorAll('[data-query]'))b.addEventListener('click',()=>{by('query').value=b.dataset.query;runSearch();});
by('search-form').addEventListener('submit',e=>{e.preventDefault();runSearch();});
by('download').addEventListener('click',()=>{
 const blob=new Blob([RunbookDesk.incidentMarkdown(state)],{type:'text/markdown;charset=utf-8'});
 const url=URL.createObjectURL(blob),a=make('a');a.href=url;
 const id=state.reference.trim().replace(/[^a-z0-9_-]+/gi,'-').replace(/^-+|-+$/g,'');a.download=(id||'incident-worksheet')+'.md';
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),3000);
 by('worksheet-status').textContent='Markdown export started.';
});
by('clear').addEventListener('click',()=>{by('reset-dialog').returnValue='cancel';by('reset-dialog').showModal();});
by('reset-dialog').addEventListener('close',()=>{
 if(by('reset-dialog').returnValue==='clear'){state=emptyState();renderWorksheet();save('Worksheet cleared.');}
});
renderWorksheet();
if(!storageAvailable)by('worksheet-status').textContent='Browser storage is unavailable; export a backup before closing.';
