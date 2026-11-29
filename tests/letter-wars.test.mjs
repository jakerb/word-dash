// Letter Wars rules engine tests. Run from the repo root with:  node --test tests/
// The engine is inlined in letter-wars/index.html between the LW-ENGINE markers; these tests
// load exactly that code, so they test what is deployed.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const src=process.env.LW_SRC||new URL('../letter-wars/index.html',import.meta.url);
const page=readFileSync(src,'utf8');
const code=page.slice(page.indexOf('/* LW-ENGINE-START */'),page.indexOf('/* LW-ENGINE-END */'));
assert.ok(code.length>1000,'engine markers not found');
const LW=vm.runInNewContext(code+';LW',{});
// Values made inside the vm come from another realm, so compare them as plain JSON.
const same=(a,b,m)=>assert.deepEqual(JSON.parse(JSON.stringify(a)),JSON.parse(JSON.stringify(b)),m);

const players=(a,b)=>[{id:a,name:a,bot:a!=='you',persona:'steady'},{id:b,name:b,bot:true,persona:'steady'}];
const TEAMS=[{id:'me',name:'You & Milo',players:players('you','milo')},{id:'op',name:'Team Comet',players:players('a','b')}];
function match(over={}){
  const s=LW.newMatch({seed:7,teams:TEAMS,categories:['animals','fruit','sports','jobs','clothing'],...over});
  LW.startRound(s,0);
  return s;
}
const me=s=>s.teams[0];
// Play letters for the 'me' team, alternating from whoever's turn it is.
function spell(s,word,now=100){for(const c of word){const t=me(s);const r=LW.act(s,'me',{type:'letter',player:t.turn,letter:c,turnNo:t.turnNo},now);assert.ok(r.ok,r.error);}}

test('scoring: letter values plus a length bonus from the fifth letter',()=>{
  assert.equal(LW.score('cat'),5);
  assert.equal(LW.score('zebra'),10+1+3+1+1+2);
  assert.equal(LW.score('elephant'),13+4*2);
  assert.equal(LW.score('CAT'),5);
  const cfg={...LW.CONFIG,lengthBonus:{from:5,per:0}};
  assert.equal(LW.score('elephant',cfg),13);
});

test('category answers are normalised and aliases are accepted',()=>{
  assert.ok(LW.isAnswer('animals',' Cat '));
  assert.ok(LW.isAnswer('body','teeth'));
  assert.ok(!LW.isAnswer('animals','cats'));
  assert.ok(!LW.isAnswer('animals','apple'));
  assert.ok(LW.isAnswer('fruit','apple'));
  assert.ok(LW.extensions('animals','zeb').includes('zebra'));
  same(LW.extensions('animals','zebra'),[]);
  for(const c of Object.values(LW.CATEGORIES)){
    assert.ok(c.answers.length>=40,`${c.id} has too few answers`);
    for(const a of c.accepted)assert.match(a,/^[a-z]{2,16}$/,`${c.id}: ${a}`);
  }
});

test('players alternate one letter at a time and out-of-turn moves are refused',()=>{
  const s=match();
  assert.equal(me(s).turn,0);
  assert.ok(LW.act(s,'me',{type:'letter',player:0,letter:'c'},1).ok);
  assert.equal(me(s).turn,1);
  assert.equal(LW.act(s,'me',{type:'letter',player:0,letter:'a'},2).error,'not_your_turn');
  assert.ok(LW.act(s,'me',{type:'letter',player:1,letter:'a'},3).ok);
  assert.equal(LW.wordOf(me(s)),'ca');
  same(me(s).letters.map(l=>l.by),[0,1]);
});

test('a double Enter (the same turn sent twice) only adds one letter',()=>{
  const s=match();
  const turnNo=me(s).turnNo;
  assert.ok(LW.act(s,'me',{type:'letter',player:0,letter:'c',turnNo},1).ok);
  assert.equal(LW.act(s,'me',{type:'letter',player:0,letter:'c',turnNo},1).error,'stale');
  assert.equal(LW.act(s,'me',{type:'letter',player:0,letter:'c'},1).error,'not_your_turn');
  assert.equal(LW.wordOf(me(s)),'c');
});

