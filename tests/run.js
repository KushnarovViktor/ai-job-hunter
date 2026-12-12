// Offline regression tests for the Code nodes. Run: node tests/run.js
const fs=require('fs');
const JH=require('../workflows/job-hunter.json');
const BT=require('../workflows/telegram-buttons.json');
const code=(wf,name)=>wf.nodes.find(n=>n.name===name).parameters.jsCode;
let pass=0,fail=0;const results=[];
function t(name,fn){try{const r=fn();if(r===true){pass++;results.push('PASS '+name)}else{fail++;results.push('FAIL '+name+' -> '+JSON.stringify(r).slice(0,300))}}catch(e){fail++;results.push('ERR  '+name+' -> '+e.message)}}
const nowISO=new Date().toISOString(), nowUTC=new Date().toUTCString();
const old=new Date(Date.now()-6*864e5).toUTCString();

// ---------- Новые вакансии ----------
function collect(nodes,store={}){
  const $=n=>{if(!nodes[n])throw new Error('no '+n);return{all:()=>nodes[n]}};
  return new Function('$','$getWorkflowStaticData','$input','$env',code(JH,'Новые вакансии'))($,()=>store,{all:()=>[]},{}).map(x=>x.json);
}
const rss=items=>({json:{data:'<rss><channel>'+items.map(i=>`<item><title><![CDATA[${i.t}]]></title><link>${i.l}</link><pubDate>${i.d||nowUTC}</pubDate><description><![CDATA[${i.desc||''}]]></description></item>`).join('')+'</channel></rss>'}});

