/* Rental calculator. compute() is plain arithmetic so it can be tested on its own. */
function compute(i){
  var loan=i.price*(1-i.down/100),r=i.rate/1200,n=i.term*12;
  var pay=loan<=0?0:(r===0?loan/n:loan*r/(1-Math.pow(1+r,-n)));
  var gross=i.rent*12,income=gross*(1-i.vacancy/100);
  var opex=i.taxes+i.insurance+i.hoa*12+gross*(i.maint/100)+income*(i.mgmt/100)+i.other;
  var noi=income-opex,debt=pay*12,cash=i.price-loan+i.price*i.closing/100+i.reno;
  return{loan:loan,payment:pay,income:income,opex:opex,noi:noi,cashflow:noi-debt,cash:cash,
    cap:i.price>0?noi/i.price*100:null,coc:cash>0?(noi-debt)/cash*100:null};
}
if(typeof module!=='undefined')module.exports=compute;
if(typeof document!=='undefined')(function(){
  var f=document.getElementById('calc');if(!f)return;
  var money=function(v){return(v<0?'-$':'$')+Math.abs(Math.round(v)).toLocaleString('en-US');},pct=function(v){return v===null?'n/a':v.toFixed(1)+'%';},last='';
  function run(){
    var i={},bad=false;
    f.querySelectorAll('input').forEach(function(x){var v=x.value.trim()===''?0:Number(x.value.replace(/[$,%\s]/g,''));var no=!isFinite(v)||v<0||!!(x.dataset.max&&v>+x.dataset.max);x.setAttribute('aria-invalid',no);if(no)bad=true;i[x.name]=v;});
    if(!i.term||!i.price)bad=true;
    var msg=document.getElementById('calcMsg');msg.textContent=bad?'Check the highlighted numbers. Price and loan term are needed, percentages run from 0 to 100, and nothing can be negative.':'';
    var o=bad?null:compute(i),S=function(id,v){document.getElementById(id).textContent=v;};
    S('oPay',o?money(o.payment):'–');S('oNoi',o?money(o.noi):'–');S('oCf',o?money(o.cashflow/12):'–');S('oCfy',o?money(o.cashflow):'–');S('oCap',o?pct(o.cap):'–');S('oCoc',o?pct(o.coc):'–');S('oCash',o?money(o.cash):'–');S('oExp',o?money(o.opex):'–');
    last=o?'Price '+money(i.price)+', down '+i.down+'%, rate '+i.rate+'%, renovation '+money(i.reno)+', rent '+money(i.rent)+'/mo. NOI '+money(o.noi)+', cash flow '+money(o.cashflow/12)+'/mo, cap rate '+pct(o.cap)+', cash-on-cash '+pct(o.coc):'';
    var h=document.getElementById('calcSummary');if(h)h.value=last;
  }
  f.addEventListener('input',run);f.addEventListener('submit',function(e){e.preventDefault();});run();
})();
