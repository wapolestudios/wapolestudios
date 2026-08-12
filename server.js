const express = require("express");
const multer = require("multer");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_KEY = process.env.ADMIN_KEY || "WAPOLE-ADMIN-2026";

const ROOT = __dirname;
const DATA = path.join(ROOT, "data", "orders.json");
const UPLOADS = path.join(ROOT, "uploads");
const COMPLETED = path.join(ROOT, "completed");

for (const d of [path.dirname(DATA), UPLOADS, COMPLETED]) fs.mkdirSync(d, {recursive:true});
if (!fs.existsSync(DATA)) fs.writeFileSync(DATA, "[]");

app.use(express.json({limit:"2mb"}));
app.use(express.urlencoded({extended:true}));
app.use(express.static(path.join(ROOT, "public")));

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS),
  filename: (req, file, cb) => {
    const safe = file.originalname.replace(/[^a-zA-Z0-9._-]/g, "_");
    cb(null, Date.now()+"-"+crypto.randomBytes(4).toString("hex")+"-"+safe);
  }
});
const upload = multer({
  storage,
  limits:{fileSize:50*1024*1024, files:12}
});

function readOrders(){ return JSON.parse(fs.readFileSync(DATA,"utf8")); }
function writeOrders(x){ fs.writeFileSync(DATA, JSON.stringify(x,null,2)); }
function nextOrderNumber(orders){
  let max = 0;
  for (const o of orders) {
    const n = parseInt(String(o.orderNumber||"").replace("WA",""),10);
    if (!isNaN(n)) max = Math.max(max,n);
  }
  return "WA"+String(max+1).padStart(3,"0");
}
function publicOrder(o){
  return {
    orderNumber:o.orderNumber, firstName:o.firstName, lastName:o.lastName,
    phone:o.phone, email:o.email, services:o.services, total:o.total,
    description:o.description, lyrics:o.lyrics, status:o.status,
    paymentReference:o.paymentReference ? "••••"+String(o.paymentReference).slice(-4) : "",
    paymentName:o.paymentName, createdAt:o.createdAt,
    files:(o.completedFiles||[]).map(f=>({name:f.name,id:f.id}))
  };
}

app.post("/api/orders", upload.fields([
  {name:"audio",maxCount:1},
  {name:"references",maxCount:10}
]), (req,res)=>{
  try{
    const orders=readOrders();
    const services=JSON.parse(req.body.services||"[]");
    const total=Number(req.body.total||0);
    if(!req.body.firstName || !req.body.lastName || !req.body.phone || !req.body.email || !services.length)
      return res.status(400).json({error:"Jaza taarifa zote muhimu na chagua huduma."});
    const orderNumber=nextOrderNumber(orders);
    const files=[];
    for(const key of ["audio","references"]){
      for(const f of (req.files?.[key]||[]))
        files.push({name:f.originalname,stored:f.filename,type:key});
    }
    const order={
      id:crypto.randomUUID(), orderNumber,
      firstName:req.body.firstName.trim(), lastName:req.body.lastName.trim(),
      phone:req.body.phone.trim(), email:req.body.email.trim(),
      services,total:Number(total), description:req.body.description||"",
      lyrics:req.body.lyrics||"", paymentReference:req.body.paymentReference||"",
      paymentName:req.body.paymentName||"", status:"Pending Payment",
      createdAt:new Date().toISOString(), files, completedFiles:[]
    };
    orders.push(order); writeOrders(orders);
    res.json({ok:true, orderNumber});
  }catch(e){ console.error(e); res.status(500).json({error:"Server error"}); }
});

app.post("/api/customer/access",(req,res)=>{
  const {orderNumber,phone,email}=req.body;
  const o=readOrders().find(x=>x.orderNumber===String(orderNumber||"").trim() &&
    x.phone===String(phone||"").trim() && x.email.toLowerCase()===String(email||"").trim().toLowerCase());
  if(!o) return res.status(404).json({error:"Taarifa hazijapatikana. Hakikisha Order Number, simu na email ni sahihi."});
  res.json({ok:true,order:publicOrder(o)});
});

app.get("/api/admin/orders",(req,res)=>{
  if(req.headers["x-admin-key"]!==ADMIN_KEY) return res.status(401).json({error:"Unauthorized"});
  const orders=readOrders().map(o=>({...o,files:o.files||[],completedFiles:o.completedFiles||[]}));
  res.json(orders);
});

app.patch("/api/admin/orders/:id",(req,res)=>{
  if(req.headers["x-admin-key"]!==ADMIN_KEY) return res.status(401).json({error:"Unauthorized"});
  const orders=readOrders(); const o=orders.find(x=>x.id===req.params.id);
  if(!o) return res.status(404).json({error:"Order not found"});
  if(req.body.status) o.status=req.body.status;
  if(req.body.paymentVerified===true && o.status==="Pending Payment") o.status="Payment Verified";
  writeOrders(orders); res.json({ok:true});
});

const completeUpload = multer({storage:multer.diskStorage({
  destination:(req,file,cb)=>cb(null,COMPLETED),
  filename:(req,file,cb)=>{
    const safe=file.originalname.replace(/[^a-zA-Z0-9._-]/g,"_");
    cb(null,Date.now()+"-"+crypto.randomBytes(4).toString("hex")+"-"+safe);
  }
}), limits:{fileSize:200*1024*1024,files:10}});

app.post("/api/admin/orders/:id/upload", (req,res)=>{
  if(req.headers["x-admin-key"]!==ADMIN_KEY) return res.status(401).json({error:"Unauthorized"});
  completeUpload.array("files",10)(req,res,(err)=>{
    if(err) return res.status(400).json({error:err.message});
    const orders=readOrders(); const o=orders.find(x=>x.id===req.params.id);
    if(!o) return res.status(404).json({error:"Order not found"});
    o.completedFiles=o.completedFiles||[];
    for(const f of req.files||[]) o.completedFiles.push({id:crypto.randomUUID(),name:f.originalname,stored:f.filename});
    o.status="Completed"; writeOrders(orders); res.json({ok:true});
  });
});

app.get("/api/download/:orderNumber/:fileId",(req,res)=>{
  const o=readOrders().find(x=>x.orderNumber===req.params.orderNumber);
  if(!o) return res.status(404).send("Not found");
  const f=(o.completedFiles||[]).find(x=>x.id===req.params.fileId);
  if(!f) return res.status(404).send("Not found");
  res.download(path.join(COMPLETED,f.stored),f.name);
});

app.get("/api/admin/file/:orderId/:stored",(req,res)=>{
  if(req.headers["x-admin-key"]!==ADMIN_KEY) return res.status(401).send("Unauthorized");
  const o=readOrders().find(x=>x.id===req.params.orderId);
  if(!o) return res.status(404).send("Not found");
  const all=[...(o.files||[]),...(o.completedFiles||[])];
  const f=all.find(x=>x.stored===req.params.stored);
  if(!f) return res.status(404).send("Not found");
  const base=(o.files||[]).some(x=>x.stored===f.stored)?UPLOADS:COMPLETED;
  res.download(path.join(base,f.stored),f.name);
});

app.listen(PORT,()=>console.log(`Wapole Studios running on http://localhost:${PORT}`));