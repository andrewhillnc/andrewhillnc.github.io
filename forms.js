/* One handler for every form.lead-form.
   Messages are only sent from the live domain. Anywhere else (a preview, a test server)
   the form runs the same checks and shows the confirmation, and nothing leaves the browser. */
(function(){
  var LIVE=/(^|\.)andrewhillrealtor\.com$/.test(location.hostname);
  function ev(n,p){p.page_path=location.pathname;if(typeof gtag==='function')gtag('event',n,p);}
  document.querySelectorAll('form.lead-form').forEach(function(f){
    var btn=f.querySelector('button[type="submit"]'),st=f.querySelector('.lf-status'),id=(btn&&btn.dataset.event)||f.id||'lead_form',busy=false;
    function done(t){f.querySelectorAll('input,textarea,select,button,label,details,.lf-row,.lf-note,.lf-hint').forEach(function(x){x.style.display='none';});st.className='lf-status ok';st.textContent=t;st.tabIndex=-1;st.focus();}
    f.addEventListener('submit',function(e){
      e.preventDefault();if(busy)return;
      if(window.ahValidateLeadForm?!window.ahValidateLeadForm(f):!f.reportValidity())return;
      var d=new FormData(f);if(d.get('_honey'))return;
      // Anything that looks like spam is still delivered, with a note in the subject line.
      if(window.ahIsSpam&&window.ahIsSpam(f,d)){d.set('_subject','[Possible spam] '+(d.get('_subject')||'Website message'));ev('spam_flagged',{form_id:id});}
      var ok=(f.dataset.done||'Your message was sent to Andrew. He replies himself, usually the same day.')+' For anything urgent, call or text 984-464-7329.';
      if(!LIVE){done('Preview only: nothing was sent. On the live site this message reads: “'+ok+'”');return;}
      var label=btn.textContent;busy=true;btn.disabled=true;btn.textContent='Sending…';
      fetch(f.action,{method:'POST',body:d,headers:{Accept:'application/json'}}).then(function(r){if(!r.ok)throw 0;return r.json().catch(function(){return{};});}).then(function(j){
        if(String(j.success)==='false')throw 0;done(ok);ev('generate_lead',{form_id:id});
      }).catch(function(){
        busy=false;btn.disabled=false;btn.textContent=label;ev('form_error',{form_id:id,reason:'send_failed'});
        var p=[];d.forEach(function(v,k){if(k.charAt(0)!=='_'&&v)p.push(k.replace(/_/g,' ')+': '+v);});
        st.className='lf-status err';st.textContent='That did not go through. ';var a=document.createElement('a');
        a.href='mailto:andrew.hill@dashnc.com?subject=Website%20message&body='+encodeURIComponent(p.join('\n'));a.textContent='Send it by email instead';st.appendChild(a);
      });
    });
  });
})();
