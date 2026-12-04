(function () {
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
