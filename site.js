/* Homepage, Buy, Sell, Areas, Land Value, Resources and About pages. */
// Links to sections that used to be on the homepage go to their new page.
(function(){
  if(!document.getElementById('heroAddr'))return;
  var M={'#buyers':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/buy/index.html','#buy':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/buy/index.html#review','#resources':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/buy/index.html#know','#search':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/buy/index.html#search','#sellers':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/sell/index.html#how','#listings':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/sell/index.html#home-value','#neighborhoods':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/areas/index.html','#areas':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/areas/index.html#towns','#land-value':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/land-value/index.html','#golddirt':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/land-value/index.html','#knowledge':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/resources/index.html','#about':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/about/index.html','#philosophy':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/about/index.html#philosophy','#reviews':'/andrewhillnc/andrewhillnc.github.io/house-first-preview/about/index.html#reviews'};
  function go(){if(M[location.hash])location.replace(M[location.hash]);}
  go();addEventListener('hashchange',go);
  // The address goes to the Sell page through this browser tab only, never in the web address.
  document.getElementById('heroAddr').addEventListener('submit',function(e){
    e.preventDefault();try{sessionStorage.setItem('ah-address',document.getElementById('heroA').value.trim());}catch(x){}
    location.href='/andrewhillnc/andrewhillnc.github.io/house-first-preview/sell/index.html#home-value';
  });
})();
(function(){
  var a=document.getElementById('sellAddress');if(!a)return;
  try{var v=sessionStorage.getItem('ah-address');if(v){a.value=v;sessionStorage.removeItem('ah-address');var n=a.form.querySelector('[name=name]');n.focus({preventScroll:true});}}catch(x){}
})();
// Questions: search, category buttons and related links
(function(){
  var search=document.getElementById('faqSearch');if(!search)return;
  var faqs=[].slice.call(document.querySelectorAll('.faq')),none=document.getElementById('noResults');
  function apply(){var t=search.value.trim().toLowerCase(),c=0;faqs.forEach(function(f){var ok=!t||(f.dataset.q+' '+f.querySelector('.q-t').textContent).toLowerCase().indexOf(t)>-1;f.style.display=ok?'':'none';if(ok)c++;});none.style.display=c?'none':'block';}
  search.addEventListener('input',apply);
  document.querySelectorAll('.cat-btn').forEach(function(b){b.addEventListener('click',function(){document.querySelectorAll('.cat-btn').forEach(function(x){x.classList.remove('active');});b.classList.add('active');var c=b.dataset.cat;document.querySelectorAll('.faq-section').forEach(function(s){s.style.display=(c==='all'||s.dataset.section===c)?'':'none';});apply();});});
  document.querySelectorAll('a[data-jump]').forEach(function(a){
    a.tabIndex=0;a.setAttribute('role','link');
    function go(){var t=a.getAttribute('data-jump').toLowerCase(),m=faqs.filter(function(f){return f.querySelector('.q-t').textContent.trim().toLowerCase()===t;})[0];if(m){document.querySelector('.cat-btn[data-cat=all]').click();search.value='';apply();m.open=true;m.scrollIntoView({block:'start'});m.querySelector('summary').focus({preventScroll:true});}}
    a.addEventListener('click',go);a.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();go();}});
  });
})();
// Lead forms go to Andrew's email through FormSubmit
document.querySelectorAll('form.lead-form').forEach(function(f){
  var status=f.querySelector('.lf-status'),btn=f.querySelector('button[type=submit]'),busy=false;
  function el(n){return f.querySelector('[name="'+n+'"]');}
  function bad(n,msg){var x=el(n);x.classList.add('bad');x.setAttribute('aria-invalid','true');var d=x.closest('details');if(d)d.open=true;status.className='lf-status err';status.textContent=msg;x.focus();if(typeof gtag==='function')gtag('event','form_error',{form_id:btn.dataset.event,reason:'validation',page_path:location.pathname});return false;}
  function check(){
    f.querySelectorAll('.bad').forEach(function(x){x.classList.remove('bad');x.removeAttribute('aria-invalid');});status.textContent='';status.className='lf-status';
    var a=el('address'),ph=el('phone').value.trim(),em=el('email').value.trim(),pr=el('preferred_contact').value;
    if(a&&!a.value.trim())return bad('address','Enter the property address.');
    if(!el('name').value.trim())return bad('name','Enter your name.');
    if(!ph&&!em)return bad('phone','Enter a phone number or an email so I can reply.');
    if(ph&&ph.replace(/\D/g,'').length<10)return bad('phone','Check the phone number. It should have 10 digits.');
    if(em&&!/^\S+@\S+\.\S+$/.test(em))return bad('email','Check the email address.');
    if((pr==='Call'||pr==='Text')&&!ph)return bad('phone','To get a '+pr.toLowerCase()+', add a phone number. Or choose "Email me" under Add details.');
    if(pr==='Email'&&!em)return bad('email','Add an email address, or choose a call or text instead.');
    return true;
  }
  f.addEventListener('submit',function(e){
    e.preventDefault();if(busy||!check())return;
    // The spam check rejects anything sent in the first 3 seconds, so a fast real person waits a moment instead of being dropped.
    var wait=3600-performance.now();
    if(wait>0){busy=true;btn.disabled=true;setTimeout(function(){busy=false;btn.disabled=false;send();},wait);}else send();
  });
  function send(){
    var data=new FormData(f);if(data.get('_honey'))return;
    var done=function(t){f.querySelectorAll('label,.lf-row,.lf-hint,.more,button,.lf-note').forEach(function(x){x.style.display='none';});status.className='lf-status';status.textContent=t;};
    if(window.ahIsSpam&&window.ahIsSpam(f,data)){if(typeof gtag==='function')gtag('event','spam_blocked',{form_id:btn.dataset.event,page_path:location.pathname});return done("Received. If it's urgent, call or text me at 984-464-7329.");}
    if(!data.get('preferred_contact'))data.set('preferred_contact',el('phone').value.trim()?'No preference':'Email');
    var label=btn.textContent;busy=true;btn.disabled=true;btn.textContent='Sending…';
    Promise.resolve({ok:true,json:function(){return Promise.resolve({});}}).then(function(r){if(!r.ok)throw 0;return r.json().catch(function(){return{};});}).then(function(j){
      if(String(j.success)==='false')throw 0;done("PREVIEW ONLY, nothing was sent. Visitors will see: Got it. I'll reach out shortly. If it's urgent, call or text me at 984-464-7329.");
      if(typeof gtag==='function')gtag('event','generate_lead',{form_id:btn.dataset.event,page_path:location.pathname});
    }).catch(function(){
      busy=false;btn.disabled=false;btn.textContent=label;if(typeof gtag==='function')gtag('event','form_error',{form_id:btn.dataset.event,reason:'send_failed',page_path:location.pathname});
      var p=[];data.forEach(function(v,k){if(k.charAt(0)!=='_'&&v)p.push(k.replace('_',' ')+': '+v);});
      status.className='lf-status err';status.textContent="That didn't go through. ";var a=document.createElement('a');a.href='mailto:andrew.hill@dashnc.com?subject=Website%20lead&body='+encodeURIComponent(p.join('\n'));a.textContent='Send it by email instead';status.appendChild(a);
    });
  }
});
