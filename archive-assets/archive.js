/* Archive helpers: small static replacements for the Squarespace runtime. */
(function(){
  var $$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s));};

  // ---- video thumbnails -> YouTube player on click ----
  $$('.sqs-video-wrapper[data-embed]').forEach(function(w){
    function play(){
      if(w.querySelector('iframe')) return;
      var src=w.getAttribute('data-embed'); src+=(src.indexOf('?')<0?'?':'&')+'autoplay=1';
      var f=document.createElement('iframe'); f.src=src; f.allow='autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen=true;
      var ov=w.querySelector('.sqs-video-overlay'); if(ov) ov.remove();
      w.appendChild(f);
    }
    w.setAttribute('tabindex','0'); w.setAttribute('role','button');
    w.addEventListener('click',play);
    w.addEventListener('keydown',function(e){if(e.key==='Enter'||e.key===' '){e.preventDefault();play();}});
  });

  // ---- mobile menu (burger) ----
  $$('.header-burger-btn').forEach(function(b){
    b.addEventListener('click',function(){
      var open=!document.body.classList.contains('header--menu-open');
      document.body.classList.toggle('header--menu-open',open);
      $$('.header-burger-btn').forEach(function(x){x.classList.toggle('burger--active',open);});
      $$('.header-menu').forEach(function(m){m.classList.toggle('header-menu--open',open);});
    });
  });
  $$('.header-menu a').forEach(function(a){a.addEventListener('click',function(){document.body.classList.remove('header--menu-open');});});

  // ---- list-section carousels -> scroll-snap track with the original arrows ----
  $$('.user-items-list-carousel').forEach(function(c){
    var ul=c.querySelector('.user-items-list-carousel__slides'); if(!ul) return;
    var seen={};
    $$('.user-items-list-carousel__slide',ul).forEach(function(li){
      var img=li.querySelector('img'), key=(img?img.getAttribute('src'):'')+'|'+li.textContent.trim();
      if(seen[key]){li.remove();return;} seen[key]=1;
      li.removeAttribute('aria-hidden'); li.style.transform='';
    });
    // percentage paddings were relative to the old absolute layout: convert to slide-relative px
    var pads=$$('.user-items-list-carousel__slide',ul).map(function(li){var m=/padding:\s*([\d.]+)%/.exec(li.getAttribute('style')||'');return m?parseFloat(m[1]):null;});
    function fixPad(){ $$('.user-items-list-carousel__slide',ul).forEach(function(li,k){ if(pads[k]!=null){ li.style.padding=(li.getBoundingClientRect().width*pads[k]/100)+'px'; } }); }
    window.addEventListener('resize',fixPad);
    var cols=parseInt(c.getAttribute('data-max-columns')||'3',10);
    c.style.setProperty('--arch-cols',cols);
    c.classList.add('arch-carousel'); fixPad();
    function step(){var li=ul.querySelector('li'); return li?li.getBoundingClientRect().width+20:300;}
    $$('.user-items-list-carousel__arrow-button',c).forEach(function(btn){
      btn.classList.remove('user-items-list-carousel__arrow-button--hidden');
      var left=/--left/.test(btn.className)||/left/.test(btn.getAttribute('aria-label')||'')||!!btn.closest('[class*=wrapper--left]');
      btn.addEventListener('click',function(e){
        e.preventDefault();
        var max=ul.scrollWidth-ul.clientWidth-2;
        if(!left && ul.scrollLeft>=max){ul.scrollTo({left:0,behavior:'smooth'});return;}
        if(left && ul.scrollLeft<=2){ul.scrollTo({left:ul.scrollWidth,behavior:'smooth'});return;}
        ul.scrollBy({left:left?-step():step(),behavior:'smooth'});
      });
    });
  });

  // ---- gallery slideshow (fade, autoplay) ----
  $$('.gallery-slideshow').forEach(function(g){
    var items=$$('.gallery-slideshow-item',g); if(!items.length) return;
    var props={}; try{props=JSON.parse(g.getAttribute('data-props')||'{}');}catch(e){}
    g.classList.add('arch-slideshow');
    items.forEach(function(it){$$('img',it).forEach(function(im){im.loading='eager';});});
    var i=0, timer=null;
    function show(n){
      i=(n+items.length)%items.length;
      items.forEach(function(it,k){var on=k===i;
        it.setAttribute('data-active',on?'true':'false');it.setAttribute('data-in',on?'true':'false');it.setAttribute('data-next','false');
        it.classList.toggle('arch-on',on);});
    }
    function restart(){ if(timer) clearInterval(timer); if(props.autoplayEnabled!==false) timer=setInterval(function(){show(i+1);},props.slideDurationMs||5000); }
    var prev=g.querySelector('.gallery-slideshow-control-prev'), next=g.querySelector('.gallery-slideshow-control-next');
    if(prev) prev.addEventListener('click',function(e){e.preventDefault();show(i-1);restart();});
    if(next) next.addEventListener('click',function(e){e.preventDefault();show(i+1);restart();});
    show(0); restart();
  });

  // ---- strips / masonry galleries: frozen absolute layout -> responsive CSS layout ----
  [['gallery-strips','arch-strips'],['gallery-masonry','arch-masonry']].forEach(function(t){
    $$('.'+t[0]+'-list, .'+t[0]+'-wrapper').forEach(function(list){
      var items=$$(':scope > figure.'+t[0]+'-item',list); if(!items.length) return;
      var xs={};
      items.forEach(function(it){
        var st=it.getAttribute('style')||''; var m=/matrix\([^,]+,[^,]+,[^,]+,[^,]+,\s*([-\d.]+),\s*([-\d.]+)\)/.exec(st)||/translate3d\(\s*([-\d.]+)px/.exec(st);
        if(m) xs[Math.round(parseFloat(m[1]))]=1;
        var w=parseFloat((/width:\s*([\d.]+)px/.exec(st)||[])[1]||0);
        var wr=it.querySelector('.'+t[0]+'-item-wrapper'); var h=parseFloat((/height:\s*([\d.]+)px/.exec(wr&&wr.getAttribute('style')||'')||[])[1]||0);
        if(!h||!w){var im=it.querySelector('[data-image-dimensions]'); if(im){var d=im.getAttribute('data-image-dimensions').split('x'); w=+d[0]; h=+d[1];}}
        it.removeAttribute('style');
        if(wr){wr.removeAttribute('style'); if(w&&h) wr.style.aspectRatio=w+'/'+h;}
        $$('img,video',it).forEach(function(m){m.loading&&(m.loading='eager');});
      });
      var props={}; try{props=JSON.parse((list.closest('.'+t[0])||list).getAttribute('data-props')||'{}');}catch(e){}
      var cols=props.numColumns||Math.max(1,Object.keys(xs).length);
      list.style.setProperty('--arch-cols',cols);
      if(props.gutter!=null) list.style.setProperty('--arch-gap',props.gutter+'px'); list.style.height='auto';
      list.classList.add(t[1]);
    });
  });

  // ---- masonry: place items in the shortest column, like the original ----
  $$('.arch-masonry').forEach(function(list){
    var items=$$(':scope > figure',list), cols0=parseInt(getComputedStyle(list).getPropertyValue('--arch-cols'),10)||3, cur=0;
    function ratio(it){var w=it.querySelector('.gallery-masonry-item-wrapper');var a=(w&&w.style.aspectRatio||'1/1').split('/');return (+a[1]||1)/(+a[0]||1);}
    function layout(){
      var n=window.innerWidth<768?2:cols0; if(n===cur) return; cur=n;
      $$(':scope > .arch-mcol',list).forEach(function(c){c.remove();});
      var cols=[],h=[]; for(var k=0;k<n;k++){var c=document.createElement('div');c.className='arch-mcol';list.appendChild(c);cols.push(c);h.push(0);}
      items.forEach(function(it){var k=h.indexOf(Math.min.apply(null,h));cols[k].appendChild(it);h[k]+=ratio(it);});
    }
    list.classList.add('arch-masonry-js'); layout(); window.addEventListener('resize',layout);
  });

  // ---- gallery reel -> horizontal scroll-snap strip ----
  $$('.gallery-reel').forEach(function(g){
    var list=g.querySelector('.gallery-reel-list'); if(!list) return;
    g.classList.add('arch-reel');
    $$('.gallery-reel-item',list).forEach(function(it){
      var im=it.querySelector('img'); var d=(im&&im.getAttribute('data-image-dimensions')||'4x3').split('x');
      it.removeAttribute('style'); it.style.setProperty('--ar',d[0]+'/'+d[1]);
      if(im) im.loading='eager';
      var src=it.querySelector('.gallery-reel-item-src'); if(src) src.style.transform='none';
    });
    $$('button',g).forEach(function(btn){
      var prev=/prev|left/i.test(btn.className+' '+(btn.getAttribute('aria-label')||''));
      btn.addEventListener('click',function(e){e.preventDefault();
        var it=list.querySelector('.gallery-reel-item'); var w=it?it.getBoundingClientRect().width+20:600;
        list.scrollBy({left:prev?-w:w,behavior:'smooth'});});
    });
  });
})();
