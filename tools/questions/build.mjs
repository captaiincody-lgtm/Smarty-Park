// Builds data/questions.json from bank.mjs.
// Math generators are run with a fixed seed so every question has a matching pre-recorded voice clip.
// Usage: node tools/questions/build.mjs
import {writeFileSync} from 'node:fs';
import {setRandom, SUBJ, MATHGEN, SP, prep} from './bank.mjs';

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rand=mulberry32(20261208);
setRandom(rand);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const T=a=>({q:a[0],c:a[1],w:a[2],s:a[3]||'',say:a[4]||'',sayW:a[5]||'',noC:!!a[6]});
const PER_GEN=12;

const out={version:2,subjects:[]};
for(const sub of SUBJ){
  const list=[];const seen=new Set();
  for(const b of sub.bank){
    if(typeof b==='function'){
      let made=0,tries=0;
      while(made<PER_GEN&&tries<200){tries++;const q=b();const key=q.q+'|'+q.s;if(seen.has(key))continue;seen.add(key);q.kind=b.name;list.push(q);made++}
    }else{const q=T(b);q.kind='static';seen.add(q.q);list.push(q)}
  }
  const qs=list.map((q,i)=>{
    const order=shuffle(q.c.map((t,k)=>({t,ok:k===0})));
    const ch=order.map(o=>(SP[o.t]||o.t).replace(/[!.]+$/,''));
    const lst=ch.length>1?ch.slice(0,-1).join(', ')+', or '+ch[ch.length-1]:ch[0];
    return {id:`${sub.id}${String(i).padStart(3,'0')}`,k:q.kind,q:q.q,s:q.s||'',choices:order.map(o=>o.t),a:order.findIndex(o=>o.ok),w:q.w,
      tts:prep((q.say||q.q))+(q.noC?'':' ... Is it '+prep(lst)+'?'),ttsW:prep(q.sayW||q.w)};
  });
  out.subjects.push({id:sub.id,name:sub.name,icon:sub.icon,col:sub.col,questions:qs});
}
out.lines={
  wrong:['Oopsie-pickle!','Whoa, not quite! Even my mustache is surprised!','Uh-oh, spaghetti-o!','Nope! But that was a brave guess!','Hmm, let me put on my thinking cap!','Bloop! That answer slipped on a banana peel!','Not this time, brainy buddy!','Wibbly wobbly, almost!'],
  cheer:['Pickle-tastic!',"You're a BIG DILL!",'Brain power!','Wowza!','Correct-a-mundo!','Super duper!','Nailed it!','Smarty pants!'],
  again:["Now you've got it!",'Yes! You learned it!',"That's the one!"]
};
writeFileSync(new URL('../../data/questions.json',import.meta.url),JSON.stringify(out));
console.log(out.subjects.map(s=>s.id+':'+s.questions.length).join(' '));
