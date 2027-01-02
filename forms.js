/* One handler for every form.lead-form.
   Messages are only sent from the live domain. Anywhere else (a preview, a test server)
   the form runs the same checks and shows the confirmation, and nothing leaves the browser. */
(function(){
  var LIVE=/(^|\.)andrewhillrealtor\.com$/.test(location.hostname);
  function ev(n,p){p.page_path=location.pathname;if(typeof gtag==='function')gtag('event',n,p);}
  document.querySelectorAll('form.lead-form').forEach(function(f){
    var btn=f.querySelector('button[type="submit"]'),st=f.querySelector('.lf-status'),id=(btn&&btn.dataset.event)||f.id||'lead_form',busy=false;
    function done(t){f.querySelectorAll('input,textarea,select,button,label,details,.lf-row,.lf-note,.lf-hint').forEach(function(x){x.style.display='none';});st.className='lf-status ok';st.textContent=t;st.tabIndex=-1;st.focus();}
    function name(x){var l=x.labels&&x.labels[0],s=l?(l.firstChild.textContent||l.textContent):(x.getAttribute('aria-label')||x.name);return s.replace(/\s*\(.*\)\s*$/,'').trim();}
    // Says in words what is missing, marks the fields and moves to the first one.
    function check(){
      var bad=[],msg=[];
      f.querySelectorAll('[aria-invalid=true]').forEach(function(x){x.removeAttribute('aria-invalid');x.removeAttribute('aria-describedby');});
      f.querySelectorAll('input[required],textarea[required],select[required]').forEach(function(x){if(!x.value.trim()){bad.push(x);msg.push('Fill in “'+name(x)+'”.');}});
      var c=[].slice.call(f.querySelectorAll('[data-one-of]'));
      if(c.length&&!c.some(function(x){return x.value.trim();})){bad=bad.concat(c);msg.push('Add a phone number or an email so I can reply.');}
      f.querySelectorAll('input[type=email]').forEach(function(x){if(x.value.trim()&&!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(x.value.trim())){bad.push(x);msg.push('Check the email address.');}});
      f.querySelectorAll('input[type=tel]').forEach(function(x){var d=x.value.replace(/\D/g,'');if(x.value.trim()&&d.length<10){bad.push(x);msg.push('Check the phone number. It needs 10 digits.');}});
      if(!bad.length){st.className='lf-status';st.textContent='';return true;}
      if(!st.id)st.id='lfs'+(++window.ahFormN||(window.ahFormN=1));
      st.className='lf-status err';st.textContent=msg.join(' ');bad.forEach(function(x){x.setAttribute('aria-invalid','true');x.setAttribute('aria-describedby',st.id);});
      btn.parentNode.insertBefore(st,btn);bad[0].focus();ev('form_error',{form_id:id,reason:'validation'});return false;
    }
    f.addEventListener('submit',function(e){
      e.preventDefault();if(busy)return;
      if(!check())return;
      var d=new FormData(f);if(d.get('_honey'))return;
      // Anything that looks like spam is still delivered, with a note in the subject line.
      if(window.ahIsSpam&&window.ahIsSpam(f,d)){d.set('_subject','[Possible spam] '+(d.get('_subject')||'Website message'));ev('spam_flagged',{form_id:id});}
      var ok=(f.dataset.done||'Your message was sent to Andrew. He replies himself, within one business day.')+' For anything urgent, call or text 984-464-7329.';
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
