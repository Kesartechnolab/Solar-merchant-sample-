{
 const $=id=>document.getElementById(id);
 const menu=$('menu'),nav=$('nav');
 if(menu&&nav){
  menu.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o);menu.setAttribute('aria-label',o?'Close menu':'Open menu')});
  nav.addEventListener('click',e=>{if(e.target.closest('a')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')}});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu');menu.focus()}});
 }
 const yr=$('yr');if(yr)yr.textContent=new Date().getFullYear();
 const io='IntersectionObserver' in window?new IntersectionObserver(es=>es.forEach(x=>{if(x.isIntersecting){x.target.classList.add('in');io.unobserve(x.target)}}),{rootMargin:'0px 0px -8% 0px'}):null;
 document.querySelectorAll('.fade').forEach(el=>io?io.observe(el):el.classList.add('in'));
 const f=$('qf'),done=$('qdone');
 if(f&&done){
  const rules={'q-name':v=>v.trim().length>=2||'Please enter your name.','q-phone':v=>/^[+\d][\d\s()-]{7,18}$/.test(v.trim())||'Please enter a valid phone number.','q-email':v=>/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v.trim())||'Please enter a valid email.','q-pc':v=>/^\d{4}$/.test(v.trim())||'Australian postcodes have 4 digits.'};
  const check=id=>{const el=$(id),out=f.querySelector(`[data-for="${id}"]`);const r=id==='q-ok'?(el.checked||'Please tick to agree.'):rules[id](el.value);const ok=r===true;out.textContent=ok?'':r;el.setAttribute('aria-invalid',!ok);return ok};
  Object.keys(rules).forEach(id=>$(id).addEventListener('blur',()=>check(id)));
  f.addEventListener('submit',e=>{e.preventDefault();const bad=[...Object.keys(rules),'q-ok'].filter(id=>!check(id));if(bad.length){$(bad[0]).focus();return}
   done.textContent='Thanks, '+$('q-name').value.trim().split(/\s+/)[0]+'. This is a design sample, so nothing was sent. On the live site your enquiry goes straight to the Solar Merchants team.';done.hidden=false;f.reset()});
 }
}
