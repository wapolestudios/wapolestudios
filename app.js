const services=[
["Logo Designing",50000],["Poster Designing",30000],["Ticket (Promo Kit)",20000],
["Music Cover Art",20000],["Album Cover Art",50000],["YouTube Thumbnail",20000],
["Lyrics Video",30000],["Banner",0]
];
const money=n=>"TZS "+Number(n).toLocaleString("en-US");
const grid=document.getElementById("serviceGrid"), checks=document.getElementById("serviceChecks");
services.forEach(([name,price],i)=>{
  grid.innerHTML+=`<article class="service"><h3>${name}</h3><div class="price">${price?money(price):"Price on request"}</div><button class="btn" onclick="choose(${i})">Choose</button></article>`;
  checks.innerHTML+=`<label class="check"><input type="checkbox" name="service" value="${i}" data-price="${price}" onchange="updateTotal()"> <span>${name} — ${price?money(price):"On request"}</span></label>`;
});
function choose(i){const c=document.querySelectorAll('input[name="service"]')[i];c.checked=true;updateTotal();location.hash="order";}
function selected(){return [...document.querySelectorAll('input[name="service"]:checked')].map(x=>({name:services[x.value][0],price:Number(x.dataset.price)}))}
function updateTotal(){
 const s=selected(), total=s.reduce((a,b)=>a+b.price,0);
 document.getElementById("total").textContent=money(total);
 document.getElementById("lyricsBox").classList.toggle("hidden",!s.some(x=>x.name==="Lyrics Video"));
}
document.getElementById("orderForm").addEventListener("submit",async e=>{
 e.preventDefault(); const s=selected(); if(!s.length)return alert("Chagua angalau huduma moja.");
 if(s.some(x=>x.price===0))return alert("Banner bado haina bei iliyowekwa. Tafadhali wasiliana nasi.");
 const fd=new FormData(e.target); fd.set("services",JSON.stringify(s)); fd.set("total",s.reduce((a,b)=>a+b.price,0));
 const box=document.getElementById("orderResult"); box.textContent="Submitting...";
 try{
  const r=await fetch("/api/orders",{method:"POST",body:fd}), d=await r.json();
  if(!r.ok)throw new Error(d.error);
  box.innerHTML=`<div class="success"><strong>Order submitted successfully.</strong><br>Your Order Number is <b>${d.orderNumber}</b><br>Save this number. You will need it together with your phone and email to track your order.</div>`;
  e.reset();updateTotal();
 }catch(err){box.innerHTML=`<div class="success" style="border-color:#e56b6b;background:#321515">${err.message}</div>`}
});
document.getElementById("accessForm").addEventListener("submit",async e=>{
 e.preventDefault(); const fd=new FormData(e.target), body=Object.fromEntries(fd);
 const box=document.getElementById("customerResult");box.innerHTML="Loading...";
 try{
  const r=await fetch("/api/customer/access",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)}),d=await r.json();
  if(!r.ok)throw new Error(d.error); renderCustomer(d.order);
 }catch(err){box.innerHTML=`<div class="order-card">${err.message}</div>`}
});
function renderCustomer(o){
 const files=(o.files||[]).map(f=>`<a class="btn" href="/api/download/${encodeURIComponent(o.orderNumber)}/${f.id}">Download ${escapeHtml(f.name)}</a>`).join("");
 document.getElementById("customerResult").innerHTML=`<div class="order-card"><div class="eyebrow">${o.orderNumber}</div><h3>${escapeHtml(o.firstName+" "+o.lastName)}</h3><p>Status: <span class="status">${escapeHtml(o.status)}</span></p><p><b>Services:</b> ${o.services.map(x=>escapeHtml(x.name)).join(", ")}</p><p><b>Total:</b> ${money(o.total)}</p>${o.description?`<p><b>Description:</b> ${escapeHtml(o.description)}</p>`:""}${o.lyrics?`<details><summary>Lyrics</summary><pre style="white-space:pre-wrap">${escapeHtml(o.lyrics)}</pre></details>`:""}<div class="file-list">${files||"<p>Completed files will appear here when your order is completed.</p>"}</div></div>`;
}
function escapeHtml(s){return String(s).replace(/[&<>"']/g,m=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#039;"}[m]))}
function toggleNav(){document.querySelector(".nav").classList.toggle("open")}
document.getElementById("year").textContent=new Date().getFullYear();
updateTotal();
