/* Menu used on every page. */
(function(){
  var b=document.getElementById('menuBtn'),n=document.getElementById('navLinks');if(!b||!n)return;
  function set(o){n.classList.toggle('open',o);b.setAttribute('aria-expanded',o);b.textContent=o?'Close':'Menu';}
  b.addEventListener('click',function(){set(!n.classList.contains('open'));});
  n.addEventListener('click',function(e){if(e.target.closest('a'))set(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&n.classList.contains('open')){set(false);b.focus();}});
  document.addEventListener('click',function(e){if(!e.target.closest('header.sh'))set(false);});
  n.querySelectorAll('a:not(.sh-contact)').forEach(function(a){if(a.pathname===location.pathname)a.setAttribute('aria-current','page');});
})();
/* Old homepage section links go to the page that now holds the section. */
(function(){
  if(location.pathname!=='/')return;
  var M={'#buyers':'/buy/','#buy':'/buy/#review','#resources':'/buy/#know','#search':'/buy/#search','#sellers':'/sell/#how','#listings':'/sell/#home-value','#neighborhoods':'/areas/','#areas':'/areas/#towns','#land-value':'/land-value/','#golddirt':'/land-value/','#knowledge':'/resources/','#about':'/about/','#philosophy':'/about/#philosophy','#reviews':'/about/#reviews'};
  function go(){if(M[location.hash])location.replace(M[location.hash]);}
  go();addEventListener('hashchange',go);
})();
