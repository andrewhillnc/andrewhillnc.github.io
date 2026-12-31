/* Menu used on every page. */
(function(){
  var b=document.getElementById('menuBtn'),n=document.getElementById('navLinks');if(!b||!n)return;
  function set(o){n.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';}
  b.addEventListener('click',function(){set(!n.classList.contains('open'));});
  n.addEventListener('click',function(e){if(e.target.closest('a'))set(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&n.classList.contains('open')){set(false);b.focus();}});
  document.addEventListener('click',function(e){if(!e.target.closest('header.sh'))set(false);});
  n.querySelectorAll('a').forEach(function(a){if(a.getAttribute('href')===location.pathname)a.setAttribute('aria-current','page');});
})();
/* Phone contact button: closes after a choice, a tap elsewhere or Escape. */
(function(){
  var d=document.querySelector('details.ah-bar');if(!d)return;var s=d.querySelector('summary');
  d.addEventListener('toggle',function(){s.textContent=d.open?'Close':'Contact Andrew';});
  document.addEventListener('click',function(e){if(d.open&&(!d.contains(e.target)||e.target.closest('.ah-opts a')))d.open=false;});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&d.open){d.open=false;s.focus();}});
})();
