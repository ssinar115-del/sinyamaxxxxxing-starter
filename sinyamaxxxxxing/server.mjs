import express from "express";
import multer from "multer";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 15 * 1024 * 1024, files: 2 },
  fileFilter: (_req, file, cb) => cb(null, /^image\/(png|jpeg|webp)$/.test(file.mimetype))
});
app.disable("x-powered-by");
app.use((_req,res,next)=>{res.setHeader("X-Content-Type-Options","nosniff");res.setHeader("Referrer-Policy","no-referrer");next()});
app.use(express.static(path.join(__dirname,"public")));
function getKey(req,res,next){
  const key=req.header("x-user-openai-key");
  if(!key || !/^sk-[A-Za-z0-9_-]{20,}$/.test(key)) return res.status(401).json({error:"Missing or invalid OpenAI API key. Connect your own key in Settings."});
  req.userKey=key; next();
}
async function openaiFetch(url, key, body, headers={}) {
  return fetch(url,{method:"POST",headers:{Authorization:`Bearer ${key}`,...headers},body});
}
app.post("/api/test-key",getKey,async(req,res)=>{
  try{
    const r=await fetch("https://api.openai.com/v1/models",{headers:{Authorization:`Bearer ${req.userKey}`}});
    if(!r.ok){const e=await r.json().catch(()=>({}));return res.status(r.status).json({error:e.error?.message||"OpenAI rejected this key."})}
    res.json({ok:true});
  }catch(e){res.status(502).json({error:"Could not reach OpenAI. Check server network and try again."})}
});
app.post("/api/analyze",getKey,upload.single("image"),async(req,res)=>{
  if(!req.file)return res.status(400).json({error:"Upload an image to analyze."});
  try{
    const data=`data:${req.file.mimetype};base64,${req.file.buffer.toString("base64")}`;
    const r=await fetch("https://api.openai.com/v1/responses",{method:"POST",headers:{Authorization:`Bearer ${req.userKey}`,"Content-Type":"application/json"},body:JSON.stringify({model:"gpt-4.1-mini",input:[{role:"user",content:[{type:"input_text",text:"Analyze this fashion image. Identify garment type, construction details, visible fabric type/texture, dominant colors, motif/pattern placement, and styling notes. Be cautious and say when a fabric identification is uncertain. Return concise useful bullets."},{type:"input_image",image_url:data,detail:"high"}]}]})});
    const j=await r.json();if(!r.ok)return res.status(r.status).json({error:j.error?.message||"Image analysis failed."});
    const result=(j.output||[]).flatMap(x=>x.content||[]).filter(x=>x.type==="output_text").map(x=>x.text).join("\n");
    res.json({result:result||"No analysis text returned."});
  }catch(e){res.status(502).json({error:"Analysis service unavailable."})}
});
app.post("/api/edit",getKey,upload.single("image"),async(req,res)=>{
  if(!req.file)return res.status(400).json({error:"Upload an image to edit."});
  try{
    const form=new FormData();form.append("model","gpt-image-2.5-sunburst");form.append("prompt",req.body.prompt||"Enhance this image while preserving the original garment and fabric details.");form.append("quality","high");form.append("output_format","png");form.append("image",new Blob([req.file.buffer],{type:req.file.mimetype}),"source."+({ "image/jpeg":"jpg","image/webp":"webp","image/png":"png"}[req.file.mimetype]));
    const r=await openaiFetch("https://api.openai.com/v1/images/edits",req.userKey,form);const j=await r.json();if(!r.ok)return res.status(r.status).json({error:j.error?.message||"Image edit failed."});
    res.json({image:j.data?.[0]?.b64_json});
  }catch(e){res.status(502).json({error:"Image editing service unavailable."})}
});
app.post("/api/four-views",getKey,upload.fields([{name:"front",maxCount:1},{name:"back",maxCount:1}]),async(req,res)=>{
  const front=req.files?.front?.[0],back=req.files?.back?.[0];if(!front||!back)return res.status(400).json({error:"Both front and back photos are required."});
  const angles=["front view","right-side profile view","back view","left-side profile view"];
  const images=[];
  try{
    for(const angle of angles){
      const form=new FormData();form.append("model","gpt-image-2.5-sunburst");
      form.append("prompt",`${req.body.prompt||""} Show exactly one full-length fashion mannequin wearing the exact outfit, viewed from the ${angle}. The front and back reference photos depict the same garment; reconcile them consistently. Keep the fabric print, color, texture, scale, seam placement, neckline, sleeve shape, hem, buttons, trims and silhouette faithful. Do not add text, logos, props, accessories or extra people. Centered full body, clean studio product photography.`);
      form.append("quality","high");form.append("size","1024x1536");form.append("output_format","png");
      form.append("image[]",new Blob([front.buffer],{type:front.mimetype}),"front."+({ "image/jpeg":"jpg","image/webp":"webp","image/png":"png"}[front.mimetype]));
      form.append("image[]",new Blob([back.buffer],{type:back.mimetype}),"back."+({ "image/jpeg":"jpg","image/webp":"webp","image/png":"png"}[back.mimetype]));
      const r=await openaiFetch("https://api.openai.com/v1/images/edits",req.userKey,form);const j=await r.json();if(!r.ok)return res.status(r.status).json({error:j.error?.message||`Could not generate ${angle}.`});
      if(!j.data?.[0]?.b64_json)return res.status(502).json({error:`No image returned for ${angle}.`});images.push(j.data[0].b64_json);
    }
    res.json({images,notice:"Four generated angle images; not a geometric 3D model."});
  }catch(e){res.status(502).json({error:"Showcase generation failed. Check model access, API billing and try again."})}
});
app.use((err,_req,res,_next)=>{res.status(400).json({error:err.message||"Upload failed."})});
const port=process.env.PORT||3000;app.listen(port,()=>console.log(`sinyamaxxxxxing running on http://localhost:${port}`));
