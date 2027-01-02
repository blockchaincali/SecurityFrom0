// "0", the AI tutor. This file draws the button and the panel, and talks to /api/zero. The conversation stays in this tab.
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),PAGE=document.body.dataset.page,KEY='sf0-zero',calm=matchMedia('(prefers-reduced-motion:reduce)');
const RING='M11 3a8 8 0 0 1 8 8v8a8 8 0 0 1-16 0v-8a8 8 0 0 1 8-8',FACE=`<svg class="z0" viewBox="0 0 22 30" aria-hidden="true"><path class="o0" d="${RING}"/><path class="o1" d="${RING}" pathLength="100"/><g><rect x="8.1" y="12.5" width="1.9" height="5" rx=".85"/><rect x="12" y="12.5" width="1.9" height="5" rx=".85"/></g></svg>`;
const START={index:['Where should I start?','What’s being attacked right now?','Check whether a message is a scam'],lessons:['Explain this lesson another way','Quiz me on this lesson','Where would I use this at work?'],case:['Give me a hint','How do I read this kind of log?','What is an attack timeline?'],detector:['How does the detector decide?','What is a false alarm?','Quiz me on detection'],score:['What should a small business fix first?','What does a website check miss?','How do I set up two-step sign-in?'],contact:['I think I’ve been hacked. What now?','How do I report a scam?'],privacy:['What happens to what I type here?']};
// What to say when a starter needs something from the learner first
const NEEDS={'Check whether a message is a scam':'Paste the message here. Leave out your own name, codes and account numbers.'};
let L=[],busy=false,typing=0,lastAsk=null;
try{L=JSON.parse(sessionStorage.getItem(KEY))||[]}catch(e){}
const keep=()=>{try{sessionStorage.setItem(KEY,JSON.stringify(L.slice(-30)))}catch(e){}};
// The same hiding the server does, so a pasted key never leaves this page.
const HIDE=[/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?(-----END [A-Z ]*PRIVATE KEY-----|$)/g,/\beyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*/g,/\b(?:sk|pk|rk|ghp|gho|ghs|github_pat|glpat|xox[abpr]|sb_secret|re|AKIA|ASIA|AIza)[-_]?[A-Za-z0-9_-]{14,}\b/g,/\b(?:\d[ -]?){13,19}\b/g];
const hide=s=>HIDE.reduce((t,r)=>t.replace(r,'[hidden]'),s).replace(/\b(pass(?:word|code|wd)?|pin|secret|token|api[_ -]?key|otp)(\s*(?:is|=|:)\s*)(\S{4,})/gi,'$1$2[hidden]');
// A small, safe subset of formatting. Everything is escaped first.
const inline=s=>esc(s).replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/`([^`]+)`/g,'<code>$1</code>');
function rich(t){let o='',list='';for(const l of t.split('\n')){const m=l.match(/^\s*(?:([-•*])|(\d+)[.)])\s+(.*)/),k=m?(m[1]?'ul':'ol'):'';if(k!==list){if(list)o+=`</${list}>`;if(k)o+=`<${k}>`;list=k}if(m)o+=`<li>${inline(m[3])}</li>`;else if(l.trim())o+=`<p>${inline(l)}</p>`}return o+(list?`</${list}>`:'')}
const quiz=(m,i)=>{const z=m.quiz,c=m.pick;return`<div class="zq"><p><b>${esc(z.question)}</b></p><div class="q">${z.options.map((o,n)=>`<button data-zi="${i}" data-zo="${n}" class="${c===n?(n===z.right?'yes':'no'):''}">${esc(o)}</button>`).join('')}</div>${c!=null?`<p class="say"><span class="${c===z.right?'good':'bad'}">${c===z.right?'Correct.':'Not quite.'}</span> ${esc(z.why[c])}</p>`:''}</div>`};
function item(m,i){
 if(m.who==='you')return`<div class="zyou">${m.text.length>420?`<details><summary>${esc(m.text.slice(0,120))}…</summary><p>${esc(m.text)}</p></details>`:`<p>${esc(m.text)}</p>`}</div>`;
 if(m.bad)return`<div class="zsay" role="alert"><p>${esc(m.text)}</p>${i===L.length-1&&lastAsk?'<button class="link" data-zretry>Ask again</button>':''}</div>`;
 return`<div class="zsay" data-n="${i}">${m.used?`<p class="zused">${esc(m.used)}</p>`:''}<div class="ztext">${rich(m.text)}</div><div class="zmore">${m.quiz?quiz(m,i):''}${m.links?.length?`<ul class="zlinks">${m.links.map(l=>`<li><a href="${esc(l.to)}"${l.to[0]==='/'?'':' target="_blank" rel="noopener"'}>${esc(l.label)}</a></li>`).join('')}</ul>`:''}</div></div>`}
function draw(){
 const s=L.length?'':`<div class="zhi"><h2>Ask me anything about security.</h2><p>I can explain an idea, quiz you, look at a suspicious message, check a website or tell you what attackers are using now.</p></div>`,last=L.at(-1),next=busy||last?.who==='you'?[]:last?(last.next||[]):START[PAGE]||START.index;
 $('zlog').innerHTML=s+L.map(item).join('')+(busy?`<div class="zsay zwait"><p>${esc(busy)}</p></div>`:'');$('znext').innerHTML=next.map(x=>`<button type="button" data-zask="${esc(x)}">${esc(x)}</button>`).join('');$('zclear').hidden=!L.length;
 $('z').classList.toggle('think',!!busy);$('zsend').disabled=!!busy;$('zlv').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',(b.dataset.zl==='1')===tech()))}
const down=()=>{const g=$('zlog'),e=g.lastElementChild;if(e)g.scrollTop=Math.max(0,e.offsetTop-g.offsetTop-(L.at(-1)?.who==='0'&&!busy?70:0))};
// Types the newest answer out. Screen readers get it once, in full.
function play(){const i=L.length-1,m=L[i],d=$('zlog').querySelector(`[data-n="${i}"]`);if(!d||calm.matches)return;const t=d.querySelector('.ztext'),w=m.text.split(/(?<=\s)/);let n=0;d.classList.add('typing');clearInterval(typing);typing=setInterval(()=>{n+=2;t.innerHTML=rich(w.slice(0,n).join(''));if(n>=w.length){clearInterval(typing);d.classList.remove('typing')}},34)}
const tech=()=>!!window.SF0?.tech?.(),note=()=>window.SF0?.note?.()||'';
async function ask(q,extra=''){
 q=hide(q.trim()).slice(0,2000);if(!q||busy)return;open();clearInterval(typing);
 if(NEEDS[q]&&!extra){L.push({who:'you',text:q},{who:'0',text:NEEDS[q]});keep();draw();down();$('zin').focus();return}
 const past=L.filter(m=>!m.bad).slice(-6).map(m=>({who:m.who,text:m.text.slice(0,700)+(m.quiz?` Quiz: ${m.quiz.question} Right answer: ${m.quiz.options[m.quiz.right]}${m.pick!=null?`. They chose: ${m.quiz.options[m.pick]}`:''}`:'')}));
 lastAsk=[q,extra];L.push({who:'you',text:q});busy=/\b(check|scan)\b.*\.[a-z]{2,}/i.test(q)?'Visiting the site and reading what it shows strangers.':'Thinking';draw();down();
 let m;try{const r=await fetch('/api/zero',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({question:q,past,page:PAGE,tech:tech(),note:[note(),extra].filter(Boolean).join('\n')})}),d=await r.json().catch(()=>({}));m=r.ok?{who:'0',text:d.reply,links:d.links,next:d.next,quiz:d.quiz,used:d.used}:{who:'0',bad:1,text:d.error||'I can’t think straight right now. Try again in a minute.'}}catch(e){m={who:'0',bad:1,text:'I can’t reach the site. Check your connection and ask again.'}}
 busy=false;L.push(m);keep();draw();if(!m.bad){$('zlive').textContent=m.text;play()}down()}
function open(){if(!$('z').hidden)return;$('z').hidden=false;$('zbtn').hidden=true;document.body.classList.add('zopen');draw();down();if(matchMedia('(pointer:fine)').matches)$('zin').focus()}
function close(){$('z').hidden=true;$('zbtn').hidden=false;document.body.classList.remove('zopen');$('zbtn').focus({preventScroll:true})}
function build(){
 document.body.insertAdjacentHTML('beforeend',`<button id="zbtn" aria-haspopup="dialog">${FACE}<span>Ask 0</span></button><section id="z" role="dialog" aria-label="0, the AI tutor" hidden><header>${FACE}<div><b>0</b><span>AI tutor. It can be wrong.</span></div><button id="zclear" class="link" type="button">Clear</button><button id="zx" type="button" aria-label="Close">✕</button></header><div id="zlv" role="group" aria-label="How 0 explains things"><button type="button" data-zl="0">Plain English</button><button type="button" data-zl="1">Technical</button></div><div id="zlog" tabindex="0" aria-label="Conversation"></div><p id="zlive" class="vh" aria-live="polite"></p><div id="znext"></div><form id="zf"><textarea id="zin" rows="1" maxlength="2000" aria-label="Your question" placeholder="Ask a question"></textarea><button class="go hot" id="zsend">Ask</button></form><p class="znote">Sent to an AI service, not saved by us. Never paste passwords or codes. <a href="/privacy#zero-ai">Privacy</a></p></section>`);
 $('zbtn').onclick=open;$('zx').onclick=close;$('zclear').onclick=()=>{L=[];lastAsk=null;clearInterval(typing);keep();draw();$('zin').focus()};
 const grow=()=>{const i=$('zin');i.style.height='auto';i.style.height=Math.min(170,i.scrollHeight+2)+'px'};
 $('zin').oninput=grow;$('zin').onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();$('zf').requestSubmit()}};
 $('zf').onsubmit=e=>{e.preventDefault();const v=$('zin').value;if(!v.trim()||busy)return;$('zin').value='';grow();ask(v)};
 $('z').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;if(d.zask)ask(d.zask);else if(d.zl){window.SF0?.setTech?.(d.zl==='1');draw()}else if('zretry'in d){L.splice(-2);ask(...lastAsk)}else if(d.zo){L[+d.zi].pick=+d.zo;keep();const y=$('zlog').scrollTop;draw();$('zlog').scrollTop=y;$('zlog').querySelector(`[data-zi="${d.zi}"][data-zo="${d.zo}"]`)?.focus({preventScroll:true})}});
 addEventListener('keydown',e=>{if(e.key==='Escape'&&!$('z').hidden)close()});
 // Any button on the site can hand 0 a question.
 document.addEventListener('click',e=>{const b=e.target.closest('[data-ask0]');if(b)ask(b.dataset.ask0,b.dataset.note0||'')});
 if($('z0f'))$('z0f').onsubmit=e=>{e.preventDefault();const v=$('z0i').value;$('z0i').value='';v.trim()?ask(v):open()};
 // Select something on a page to ask about it
 let pop;const gone=()=>{pop?.remove();pop=null};
 if(matchMedia('(pointer:fine)').matches)document.addEventListener('mouseup',e=>setTimeout(()=>{if(e.target.closest?.('#zpop'))return;gone();const s=getSelection(),t=s.toString().trim();if(t.length<4||t.length>400||!$('main').contains(s.anchorNode)||e.target.closest?.('input,textarea'))return;const r=s.getRangeAt(0).getBoundingClientRect();pop=document.createElement('button');pop.id='zpop';pop.textContent='Ask 0 about this';pop.style.left=Math.max(8,Math.min(innerWidth-170,r.left))+'px';pop.style.top=Math.max(80,r.top-52)+'px';pop.onclick=()=>{gone();s.removeAllRanges();ask(`What does this mean? “${t}”`)};document.body.append(pop)},0));
 addEventListener('scroll',gone,{passive:true});
 document.body.classList.add('zready')}
// Nothing about 0 shows until it's switched on.
fetch('/api/zero').then(r=>r.json()).then(d=>d.ready&&build()).catch(()=>{});
}