t('DOU: remote QA passes, company from title',()=>{const r=collect({'RSS DOU':[rss([{t:'Middle Manual QA, віддалено в Evoplay',l:'https://jobs.dou.ua/companies/evoplay/vacancies/111/'}])]});return r.length===1&&r[0].company==='Evoplay'&&r[0].work_format==='Remote'||r});
t('DOU: office title filtered',()=>collect({'RSS DOU':[rss([{t:'Manual QA в Foo, Київ',l:'https://jobs.dou.ua/companies/foo/vacancies/112/'}])]}).length===0);
t('Excluded titles: junior/AQA/trainee/automation',()=>collect({'RSS Djinni':[{json:{title:'Junior QA',link:'https://djinni.co/jobs/1-a/',isoDate:nowISO}},{json:{title:'AQA Engineer',link:'https://djinni.co/jobs/2-a/',isoDate:nowISO}},{json:{title:'QA Automation Engineer',link:'https://djinni.co/jobs/3-a/',isoDate:nowISO}},{json:{title:'Trainee QA',link:'https://djinni.co/jobs/4-a/',isoDate:nowISO}}]}).length===0);
t('Old vacancy (>4 days) filtered',()=>collect({'RSS Djinni':[{json:{title:'Manual QA',link:'https://djinni.co/jobs/5-a/',pubDate:old}}]}).length===0);
t('Salary below floor filtered, above passes',()=>{const r=collect({'RSS Djinni':[{json:{title:'Manual QA',link:'https://djinni.co/jobs/6-a/',isoDate:nowISO,description:'Remote $1000-1500'}},{json:{title:'Manual QA Engineer',link:'https://djinni.co/jobs/7-a/',isoDate:nowISO,description:'Remote $2500'}}]});return r.length===1&&r[0].salary.includes('2500')||r});
t('Dedupe: same job_id not resent across runs',()=>{const st={};const n={'RSS Djinni':[{json:{title:'Manual QA',link:'https://djinni.co/jobs/8-a/',isoDate:nowISO}}]};const a=collect(n,st).length,b=collect(n,st).length;return a===1&&b===0||[a,b]});
t('Dedupe: same title+company from two sources -> one',()=>{const r=collect({'RSS Djinni':[{json:{title:'Manual QA Engineer',company:'Foo',link:'https://djinni.co/jobs/9-a/',isoDate:nowISO}}],'Jooble':[{json:{jobs:[{title:'Manual QA Engineer',company:'Foo',link:'https://jooble.org/x/99',updated:nowISO,location:'Remote'}]}}]});return r.length===1||r});
t('PM feed: only PM roles, track=pm',()=>{const r=collect({'RSS Djinni PM':[{json:{title:'Technical Project Manager',link:'https://djinni.co/jobs/10-a/',isoDate:nowISO}},{json:{title:'Product Manager',link:'https://djinni.co/jobs/11-a/',isoDate:nowISO}},{json:{title:'Sales Manager',link:'https://djinni.co/jobs/12-a/',isoDate:nowISO}}]});return r.length===1&&r[0].track==='pm'||r});
t('MAX_PER_RUN = 10',()=>{const items=[];for(let i=0;i<15;i++)items.push({json:{title:'Manual QA '+i,company:'C'+i,link:'https://djinni.co/jobs/'+(100+i)+'-a/',isoDate:nowISO}});return collect({'RSS Djinni':items}).length===10});
t('Retry queue first, max 1 per 8 min',()=>{const st={retry:{'Djinni:1':{first:Date.now()-60e3,last:Date.now()-9*60e3,v:{job_id:'Djinni:1',title:'X'}}}};const r=collect({},st);const r2=collect({},st);return r.length===1&&r[0].model==='gemini-flash-latest'&&r2.length===0||[r,r2]});
const liMail=`Вітаємо, Viktor!\nTest Engineer IRC1\nGlobalLogic\nUkraine (Remote)\n\nПереглянути вакансію: https://www.linkedin.com/comm/jobs/view/4499380458/?x=1\n\n---------------------------------------------------------\n\nMiddle QA engineer\nFoo\nKyiv\n\nПереглянути вакансію: https://www.linkedin.com/comm/jobs/view/4499375600/?x=1\n\n---------------------------------------------------------\n\nПереглянути всі вакансії: https://www.linkedin.com/comm/jobs/search-results/`;
t('LinkedIn email parsed (2 jobs)',()=>{const r=collect({'Письма LinkedIn':[{json:{textPlain:liMail,date:nowISO}}]});return r.length===2&&r[0].url.includes('/jobs/view/')||r});
t('LinkedIn email: English format also parsed',()=>{const m=`Your job alert for QA Engineer\nManual QA Engineer\nN-iX\nUkraine (Remote)\nView job: https://www.linkedin.com/comm/jobs/view/4511111111/?trk=x\n\n---------------------------------------------------------\n\nSee all jobs on LinkedIn: https://www.linkedin.com/comm/jobs/search/`;const r=collect({'Письма LinkedIn':[{json:{textPlain:m,date:nowISO}}]});return r.length===1&&r[0].company==='N-iX'||r});
const guest=(id,title,co,loc)=>`<li><div class="base-card" data-entity-urn="urn:li:jobPosting:${id}"><h3 class="base-search-card__title">${title}</h3><h4 class="base-search-card__subtitle"><a>${co}</a></h4><span class="job-search-card__location">${loc}</span><time datetime="${nowISO.slice(0,10)}"></time></div></li>`;
t('LinkedIn guest: junk dropped by title',()=>{const r=collect({'LinkedIn поиск':[{json:{data:guest(1111111,'Manual QA Engineer','A','Ukraine')+guest(2222222,'Full Stack Developer','B','Lviv')+guest(3333333,'System Engineer','STARK','Kyiv')}}],'Запросы LinkedIn':[{json:{}}]});return r.length===1||r});
t('LinkedIn email and guest same job -> one card',()=>{const st={};const r=collect({'Письма LinkedIn':[{json:{textPlain:liMail,date:nowISO}}],'LinkedIn поиск':[{json:{data:guest(4499380458,'Test Engineer IRC1','GlobalLogic','Ukraine')}}],'Запросы LinkedIn':[{json:{}}]},st);return r.filter(x=>x.url.includes('4499380458')).length===1||r});
const tgHtml=(ch,id,text)=>`<div data-post="${ch}/${id}"><div class="tgme_widget_message_text js-message_text">${text}</div><time datetime="${nowISO}"></time></div>`;
t('Telegram Remote QA channel parsed',()=>{const r=collect({'Telegram Remote QA Jobs':[{json:{data:tgHtml('remote_qa_jobs',501,'Manual QA Engineer<br>Company: Foo<br>Remote, $2500')}}]});return r.length===1&&r[0].work_format==='Remote'||r});
t('InGameJob without Company skipped',()=>collect({'Telegram InGameJob':[{json:{data:tgHtml('ingamejob_qa',77,'Manual QA<br>Remote')}}]}).length===0);
t('ATS greenhouse: QA in Ukraine passes, non-QA dropped',()=>{const st={};const r=collect({'ATS запрос':[{json:{data:JSON.stringify({jobs:[{id:1,title:'QA Engineer',absolute_url:'https://job-boards.greenhouse.io/x/1',first_published:nowISO,location:{name:'Kyiv, Ukraine (Remote)'}},{id:2,title:'Backend Dev',absolute_url:'https://job-boards.greenhouse.io/x/2',first_published:nowISO,location:{name:'Remote'}}]})}}],'Компании ATS':[{json:{ats:'greenhouse',company:'Grammarly'}}]},st);return r.length===1&&r[0].source==='ATS Grammarly'||r});
t('Silence tracking: lastFetch per source',()=>{const st={};collect({'RSS DOU':[rss([{t:'Manual QA, віддалено в X',l:'https://jobs.dou.ua/companies/x/vacancies/113/'}])],'Письма LinkedIn':[{json:{textPlain:liMail,date:nowISO}}]},st);return !!(st.lastFetch&&st.lastFetch['DOU']&&st.lastFetch['Письма LinkedIn']&&!st.lastFetch['Djinni'])||st.lastFetch});
t('Empty run (only retries) returns []',()=>collect({},{}).length===0);