test('malformed actions are refused without changing anything',()=>{
  const s=match();
  const before=JSON.stringify(me(s).letters);
  for(const a of [null,'x',{},{type:'letter'},{type:'letter',player:0},{type:'letter',player:0,letter:'1'},{type:'letter',player:0,letter:'ab'},
    {type:'letter',player:0,letter:''},{type:'letter',player:5,letter:'a'},{type:'dance',player:0},{type:'react',player:0,emoji:'x'},
    {type:'respond',player:1,accept:true}])
    assert.equal(LW.act(s,'me',a,1).ok,false,JSON.stringify(a));
  assert.equal(LW.act(s,'nobody',{type:'letter',player:0,letter:'a'},1).error,'no_team');
  assert.equal(JSON.stringify(me(s).letters),before);
});

test('a word can only be submitted once both teammates have added a letter',()=>{
  const s=match();
  LW.act(s,'me',{type:'letter',player:0,letter:'o'},1);
  LW.act(s,'me',{type:'pass',player:1},2);
  LW.act(s,'me',{type:'letter',player:0,letter:'x'},3);
  assert.equal(LW.wordOf(me(s)),'ox');
  assert.equal(LW.act(s,'me',{type:'propose',player:1},4).error,'need_both');
  assert.equal(LW.allowed(s,'me',1).propose,false);
});

test('passes are shared by the team for the whole match and run out',()=>{
  const s=match();
  for(let i=0;i<3;i++)assert.ok(LW.act(s,'me',{type:'pass',player:me(s).turn},i).ok);
  assert.equal(me(s).passes,0);
  assert.equal(LW.act(s,'me',{type:'pass',player:me(s).turn},9).error,'no_passes');
  // Next round: still none left.
  spell(s,'cat');LW.act(s,'me',{type:'propose',player:me(s).turn},10);
  LW.act(s,'me',{type:'respond',player:1-me(s).pending.by,accept:true},11);
  LW.tick(s,s.round.deadline);
  LW.startRound(s,100000);
  assert.equal(me(s).passes,0);
  assert.equal(LW.act(s,'me',{type:'pass',player:me(s).turn},100001).error,'no_passes');
});

test('a right answer scores once the teammate agrees',()=>{
  const s=match();
  spell(s,'zebra');
  const p=me(s).turn;
  assert.ok(LW.act(s,'me',{type:'propose',player:p},200).ok);
  assert.equal(LW.act(s,'me',{type:'letter',player:1-p,letter:'s'},201).error,'awaiting_response');
  assert.equal(LW.act(s,'me',{type:'respond',player:p,accept:true},202).error,'own_proposal');
  const r=LW.act(s,'me',{type:'respond',player:1-p,accept:true},203);
  assert.ok(r.ok&&r.valid);
  assert.equal(me(s).score,LW.score('zebra'));
  assert.equal(me(s).result.reason,'valid');
  // Repeated submissions are refused.
  assert.equal(LW.act(s,'me',{type:'respond',player:1-p,accept:true},204).error,'team_done');
  assert.equal(LW.act(s,'me',{type:'propose',player:p},205).error,'team_done');
  assert.equal(me(s).score,LW.score('zebra'));
});

test('a wrong answer scores nothing; with retryOnInvalid the round carries on',()=>{
  const s=match();
  spell(s,'zebr');
  LW.act(s,'me',{type:'propose',player:me(s).turn},1);
  const r=LW.act(s,'me',{type:'respond',player:1-me(s).pending.by,accept:true},2);
  assert.equal(r.valid,false);assert.equal(me(s).score,0);assert.equal(me(s).result.reason,'not_in_category');

  const s2=match({config:{retryOnInvalid:true}});
  spell(s2,'zebr');
  LW.act(s2,'me',{type:'propose',player:me(s2).turn},1);
  const r2=LW.act(s2,'me',{type:'respond',player:1-me(s2).pending.by,accept:true},2);
  assert.ok(r2.retry);assert.equal(me(s2).done,false);assert.equal(LW.wordOf(me(s2)),'');
});

test('rejecting a proposal hands the next letter to the teammate who rejected it',()=>{
  const s=match();
  spell(s,'cat');
  const p=me(s).turn,q=1-p;
  LW.act(s,'me',{type:'propose',player:p},1);
  assert.ok(LW.act(s,'me',{type:'respond',player:q,accept:false},2).ok);
  assert.equal(me(s).turn,q);
  assert.equal(me(s).mustLetter,true);
  assert.equal(LW.act(s,'me',{type:'pass',player:q},3).error,'must_add_letter');
  assert.equal(LW.act(s,'me',{type:'propose',player:q},3).error,'must_add_letter');
  assert.ok(LW.act(s,'me',{type:'letter',player:q,letter:'e'},4).ok);
  assert.equal(me(s).mustLetter,false);
});

