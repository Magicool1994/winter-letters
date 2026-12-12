const audioLimit=50;
import {musicBox} from './music.js';
const $=s=>document.querySelector(s);
export function setupEditor({defaults,decode,apply,save,movie,preview,example}){
 const form=$('form'),editor=$('#editor'),fields=form.elements,player=musicBox();
 let rows=[],sample=true,audio='',trackName='',job=0,busy=false,listen=false,replace=-1;
 function feedback(text=''){$('#status').textContent=text}
 function lock(on){
  busy=on;
  for(const el of form.querySelectorAll('button:not(#cancel),select,input,textarea'))el.disabled=on;
  if(!on)render()
 }
 function hush(){listen=false;player.stop();$('#listen').textContent='▷'}
 function songUI(){
  hush();$('#listen').disabled=fields.track.value==="none";$('#soundrow').hidden=fields.track.value!=='custom';
  $('#songname').textContent=trackName||`支持 MP3、M4A、OGG、WAV，最大 ${audioLimit} MB`;
 }
 fields.track.onchange=()=>{songUI();if(!$('#soundrow').hidden&&!audio)$('#song').click()};
 $('#pick').onclick=()=>$('#song').click();
 $('#song').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';if(!file)return;
  if(file.size>audioLimit*1024**2)return feedback(`请选择 ${audioLimit} MB 以内的音频文件。`);
  if(!file.type.startsWith('audio/'))return feedback('请选择 MP3、M4A、OGG 或 WAV 音频。');
  const id=++job;lock(true);feedback('正在读取音乐…');
  try{
   const url=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
   const probe=new Audio(),local=URL.createObjectURL(file);
   let timer;
   try{
    await new Promise((res,rej)=>{probe.onloadeddata=res;probe.onerror=rej;timer=setTimeout(rej,15000);probe.src=local})
   }finally{
    clearTimeout(timer);probe.removeAttribute('src');probe.load();URL.revokeObjectURL(local)
   }
   if(id!==job)return;
   audio=url;trackName=file.name;feedback();songUI()
  }catch{if(id===job)feedback('无法播放该音频，请换一首 MP3。')}
  finally{if(id===job)lock(false)}
 };
 $('#listen').onclick=async()=>{
  if(listen)return hush();
  if(fields.track.value==='custom'&&!audio)return $('#song').click();
  try{listen=await player.play(fields.track.value,audio);$('#listen').textContent=listen?'Ⅱ':'▷'}
  catch{feedback('无法试听，请检查音频格式。')}
 };
 function loadRows(data){
  sample=!data.photos.length;
  rows=(sample?defaults.map((_,i)=>i):data.photos).map((src,i)=>({src,line:data.lines[i]||''}));render();
 }
 const source=row=>typeof row.src==='number'?defaults[row.src]:row.src;
 function render(){
  const box=$('#thumbs');box.replaceChildren();$('#total').textContent=rows.length+'/6';
  $('#add').disabled=rows.length>=6;
  for(const [i,row] of rows.entries()){
   const wrap=document.createElement('div');wrap.className='photo';
   const img=new Image();img.src=source(row);img.alt='照片 '+(i+1);
   const line=document.createElement('textarea');line.rows=2;line.maxLength=78;
   line.placeholder='第 '+(i+1)+' 张的故事';line.value=row.line;line.setAttribute('aria-label',line.placeholder);
   line.oninput=()=>row.line=line.value;
   const controls=document.createElement('div');
   function action(symbol,label,fn,disabled=false){
    const b=document.createElement('button');b.type='button';b.title=label;b.setAttribute('aria-label',label+'第 '+(i+1)+' 张');
    b.textContent=symbol;b.disabled=disabled;b.onclick=()=>{feedback();fn()};controls.append(b)
   }
   function move(k){sample=false;rows.splice(k,0,...rows.splice(i,1));render()}
   action('↑','上移',()=>move(i-1),i===0);action('↓','下移',()=>move(i+1),i===rows.length-1);
   action('↻','替换',()=>choose(i));action('×','移除',()=>{sample=false;rows.splice(i,1);render()});
   wrap.append(img,line,controls);box.append(wrap);
  }
 }
 $('#resetpics').onclick=()=>{loadRows(example);feedback('已恢复示例照片和留言。')};
 function choose(i){replace=i;$('#files').multiple=i<0;$('#files').click()}
 $('#add').onclick=()=>choose(-1);
 $('#files').onchange=async e=>{
  const files=[...e.target.files];e.target.value='';if(!files.length)return;
  const keep=sample?[]:rows;
  if(replace<0&&files.length+keep.length>6)return feedback('最多 6 张，本次还能添加 '+(6-keep.length)+' 张。');
  const id=++job;lock(true);feedback('正在本机压缩照片…');
  try{
   const result=[];
   for(const f of files){
    if(!/^image\/(jpeg|png|webp)$/.test(f.type))throw Error();
    const url=URL.createObjectURL(f);
    try{
     const im=await decode(url);if(id!==job)return;
     const scale=Math.min(1,1440/Math.max(im.width,im.height)),c=document.createElement('canvas');
     c.width=Math.max(1,Math.round(im.width*scale));c.height=Math.max(1,Math.round(im.height*scale));
     const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);
     result.push({src:c.toDataURL('image/jpeg',.87),line:''});
    }finally{URL.revokeObjectURL(url)}
   }
   if(replace>=0)rows[replace].src=result[0].src;else rows=keep.concat(result);
   sample=false;feedback()
  }catch{if(job===id)feedback('照片无法读取，请使用 JPG、PNG 或 WebP。')}
  finally{if(job===id)lock(false)}
 };
 $('#cancel').onclick=()=>editor.close();
 editor.onclose=()=>{job++;hush();lock(false);apply(null)};
 fields.color.forEach(el=>el.onchange=()=>apply(el.value));
 form.onsubmit=e=>{
  e.preventDefault();if(busy)return;
  const data=Object.fromEntries(new FormData(form));
  for(const k of ['to','from','note']){
   data[k]=data[k].trim();if(!data[k]){feedback('请填写称呼、落款和祝福。');fields[k].focus();return}
  }
  if(!rows.length)return feedback('请添加照片，或恢复示例。');
  if(data.track==='custom'&&!audio)return feedback('请先选择音乐文件。');
  data.photos=sample?[]:rows.map(row=>row.src);data.lines=rows.map(row=>row.line.trim());
  if(data.track==='custom')data.audio=audio;
  hush();
  if(e.submitter?.value==='movie')return movie(data);
  if(e.submitter?.value==='export'){save(data);feedback('已生成收礼版 HTML，请保存文件后用浏览器打开。')}
  else {editor.close();preview(data)}
 };
 return data=>{
  for(const k of ['to','from','note','color','track'])fields[k].value=data[k];
  audio=data.audio||'';trackName=audio?'已选本地音乐':'';
  songUI();loadRows(data);feedback();editor.showModal();$('.scroll').scrollTop=0;$('#cancel').focus();
 }
}
