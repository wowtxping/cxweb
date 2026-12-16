/* Progressive motion: content stays readable without JavaScript or animation support. */
(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const seen = new WeakSet();
  const active = new Set();
  let observer;
  let frame = 0;
  const progress = document.createElement('div');
  progress.className = 'reading-progress';
  progress.setAttribute('aria-hidden', 'true');
  document.body.append(progress);
  const animate = (element, frames, options) => {
    if (reduced.matches || !element.animate) return;
    const animation = element.animate(frames, options);
    active.add(animation);
    animation.onfinish = animation.oncancel = () => active.delete(animation);
  };
  function reveal(element) {
    if (seen.has(element)) return;
    seen.add(element);
    element.querySelectorAll('.market-track > span').forEach(bar => {
      animate(bar, [{transform:'scaleX(0)'}, {transform:'scaleX(1)'}], {
        duration:1500, easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards'
      });
    });
    const siblings = element.parentElement?.children;
    const index = siblings ? [...siblings].indexOf(element) : 0;
    animate(element, [{opacity:0, transform:'translateY(24px)'}, {opacity:1, transform:'translateY(0)'}], {
      duration:850, delay:Math.min(index,3)*65, easing:'cubic-bezier(.22,1,.36,1)', fill:'backwards'
    });
  }
  function observeContent() {
    if (reduced.matches || !observer) return;
    document.querySelectorAll('.home-manifesto > *, .home-numbers > div, .section-heading, .editorial-card, .craft-copy, .home-closing, .page-intro > *, .facts > div, .about-heading, .about-grid > *, .collection-row-heading, .green-stats > div, .standards > div, .market > div, .customers, .contact-top, .contact-details > div, .cooperation-intro > *, .phase-heading, .cooperation-steps li, .responsibility-lead > *, .energy-section > *, .standards-intro, .standards-heading, .standard-card, .news-image, .news-copy').forEach(el => {
      if (!seen.has(el)) observer.observe(el);
    });
  }
  if ('IntersectionObserver' in window) {
    observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { reveal(entry.target); observer.unobserve(entry.target); }
    }), {threshold:0.08});
  }
  function tick() {
    frame = 0;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.transform = `scaleX(${max > 0 ? Math.min(1,Math.max(0,scrollY/max)) : 0})`;
    const media = document.querySelector('.loom-scenes');
    if (media) media.style.translate = !reduced.matches && fine.matches ? `0 ${Math.min(scrollY,800)*.085}px` : '';
  }
  function schedule() { if (!frame) frame=requestAnimationFrame(tick); }
  addEventListener('scroll',schedule,{passive:true});
  addEventListener('resize',schedule,{passive:true});
  document.addEventListener('pointermove',e=>{
    if(reduced.matches || !fine.matches) return;
    const card=e.target.closest('.editorial-card');
    if(!card) return;
    const box=card.getBoundingClientRect();
    card.style.setProperty('--tilt',`${((e.clientX-box.left)/box.width-.5)*2}deg`);
  },{passive:true});
  document.querySelectorAll('.editorial-card').forEach(card=>card.addEventListener('pointerleave',()=>card.style.removeProperty('--tilt')));
  function preferenceChanged() {
    document.documentElement.classList.toggle('motion-reduced',reduced.matches);
    if(reduced.matches) {
      active.forEach(animation=>animation.cancel());
      observer?.disconnect();
      document.querySelectorAll('.editorial-card').forEach(card=>card.style.removeProperty('--tilt'));
    } else observeContent();
    schedule();
  }
  reduced.addEventListener('change',preferenceChanged);
  fine.addEventListener('change',schedule);
  preferenceChanged();
  const hero = document.querySelector('.loom-hero');
  if (hero) {
    const scenes = [...hero.querySelectorAll('.loom-scenes img')];
    const controls = hero.querySelector('.scene-controls');
    let index = 0;
    controls.hidden = false;
    function changeScene(delta) {
      index = (index + delta + scenes.length) % scenes.length;
      scenes.forEach((image, i) => image.classList.toggle('current', i === index));
      hero.dataset.scene = index;
      controls.querySelector('output').textContent = String(index + 1).padStart(2, '0');
      controls.style.setProperty('--scene', index);
    }
    controls.querySelector('[data-prev]').onclick = () => changeScene(-1);
    controls.querySelector('[data-next]').onclick = () => changeScene(1);
    enableSwipe(hero, changeScene);
    hero.querySelectorAll('.loom-copy > *, .loom-base').forEach((el, i) => {
      animate(el, [{opacity:0, transform:'translateY(18px)'}, {opacity:1, transform:'none'}],
        {duration:820, delay:70+i*90, easing:'cubic-bezier(.2,.75,.25,1)', fill:'backwards'});
    });
  }

  function enableSwipe(element, slide) {
    let start;
    element.addEventListener('touchstart', e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    element.addEventListener('touchend', e => {
      if (!start) return;
      const dx = e.changedTouches[0].clientX - start.clientX;
      const dy = e.changedTouches[0].clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(48, Math.abs(dy)*1.7)) slide(dx < 0 ? 1 : -1);
    }, {passive:true});
  }

  const labels = {
    en:['Previous image','Next image','Close'], zh:['上一张','下一张','关闭'],
    fr:['Image précédente','Image suivante','Fermer'], de:['Vorheriges Bild','Nächstes Bild','Schließen'],
    it:['Immagine precedente','Immagine successiva','Chiudi'], es:['Imagen anterior','Imagen siguiente','Cerrar'],
    pt:['Imagem anterior','Imagem seguinte','Fechar'], ja:['前の画像','次の画像','閉じる'],
    ko:['이전 이미지','다음 이미지','닫기'], ar:['الصورة السابقة','الصورة التالية','إغلاق']
  };
  const gallery = document.querySelector('#collection-grid');
  if (gallery && window.HTMLDialogElement) {
    const items = [...gallery.querySelectorAll('.sample-image')];
    const viewer = document.createElement('dialog');
    viewer.className = 'lookbook';
    viewer.dir = 'ltr';
    viewer.setAttribute('aria-labelledby', 'look-caption');
    viewer.innerHTML = `<button class="dismiss" type="button" autofocus>×</button>
      <img alt=""><div class="look-nav"><button type="button" data-prev>←</button>
      <span id="look-caption" dir="auto" aria-live="polite"></span><button type="button" data-next>→</button></div>`;
    document.body.append(viewer);
    let current = 0;
    function showLook(i) {
      current = (i + items.length) % items.length;
      const source = items[current].querySelector('img');
      const image = viewer.querySelector('img');
      image.src = source.src;
      image.alt = source.alt;
      viewer.querySelector('span').textContent = source.alt + ' · ' + (current + 1) + ' / ' + items.length;
      animate(image, [{opacity:.5,transform:'scale(.985)'},{opacity:1,transform:'none'}], {duration:300});
    }
    items.forEach((item,i) => {
      const open = document.createElement('button');
      open.className = 'inspect-look';
      open.type = 'button';
      open.setAttribute('aria-haspopup','dialog');
      open.onclick = () => { showLook(i); viewer.showModal(); };
      item.append(open);
    });
    viewer.querySelector('.dismiss').onclick = () => viewer.close();
    viewer.querySelector('[data-prev]').onclick = () => showLook(current-1);
    viewer.querySelector('[data-next]').onclick = () => showLook(current+1);
    viewer.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') showLook(current-1);
      if (e.key === 'ArrowRight') showLook(current+1);
    });
    viewer.addEventListener('click', e => {
      if (e.target !== viewer) return;
      const bounds = viewer.getBoundingClientRect();
      if (e.clientX < bounds.left || e.clientX > bounds.right ||
          e.clientY < bounds.top || e.clientY > bounds.bottom) viewer.close();
    });
    enableSwipe(viewer, delta => showLook(current+delta));
  }
  function labelControls() {
    const words = labels[document.documentElement.lang.split('-')[0]] || labels.en;
    ['[data-prev]','[data-next]','.lookbook .dismiss'].forEach((selector,i) => {
      document.querySelectorAll(selector).forEach(button => button.setAttribute('aria-label',words[i]));
    });
    gallery?.querySelectorAll('.inspect-look').forEach(button => {
      button.setAttribute('aria-label',button.parentNode.querySelector('img').alt);
    });
  }
  labelControls();
  new MutationObserver(labelControls).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
  const tabs = document.getElementById('process-tabs');
  if (tabs) {
    let previous = document.querySelector('.process-image').dataset.image;
    new MutationObserver(() => {
      const target = document.querySelector('.process-image');
      if (previous === target.dataset.image) return;
      previous = target.dataset.image;
      animate(target.querySelector('img'), [{transform:'scale(1.04)'},{transform:'scale(1)'}],
        {duration:800,easing:'cubic-bezier(.2,.75,.2,1)'});
      animate(document.querySelector('.process-description'), [{opacity:.5,transform:'translateY(12px)'},{opacity:1,transform:'none'}],
        {duration:450,easing:'ease-out'});
    }).observe(tabs,{childList:true});
  }
})();