test('undo takes back the last letter once per match, without passing the turn',()=>{
  const s=match();
  spell(s,'cz');
  const p=me(s).turn;
  assert.ok(LW.act(s,'me',{type:'undo',player:p},1).ok);
  assert.equal(LW.wordOf(me(s)),'c');assert.equal(me(s).turn,p);
  assert.equal(LW.act(s,'me',{type:'undo',player:p},2).error,'no_undos');
});

test('the round ends exactly at the deadline and late moves are refused',()=>{
  const s=match({config:{roundSeconds:30}});
  spell(s,'zebr');
  const end=s.round.deadline;
  assert.ok(LW.act(s,'me',{type:'letter',player:me(s).turn,letter:'a'},end-1).ok);
  assert.equal(LW.tick(s,end-1),false);
  assert.equal(LW.act(s,'me',{type:'propose',player:me(s).turn},end).error,'time_up');
  assert.equal(s.phase,'roundOver');
  assert.equal(me(s).result.reason,'timeout');
  assert.equal(me(s).score,0);
  assert.equal(LW.act(s,'me',{type:'letter',player:0,letter:'a'},end+5).error,'not_playing');
  assert.equal(LW.tick(s,end+10),false);
});

test('reactions never cost a turn and have a cooldown',()=>{
  const s=match();
  const turnNo=me(s).turnNo;
  assert.ok(LW.act(s,'me',{type:'react',player:1,emoji:'idea'},1000).ok);
  assert.equal(LW.act(s,'me',{type:'react',player:1,emoji:'nice'},2000).error,'cooldown');
  assert.ok(LW.act(s,'me',{type:'react',player:0,emoji:'nice'},2000).ok);
  assert.ok(LW.act(s,'me',{type:'react',player:1,emoji:'nice'},4000).ok);
  assert.equal(me(s).turnNo,turnNo);
});

test('the stand-in teammate follows the letters and changes its mind when you go elsewhere',()=>{
  for(let seed=1;seed<=40;seed++){
    const s=LW.newMatch({seed,teams:TEAMS,categories:['animals','animals','animals','animals','animals']});
    LW.startRound(s,0);
    LW.act(s,'me',{type:'letter',player:0,letter:'c'},10);
    const first=LW.botAction(s,'me',1,20);
    assert.ok(LW.act(s,'me',first.action,20).ok);
    const intent=me(s).mem[1].intent;
    assert.ok(intent.startsWith(LW.wordOf(me(s))));
    // Go somewhere the stand-in wasn't heading (but that still fits an animal).
    const turn=LW.wordOf(me(s));
    const other=LW.extensions('animals',turn).map(a=>a[turn.length]).find(c=>c!==intent[turn.length]);
    if(!other)continue;
    LW.act(s,'me',{type:'letter',player:0,letter:other},30);
    const next=LW.botAction(s,'me',1,40);
    const w=LW.wordOf(me(s));
    if(next.action.type==='letter'&&next.action.letter===me(s).mem[1].intent[w.length])assert.ok(LW.fits('animals',w+next.action.letter),`${w}+${next.action.letter}`);
    if(next.action.type==='letter'&&LW.extensions('animals',w).length)assert.ok(me(s).mem[1].intent.startsWith(w),'stand-in did not adapt');
  }
});

test('the stand-in refuses wrong answers it can still fix and agrees to right ones',()=>{
  let rejects=0,accepts=0;
  for(let seed=1;seed<=50;seed++){
    const s=LW.newMatch({seed,teams:TEAMS,categories:['animals','animals','animals','animals','animals']});
    LW.startRound(s,0);
    spell(s,'zebr');LW.act(s,'me',{type:'propose',player:me(s).turn},1);
    const a=LW.botAction(s,'me',1-me(s).pending.by,2);if(a&&!a.action.accept)rejects++;
    const s2=LW.newMatch({seed,teams:TEAMS,categories:['animals','animals','animals','animals','animals']});
    LW.startRound(s2,0);
    spell(s2,'zebra');LW.act(s2,'me',{type:'propose',player:me(s2).turn},1);
    const b=LW.botAction(s2,'me',1-me(s2).pending.by,2);if(b&&b.action.accept)accepts++;
  }
  assert.ok(rejects>=40,`rejected only ${rejects}/50 fixable wrong answers`);
  assert.equal(accepts,50);
});

