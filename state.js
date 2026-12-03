export const KEY='pre3600-final-review-v2';
export const PUBLIC_KEY=KEY+'-projection',CHANNEL=KEY+'-channel';
export const CATEGORIES=6,ROWS=5,TOTAL=CATEGORIES*ROWS,DAILY_DOUBLE='3-3';
export const clone=value=>JSON.parse(JSON.stringify(value));
export const makeTeam=i=>({id:i,name:`Team ${i+1}`,members:[],score:0});
export function normalizeMembers(value){const entries=Array.isArray(value)?value:typeof value==='string'?value.split(/[\n,]+/):[];return entries.filter(v=>typeof v==='string').map(v=>v.trim().slice(0,60)).filter(Boolean).slice(0,40);}
export const questionId=(c,r)=>`${c}-${r}`;
export const points=r=>(r+1)*100;
export function parseId(id){if(typeof id!=='string'||!/^\d-\d$/.test(id))return null;const [c,r]=id.split('-').map(Number);return c<CATEGORIES&&r<ROWS?[c,r]:null;}
export function getQuestion(bank,id){const p=parseId(id);if(!p)return null;const [c,r]=p,value=points(r),dailyDouble=id===DAILY_DOUBLE;return {...bank.categories[c].questions[r],category:c,row:r,value,scoreValue:dailyDouble?value*2:value,dailyDouble,id};}
export function normalizeBank(input){
  if(!input||!Array.isArray(input.categories)||input.categories.length!==CATEGORIES)throw Error('The review must have exactly six categories.');
  const read=(v,label,max,empty=false)=>{if(typeof v!=='string'||(!empty&&!v.trim())||v.trim().length>max)throw Error(`${label} must be ${empty?'':'nonempty and '}${max} characters or fewer.`);return v.trim();};
  const clean=(q,label)=>{if(!q||!Array.isArray(q.options)||q.options.length===1||q.options.length>5)throw Error(`${label}: use zero or 2–5 answer choices.`);return {prompt:read(q.prompt,`${label} question`,750),options:q.options.map((o,i)=>read(o,`${label} choice ${i+1}`,240)),answer:read(q.answer,`${label} answer`,1000),explanation:read(q.explanation??'',`${label} explanation`,1600,true),source:read(q.source??'',`${label} source`,300,true)};};
  const categories=input.categories.map((c,i)=>{const name=read(c.name,`Category ${i+1} name`,70),chapters=read(c.chapters??'',`Category ${i+1} chapter label`,80,true);if(!Array.isArray(c.questions)||c.questions.length!==ROWS)throw Error(`${name} must have five questions.`);return {name,chapters,questions:c.questions.map((q,r)=>clean(q,`${name} · ${points(r)}`))};});
  const final={...clean(input.final,'Final Jeopardy'),category:read(input.final?.category,'Final category',80),scoring:read(input.final?.scoring??'','Final scoring note',500,true)};
  return {categories,final};
}
export const choiceKey=value=>String(value??'').trim().toLowerCase().replace(/\s+/g,' ').replace(/[.!?]+$/,'');
export function requireMultipleChoice(input){
  const bank=normalizeBank(input);
  const check=(q,label)=>{const choices=q.options.map(choiceKey);if(choices.length!==4||new Set(choices).size!==4)throw Error(`${label}: enter four distinct answer choices.`);if(!choices.includes(choiceKey(q.answer)))throw Error(`${label}: the model answer must match one of the four choices.`);};
  bank.categories.forEach(c=>c.questions.forEach((q,r)=>check(q,`${c.name} · ${points(r)}`)));check(bank.final,'Final Jeopardy');return bank;
}
// Upgrade previously saved default clues in place, retaining scores, progress,
// team names, and any intentionally customized prompts/answers or four choices.
export function upgradeDefaultChoices(savedBank,defaults){
  const oldTone='A brand has a consistent friendly personality but writes more seriously when responding to a customer complaint. What changed: brand voice or tone?';
  const oldFinalScoring='Award the wager only when the team identifies both a conative (behavioral) outcome and volunteer sign-ups; otherwise subtract the wager.';
  const upgrade=(q,d,legacyPrompt)=>{
    const unchanged=choiceKey(q.answer)===choiceKey(d.answer)&&(q.prompt===d.prompt||q.prompt===legacyPrompt);
    const valid=q.options.length===4&&new Set(q.options.map(choiceKey)).size===4&&q.options.some(o=>choiceKey(o)===choiceKey(q.answer));
    return unchanged&&!valid?{...q,prompt:d.prompt,options:[...d.options]}:q;
  };
  const categories=savedBank.categories.map((cat,c)=>({...cat,questions:cat.questions.map((q,r)=>upgrade(q,defaults.categories[c].questions[r],c===2&&r===1?oldTone:undefined))}));
  let final=upgrade(savedBank.final,defaults.final);
  if(final.prompt===defaults.final.prompt&&choiceKey(final.answer)===choiceKey(defaults.final.answer)&&final.scoring===oldFinalScoring)final={...final,scoring:defaults.final.scoring};
  return {...savedBank,categories,final};
}
const blankFinal=()=>({phase:'idle',wagers:[],grades:{}});
export function fresh(bank,teams=[makeTeam(0),makeTeam(1)]){return {version:2,revision:0,bank:normalizeBank(bank),teams:[0,1].map(i=>({id:i,name:teams[i]?.name||`Team ${i+1}`,members:normalizeMembers(teams[i]?.members),score:0})),done:[],active:null,revealed:false,pending:{},answerTeam:0,selections:[null,null],history:[],seconds:45,remaining:45,endAt:null,final:blankFinal()};}
export function validateSaved(s){try{
  if(s?.version!==2||!Number.isFinite(s.revision)||!Array.isArray(s.teams)||s.teams.length!==2||!s.teams.every((t,i)=>t.id===i&&typeof t.name==='string'&&t.name.trim()&&t.name.length<=40&&Number.isSafeInteger(t.score)))return null;
  s.bank=normalizeBank(s.bank);if(!Array.isArray(s.done)||!s.done.every(parseId)||new Set(s.done).size!==s.done.length||s.active!==null&&(!parseId(s.active)||s.done.includes(s.active)))return null;
  if(typeof s.revealed!=='boolean'||![30,45,60,90,120].includes(s.seconds)||!Number.isInteger(s.remaining)||s.remaining<0||s.remaining>s.seconds||s.endAt!==null&&!Number.isFinite(s.endAt))return null;
  const marks=v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.entries(v).every(([k,n])=>['0','1'].includes(k)&&[-1,1].includes(n));
  if(!marks(s.pending)||!s.final||!['idle','wager','question','revealed','complete'].includes(s.final.phase)||!marks(s.final.grades)||!Array.isArray(s.final.wagers)||s.active&&s.final.phase!=='idle')return null;
  const locked=['question','revealed','complete'].includes(s.final.phase);
  if(locked&&!(s.final.wagers.length===2&&s.final.wagers.every(n=>Number.isSafeInteger(n)&&n>=0)))return null;
  if(!locked&&s.final.wagers.length!==0)return null;
  if(s.final.phase==='complete'&&Object.keys(s.final.grades).length!==2)return null;
  s.teams=s.teams.map(t=>({...t,members:normalizeMembers(t.members)}));
  s.answerTeam=[0,1].includes(s.answerTeam)?s.answerTeam:0;s.selections=Array.isArray(s.selections)&&s.selections.length===2?s.selections.map(i=>Number.isInteger(i)&&i>=0&&i<5?i:null):[null,null];
  if(!Array.isArray(s.history))s.history=[];s.history=s.history.filter(h=>Array.isArray(h?.done)&&h.done.every(parseId)&&Array.isArray(h.scores)&&h.scores.length===2&&h.scores.every(Number.isSafeInteger)).slice(-80);
  return s;
}catch{return null;}}
export function timeLeft(s,now=Date.now()){return s.endAt===null?s.remaining:Math.max(0,Math.min(s.seconds,Math.ceil((s.endAt-now)/1000)));}
function clearTimer(s){s.endAt=null;s.remaining=s.seconds;}
function clearChoices(s){s.answerTeam=0;s.selections=[null,null];}
function answerable(s){return s.active&&!s.revealed?getQuestion(s.bank,s.active):s.final.phase==='question'?s.bank.final:null;}
export function selectTeam(s,id){if(!answerable(s)||![0,1].includes(id))return false;s.answerTeam=id;return true;}
export function selectAnswer(s,optionIndex){const q=answerable(s);if(!q||!Number.isInteger(optionIndex)||optionIndex<0||optionIndex>=q.options.length)return false;s.selections[s.answerTeam]=s.selections[s.answerTeam]===optionIndex?null:optionIndex;return true;}
export function isCorrectChoice(q,index){return Number.isInteger(index)&&index>=0&&index<q.options.length&&choiceKey(q.options[index])===choiceKey(q.answer);}
function snapshot(s){s.history.push({done:[...s.done],scores:s.teams.map(t=>t.score)});if(s.history.length>80)s.history.shift();}
export function openQuestion(s,id){if(s.active||s.final.phase!=='idle'||s.done.includes(id)||!parseId(id))return false;s.active=id;s.revealed=false;s.pending={};clearChoices(s);clearTimer(s);return true;}
export function reveal(s){if(!s.active||s.revealed)return false;s.remaining=timeLeft(s);s.endAt=null;s.revealed=true;const q=getQuestion(s.bank,s.active);s.selections.forEach((choice,i)=>{if(isCorrectChoice(q,choice))s.pending[i]=1;});return true;}
export function setPending(s,teamId,mark){if(!s.active||!s.revealed||![0,1].includes(teamId)||![-1,0,1].includes(mark))return false;if(!mark||s.pending[teamId]===mark)delete s.pending[teamId];else s.pending[teamId]=mark;return true;}
function closeQuestion(s){s.active=null;s.revealed=false;s.pending={};clearChoices(s);clearTimer(s);}
export function complete(s){if(!s.active||!s.revealed||s.done.includes(s.active))return false;const value=getQuestion(s.bank,s.active).scoreValue;snapshot(s);s.teams.forEach(t=>{t.score+=(s.pending[t.id]||0)*value;});s.done.push(s.active);closeQuestion(s);return true;}
export function cancel(s){if(!s.active)return false;closeQuestion(s);return true;}
export function adjust(s,id,delta){if(s.active||s.final.phase!=='idle'||!Number.isSafeInteger(delta)||![0,1].includes(id))return false;snapshot(s);s.teams[id].score+=delta;return true;}
export function undo(s){if(s.active||!['idle','complete'].includes(s.final.phase)||!s.history.length)return false;const h=s.history.pop();s.done=h.done;s.teams.forEach((t,i)=>t.score=h.scores[i]);s.final=blankFinal();clearChoices(s);clearTimer(s);return true;}
export function hasProgress(s){return Boolean(s.active||s.done.length||s.teams.some(t=>t.score!==0)||s.final.phase!=='idle');}
export function reset(s,bank=s.bank){const next=fresh(bank,s.teams);next.revision=s.revision;next.seconds=s.seconds;next.remaining=s.seconds;return next;}
export function startFinal(s){if(s.active||s.final.phase!=='idle')return false;s.final={phase:'wager',wagers:[],grades:{}};clearChoices(s);clearTimer(s);return true;}
export const maxWager=(s,i)=>Math.max(0,s.teams[i].score);
export function lockWagers(s,wagers){if(s.final.phase!=='wager'||!Array.isArray(wagers)||wagers.length!==2||!wagers.every((w,i)=>Number.isSafeInteger(w)&&w>=0&&w<=maxWager(s,i)))return false;s.final={phase:'question',wagers:[...wagers],grades:{}};s.seconds=60;clearChoices(s);clearTimer(s);return true;}
export function revealFinal(s){if(s.final.phase!=='question')return false;s.remaining=timeLeft(s);s.endAt=null;s.final.phase='revealed';s.selections.forEach((choice,i)=>{if(choice!==null)s.final.grades[i]=isCorrectChoice(s.bank.final,choice)?1:-1;else if(s.final.wagers[i]===0)s.final.grades[i]=-1;});return true;}
export function gradeFinal(s,id,grade){if(s.final.phase!=='revealed'||![0,1].includes(id)||![-1,1].includes(grade))return false;s.final.grades[id]=grade;return true;}
export function completeFinal(s){if(s.final.phase!=='revealed'||![0,1].every(i=>[-1,1].includes(s.final.grades[i])))return false;snapshot(s);s.teams.forEach(t=>t.score+=s.final.grades[t.id]*s.final.wagers[t.id]);s.final.phase='complete';clearTimer(s);return true;}
export function cancelFinal(s){if(!['wager','question','revealed'].includes(s.final.phase))return false;s.final=blankFinal();clearChoices(s);clearTimer(s);return true;}

