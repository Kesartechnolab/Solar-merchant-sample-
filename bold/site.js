{
 const $=id=>document.getElementById(id);
 const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const menu=$('menu'),nav=$('nav');
 if(menu&&nav){
  const close=()=>{nav.classList.remove('open');menu.setAttribute('aria-expanded','false');menu.setAttribute('aria-label','Open menu')};
  menu.addEventListener('click',()=>{const o=nav.classList.toggle('open');menu.setAttribute('aria-expanded',o);menu.setAttribute('aria-label',o?'Close menu':'Open menu')});
  nav.addEventListener('click',e=>{if(e.target.closest('a'))close()});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){close();menu.focus()}});
 }
 const yr=$('yr');if(yr)yr.textContent=new Date().getFullYear();
 const opts=$('opts');
 const O=['Home','Battery','Business','Apartment','Off-grid','Service','Finance'],ON={Home:'Home solar',Battery:'A battery',Business:'Commercial',Apartment:'Apartment block','Off-grid':'Off-grid',Service:'Maintenance',Finance:'Finance or rebates'};
 if(opts)opts.innerHTML=O.map((o,i)=>`<label><input type="radio" name="interest" id="o-${i}" value="${esc(o)}"${i===0?' checked':''}><span>${esc(ON[o])}</span></label>`).join('');
 const f=$('qf'),done=$('qdone');
 if(f&&done){
  const rules={'q-name':v=>v.trim().length>=2||'Please enter your name.','q-phone':v=>/^[+\d][\d\s()-]{7,18}$/.test(v.trim())||'Please enter a valid phone number.','q-email':v=>/^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/.test(v.trim())||'Please enter a valid email.','q-pc':v=>/^\d{4}$/.test(v.trim())||'Australian postcodes have 4 digits.'};
  const check=id=>{const el=$(id),out=f.querySelector(`[data-for="${id}"]`);const r=id==='q-ok'?(el.checked||'Please tick to agree.'):rules[id](el.value);const ok=r===true;out.textContent=ok?'':r;el.setAttribute('aria-invalid',!ok);return ok};
  Object.keys(rules).forEach(id=>$(id).addEventListener('blur',()=>check(id)));
  f.addEventListener('submit',e=>{e.preventDefault();const bad=[...Object.keys(rules),'q-ok'].filter(id=>!check(id));if(bad.length){$(bad[0]).focus();return}
   done.textContent='Thanks, '+$('q-name').value.trim().split(/\s+/)[0]+'. This is a design sample, so nothing was sent. On the live site your enquiry goes straight to the Solar Merchants team.';done.hidden=false;f.reset();const o0=$('o-0');if(o0)o0.checked=true});
 }
}
