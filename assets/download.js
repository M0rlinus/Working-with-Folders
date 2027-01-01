(function(){
 "use strict";
 document.querySelectorAll('button[data-copy]').forEach(button=>{
  button.addEventListener('click',async()=>{
   const code=document.getElementById('hash-'+button.dataset.copy);
   const status=document.getElementById('status-'+button.dataset.copy);
   let copied=false;
   try{if(navigator.clipboard&&navigator.clipboard.writeText){await navigator.clipboard.writeText(code.textContent);copied=true;}}catch(_){}
   if(!copied){
    try{const selection=window.getSelection(),range=document.createRange();range.selectNodeContents(code);selection.removeAllRanges();selection.addRange(range);copied=document.execCommand('copy');if(copied)selection.removeAllRanges();}catch(_){}
   }
   status.textContent=copied?(button.dataset.copied||'Copied.'):(button.dataset.copyFailed||'Select the SHA-256 value and copy it manually.');
  });
 });
})();