// The projection document receives only information that may actually be shown.
// It never receives the bank, private notes, unrevealed responses, pending scores, or wagers.
export function publicSnapshot(s){
  const q=s.active?getQuestion(s.bank,s.active):null;
  const clue=q?{category:q.category,name:s.bank.categories[q.category].name,value:q.value,scoreValue:q.scoreValue,dailyDouble:q.dailyDouble,prompt:q.prompt,options:[...q.options],revealed:s.revealed,...(s.revealed?{answer:q.answer}:{})}:null;
  const f=s.final.phase,final={phase:f,category:s.bank.final.category};
  if(['question','revealed','complete'].includes(f)){final.prompt=s.bank.final.prompt;final.options=[...s.bank.final.options];}
  if(['revealed','complete'].includes(f))final.answer=s.bank.final.answer;
  if(f==='complete')final.results=s.teams.map((t,i)=>({name:t.name,score:t.score,wager:s.final.wagers[i],correct:s.final.grades[i]===1}));
  return {revision:s.revision,categories:s.bank.categories.map(({name,chapters})=>({name,chapters})),done:[...s.done],teams:s.teams.map(({name,members,score})=>({name,members:[...(members||[])],score})),clue,final,seconds:s.seconds,remaining:s.remaining,endAt:s.endAt};
}