// ---------- Подготовить запрос AI ----------
function prep(v,page,env){const $=n=>({item:{json:v}});return new Function('$','$json','$env',code(JH,'Подготовить запрос AI'))($,{data:page},env||{}).json}
t('Prep AI: keys from $env, prompt contains title & profile',()=>{const r=prep({title:'Manual QA',source:'DOU',url:'u',snippet:'s',track:'qa'},'<html>Job text</html>',{GEMINI_API_KEY:'G',GROQ_API_KEY:'Q'});const p=r.body.contents[0].parts[0].text;return r.apiKey==='G'&&r.groqKey==='Q'&&p.includes('Manual QA')&&p.includes('ukraine_allowed')||r});
t('Prep AI: PM track block only for pm',()=>{const a=prep({title:'TPM',track:'pm'},'').body.contents[0].parts[0].text,b=prep({title:'QA',track:'qa'},'').body.contents[0].parts[0].text;return a.includes('PROJECT MANAGEMENT')&&!b.includes('PROJECT MANAGEMENT')});
t('Prep AI: JSON-LD JobPosting used',()=>{const p=prep({title:'QA'},'<script type="application/ld+json">{"@type":"JobPosting","hiringOrganization":{"name":"Acme"},"jobLocationType":"TELECOMMUTE","description":"<p>Remote QA</p>"}</script>').body.contents[0].parts[0].text;return p.includes('Company: Acme')&&p.includes('TELECOMMUTE')});
t('Prep AI: no hardcoded secrets in node',()=>!/AQ\.Ab8|AIza|gsk_/.test(code(JH,'Подготовить запрос AI')));

// ---------- Groq normalize ----------
t('Groq answer -> Gemini format',()=>{const r=new Function('$input',code(JH,'Ответ Groq как Gemini'))({all:()=>[{json:{choices:[{message:{content:'{"score":70}'}}]}},{json:{error:'x'}}]});return r[0].json.fromGroq&&r[0].json.candidates[0].content.parts[0].text==='{"score":70}'&&r[1].json.error&&r[1].pairedItem.item===1});

