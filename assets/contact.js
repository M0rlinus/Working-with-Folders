(()=>{
 "use strict";
 const MAX_FILES=20,MAX_TOTAL=10000000;
 const form=document.querySelector('#wwf-contact');if(!form)return;
 const active=form.dataset.enabled==='true';
 const fields=['#contact-subject','#contact-reply','#contact-message'].map(s=>document.querySelector(s));
 const status=document.querySelector('#contact-status'), button=form.querySelector('button[type=submit]');
 const input=document.querySelector('#contact-files'), summary=document.querySelector('#attachment-summary'), clear=document.querySelector('#clear-files');
 const countValue=document.querySelector('#attachment-count-value'), sizeValue=document.querySelector('#attachment-size-value');
 const countMeter=document.querySelector('#attachment-count-meter'), sizeMeter=document.querySelector('#attachment-size-meter');
 countMeter.max=MAX_FILES;sizeMeter.max=MAX_TOTAL;
 const add=document.querySelector('#add-files'), list=document.querySelector('#attachment-list'), warning=document.querySelector('#attachment-warning');
 let widget=null,token='',busy=false,files=[],statusKey=null,warningKey=null;
 function message(key){statusKey=key;status.textContent=form.dataset[key];}
 function warn(key){warningKey=key;warning.textContent=key?form.dataset[key]:'';}
 window.wwfContactRefreshLanguage=()=>{if(statusKey)message(statusKey);warn(warningKey);refresh();};
 // One pass: user file names and other values never become template syntax.
 function format(key,values){return form.dataset[key].replace(/\{([A-Za-z][A-Za-z0-9_]*)\}/g,(token,k)=>Object.prototype.hasOwnProperty.call(values,k)?String(values[k]):token);}
 const selected=()=>files.slice();
 const total=items=>items.reduce((n,f)=>n+f.size,0);
 function valid(items){return items.length<=MAX_FILES&&total(items)<=MAX_TOTAL;}
 function displayMB(size){
  const n=size/1000000,rounded=n.toFixed(2);
  // Never show a nonempty selection as zero or a not-full selection as full.
  return (size>0&&Number(rounded)===0)||(size<MAX_TOTAL&&Number(rounded)===MAX_TOTAL/1000000)?n.toFixed(6).replace(/0+$/,'').replace(/\.$/,''):rounded;
 }
 function refresh(){
  const size=total(files),ok=valid(files);
  countValue.textContent=format('count',{count:files.length,max:MAX_FILES});
  sizeValue.textContent=format('size',{size:displayMB(size),max:MAX_TOTAL/1000000});
  const exact=format('exact',{bytes:size,max:MAX_TOTAL});
  sizeValue.setAttribute('title',exact);sizeMeter.setAttribute('aria-valuetext',exact);
  countMeter.value=files.length;sizeMeter.value=size;
  list.hidden=files.length===0;clear.hidden=files.length===0;
  add.disabled=busy;input.disabled=busy;clear.disabled=busy;
  for(const field of fields)field.disabled=busy;
  const scrollTop=list.scrollTop||0;list.replaceChildren();
  files.forEach((file,index)=>{
   const item=document.createElement('li'), info=document.createElement('span'), name=document.createElement('strong'), bytes=document.createElement('small'), remove=document.createElement('button');
   name.textContent=file.name;name.setAttribute('dir','auto');bytes.setAttribute('dir','ltr');bytes.textContent=file.size>=1000000?format('fileMb',{size:displayMB(file.size)}):file.size>=1000?format('fileKb',{size:(file.size/1000).toFixed(2)}):format('fileBytes',{size:file.size});
   bytes.setAttribute('title',format('fileBytes',{size:file.size}));
   info.append(name,bytes);remove.type='button';remove.className='btn alt';
   remove.textContent=form.dataset.removeOne;remove.setAttribute('aria-label',format('removeLabel',{filename:file.name}));
   remove.disabled=busy;
   remove.addEventListener('click',()=>{if(busy)return;files.splice(index,1);warn(null);refresh();add.focus();});
   item.append(info,remove);list.append(item);
  });
  list.scrollTop=scrollTop;
  button.disabled=!active||!token||busy||!ok;return ok;
 }
 add.addEventListener('click',()=>{if(!busy)input.click();});
 input.addEventListener('change',()=>{
  const batch=Array.from(input.files||[]);input.value='';
  if(busy||!batch.length)return;
  const combined=files.concat(batch);
  if(!valid(combined)){warn('notAdded');return;}
  files=combined;warn(null);refresh();
 });
 clear.addEventListener('click',()=>{if(busy)return;files=[];input.value='';warn(null);refresh();add.focus();});
 function reset(){token='';refresh();if(widget!==null)try{window.turnstile.reset(widget);}catch{message('unavailable');}}
 function fail(){token='';refresh();message('unavailable');}
 function encode(file){return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onerror=()=>reject(Error('file'));reader.onload=()=>{const result=String(reader.result),i=result.indexOf(',');if(i<0){reject(Error('encoding'));return;}resolve({name:file.name,data:result.slice(i+1)});};reader.readAsDataURL(file);});}
 form.addEventListener('submit',async e=>{
  e.preventDefault();const batch=selected();if(!active||busy||!token||!valid(batch))return;
  const data=new FormData(form),subject=data.get('subject'),text=data.get('message');
  if(typeof subject!=='string'||!subject.trim()||subject.length>200||/[\x00-\x1f\x7f-\x9f\u2028\u2029]/.test(subject)||typeof text!=='string'||!text.trim()||text.length>4000){message('fields');return;}
  busy=true;refresh();message('sending');
  try{
   const attachments=[];
   for(const file of batch)attachments.push(await encode(file));
   const res=await fetch(form.dataset.endpoint,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({subject:subject.trim(),reply:data.get('reply').trim(),message:text.trim(),token,attachments}),credentials:'omit',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(25000)});
   const out=await res.json();
   if(res.ok&&out.code==='ACCEPTED'){form.reset();files=[];warn(null);message('accepted');}
   else if(res.status===429)message('rate');
   else if(res.status===413||out.code==='ATTACHMENT_LIMIT')message('limit');
   else if(out.code==='ATTACHMENT_REJECTED')message('attachment');
   else if(out.code==='INVALID'||out.code==='CHALLENGE')message('invalid');
   else message('uncertain');
  }catch{message('uncertain');}
  finally{busy=false;reset();}
 });
 refresh();if(!active)return;
 window.wwfContactReady=()=>{
  try{widget=window.turnstile.render('#contact-challenge',{sitekey:form.dataset.sitekey,action:'wwf_contact',callback:t=>{token=t;refresh();},'expired-callback':reset,'error-callback':fail});refresh();}
  catch{fail();}
 };
 const script=document.createElement('script');script.src='https://challenges.cloudflare.com/turnstile/v0/api.js?onload=wwfContactReady&render=explicit';script.async=true;script.onerror=fail;document.head.append(script);
})();
