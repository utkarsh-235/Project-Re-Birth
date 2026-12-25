const KEY="rebirth_v1";
const defaults=[
 ["CAT preparation (focused study)","intelligence",40],
 ["Read / VARC practice for 20 minutes","intelligence",15],
 ["Mental maths or reasoning for 10 minutes","intelligence",10],
 ["Workout or planned active recovery","physique",20],
 ["Skincare: cleanse, moisturise, sunscreen","appearance",10],
 ["Practise speaking / communication for 10 minutes","charisma",15],
 ["Complete tomorrow's plan; avoid time-wasting scrolling","discipline",15],
 ["Sleep on time (aim for 7–9 hours)","discipline",15]
];
let data=load();
function load(){try{return JSON.parse(localStorage.getItem(KEY))||{quests:defaults.map((q,i)=>({id:i+1,text:q[0],cat:q[1],xp:q[2]})),logs:{},total:0}}catch(e){return {quests:defaults.map((q,i)=>({id:i+1,text:q[0],cat:q[1],xp:q[2]})),logs:{},total:0}}}
function save(){localStorage.setItem(KEY,JSON.stringify(data))}
function dateKey(d=new Date()){return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function todayLog(){return data.logs[dateKey()]||(data.logs[dateKey()]={})}
function level(){return Math.floor(data.total/100)+1}
function render(){
 const log=todayLog(),done=data.quests.filter(q=>log[q.id]).length;
 document.getElementById("today").textContent=new Date().toLocaleDateString(undefined,{weekday:"long",day:"numeric",month:"long"});
 document.getElementById("level").textContent=level();
 document.getElementById("rank").textContent=["Rookie","Initiate","Consistent","Focused","Elite","Legend"][Math.min(5,Math.floor((level()-1)/5))];
 document.getElementById("xp").textContent=(data.total%100)+" / 100";
 document.getElementById("xpbar").style.width=(data.total%100)+"%";
 document.getElementById("totalxp").textContent=data.total+" total XP earned";
 document.getElementById("score").textContent=done+"/"+data.quests.length;
 document.getElementById("done").textContent=done;
 const attrs={intelligence:1,physique:1,appearance:1,charisma:1,discipline:1};
 Object.values(data.logs).forEach(l=>Object.entries(l).forEach(([id,v])=>{if(v){let q=data.quests.find(x=>x.id==id);if(q)attrs[q.cat]=(attrs[q.cat]||1)+1}}));
 Object.entries(attrs).forEach(([k,v])=>document.getElementById(k).textContent=v);
 const list=document.getElementById("quests");list.innerHTML="";
 data.quests.forEach(q=>{let label=document.createElement("label");label.className="quest";let cb=document.createElement("input");cb.type="checkbox";cb.checked=!!log[q.id];cb.onchange=()=>{let l=todayLog();if(cb.checked){l[q.id]=true;data.total+=q.xp}else{delete l[q.id];data.total=Math.max(0,data.total-q.xp)}save();render()};let wrap=document.createElement("div");wrap.className="qtext"+(log[q.id]?" done":"");wrap.textContent=q.text;let meta=document.createElement("div");meta.className="qmeta";meta.textContent=q.cat.toUpperCase()+" · "+q.xp+" XP";wrap.append(meta);let del=document.createElement("button");del.className="delete";del.textContent="×";del.title="Remove mission";del.onclick=()=>{if(confirm("Remove this mission?")){data.quests=data.quests.filter(x=>x.id!==q.id);save();render()}};label.append(cb,wrap,del);list.append(label)});
 let streak=0;for(let i=0;i<365;i++){let d=new Date();d.setDate(d.getDate()-i);let l=data.logs[dateKey(d)];if(l&&Object.values(l).some(Boolean))streak++;else if(i>0)break}
 document.getElementById("streak").textContent=streak+" days";
 let active=Object.values(data.logs).filter(l=>Object.values(l).some(Boolean)).length;document.getElementById("days").textContent=active;
 const week=document.getElementById("week");week.innerHTML="";for(let i=6;i>=0;i--){let d=new Date();d.setDate(d.getDate()-i);let l=data.logs[dateKey(d)]||{};let n=Object.values(l).filter(Boolean).length;let el=document.createElement("div");el.className="day";el.textContent=d.toLocaleDateString(undefined,{weekday:"short"});let b=document.createElement("b");b.textContent=n;el.append(b);week.append(el)}
}
document.getElementById("add").onclick=()=>{let t=document.getElementById("newquest").value.trim();if(!t)return;data.quests.push({id:Date.now(),text:t,cat:document.getElementById("category").value,xp:10});document.getElementById("newquest").value="";save();render()};
document.getElementById("reset").onclick=()=>{if(confirm("Restore the suggested missions? Your past progress remains.")){data.quests=defaults.map((q,i)=>({id:Date.now()+i,text:q[0],cat:q[1],xp:q[2]}));save();render()}};
document.getElementById("export").onclick=()=>{let a=document.createElement("a"),u=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:"application/json"}));a.href=u;a.download="project-rebirth-backup.json";a.click();URL.revokeObjectURL(u)};
document.getElementById("import").onchange=e=>{let f=e.target.files[0];if(!f)return;let r=new FileReader();r.onload=()=>{try{let x=JSON.parse(r.result);if(!x.quests||!x.logs)throw Error();data=x;save();render();alert("Backup imported.")}catch(err){alert("That backup file is not valid.")}};r.readAsText(f)};
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js"));
render();
