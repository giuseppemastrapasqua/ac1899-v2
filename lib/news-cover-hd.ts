import { unstable_cache } from "next/cache";

type Size = { width:number; height:number };
export type HDNewsCover = Size & { image:string };
const MIN_WIDTH=1280, MIN_HEIGHT=720;
const MAX_HEADER=256*1024;

// Inspect native photo dimensions, not a rescaled output. Supports JPEG, PNG and WebP.
export function readPhotoDimensions(b:Buffer):Size|undefined {
  if(b.length>=24 && b.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return {width:b.readUInt32BE(16),height:b.readUInt32BE(20)};
  if(b.length>=30 && b.toString("ascii",0,4)==="RIFF" && b.toString("ascii",8,12)==="WEBP") {
    const kind=b.toString("ascii",12,16);
    if(kind==="VP8X") return {width:1+b.readUIntLE(24,3),height:1+b.readUIntLE(27,3)};
    if(kind==="VP8L"&&b[20]===0x2f){const bits=b.readUInt32LE(21);return {width:1+(bits&0x3fff),height:1+((bits>>>14)&0x3fff)};}
    if(kind==="VP8 "&&b[23]===0x9d&&b[24]===1&&b[25]===0x2a) return {width:b.readUInt16LE(26)&0x3fff,height:b.readUInt16LE(28)&0x3fff};
  }
  if(b.length<4||b[0]!==0xff||b[1]!==0xd8)return;
  let p=2;
  while(p+4<b.length){
    if(b[p++]!==0xff)return;
    while(b[p]===0xff)p++;
    const marker=b[p++];
    if(marker===0xd9||marker===0xda)return;
    if(marker===1||(marker>=0xd0&&marker<=0xd7))continue;
    if(p+2>b.length)return;
    const length=b.readUInt16BE(p);
    if(length<2)return;
    if([0xc0,0xc1,0xc2,0xc3,0xc5,0xc6,0xc7,0xc9,0xca,0xcb,0xcd,0xce,0xcf].includes(marker)){
      if(p+7>b.length||length<7)return;
      return {height:b.readUInt16BE(p+3),width:b.readUInt16BE(p+5)};
    }
    p+=length;
  }
}

function publicPhotoUrl(value:string,base?:string):string|undefined {
  try {
    const u=new URL(value.replaceAll("&amp;","&"),base);
    if(u.protocol!=="https:"||u.username||u.password||u.port||(u.hostname.endsWith(".local")||u.hostname.endsWith(".internal"))||!u.hostname.includes(".")||/^[\d.]+$/.test(u.hostname)||u.hostname.includes(":")||u.hostname==="localhost")return;
    if(!/\.(?:png|jpe?g|webp)(?:$|[?#])/i.test(u.href))return;
    return u.href;
  }catch{return;}
}
async function inspect(image:string):Promise<HDNewsCover|undefined>{
  try{
    const response=await fetch(image,{headers:{Range:`bytes=0-${MAX_HEADER-1}`,Accept:"image/jpeg,image/png,image/webp,image/*"},redirect:"error",signal:AbortSignal.timeout(2500),next:{revalidate:3600}});
    if(!response.ok||!response.body)return;
    const reader=response.body.getReader();
    let data=Buffer.alloc(0);
    try{
      while(data.length<MAX_HEADER){
        const {done,value}=await reader.read();
        if(done||!value)break;
        data=Buffer.concat([data,Buffer.from(value.subarray(0,MAX_HEADER-data.length))]);
        const size=readPhotoDimensions(data);
        if(size)return size.width>=MIN_WIDTH&&size.height>=MIN_HEIGHT ? {image,...size}:undefined;
      }
    }finally{await reader.cancel().catch(()=>{});}
  }catch{/* No HD candidate is better than a blurred enlargement. */}
}
function photoKey(value:string):string{
  try{return decodeURIComponent(new URL(value).pathname.split("/").pop()||"").replace(/\.(?:png|jpe?g|webp)$/i,"").replace(/(?:-scaled|-\d{2,5}x\d{2,5})$/i,"").toLowerCase();}catch{return "";}
}
async function best(candidates:string[]):Promise<HDNewsCover|undefined>{
  const found=(await Promise.all([...new Set(candidates)].slice(0,4).map(inspect))).filter((x):x is HDNewsCover=>!!x);
  return found.sort((a,b)=>Math.min(b.width/MIN_WIDTH,b.height/MIN_HEIGHT)-Math.min(a.width/MIN_WIDTH,a.height/MIN_HEIGHT))[0];
}
async function resolve(image?:string,coverSource?:string):Promise<HDNewsCover|undefined>{
  const original=image?publicPhotoUrl(image,"https://ac1899.it"):undefined;
  if(!original)return;
  const u=new URL(original);
  const candidates=[original];
  // The publisher's CDN serves its own thumbnails under /thumbN/; try the same
  // exact image filename outside this thumbnail directory and verify its dimensions.
  if(u.hostname.endsWith(".tcccdn.com")&&/\/img_notizie\/thumb\d+\//.test(u.pathname)){
    const full=new URL(original);full.pathname=full.pathname.replace(/(\/img_notizie\/)thumb\d+\//,"$1");candidates.unshift(full.href);
  }
  const direct=await best(candidates);
  if(direct)return direct;
  if(!coverSource||!coverSource.startsWith("https://")||publicPhotoUrl(coverSource))return;
  try{
    const res=await fetch(coverSource,{next:{revalidate:86400},signal:AbortSignal.timeout(2200),redirect:"error"});
    if(!res.ok)return;
    const html=await res.text();
    const key=photoKey(original);
    if(!key)return;
    const alternatives:string[]=[];
    for(const match of html.matchAll(/(?:https?:\/\/|\/\/)[^\s"'<>;,]+?\.(?:jpe?g|png|webp)(?:\?[^\s"'<>;,]*)?/gi)){
      const candidate=publicPhotoUrl(match[0],coverSource);
      if(!candidate||candidates.includes(candidate)||photoKey(candidate)!==key)continue;
      alternatives.push(candidate);
    }
    return await best(alternatives);
  }catch{return;}
}
// Cache the result for an hour. Only the home featured card invokes this lookup.
export const getHDNewsCover=unstable_cache(async (image?:string,coverSource?:string)=>(await resolve(image,coverSource))??null,["news-cover-native-hd-v1"],{revalidate:3600});
