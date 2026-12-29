'use strict';
const $ = (s, root=document) => root.querySelector(s);
const all = (s, root=document) => [...root.querySelectorAll(s)];
const theme=$('#theme'), html=document.documentElement;
function updateTheme(){
  theme.title=html.dataset.theme==='dark'?'Switch to light mode':'Switch to dark mode';
  theme.setAttribute('aria-label',theme.title);
}
updateTheme();
theme.onclick=()=>{
  html.dataset.theme=html.dataset.theme==='dark'?'light':'dark';
  try{localStorage.setItem('zw-theme',html.dataset.theme)}catch{}
  updateTheme();
};
const menu=$('#menu'), nav=$('#navigation');
function setMenu(open){
  menu.setAttribute('aria-expanded',String(open));
  $('span',menu).textContent=open?'Close':'Menu';
  nav.classList.toggle('open',open);
  if(open)$('a',nav).focus();
}
menu.onclick=()=>setMenu(!nav.classList.contains('open'));
document.addEventListener('click',ev=>{if(!menu.contains(ev.target))setMenu(false)});
document.addEventListener('keydown',ev=>{
  if(ev.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus()}
});
document.addEventListener('focusin',ev=>{if(!ev.target.closest('.topbar'))setMenu(false)});
all('[data-dismiss]').forEach(btn=>btn.onclick=()=>btn.closest('dialog').close());
all('dialog').forEach(box=>box.onclick=e=>{
  const r=box.getBoundingClientRect();if(e.target===box&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))box.close();
});
all('[data-figure]').forEach(link=>link.onclick=e=>{
  if(!window.HTMLDialogElement)return;
  e.preventDefault();
  const box=$('.viewer'),fig=link.closest('figure');
  $('.viewer-art',box).replaceChildren(link.firstElementChild.cloneNode(true));
  $('h2',box).textContent=$('figcaption',fig).lastChild.textContent.trim();
  $('p',box).textContent=$('.description',fig).textContent;
  box.showModal();
});
let timer;
document.addEventListener('click',async event=>{
  const button=event.target.closest('.copy');
  if(!button)return;
  const text=button.dataset.copy;
  try{await navigator.clipboard.writeText(text)}
  catch{
    const box=$('.copy-fallback'),field=$('textarea',box);
    field.value=text;box.showModal();field.select();return;
  }
  clearTimeout(timer);
  const status=button.closest('dialog')?$('.dialog-message'):$('#message');
  all('.done').forEach(b=>b.classList.remove('done'));
  button.classList.add('done');status.textContent='Copied to clipboard';
  timer=setTimeout(()=>{status.textContent='';button.classList.remove('done')},1800);
});
if($('#publications'))initArchive();
function initArchive(){
 const tabs=all('[data-view]'),groups=all('.collection'),q=$('[name=q]'),sel=$('[name=selected]');
 const [role,topic,year,status]=all('select'), controls=[role,topic,year,status];
 let group;
 function reset(){
   controls.forEach(c=>c.value='');q.value='';sel.checked=false;
 }
 function show(id){
   reset();
   group=groups.find(g=>g.id===id||all('.record',g).some(row=>row.id===id))||groups[0];
   groups.forEach(g=>g.hidden=g!==group);
   tabs.forEach(t=>{if(t.dataset.view===group.id)t.setAttribute('aria-current','true');else t.removeAttribute('aria-current')});
   const ip=group.id==='patents';
   role.parentElement.hidden=sel.parentElement.hidden=ip;
   year.parentElement.hidden=group.id!=='published';
   status.parentElement.hidden=group.id!=='manuscripts';
   all('option',topic).forEach(o=>o.hidden=ip&&!['','storage','sustainability'].includes(o.value));
   q.placeholder=ip?'Search title, inventor or number':'Search by title, author or DOI';
   apply();
 }
 function apply(){
   const words=q.value.toLowerCase().trim().split(/\s+/);
   const tags=[role.value,topic.value,sel.checked?'selected':''].filter(Boolean);
   controls.forEach(c=>c.parentElement.classList.toggle('active-filter',!!c.value));
   let count=0;
   for(const row of all('.record',group)){
     const d=row.dataset;
     const source=(row.textContent+' '+(d.doi||'')).toLowerCase();
     row.hidden=!(tags.every(t=>d.tags.split(' ').includes(t))&&(!year.value||year.value===d.year)&&(!status.value||status.value===d.status)&&words.every(w=>source.includes(w)));
     if(!row.hidden)count++;
   }
   const noun={published:'paper',manuscripts:'manuscript',patents:'filing'}[group.id];
   $('#count').textContent=count+' '+noun+(count===1?'':'s');
   $('.empty').hidden=count>0;
   $('.filters .clear').hidden=!(q.value||tags.length||year.value||status.value);
 }
 function route(){
   const id=location.hash.slice(1);
   show(id);
   const row=document.getElementById(id);
   if(row?.classList.contains('record'))requestAnimationFrame(()=>row.scrollIntoView({block:'start'}));
   else if(groups.includes(row)||!id)window.scrollTo(0,0);
 }
 tabs.forEach(t=>t.onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey)return;
   e.preventDefault();
   if(location.hash===t.hash)route();else location.hash=t.hash;
 });
 window.addEventListener('hashchange',()=>{if(!['#top','#main'].includes(location.hash))route()});
 route();
 [...controls,sel,q].forEach(c=>c.addEventListener('input',apply));
 all('.clear').forEach(b=>b.onclick=()=>{reset();apply();q.focus()});
 const cites=JSON.parse($('#citations').textContent),box=$('#citation');
 let active;
 function format(type){
   const text=cites[active][type];
   $('pre',box).textContent=text;
   $('.copy',box).dataset.copy=text;
   all('[data-format]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.format===type)));
   $('.dialog-message').textContent='';
   $('.copy',box).classList.remove('done');
 }
 all('[data-format]').forEach(b=>b.onclick=()=>format(b.dataset.format));
 all('.cite').forEach(b=>b.onclick=()=>{
   active=b.closest('article').id;
   const download=$('.bib-download');
   download.href='data:application/x-bibtex;charset=utf-8,'+encodeURIComponent(cites[active].bib);
   download.download=active+'.bib';
   $('#cite-title').textContent=group.id==='published'?'Cite this paper':'Cite this preprint';
   format('text');box.showModal();
 });
}

