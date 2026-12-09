// Builds data/questions.json from bank.mjs.
// Every subject has 5+ quizzes. A quiz shows 5 questions picked from its pool (6+ items),
// so retries feel fresh. Math pools come from generators run with a fixed seed so every
// question has a matching pre-recorded voice clip.
// Usage: node tools/questions/build.mjs
import {writeFileSync} from 'node:fs';
import {setRandom, SUBJ, MATHGEN, MATHSTATIC, SP, prep} from './bank.mjs';

function mulberry32(a){return function(){a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const rand=mulberry32(20261208);
setRandom(rand);
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(rand()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const T=a=>{if(!Array.isArray(a))throw new Error('bad item: '+JSON.stringify(a));return {q:a[0],c:a[1],w:a[2],s:a[3]||'',say:a[4]||'',sayW:a[5]||'',noC:!!a[6]}};
const PER_GEN=12;

function finish(q,id){
  q.c=[...new Set(q.c.map(String))];if(q.c.length<2)throw new Error('needs 2+ different choices: '+q.q);
  const order=shuffle(q.c.map((t,k)=>({t,ok:k===0})));
  const ch=order.map(o=>(SP[o.t]||o.t).replace(/[!.]+$/,''));
  const lst=ch.length>1?ch.slice(0,-1).join(', ')+', or '+ch[ch.length-1]:ch[0];
  return {id,k:q.kind||'static',q:q.q,s:q.s||'',choices:order.map(o=>o.t),a:order.findIndex(o=>o.ok),w:q.w,
    tts:prep(q.say||q.q)+(q.noC?'':' ... Is it '+prep(lst)+'?'),ttsW:prep(q.sayW||q.w)};
}

const out={version:3,subjects:[]};let total=0;
for(const sub of SUBJ){
  const S={id:sub.id,name:sub.name,icon:sub.icon,col:sub.col,quizzes:[]};
  if(sub.math){
    // generate the math pool exactly as before (same order + seed) so existing voice clips are reused
    const pool=[];const seen=new Set();
    for(const g of MATHGEN){let made=0,tries=0;while(made<PER_GEN&&tries<200){tries++;const q=g();const key=q.q+'|'+q.s;if(seen.has(key))continue;seen.add(key);q.kind=g.name;pool.push(q);made++}}
    MATHSTATIC.forEach((b,i)=>{const q=T(b);q.kind='static';q.si=i;pool.push(q)});
    const done=pool.map(q=>({q,f:finish(q,'')}));
    sub.math.forEach((mq,qi)=>{
      const items=done.filter(d=>mq.kinds.includes(d.q.kind)||(d.q.kind==='static'&&mq.statics.includes(d.q.si)));
      S.quizzes.push({id:`math${qi}`,name:mq.name,icon:mq.icon,questions:items.map((d,n)=>Object.assign({},d.f,{id:`math${qi}_${String(n).padStart(2,'0')}`}))});
    });
  }else{
    sub.quizzes.forEach((qzz,qi)=>{
      S.quizzes.push({id:`${sub.id}${qi}`,name:qzz.name,icon:qzz.icon,questions:qzz.items.map((it,n)=>finish(T(it),`${sub.id}${qi}_${String(n).padStart(2,'0')}`))});
    });
  }
  for(const z of S.quizzes){if(z.questions.length<5)throw new Error(`${z.id} has only ${z.questions.length} questions`);total+=z.questions.length}
  out.subjects.push(S);
}
out.lines={
  wrong:['Oopsie-pickle!','Whoa, not quite! Even my mustache is surprised!','Uh-oh, spaghetti-o!','Nope! But that was a brave guess!','Hmm, let me put on my thinking cap!','Bloop! That answer slipped on a banana peel!','Not this time, brainy buddy!','Wibbly wobbly, almost!'],
  cheer:['Pickle-tastic!',"You're a BIG DILL!",'Brain power!','Wowza!','Correct-a-mundo!','Super duper!','Nailed it!','Smarty pants!'],
  again:["Now you've got it!",'Yes! You learned it!',"That's the one!"]
};
writeFileSync(new URL('../../data/questions.json',import.meta.url),JSON.stringify(out));
console.log(out.subjects.map(s=>`${s.id}:${s.quizzes.length}q/${s.quizzes.reduce((a,z)=>a+z.questions.length,0)}`).join(' '),'| total questions',total);
