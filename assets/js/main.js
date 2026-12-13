/* Portfólio — Uriel Juliatti
   Menu mobile, scrollspy, filtro de projetos, reveal e formulário. */

(function () {
  'use strict';

  /* ----------------------- Textos por idioma ----------------------- */
  var EN = (document.documentElement.lang || '').indexOf('en') === 0;
  var T = EN ? {
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    name: 'Name',
    email: 'E-mail',
    subject: 'Subject',
    opening: 'Opening WhatsApp…',
    opened: 'WhatsApp opened with your message ready. Review it and press Send.'
  } : {
    openMenu: 'Abrir menu',
    closeMenu: 'Fechar menu',
    name: 'Nome',
    email: 'E-mail',
    subject: 'Assunto',
    opening: 'Abrindo o WhatsApp…',
    opened: 'O WhatsApp abriu com sua mensagem pronta. Revise e toque em Enviar.'
  };

  /* ------------------------- Ano no rodapé ------------------------- */
  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();

  /* --------------------------- Menu mobile ------------------------- */
  var toggle = document.getElementById('navToggle');
  var nav = document.getElementById('nav');

  function closeNav() {
    if (!nav || !toggle) return;
    nav.classList.remove('is-open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', T.openMenu);
    nav.setAttribute('aria-hidden', 'true');
    nav.inert = true;
  }

  if (toggle && nav) {
    if (window.innerWidth <= 900) {
      nav.setAttribute('aria-hidden', 'true');
      nav.inert = true;
    }

    toggle.addEventListener('click', function () {
      var open = nav.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? T.closeMenu : T.openMenu);
      nav.setAttribute('aria-hidden', String(!open));
      nav.inert = !open;
    });

    nav.addEventListener('click', function (e) {
      if (e.target.closest('a') && window.innerWidth <= 900 && nav.classList.contains('is-open')) closeNav();
    });

    document.addEventListener('click', function (e) {
      if (window.innerWidth <= 900 && nav.classList.contains('is-open') &&
          !nav.contains(e.target) && !toggle.contains(e.target)) closeNav();
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        closeNav();
        toggle.focus();
      }
    });

    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) {
        nav.classList.remove('is-open');
        nav.removeAttribute('aria-hidden');
        nav.inert = false;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', T.openMenu);
      } else if (!nav.classList.contains('is-open')) {
        nav.setAttribute('aria-hidden', 'true');
        nav.inert = true;
      }
    });
  }

  /* ----------------------- Mobile overflow menu -------------------- */
  var moreToggle = document.querySelector('.nav-more-toggle');
  var moreMenu = document.getElementById('navMore');

  function closeMoreMenu() {
    if (!moreToggle || !moreMenu) return;
    moreMenu.hidden = true;
    moreToggle.setAttribute('aria-expanded', 'false');
  }

  if (moreToggle && moreMenu) {
    moreToggle.addEventListener('click', function () {
      var open = moreToggle.getAttribute('aria-expanded') !== 'true';
      moreToggle.setAttribute('aria-expanded', String(open));
      moreMenu.hidden = !open;
    });
    moreMenu.addEventListener('click', function (e) {
      if (e.target.closest('a')) closeMoreMenu();
    });
    document.addEventListener('click', function (e) {
      if (!moreMenu.contains(e.target) && !moreToggle.contains(e.target)) closeMoreMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMoreMenu();
    });
  }

  var dock = document.getElementById('navDock');
  if (dock) dock.addEventListener('click', function (e) {
    if (e.target.closest('a')) closeMoreMenu();
  });

  /* ---------------- Header: borda ao rolar + scrollspy -------------- */
  var header = document.getElementById('header');
  var links = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  var linkedSectionIds = links.map(function (link) { return link.getAttribute('href'); });
  var sections = Array.prototype.slice.call(
    document.querySelectorAll('main section[id]')
  ).filter(function (section) {
    return linkedSectionIds.indexOf('#' + section.id) !== -1;
  });

  function onScroll() {
    if (header) header.classList.toggle('is-stuck', window.innerWidth > 900 && window.scrollY > 70);

    var activeLine = Math.min(180, window.innerHeight * 0.32);
    var current = sections.length && window.scrollY < sections[0].getBoundingClientRect().top + window.scrollY - activeLine
      ? 'top'
      : (sections[0] && sections[0].id);
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].getBoundingClientRect().top <= activeLine) current = sections[i].id;
    }
    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4 && sections.length) {
      current = sections[sections.length - 1].id;
    }
    links.forEach(function (a) {
      a.classList.toggle('is-active', current && a.getAttribute('href') === '#' + current);
    });
  }

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll, { passive: true });
  onScroll();

  /* ---------------- Scroll progress + image gallery drift ---------- */
  var progress = document.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  progress.innerHTML = '<span></span>';
  document.body.appendChild(progress);
  var progressBar = progress.firstElementChild;
  var galleryShots = Array.prototype.slice.call(
    document.querySelectorAll('.featured__shot img, .featured__side > img')
  );
  var motionFrame = 0;

  function updateScrollMotion() {
    motionFrame = 0;
    var scrollable = document.documentElement.scrollHeight - window.innerHeight;
    progressBar.style.transform = 'scaleX(' + (scrollable > 0 ? window.scrollY / scrollable : 0) + ')';

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    galleryShots.forEach(function (img) {
      var rect = img.getBoundingClientRect();
      if (rect.bottom < 0 || rect.top > window.innerHeight) return;
      var offset = (rect.top + rect.height / 2 - window.innerHeight / 2) * -0.025;
      img.parentElement.style.setProperty('--gallery-shift', Math.max(-12, Math.min(12, offset)) + 'px');
    });
  }

  function requestScrollMotion() {
    if (!motionFrame) motionFrame = window.requestAnimationFrame(updateScrollMotion);
  }

  window.addEventListener('scroll', requestScrollMotion, { passive: true });
  window.addEventListener('resize', requestScrollMotion, { passive: true });
  requestScrollMotion();

  /* ------------------------ Reveal ao entrar ----------------------- */
  var revealables = document.querySelectorAll('.reveal');

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -60px' });

    revealables.forEach(function (el) { io.observe(el); });
  } else {
    revealables.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ----------------------- Filtro de projetos ---------------------- */
  var filters = document.querySelectorAll('.filter');
  var cards = Array.prototype.slice.call(document.querySelectorAll('#projects .card'));
  var projectTrack = document.getElementById('projects');
  var carouselControls = document.querySelectorAll('.projects-carousel__control');

  filters.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var tag = btn.dataset.filter;

      filters.forEach(function (b) { b.classList.toggle('is-active', b === btn); });

      cards.forEach(function (card) {
        var tags = (card.dataset.tags || '').split(' ');
        var show = tag === 'all' || tags.indexOf(tag) !== -1;
        card.hidden = !show;
        if (show) card.classList.add('is-visible');
      });
      if (projectTrack) projectTrack.scrollTo({ left: 0, behavior: 'smooth' });
    });
  });

  carouselControls.forEach(function (control) {
    control.addEventListener('click', function () {
      if (!projectTrack) return;
      var direction = control.classList.contains('projects-carousel__control--next') ? 1 : -1;
      projectTrack.scrollBy({ left: direction * projectTrack.clientWidth * 0.85, behavior: 'smooth' });
    });
  });

  /* ------------ Estatísticas ao vivo da API pública do GitHub ------- */
  var statRepos = document.getElementById('statRepos');
  var statFollowers = document.getElementById('statFollowers');

  if (statRepos || statFollowers) {
    fetch('https://api.github.com/users/urieljuliatti')
      .then(function (r) { return r.ok ? r.json() : Promise.reject(r.status); })
      .then(function (data) {
        if (statRepos && data.public_repos) {
          statRepos.innerHTML = data.public_repos + '<span>+</span>';
        }
        if (statFollowers && data.followers) {
          statFollowers.innerHTML = data.followers + '<span>+</span>';
        }
      })
      .catch(function () { /* mantém os valores estáticos do HTML */ });
  }

  /* --------------------- Lightbox das imagens ---------------------- */
  var lightbox = document.getElementById('lightbox');
  var lightboxImg = document.getElementById('lightboxImg');

  if (lightbox && lightboxImg && typeof lightbox.showModal === 'function') {
    document.querySelectorAll('[data-lightbox]').forEach(function (trigger) {
      trigger.addEventListener('click', function () {
        var img = trigger.querySelector('img');
        lightboxImg.src = trigger.dataset.lightbox;
        lightboxImg.alt = img ? img.alt : '';
        lightbox.showModal();
      });
    });

    lightbox.querySelector('.lightbox__close')
      .addEventListener('click', function () { lightbox.close(); });

    // clique fora da imagem fecha
    lightbox.addEventListener('click', function (e) {
      if (e.target === lightbox) lightbox.close();
    });

    // libera a imagem da memória ao fechar
    lightbox.addEventListener('close', function () { lightboxImg.src = ''; });
  }

  /* ------------------------- Formulário ---------------------------- */
  var form = document.getElementById('contactForm');
  var status = document.getElementById('formStatus');
  var WHATSAPP = '5527997371480';

  function say(msg, kind) {
    if (!status) return;
    status.textContent = msg;
    status.className = 'form-status' + (kind ? ' is-' + kind : '');
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var data = new FormData(form);
      var message = [
        T.name + ': ' + (data.get('name') || ''),
        T.email + ': ' + (data.get('email') || ''),
        T.subject + ': ' + (data.get('subject') || ''),
        '',
        data.get('message') || ''
      ].join('\n');
      var url = 'https://wa.me/' + WHATSAPP + '?text=' + encodeURIComponent(message);

      say(T.opening);
      var whatsappWindow = window.open(url, '_blank');
      if (whatsappWindow) {
        whatsappWindow.opener = null;
        say(T.opened, 'ok');
      } else {
        window.location.assign(url);
      }
    });
  }
})();
