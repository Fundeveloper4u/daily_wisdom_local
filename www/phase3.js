/* Phase 3 — original thoughts and a shared, local background library. */
(() => {
  const $3 = id => document.getElementById(id);
  const PRESETS = [
    {id:"paper-cream",name:"Warm cream",bg:"#F4EBDD",ink:"#403A32",muted:"#786F62",rule:"#CFC2AE"},
    {id:"paper-linen",name:"Linen",bg:"#F5F0E6",ink:"#45423B",muted:"#777064",rule:"#BDB5A6"},
    {id:"sage-green",name:"Sage",bg:"#DCE4D6",ink:"#344238",muted:"#647466",rule:"#8D9B8C"},
    {id:"midnight-blue",name:"Midnight",bg:"#26313A",ink:"#F0E9DA",muted:"#C4BDAF",rule:"#77818A"},
    {id:"earth-ochre",name:"Earth / ochre",bg:"#D8C29A",ink:"#493B2A",muted:"#746044",rule:"#A58B60"},
    {id:"sandstone",name:"Sandstone",bg:"#D8C2A7",ink:"#493B31",muted:"#786353",rule:"#A58D76"},
    {id:"muted-lavender",name:"Muted lavender",bg:"#E6E0EB",ink:"#453D4E",muted:"#766D80",rule:"#B8AEC2"},
    {id:"dusty-blue",name:"Dusty blue",bg:"#DCE5E9",ink:"#35434A",muted:"#66777F",rule:"#AABBC2"},
    {id:"charcoal",name:"Charcoal",bg:"#292B2D",ink:"#F1EEE8",muted:"#C4C0B8",rule:"#777777"}
  ];
  let editingThoughtId = null;
  let customBackgrounds = [];

  function backgroundById(id) {
    return PRESETS.find(x=>x.id===id) || customBackgrounds.find(x=>x.id===id) || PRESETS[0];
  }
  function paintPreview(element, bg) {
    element.style.backgroundColor = bg.bg || "#F4EBDD";
    element.style.color = bg.ink || "#403A32";
    element.style.backgroundImage = bg.dataUrl ? `linear-gradient(#00000018,#00000018),url("${bg.dataUrl}")` : "none";
    element.style.backgroundSize = bg.dataUrl ? "cover" : "auto";
    element.style.backgroundPosition = "center";
  }
  async function paintCanvas(ctx, bg) {
    const c=ctx.canvas;
    ctx.fillStyle=bg.bg||"#F4EBDD";ctx.fillRect(0,0,c.width,c.height);
    if(bg.dataUrl){
      const img=new Image();
      await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=bg.dataUrl});
      const scale=Math.max(c.width/img.width,c.height/img.height),w=img.width*scale,h=img.height*scale;
      ctx.drawImage(img,(c.width-w)/2,(c.height-h)/2,w,h);
      ctx.fillStyle="rgba(0,0,0,.12)";ctx.fillRect(0,0,c.width,c.height);
    }
  }
  function populateSelect(selectId, selected) {
    const el=$3(selectId); if(!el)return;
    const groups=[{label:"Built-in backgrounds",items:PRESETS},{label:"Your backgrounds",items:customBackgrounds}];
    el.replaceChildren();
    groups.forEach(group=>{
      if(!group.items.length)return;
      const optgroup=document.createElement("optgroup");optgroup.label=group.label;
      group.items.forEach(bg=>{const o=document.createElement("option");o.value=bg.id;o.textContent=bg.name;optgroup.append(o)});
      el.append(optgroup);
    });
    el.value=(selected&&[...PRESETS,...customBackgrounds].some(x=>x.id===selected))?selected:PRESETS[0].id;
  }
  async function refreshBackgrounds() {
    if(typeof db==="undefined" || !db)return;
    try { customBackgrounds=await getAllFrom("backgrounds"); } catch(e) { customBackgrounds=[]; }
    ["dailyBackground","scriptureBackground","thoughtBackground"].forEach(id=>populateSelect(id,$3(id)?.value));
    renderBackgroundGallery();
    updateThoughtPreview();
    if(typeof updateScripturePreview==="function")updateScripturePreview();
  }
  function makeBackgroundCard(bg, custom=false) {
    const card=document.createElement("article");card.className="background-card";
    const swatch=document.createElement("div");swatch.className="background-swatch";
    swatch.style.backgroundColor=bg.bg||"#eee";if(bg.dataUrl)swatch.style.backgroundImage=`url("${bg.dataUrl}")`;
    const name=document.createElement("strong");name.textContent=bg.name;
    const info=document.createElement("small");info.textContent=custom?(bg.dataUrl?"Uploaded image":"Custom colour"):"Built-in preset";
    const use=document.createElement("button");use.type="button";use.className="secondary";use.textContent="Use in editor";
    use.addEventListener("click",()=>{["dailyBackground","scriptureBackground","thoughtBackground"].forEach(id=>{if($3(id))$3(id).value=bg.id});updateThoughtPreview();if(typeof updateScripturePreview==="function")updateScripturePreview();});
    card.append(swatch,name,info,use);
    if(custom){const del=document.createElement("button");del.type="button";del.className="text-action";del.textContent="Delete";del.addEventListener("click",async()=>{if(confirm(`Delete background "${bg.name}"? Posts already saved with this background will fall back to Warm cream.`)){await deleteFrom("backgrounds",bg.id);await refreshBackgrounds()}});card.append(del)}
    return card;
  }
  function renderBackgroundGallery() {
    const built=$3("backgroundGallery"),custom=$3("customBackgrounds");if(!built||!custom)return;
    built.replaceChildren();PRESETS.forEach(bg=>built.append(makeBackgroundCard(bg)));
    custom.replaceChildren();
    if(!customBackgrounds.length){const p=document.createElement("p");p.className="note";p.textContent="Your custom backgrounds will appear here.";custom.append(p)}
    else customBackgrounds.forEach(bg=>custom.append(makeBackgroundCard(bg,true)));
  }
  function thoughtCurrent() {
    return {title:$3("thoughtTitle").value.trim(),text:$3("thoughtText").value.trim(),date:$3("thoughtDate").value,backgroundId:$3("thoughtBackground").value||PRESETS[0].id,status:$3("thoughtStatus").value};
  }
  function updateThoughtPreview() {
    if(!$3("thoughtPoster"))return;
    const v=thoughtCurrent(),bg=backgroundById(v.backgroundId);
    paintPreview($3("thoughtPoster"),bg);
    $3("previewThoughtTitle").textContent=v.title;
    $3("previewThoughtText").textContent=v.text||"Your thought will appear here.";
    $3("previewThoughtDate").textContent=v.date?new Date(v.date+"T00:00:00").toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"}).toUpperCase():"";
  }
  async function renderThoughtPoster(v) {
    const bg=backgroundById(v.backgroundId),c=document.createElement("canvas");c.width=1080;c.height=1350;
    const x=c.getContext("2d");await paintCanvas(x,bg);
    const dark=bg.dataUrl?"#FFFFFF":bg.ink;
    x.fillStyle=dark;x.textAlign="center";x.font="600 21px Arial";x.fillText("R A N D O M   T H O U G H T S",540,112);
    x.strokeStyle=bg.dataUrl?"rgba(255,255,255,.65)":bg.rule;x.lineWidth=2;x.beginPath();x.moveTo(100,160);x.lineTo(980,160);x.stroke();
    let titleY=330;
    if(v.title){x.font="italic 38px Georgia";x.fillText(v.title,540,titleY,850);titleY+=90}
    const paras=(v.text||"").split("\n");let size=v.text.length>500?38:v.text.length>260?44:52,lines=[];
    function wrap(){x.font=`${size}px Georgia`;const result=[];for(const para of paras){if(!para.trim()){result.push("");continue}let line="";for(const word of para.split(/\s+/)){const t=line?line+" "+word:word;if(x.measureText(t).width>830&&line){result.push(line);line=word}else line=t}if(line)result.push(line)}return result}
    do{lines=wrap();if(lines.length*size*1.45>650)size-=2;else break}while(size>26);
    x.font=`${size}px Georgia`;x.fillStyle=dark;const lh=size*1.45,total=lines.length*lh;let y=730-total/2+size/2;
    for(const line of lines){if(line)x.fillText(line,540,y);y+=lh}
    x.strokeStyle=bg.dataUrl?"rgba(255,255,255,.65)":bg.rule;x.beginPath();x.moveTo(100,1080);x.lineTo(980,1080);x.stroke();
    if(v.date){x.fillStyle=dark;x.font="20px Arial";x.fillText(new Date(v.date+"T00:00:00").toLocaleDateString("en",{day:"numeric",month:"long",year:"numeric"}).toUpperCase(),540,1150)}
    x.fillStyle=bg.dataUrl?"#FFFFFF":bg.muted;x.font="17px Arial";x.fillText("A PERSONAL REFLECTION",540,1280);
    return c;
  }
  function downloadCanvas(canvas,filename){canvas.toBlob(blob=>{if(!blob){$3("thoughtMessage").textContent="Could not create the image.";return}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)},"image/png")}
  function makeThoughtCard(item,targetId) {
    const card=document.createElement("article");card.className="scripture-library-card";
    const title=document.createElement("strong");title.textContent=item.title||"Untitled thought";
    const body=document.createElement("p");body.textContent=item.text;
    const meta=document.createElement("small");meta.textContent=[item.date||"",item.status==="draft"?"Draft":"Saved"].filter(Boolean).join(" · ");
    const actions=document.createElement("div");actions.className="card-actions";
    const edit=document.createElement("button");edit.type="button";edit.className="secondary";edit.textContent="Edit";edit.addEventListener("click",()=>editThought(item));
    const duplicate=document.createElement("button");duplicate.type="button";duplicate.className="secondary";duplicate.textContent="Duplicate";duplicate.addEventListener("click",async()=>{const copy={...item,id:"thought-"+Date.now(),title:item.title?item.title+" (copy)":"",createdAt:Date.now(),updatedAt:Date.now()};await putTo("thoughts",copy);await renderThoughtLibrary();if(targetId==="libraryThoughtList")await renderThoughtLibrary("libraryThoughtList","libraryThoughtCount")});
    const exportBtn=document.createElement("button");exportBtn.type="button";exportBtn.className="secondary";exportBtn.textContent="Export PNG";exportBtn.addEventListener("click",async()=>{try{downloadCanvas(await renderThoughtPoster(item),"random-thought.png")}catch(err){console.error(err)}});
    const del=document.createElement("button");del.type="button";del.className="secondary";del.textContent="Delete";del.addEventListener("click",async()=>{if(confirm("Delete this thought?")){await deleteFrom("thoughts",item.id);await renderThoughtLibrary();if(targetId==="libraryThoughtList")await renderThoughtLibrary("libraryThoughtList","libraryThoughtCount")}});
    actions.append(edit,duplicate,exportBtn,del);card.append(title,body,meta,actions);return card;
  }
  async function renderThoughtLibrary(targetId="thoughtLibrary",countId="thoughtCount") {
    if(!db)return;const items=(await getAllFrom("thoughts")).sort((a,b)=>(b.updatedAt||b.createdAt)-(a.updatedAt||a.createdAt));
    const q=(targetId==="thoughtLibrary"?$3("thoughtSearch")?.value:"")?.trim().toLowerCase()||"";
    const filtered=items.filter(x=>[x.title,x.text].join(" ").toLowerCase().includes(q));
    const target=$3(targetId);if(!target)return;target.replaceChildren();
    if(countId&&$3(countId))$3(countId).textContent=`${items.length} thought${items.length===1?"":"s"}`;
    if(!filtered.length){const p=document.createElement("p");p.className="note";p.textContent=items.length?"No matching thoughts.":"No thoughts saved yet. Write your first thought above.";target.append(p);return}
    filtered.forEach(item=>target.append(makeThoughtCard(item,targetId)));
  }
  async function editThought(item) {
    editingThoughtId=item.id;$3("thoughtTitle").value=item.title||"";$3("thoughtText").value=item.text||"";$3("thoughtDate").value=item.date||"";
    await refreshBackgrounds();$3("thoughtBackground").value=item.backgroundId||PRESETS[0].id;$3("thoughtStatus").value=item.status||"saved";
    $3("thoughtFormTitle").textContent="Edit thought";$3("saveThought").textContent="Update thought";$3("cancelThoughtEdit").hidden=false;updateThoughtPreview();showPage("thoughts");
  }
  function resetThoughtForm() {editingThoughtId=null;$3("thoughtForm").reset();$3("thoughtFormTitle").textContent="Write a thought";$3("saveThought").textContent="Save thought";$3("cancelThoughtEdit").hidden=true;$3("thoughtDate").value="";$3("thoughtBackground").value=PRESETS[0].id;updateThoughtPreview()}
  function bind() {
    ["thoughtTitle","thoughtText","thoughtDate","thoughtBackground"].forEach(id=>$3(id).addEventListener("input",updateThoughtPreview));
    $3("thoughtBackground").addEventListener("change",updateThoughtPreview);
    $3("thoughtForm").addEventListener("submit",async e=>{e.preventDefault();const v=thoughtCurrent();if(!v.text){$3("thoughtMessage").textContent="Write your thought before saving.";return}
      const now=Date.now(),old=editingThoughtId?(await getAllFrom("thoughts")).find(x=>x.id===editingThoughtId):null;
      const item={...v,id:editingThoughtId||"thought-"+now,createdAt:old?.createdAt||now,updatedAt:now};
      try{await putTo("thoughts",item);$3("thoughtMessage").textContent=editingThoughtId?"Thought updated on this device.":"Thought saved on this device.";resetThoughtForm();await renderThoughtLibrary();await renderThoughtLibrary("libraryThoughtList","libraryThoughtCount")}
      catch(err){console.error(err);$3("thoughtMessage").textContent="Could not save this thought. Check device storage."}
    });
    $3("downloadThought").addEventListener("click",async()=>{const v=thoughtCurrent();if(!v.text){$3("thoughtMessage").textContent="Write a thought before downloading.";return}try{downloadCanvas(await renderThoughtPoster(v),"random-thought.png")}catch(err){console.error(err);$3("thoughtMessage").textContent="Could not render this background image."}});
    $3("cancelThoughtEdit").addEventListener("click",resetThoughtForm);
    $3("thoughtSearch").addEventListener("input",()=>renderThoughtLibrary());
    $3("saveColorBackground").addEventListener("click",async()=>{const name=$3("backgroundName").value.trim()||"My colour";const bg={id:"background-"+Date.now(),name,bg:$3("backgroundColor").value,ink:"#38342F",muted:"#71695F",rule:"#B9AD9D",createdAt:Date.now()};await putTo("backgrounds",bg);$3("backgroundName").value="";await refreshBackgrounds();$3("backgroundMessage").textContent="Colour preset saved."});
    $3("backgroundImageFile").addEventListener("change",async e=>{const file=e.target.files?.[0];if(!file)return;if(!file.type.startsWith("image/")){$3("backgroundMessage").textContent="Choose an image file.";return}
      if(file.size>6*1024*1024){$3("backgroundMessage").textContent="Please choose an image smaller than 6 MB to protect local storage.";e.target.value="";return}
      const reader=new FileReader();reader.onload=async()=>{try{const img=new Image();img.onload=async()=>{const c=document.createElement("canvas"),max=1800,scale=Math.min(1,max/Math.max(img.width,img.height));c.width=Math.round(img.width*scale);c.height=Math.round(img.height*scale);c.getContext("2d").drawImage(img,0,0,c.width,c.height);const dataUrl=c.toDataURL("image/jpeg",.84);await putTo("backgrounds",{id:"background-"+Date.now(),name:$3("backgroundName").value.trim()||file.name.replace(/\.[^.]+$/,""),dataUrl,bg:"#393939",ink:"#FFFFFF",muted:"#FFFFFF",rule:"#FFFFFF",createdAt:Date.now()});await refreshBackgrounds();$3("backgroundMessage").textContent="Image background saved on this device."} ;img.onerror=()=>{$3("backgroundMessage").textContent="Could not read that image."};img.src=reader.result}catch(err){console.error(err);$3("backgroundMessage").textContent="Could not save this image."}};reader.readAsDataURL(file);e.target.value="";
    });
    $3("dailyBackground").addEventListener("change",()=>{if(typeof updatePreview==="function")updatePreview()});
    $3("scriptureBackground").addEventListener("change",()=>{if(typeof updateScripturePreview==="function")updateScripturePreview()});
  }
  window.DWPhase3={backgroundById,paintCanvas,PRESETS,renderThoughtLibrary,refreshBackgrounds};
  document.addEventListener("DOMContentLoaded",()=>{});
  bind();
  const ready=()=>{if(!db){setTimeout(ready,100);return}refreshBackgrounds().then(()=>{updateThoughtPreview();renderThoughtLibrary();renderThoughtLibrary("libraryThoughtList","libraryThoughtCount")})};
  ready();
})();
