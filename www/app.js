const DB_NAME="daily-wisdom-local", STORE="quotes";
const $=id=>document.getElementById(id);
let db;

// Existing Daily Wisdom IndexedDB schema is deliberately unchanged.
function openDB(){return new Promise((resolve,reject)=>{const req=indexedDB.open(DB_NAME,1);req.onupgradeneeded=()=>{const d=req.result;if(!d.objectStoreNames.contains(STORE)){const s=d.createObjectStore(STORE,{keyPath:"id",autoIncrement:true});s.createIndex("createdAt","createdAt")}};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error)})}
function store(mode="readonly"){return db.transaction(STORE,mode).objectStore(STORE)}
function allQuotes(){return new Promise((resolve,reject)=>{const r=store().getAll();r.onsuccess=()=>resolve(r.result.sort((a,b)=>b.createdAt-a.createdAt));r.onerror=()=>reject(r.error)})}
function saveQuote(item){return new Promise((resolve,reject)=>{const r=store("readwrite").add(item);r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)})}
function deleteQuote(id){return new Promise((resolve,reject)=>{const r=store("readwrite").delete(Number(id));r.onsuccess=resolve;r.onerror=()=>reject(r.error)})}
function formatDate(value){if(!value)return "";const [y,m,d]=value.split("-");return `${d} ${new Date(Number(y),Number(m)-1,Number(d)).toLocaleString("en",{month:"long"})} ${y}`.toUpperCase()}

// App navigation: all destinations are local pages; no server routing is used.
const pageIds=["home","daily-wisdom","scriptures","thoughts","library","backgrounds","settings"];
function showPage(pageId){if(!pageIds.includes(pageId))pageId="home";document.querySelectorAll(".page").forEach(page=>page.classList.toggle("active",page.id===pageId));document.querySelectorAll(".nav-item").forEach(item=>item.classList.toggle("active",item.dataset.page===pageId || (["daily-wisdom","scriptures","thoughts"].includes(pageId)&&item.dataset.page==="home")));if(pageId==="library")renderLibrary();window.scrollTo({top:0,behavior:"smooth"})}
document.querySelectorAll("[data-page]").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.page)));
document.querySelectorAll("[data-open-page]").forEach(button=>button.addEventListener("click",()=>showPage(button.dataset.openPage)));

// Daily Wisdom editor and preview.
function current(){return {quote:$("quote").value.trim(),author:$("author").value.trim()||"Unknown",date:$("postDate").value,footer:$("footer").value.trim()||"A MOMENT OF STILLNESS"}}
function updatePreview(){const v=current();$("pQuote").textContent=v.quote||"Your quote will appear here.";$("pAuthor").textContent=v.author;$("pDate").textContent=formatDate(v.date);$("pFooter").textContent=v.footer.toUpperCase()}
["quote","author","postDate","footer"].forEach(id=>$(id).addEventListener("input",updatePreview));
function fitLines(ctx,text,maxWidth){const words=text.trim().split(/\s+/);const lines=[];let line="";for(const word of words){const test=line?line+" "+word:word;if(ctx.measureText(test).width<=maxWidth||!line){line=test}else{lines.push(line);line=word}}if(line)lines.push(line);return lines}
function makeImage(v){const c=document.createElement("canvas");c.width=1080;c.height=1350;const x=c.getContext("2d");x.fillStyle="#F2EFE4";x.fillRect(0,0,1080,1350);const ink="#403D35",muted="#716B5D",line="#C9C3B5",m=62;
x.fillStyle=muted;x.font="bold 22px Arial";x.textAlign="left";x.fillText("DAILY WISDOM",m,76);x.font="20px Arial";x.textAlign="right";x.fillText(formatDate(v.date),1018,76);x.strokeStyle=line;x.lineWidth=2;x.beginPath();x.moveTo(m,116);x.lineTo(1018,116);x.stroke();
x.fillStyle=ink;x.textAlign="center";x.font="bold 28px Arial";x.fillText("QUOTE OF THE DAY",540,335);
let size=v.quote.length<115?50:v.quote.length<190?44:38;let lines;do{x.font=`bold ${size}px Arial`;lines=fitLines(x,"“"+v.quote+"”",820);if(lines.length*size*1.35>440)size-=2;else break}while(size>25);
x.fillStyle=ink;x.textAlign="center";const lineH=size*1.35;const total=lines.length*lineH;let y=590-total/2+size/2;for(const lineText of lines){x.fillText(lineText,540,y);y+=lineH}
const dividerY=Math.min(1050,Math.max(850,590+total/2+85));x.strokeStyle=line;x.beginPath();x.moveTo(m,dividerY);x.lineTo(1018,dividerY);x.stroke();
x.fillStyle=muted;x.font="bold 34px Georgia";x.fillText(v.author,540,dividerY+100);x.font="19px Arial";x.fillText("DAILY REFLECTION · WISDOM FOR LIFE",540,dividerY+158);x.font="19px Arial";x.fillText(v.footer.toUpperCase(),540,1282);return c}
$("quoteForm").addEventListener("submit",async e=>{e.preventDefault();const v=current();if(!v.quote)return;try{await saveQuote({...v,createdAt:Date.now()});$("message").textContent="Quote saved on this device.";await renderLibrary()}catch(err){$("message").textContent="Could not save this quote. Check available device storage.";console.error(err)}});
$("download").addEventListener("click",()=>{if(!$("quote").value.trim()){$("message").textContent="Enter a quote before downloading.";return}makeImage(current()).toBlob(blob=>{if(!blob){$("message").textContent="Could not create the image.";return}const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="daily-wisdom.png";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)} ,"image/png")});

