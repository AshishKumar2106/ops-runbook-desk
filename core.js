(function(root){
'use strict';
const STOP = new Set('a an at as be by can could did do does for from got had has have how i in is it its me my of on or should that the their this to was were what when where which who why will with you your not no'.split(' '));
const GROUPS = [
 ['duplicate','duplicates','repeated','twice','double'],
 ['report','reports','reporting'],
 ['import','imported','imports'],
 ['scheduled','schedule','recurring'],
 ['missing','missed'],
 ['approve','approval','approver'],
 ['transaction','transactions'],
 ['period','periods'],
 ['reserve','reserved','reservation','reservations'],
 ['disagree','differs','mismatch','different']
];
const TERM=new Map(GROUPS.flatMap(g=>g.map(w=>[w,g[0]])));
const tokenize=s=>(String(s).toLowerCase().normalize('NFKD').match(/[\p{L}\p{N}]+/gu)||[]).filter(w=>!STOP.has(w)&&w.length>1).map(w=>TERM.get(w)||w);
const tokenSet=s=>new Set(tokenize(s));
function indexRunbooks(docs){
 const rows=[],titles={};
 for(const {name,markdown} of docs){
  let title='',section=null;
  const store=()=>{if(section&&section.lines.some(line=>line.text.trim()))rows.push({...section,name,title});};
  markdown.split(/\r?\n/).forEach((text,i)=>{
   if(text.startsWith('# ')){title=text.slice(2);titles[name]=title}
   else if(text.startsWith('## ')){store();section={heading:text.slice(3),start:i+1,lines:[]}}
   else if(section&&text.trim())section.lines.push({text,line:i+1});
  });store();
 }
 const docCounts=new Map();
 for(const [name,title] of Object.entries(titles)){
  const ts=tokenSet(title+' '+rows.filter(x=>x.name===name).flatMap(x=>[x.heading,...x.lines.map(l=>l.text)]).join(' '));
  for(const t of ts)docCounts.set(t,(docCounts.get(t)||0)+1);
 }
 return {rows,titles,docCounts};
}
function search(index,query){
 const tokens=[...tokenSet(query)].slice(0,20);
 if(tokens.length<2)return {abstained:true,hits:[],reason:'Add at least two concrete terms, such as the symptom and the screen or job name.'};
 const entries=[];
 for(const row of index.rows){
  const title=tokenSet(row.title),head=tokenSet(row.heading),body=tokenSet(row.lines.map(l=>l.text).join(' '));
  const direct=tokens.filter(t=>head.has(t)||body.has(t));
  const titleHits=tokens.filter(t=>title.has(t));
  const matched=[...new Set([...direct,...titleHits])];
  if(matched.length<2 || direct.length===0)continue;
  const rare=matched.filter(t=>(index.docCounts.get(t)||0)<=Math.max(1,Math.floor(Object.keys(index.titles).length/2)));
  if(!rare.length)continue;
  const score=matched.reduce((sum,t)=>sum+(title.has(t)?3:0)+(head.has(t)?3:0)+(body.has(t)?2:0)+(index.docCounts.get(t)===1?2:0),0);
  const lineScores=row.lines.map(l=>({...l,score:[...tokenSet(l.text)].filter(t=>tokens.includes(t)).length}));
  lineScores.sort((a,b)=>b.score-a.score||a.line-b.line);
  entries.push({row,score,matched,quotes:lineScores.filter(x=>x.score>0).slice(0,2)});
 }
 entries.sort((a,b)=>b.score-a.score||b.matched.length-a.matched.length||a.row.start-b.row.start||a.row.name.localeCompare(b.row.name));
 if(!entries.length||entries[0].score<8)return {abstained:true,hits:[],reason:'No runbook section matched enough specific terms. Try the exact error or browse the source library.'};
 const top=entries[0];
 return {abstained:false,hits:entries.filter(x=>x.score>=Math.max(8,top.score*0.48)).slice(0,4)};
}
function incidentMarkdown(state){
 const labelled=(label,value)=>'- '+label+': '+(String(value||'').trim()||'Not recorded').replace(/\r?\n/g,' ');
 const out=['# Incident worksheet','',labelled('Reference',state.reference),labelled('Summary',state.summary),labelled('Next owner',state.owner),'','## Checklist',''];
 for(const entry of state.checklist||[])out.push('- ['+(entry.done?'x':' ')+'] '+entry.label);
 out.push('','## Notes','',String(state.notes||'').trim()||'No notes yet.','','## Runbook evidence','');
 for(const entry of state.sources||[])out.push('- '+entry);
 if(!state.sources?.length)out.push('No evidence pinned.');
 return out.join('\n')+'\n';
}
const api={tokenize,indexRunbooks,search,incidentMarkdown};
if(typeof module==='object')module.exports=api;else root.RunbookDesk=api;
})(globalThis);