test('stand-in delays never run the clock out',()=>{
  const s=match({config:{roundSeconds:20}});
  for(const now of [0,5000,15000,18000,18400,19900])
    assert.ok(now+LW.botDelay(s,'me',1,now)<s.round.deadline||now+120>=s.round.deadline-1500);
});

// Run whole matches with stand-ins only, on a fake clock, and check nothing ever deadlocks.
function simulate(seed,{teams=4,config={}}={}){
  const T=Array.from({length:teams},(_,i)=>({id:'t'+i,name:'T'+i,players:[{id:'a'+i,name:'A',bot:true,persona:Object.keys(LW.PERSONAS)[i%4]},{id:'b'+i,name:'B',bot:true,persona:Object.keys(LW.PERSONAS)[(i+1)%4]}]}));
  const s=LW.newMatch({seed,teams:T,config});
  let now=0,steps=0;
  const due=new Map();
  LW.startRound(s,now);
  while(s.phase!=='matchOver'){
    assert.ok(++steps<20000,'too many steps: deadlock?');
    if(s.phase==='roundOver'){now+=3000;due.clear();LW.startRound(s,now);continue;}
    // Schedule every stand-in that has something to do.
    for(const t of s.teams)t.players.forEach((_,p)=>{
      const key=t.id+p,state=s.roundIndex+':'+t.turnNo;
      const needs=!t.done&&(t.pending?t.pending.by!==p:t.turn===p);
      if(!needs){due.delete(key);return;}
      if(due.get(key)?.state!==state)due.set(key,{state,at:now+LW.botDelay(s,t.id,p,now),t:t.id,p});
    });
    const next=[...due.values()].sort((a,b)=>a.at-b.at)[0];
    if(!next||next.at>=s.round.deadline){now=s.round.deadline;LW.tick(s,now);continue;}
    now=next.at;due.delete(next.t+next.p);
    const t=LW.teamOf(s,next.t);
    const before=LW.wordOf(t);
    const r=LW.botAction(s,next.t,next.p,now);
    if(!r)continue;
    if(r.action.type==='propose')assert.ok(LW.bothContributed(t)&&before.length>=s.cfg.minLetters);
    const res=LW.act(s,next.t,r.action,now);
    assert.ok(res.ok,`seed ${seed}: ${r.action.type} refused: ${res.error}`);
    if(r.react)LW.act(s,next.t,{type:'react',player:next.p,emoji:r.react},now);
    assert.ok(t.passes>=0&&t.passes<=s.cfg.passes);
  }
  return s;
}

test('200 simulated matches all finish with five rounds and consistent scores',()=>{
  let valid=0,total=0,timeouts=0;
  for(let seed=1;seed<=200;seed++){
    const s=simulate(seed);
    assert.equal(s.history.length,5);
    for(const t of s.teams){
      const sum=s.history.reduce((n,h)=>n+(h.results.find(r=>r.team===t.id).points||0),0);
      assert.equal(sum,t.score);
    }
    for(const h of s.history)for(const r of h.results){total++;if(r.valid)valid++;if(r.reason==='timeout')timeouts++;
      if(r.valid)assert.ok(LW.isAnswer(h.cat,r.word));}
    const st=LW.standings(s);
    assert.equal(st[0].rank,1);
    assert.ok(st.every((r,i)=>!i||st[i-1].score>=r.score));
  }
  // Stand-ins should usually land a right answer, but not always.
  assert.ok(valid/total>.7&&valid/total<.99,`valid rate ${valid}/${total}`);
  assert.ok(timeouts/total<.1,`timeouts ${timeouts}/${total}`);
});

test('short rounds and big lobbies still finish',()=>{
  for(let seed=1;seed<=30;seed++){
    assert.equal(simulate(seed,{teams:12,config:{roundSeconds:15}}).phase,'matchOver');
    assert.equal(simulate(seed,{teams:2,config:{roundSeconds:5,passes:0,undos:0}}).phase,'matchOver');
  }
});

test('categories are picked with the seed, avoiding recently played ones',()=>{
  const a=LW.newMatch({seed:3,teams:TEAMS}),b=LW.newMatch({seed:3,teams:TEAMS});
  same(a.categories,b.categories);
  assert.equal(new Set(a.categories).size,5);
  const c=LW.newMatch({seed:3,teams:TEAMS,avoid:a.categories});
  assert.ok(c.categories.every(x=>!a.categories.includes(x)));
});