async function renderLibrary(){if(!db)return;const items=await allQuotes();$("count").textContent=items.length;const list=$("quoteList");list.replaceChildren();if(!items.length){const p=document.createElement("p");p.className="note";p.textContent="No saved quotes yet. Create your first post.";list.append(p);return}for(const item of items){const row=document.createElement("article");row.className="quote-item";const content=document.createElement("div"),p=document.createElement("p"),small=document.createElement("small");p.textContent=item.quote;small.textContent=`${item.author} · ${formatDate(item.date)}`;content.append(p,small);const del=document.createElement("button");del.className="secondary";del.textContent="Delete";del.addEventListener("click",async()=>{if(confirm("Delete this saved quote?")){await deleteQuote(item.id);await renderLibrary()}});row.append(content,del);list.append(row)}}
$("refresh").addEventListener("click",renderLibrary);

// Existing JSON backup is retained for the current Daily Wisdom collection.
$("exportBackup").addEventListener("click",async()=>{const data=await allQuotes();const blob=new Blob([JSON.stringify({app:"Daily Wisdom",version:1,quotes:data},null,2)],{type:"application/json"});const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download="daily-wisdom-backup.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);$("backupMessage").textContent=`Exported ${data.length} quotes.`});
$("importFile").addEventListener("change",async e=>{const file=e.target.files[0];if(!file)return;try{const parsed=JSON.parse(await file.text());if(!Array.isArray(parsed.quotes))throw Error("Invalid backup format");for(const q of parsed.quotes){if(typeof q.quote==="string"&&q.quote.trim())await saveQuote({quote:q.quote,author:q.author||"Unknown",date:q.date||"",footer:q.footer||"A MOMENT OF STILLNESS",createdAt:q.createdAt||Date.now()})}await renderLibrary();$("backupMessage").textContent=`Imported ${parsed.quotes.length} quote records.`}catch(err){$("backupMessage").textContent="Could not import: this file is not a valid Daily Wisdom backup."}e.target.value=""});

(async()=>{db=await openDB();const today=new Date();$("postDate").value=[today.getFullYear(),String(today.getMonth()+1).padStart(2,"0"),String(today.getDate()).padStart(2,"0")].join("-");updatePreview();await renderLibrary()})().catch(err=>{const message=$("message");if(message)message.textContent="Local database could not be opened in this browser.";console.error(err)});
