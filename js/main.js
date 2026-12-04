(function () {
  // Typographie : évite un mot seul sur la dernière ligne et respecte les espaces fines françaises
  var NB = '\u00A0';
  var done = new WeakSet();
  function lastTextNode(el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n, last = null;
    while ((n = w.nextNode())) { if (n.nodeValue.trim()) last = n; }
    return last;
  }
  document.querySelectorAll('main p, main h1, main h2, main h3, main li, .consent span').forEach(function (el) {
    var w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      n.nodeValue = n.nodeValue.replace(/ ([?!:;»])/g, NB + '$1').replace(/« /g, '«' + NB);
    }
    var t = lastTextNode(el);
    if (t && !done.has(t) && el.tagName !== 'H1') {
      done.add(t);
      var v = t.nodeValue.replace(/\s+$/, '');
      var i = v.lastIndexOf(' ');
      // lie les deux derniers mots, seulement s'il y en a au moins deux dans ce bloc de texte
      if (i > 0) t.nodeValue = v.slice(0, i) + NB + v.slice(i + 1) + t.nodeValue.slice(v.length);
    }
  });

  // Intro : le logo arrive au centre, puis glisse vers sa place dans l'en-tête
  function playIntro() {
    var html = document.documentElement;
    var target = document.querySelector('.brand img');
    if (!target) { html.classList.remove('intro-on', 'intro-hold'); return; }
    html.classList.add('intro-on', 'intro-hold');
    window.scrollTo(0, 0);

    var ov = document.createElement('div');
    ov.className = 'intro-overlay';
    ov.setAttribute('aria-hidden', 'true');
    var lg = document.createElement('img');
    lg.className = 'intro-logo';
    lg.alt = '';
    lg.src = target.src;
    ov.appendChild(lg);

    var r = target.getBoundingClientRect();
    var W = Math.min(460, window.innerWidth * 0.78);
    var s = W / r.width;
    var dx = (window.innerWidth - W) / 2 - r.left;
    // Centre vertical plafonné : si la page est affichée dans un cadre très haut (aperçu), le logo reste en haut
    var cy = Math.min(window.innerHeight / 2, 360);
    var dy = cy - (r.height * s) / 2 - r.top;
    lg.style.left = r.left + 'px';
    lg.style.top = r.top + 'px';
    lg.style.width = r.width + 'px';
    lg.style.height = r.height + 'px';
    lg.style.transformOrigin = '0 0';
    lg.style.transform = 'translate(' + dx + 'px,' + dy + 'px) scale(' + s + ')';

    // Le logo est inséré déjà positionné : il n'y a donc aucun trajet initial visible
    document.body.appendChild(ov);
    var t0 = Date.now();
    requestAnimationFrame(function () {
      requestAnimationFrame(function () { ov.classList.add('show'); });
    });

    function move() {
      ov.classList.add('go');
      html.classList.remove('intro-on');
      lg.style.transform = 'none';
      setTimeout(function () {
        html.classList.remove('intro-hold');
        ov.remove();
      }, 900);
    }
    function ready() { setTimeout(move, Math.max(0, 700 - (Date.now() - t0))); }
    if (document.readyState === 'complete') ready();
    else window.addEventListener('load', ready);
  }
  window.ubiqueIntro = playIntro;

  if (document.documentElement.classList.contains('intro-on')) {
    try { sessionStorage.setItem('ubiqueIntro', '1'); } catch (e) {}
    playIntro();
  }

  // Apparition douce au défilement (désactivée si l'utilisateur réduit les animations)
  var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !calm) {
    document.documentElement.classList.add('js');
    var targets = document.querySelectorAll(
      '.section .wrap > .eyebrow, .section .wrap > h2, .split > *, .services li');
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    targets.forEach(function (t) { t.classList.add('reveal'); io.observe(t); });
  }

  // Année du pied de page
  var y = document.getElementById('year');
  if (y) y.textContent = new Date().getFullYear();

  // Liens internes (#contact, #services…) : défilement géré ici pour qu'il fonctionne aussi
  // dans les aperçus de fichiers (WhatsApp, Mail) où les ancres natives sont parfois bloquées
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
    if (!a) return;
    var id = a.getAttribute('href');
    if (!id || id.length < 2 || id === '#mentions-legales') return;
    var t = document.querySelector(id);
    if (!t) return;
    e.preventDefault();
    document.documentElement.classList.remove('legal-view');
    var head = document.querySelector('.site-header');
    var offset = head ? head.offsetHeight : 0;
    var y = id === '#top' ? 0 : t.getBoundingClientRect().top + window.pageYOffset - offset + 1;
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.hideHeaderLock) window.hideHeaderLock(1400);
    // laisse d'abord le menu mobile se refermer, puis défile
    setTimeout(function () {
      try { window.scrollTo({ top: y, behavior: calm ? 'auto' : 'smooth' }); }
      catch (err) { window.scrollTo(0, y); }
    }, 30);
  });

  // En-tête : disparaît quand on descend, revient dès qu'on remonte
  (function () {
    var header = document.querySelector('.site-header');
    if (!header) return;
    var last = Math.max(0, window.pageYOffset), ticking = false, lockUntil = 0;
    window.hideHeaderLock = function (ms) { lockUntil = Date.now() + ms; header.classList.remove('is-hidden'); };
    function update() {
      ticking = false;
      var y = Math.max(0, window.pageYOffset);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      var menuOpen = document.getElementById('nav') && document.getElementById('nav').classList.contains('open');
      if (y <= 80 || menuOpen || Date.now() < lockUntil || header.contains(document.activeElement)) {
        header.classList.remove('is-hidden');
      } else if (y > max) {
        // rebond en bas de page (iPhone) : on ne change rien
      } else if (y > last + 6) {
        header.classList.add('is-hidden');
      } else if (y < last - 6) {
        header.classList.remove('is-hidden');
      } else { return; }
      last = y;
    }
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
  })();

  // Menu mobile
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('nav');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      toggle.setAttribute('aria-expanded', open);
    });
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        nav.classList.remove('open');
        toggle.setAttribute('aria-expanded', 'false');
      }
    });
  }

  // Formulaire de contact (Web3Forms), sans rechargement de page
  var form = document.getElementById('contact-form');
  var status = document.getElementById('form-status');
  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var key = form.querySelector('[name=access_key]').value;
      if (key === 'VOTRE_CLE_WEB3FORMS') {
        status.className = 'form-status err';
        status.textContent = 'Formulaire non configuré : écrivez-nous à info@ubique.team.';
        return;
      }
      var btn = form.querySelector('button[type=submit]');
      btn.disabled = true;
      status.className = 'form-status';
      status.textContent = 'Envoi en cours…';
      fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: new FormData(form)
      })
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.success) {
            status.className = 'form-status ok';
            status.textContent = 'Merci, votre message a bien été envoyé. Nous vous répondons rapidement.';
            form.reset();
          } else {
            throw new Error(d.message);
          }
        })
        .catch(function () {
          status.className = 'form-status err';
          status.textContent = 'Une erreur est survenue. Écrivez-nous à info@ubique.team.';
        })
        .finally(function () { btn.disabled = false; });
    });
  }
})();
