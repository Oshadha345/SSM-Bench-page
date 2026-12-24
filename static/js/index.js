'use strict';
(() => {
  const $ = s => document.querySelector(s);
  const all = s => Array.from(document.querySelectorAll(s));
  const menu = $('#menu');
  const nav = $('#main-nav');
  function openMenu(value) {
    nav.classList.toggle('open', value);
    menu.setAttribute('aria-expanded', value);
  }
  menu.onclick = () => openMenu(!nav.classList.contains('open'));
  document.addEventListener('click', e => { if (!menu.contains(e.target)) openMenu(false); });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && nav.classList.contains('open')) { openMenu(false); menu.focus(); }
  });
  document.addEventListener('focusin', e => {
    if (!e.target.closest('.site-head')) openMenu(false);
  });
  const links = all('nav a, .cite-link');
  const targets = links.map(a => $(a.hash));
  let current = -1;
  function track() {
    const last = scrollY + innerHeight >= document.documentElement.scrollHeight - 4;
    const next = last ? links.length - 1 : targets.reduce((r, t, i) => t.getBoundingClientRect().top <= innerHeight * .34 ? i : r, 0);
    if (next === current) return;
    links[current]?.removeAttribute('aria-current');
    links[next].setAttribute('aria-current', 'location');
    current = next;
  }
  addEventListener('scroll', track, {passive:true});
  addEventListener('resize', track);
  track();
  function select(group, callback) {
    const buttons = all(group + ' button');
    buttons.forEach((button, i) => {
      button.onclick = () => {
        buttons.forEach(b => b.setAttribute('aria-pressed', b === button));
        callback(i, button);
      };
      button.onkeydown = e => {
        const j = {ArrowRight:i+1, ArrowLeft:i-1, Home:0, End:buttons.length-1}[e.key];
        if (j === undefined) return;
        e.preventDefault();
        const b = buttons[(j+buttons.length)%buttons.length];
        b.focus(); b.click();
      };
    });
  }
  const modal = $('#focus');
  function enlarge(img, label, wide=false) {
    const image = new Image();
    image.classList.toggle('wide', wide);
    image.src = img;
    image.alt = label;
    $('.focus-stage').replaceChildren(image);
    $('.focus-top a').href = img;
    $('#focus-name').textContent = label;
    modal.showModal();
  }
  $('.original').onclick = () => enlarge('./static/images/architecture.webp','Architecture from the paper',true);
  $('.focus-top button').onclick = () => modal.close();
  modal.onclick = e => { if (e.target === modal) modal.close(); };
  let timer;
  $('.copy').onclick = async () => {
    const text = $('#bib').textContent;
    const message = $('.copy span');
    try { await navigator.clipboard.writeText(text); message.textContent='Copied'; }
    catch {
      const range = document.createRange();
      range.selectNodeContents($('#bib'));
      getSelection().removeAllRanges();
      getSelection().addRange(range);
      message.textContent='Text selected';
    }
    clearTimeout(timer);
    timer=setTimeout(()=>message.textContent='Copy BibTeX',2200);
  };
  const tiles = all('.tile');
  let dataset=0;
  function showTiles(id, sceneLabel, panels, chips) {
    const src = './static/images/' + id + '-' + scene + '-';
    tiles.forEach((tile,i) => {
      const [file,label] = panels[i];
      const img = tile.querySelector('img');
      const description = sceneLabel + ' · ' + scene + ' · ' + label;
      tile.querySelector('span').textContent = label;
      img.alt = description;
      tile.setAttribute('aria-label','Enlarge ' + description);
      tile.onclick = () => enlarge(src + file + '.webp', description);
      if (img.getAttribute('src') !== src + file + '.webp') img.src = src + file + '.webp';
    });
    $('.paging output').textContent = '0' + scene + ' / 04';
    $('.legend').replaceChildren(...chips.map(([color,label]) => {
      const span=document.createElement('span');
      const dot=document.createElement('i');
      dot.style.setProperty('--chip',color);
      span.append(dot, label);
      return span;
    }));
  }
  all('.paging button').forEach((b,i)=>b.onclick=()=>{scene=(scene+(i?0:2))%4+1;render();});

  const models = [
    ['VMamba-S','VMamba-B','MambaVision-L','VMamba-T','Spatial-Mamba-B'],
    ['VMamba-S','VMamba-B','MambaVision-B','MambaVision-L','Spatial-Mamba-B']
  ];
  const legend = [
    [['white','Background'],['red','Building'],['yellow','Road'],['blue','Water'],['#9c81ac','Barren'],['lime','Forest'],['#ffc680','Agriculture']],
    [['white','Impervious'],['blue','Building'],['cyan','Low vegetation'],['lime','Tree'],['yellow','Car'],['red','Clutter']]
  ];
  let scene=1, model=0;
  function render() {
    all('.models button').forEach((b,i)=>{b.textContent=models[dataset][i];});
    showTiles(dataset?'pots':'love',dataset?'Potsdam':'LoveDA',[
      ['rgb','RGB input'],['gt','Ground truth'],['p'+(model+1),models[dataset][model]],['e'+(model+1),'Error map']
    ], [...legend[dataset],['#ff00ff','False positive'],['#2f4f4f','False negative']]);
  }
  // Preserve the selected model when that prediction exists on both plates.
  const names=all('.models button');
  select('.dataset',i=>{
    const old=models[dataset][model];
    dataset=i;
    model=Math.max(0,models[i].indexOf(old));
    names.forEach((b,k)=>b.setAttribute('aria-pressed',k===model));
    render();
  });
  select('.models',i=>{model=i;render();});
  const families=[
    ['VMamba-S','Four scan directions carry information across the image.'],
    ['MambaVision-L','Mamba blocks and attention combine local features with longer-range context.'],
    ['Spatial-Mamba-B','Structure-aware state fusion lets nearby locations exchange information.']
  ];
  select('.families',(i,b)=>{
    $('.method-note strong').textContent=b.textContent;
    $('.method-note span').textContent=families[i][1]+' The example shows '+families[i][0]+'.';
    $('.map-node:last-child img').src='./static/images/love-4-p'+[1,3,5][i]+'.webp';
  });
  render();
})();