// ---------- Собрать карточку ----------
function card(ai,v,store={},raw){const items=[{json:raw||(ai?{candidates:[{content:{parts:[{text:JSON.stringify(ai)}]}}]}:{error:'503'})}];return new Function('$input','$','$getWorkflowStaticData',code(JH,'Собрать карточку'))({all:()=>items},()=>({itemMatching:()=>({json:v})}),()=>store).map(x=>x.json)}
const V=(o={})=>({job_id:'DOU:1',title:'Manual QA',company:'Foo',url:'https://jobs.dou.ua/x/1/',source:'DOU',track:'qa',...o});
t('Card: remote 80 -> sent with source tag',()=>{const r=card({score:80,verdict:'apply',work_format:'remote',description_ru:'Тест',matches:['a'],gaps:['b'],summary_ru:'Да'},V());return r.length===1&&r[0].message.includes('🔎 DOU')&&r[0].message.includes('🌍 Remote')||r});
t('Card: office never (even dream)',()=>card({score:90,work_format:'office'},V({company:'NovaPay'})).length===0);
t('Card: hybrid never',()=>card({score:90,work_format:'hybrid'},V()).length===0);
t('Card: unknown format + city text -> office -> dropped',()=>card({score:90,work_format:'unknown',description_ru:'Работа в офисе в Киеве'},V()).length===0);
t('Card: unknown format + remote text -> sent',()=>card({score:90,work_format:'unknown',description_ru:'Удалённая работа, Киев компания'},V()).length===1);
t('Card: score 40 non-dream dropped, dream sent with star',()=>{const a=card({score:40,work_format:'remote'},V()).length,b=card({score:40,work_format:'remote'},V({company:'Grammarly'}));return a===0&&b.length===1&&b[0].message.startsWith('⭐')||[a,b]});
t('Card: ukraine_allowed=no dropped',()=>card({score:90,work_format:'remote',ukraine_allowed:'no'},V()).length===0);
t('Card: AI failed -> to retry, no card',()=>{const st={};const r=card(null,V(),st);return (r.length===0&&!!(st.retry&&st.retry['DOU:1']))||[r,st]});
t('Card: AI failed >24h -> card without score',()=>{const st={retry:{'DOU:1':{first:Date.now()-25*3600e3,last:0}}};const r=card(null,V(),st);return r.length===1&&r[0].message.includes('без оценки AI')||r});
t('Card: Groq mark',()=>{const r=card(null,V(),{},{candidates:[{content:{parts:[{text:JSON.stringify({score:80,work_format:'remote'})}]}}],fromGroq:true});return r[0].message.includes('запасной AI')});
t('Card: DOU title trims " в Company"',()=>{const r=card({score:80,work_format:'remote'},V({title:'Manual QA віддалено в Foo'}));return r[0].message.includes('<b>Manual QA віддалено</b>')||r[0].message});
t('Card: HTML escaped',()=>{const r=card({score:80,work_format:'remote',summary_ru:'<script>'},V({title:'QA <b>&'}));return !r[0].message.includes('<script>')&&r[0].message.includes('QA &lt;b&gt;&amp;')});
t('Card: same title+company not resent',()=>{const st={};const a=card({score:80,work_format:'remote'},V(),st).length,b=card({score:80,work_format:'remote'},V({job_id:'Djinni:9'}),st).length;return a===1&&b===0||[a,b]});
t('Card: no secrets leak into output',()=>{const r=card({score:80,work_format:'remote'},V({apiKey:'G',groqKey:'Q',body:{x:1}}));return r[0].apiKey===undefined&&r[0].groqKey===undefined&&r[0].body===undefined});