const animationViewer = $('.animation-viewer');
if (animationViewer) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const inView = new Set();
  const links = all('.animation-open');
  let active = null;
  function syncAnimations() {
    for (const link of links) {
      const video = link === active ? $('video',animationViewer) : $('video',link);
      const play = active ? link === active : inView.has(link) && !motion.matches;
      if (!play || document.hidden) video.pause();
      else if (video.paused) {
        video.muted = true;
        video.play().catch(() => {});
      }
    }
  }
  const observer = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.intersectionRatio >= .25) inView.add(entry.target);
      else inView.delete(entry.target);
    }
    syncAnimations();
  }, {threshold: .25}) : null;
  for (const link of links) {
    if (observer) observer.observe(link);
    else inView.add(link);
    link.addEventListener('click', event => {
      if (!animationViewer.showModal || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      if (active) return;
      active = link;
      const video = $('video',link);
      $('h2',animationViewer).textContent = video.getAttribute('aria-label');
      $('#viewer-note').textContent = $('figcaption',link.closest('figure')).textContent;
      link.style.backgroundImage = 'url("' + video.poster + '")';
      $('.viewer-art',animationViewer).append(video);
      animationViewer.showModal();
      syncAnimations();
    });
  }
  animationViewer.addEventListener('close', () => {
    active.prepend($('video',animationViewer));
    active.style.backgroundImage = '';
    active.focus({preventScroll:true});
    active = null;
    syncAnimations();
  });
  document.addEventListener('visibilitychange',syncAnimations);
  motion.addEventListener('change',syncAnimations);
  syncAnimations();
}