// ---------- Проверка тишины ----------
const sil=st=>new Function('$getWorkflowStaticData',code(JH,'Проверка тишины'))(()=>st);
t('Silence: first run initializes, no alert',()=>{const st={};return sil(st).length===0&&Object.keys(st.lastFetch).length===8});
t('Silence: alert once per day, includes hint',()=>{const st={lastFetch:{'DOU':Date.now(),'Djinni':Date.now(),'InGameJob':Date.now(),'Remote QA Jobs':Date.now(),'Jooble':Date.now(),'Письма LinkedIn':Date.now()-49*3600e3,'LinkedIn поиск':Date.now(),'Сайты компаний':Date.now()}};const a=sil(st),b=sil(st);return a.length===1&&a[0].json.message.includes('Письма LinkedIn')&&a[0].json.message.includes('Проверь')&&b.length===0||[a,b]});
t('Silence: recovered source clears flag',()=>{const st={lastFetch:{'DOU':Date.now()-30*3600e3},silenceNotified:{}};sil(st);st.lastFetch['DOU']=Date.now();sil(st);return !st.silenceNotified['DOU']});

// ---------- Buttons: parser end-to-end on a real card ----------
function htmlToEnt(html){let text='',ents=[],stack=[];const re=/<(\/?)(b|a)([^>]*)>|([^<]+)/g;let m;const un=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
 while((m=re.exec(html))){if(m[4]!==undefined){text+=un(m[4]);continue}if(!m[1]){stack.push({tag:m[2],off:text.length,url:(m[3].match(/href="([^"]+)"/)||[])[1]})}else{const s=stack.pop();ents.push(s.tag==='b'?{type:'bold',offset:s.off,length:text.length-s.off}:{type:'text_link',offset:s.off,length:text.length-s.off,url:un(s.url||'')})}}return{text,ents}}
function press(cardMsg,cb){const {text,ents}=htmlToEnt(cardMsg);const upd={result:[{update_id:10,callback_query:{id:'q',data:cb,message:{chat:{id:123456789},message_id:55,text,entities:ents}}}]};
 const $=n=>({first:()=>({json:{token:'T',geminiKey:'G',groqKey:'Q'}}),all:()=>[{json:{token:'T'}}],item:{json:{token:'T'}}});
 return new Function('$input','$','$env',code(BT,'Разобрать нажатия'))({first:()=>({json:upd}),all:()=>[{json:upd}]},$,{}).map(x=>x.json)}
const realCard=card({score:82,verdict:'apply',work_format:'remote',salary:'$2500',salary_vs_target:'within',description_ru:'Тестирование слотов',matches:['iGaming'],gaps:['английский'],summary_ru:'Стоит'},V({title:'Manual QA',company:'Evoplay',url:'https://djinni.co/jobs/123-manual-qa/',source:'Djinni',job_id:'Djinni:123'}))[0].message;
t('Buttons ✅: row fields correct (company, source, url)',()=>{const r=press(realCard,'a|Djinni:123');const j=r.find(x=>x.row||x.action==='applied')||r[0];const s=JSON.stringify(j);return s.includes('Evoplay')&&s.includes('Djinni')&&s.includes('https://djinni.co/jobs/123-manual-qa/')&&!/Evoplay · /.test(s)||r});
t('Buttons ✅: updated card keeps link',()=>{const r=press(realCard,'a|Djinni:123');const s=JSON.stringify(r);return s.includes('href=\\"https://djinni.co/jobs/123-manual-qa/\\"')||s.slice(0,600)});
t('Buttons ✍️: letter request carries url and title',()=>{const r=press(realCard,'l|Djinni:123');const s=JSON.stringify(r);return s.includes('letter')&&s.includes('Manual QA')||s.slice(0,500)});
t('Buttons settings: keys from $env, candidate present',()=>{const r=new Function('$env',code(BT,'Настройки'))({GEMINI_API_KEY:'G',TELEGRAM_BOT_TOKEN:'T',GROQ_API_KEY:'Q'});return r[0].json.token==='T'&&r[0].json.geminiKey==='G'&&!!r[0].json.candidate.base.qa});
console.log(results.join('\n'));console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
