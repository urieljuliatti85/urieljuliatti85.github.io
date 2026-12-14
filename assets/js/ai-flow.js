/* Esteira animada do "Development flow" (AI-assisted engineering).
   Lê os textos da própria seção (lista de etapas e perfis), então serve a EN e a PT.
   Desktop: esteira horizontal. Celular e tablet estreito (<= 900px): esteira vertical, sem rolagem lateral. */
(function () {
  'use strict';
  var root = document.querySelector('.ai-flow[data-belt]');
  if (!root || !window.requestAnimationFrame) return;

  var NS = 'http://www.w3.org/2000/svg';
  var T = root.dataset;
  var steps = [].slice.call(root.querySelectorAll('.ai-flow__steps li'));
  var profiles = [].slice.call(root.querySelectorAll('.ai-flow__profile'));
  var profilesHeading = root.querySelector('.ai-flow__profiles-heading');
  var profilesGrid = root.querySelector('.ai-flow__profiles');
  var flowHeading = root.querySelector('.ai-flow__heading');
  var flowFooter = root.querySelector('.ai-flow__footer');
  var stagePicks = [].slice.call(root.querySelectorAll('.ai-flow__stage-pick'));
  var stageSelect = root.querySelector('.ai-flow__stage-select');
  if (steps.length !== 6 || profiles.length !== 4) return;

  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mq = window.matchMedia('(max-width: 900px)');

  function el(name, attrs, text) {
    var n = document.createElementNS(NS, name);
    for (var k in attrs) n.setAttribute(k, attrs[k]);
    if (text != null) n.textContent = text;
    return n;
  }
  function html(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  /* ---------- estrutura fixa ---------- */
  var callout = html('div', 'ai-belt__callout');
  callout.setAttribute('aria-hidden', 'true');
  var calloutIn = html('div', 'ai-belt__callout-in');
  callout.appendChild(calloutIn);
  var calloutKey = '';
  var popup = html('div', 'ai-belt__popup');
  popup.setAttribute('aria-hidden', 'true');
  var popupIn = html('div', 'ai-belt__popup-in');
  popup.appendChild(popupIn);
  var popupOpen = false, popupTimer = 0;
  var belt = html('div', 'ai-belt');
  var holder = html('div', 'ai-belt__holder');
  belt.appendChild(holder);

  var cap = html('p', 'ai-belt__caption', T.start);
  belt.appendChild(cap);

  var ctl = html('div', 'ai-belt__controls');
  var playBtn = html('button', 'ai-belt__btn', T.play); playBtn.type = 'button';
  playBtn.classList.add('ai-belt__play');
  var cycBtn = html('button', 'ai-belt__btn', T.cycle); cycBtn.type = 'button';
  cycBtn.classList.add('ai-belt__cycle');
  var lbl = html('label', 'ai-belt__check');
  var chk = document.createElement('input'); chk.type = 'checkbox'; chk.checked = true;
  lbl.appendChild(chk); lbl.appendChild(document.createTextNode(' ' + T.limit));
  ctl.appendChild(playBtn); ctl.appendChild(cycBtn); ctl.appendChild(lbl);
  belt.appendChild(ctl);

  var heading = root.querySelector('.ai-flow__heading');
  heading.parentNode.insertBefore(belt, heading.nextSibling);
  root.classList.add('is-belt');
  var mobileStatus = html('div', 'ai-flow__mobile-status');
  mobileStatus.hidden = true;
  document.body.appendChild(mobileStatus);

  var hint = root.querySelector('.ai-flow__profiles-heading p');
  if (hint && T.pick) hint.textContent += ' ' + T.pick;

  /* ---------- desenho (horizontal ou vertical) ---------- */
  var vertical = false, svg, lane, pkg, pkgText, stations;
  var pts, cum, stops, total;

  function draw() {
    vertical = mq.matches;
    if (profilesHeading && profilesGrid && flowHeading && flowFooter) {
      if (mq.matches) {
        root.insertBefore(profilesHeading, flowHeading);
        root.insertBefore(profilesGrid, flowHeading);
      } else {
        root.insertBefore(profilesHeading, flowFooter);
        root.insertBefore(profilesGrid, flowFooter);
      }
      root.classList.toggle('is-profile-preview', mq.matches);
    }
    holder.textContent = '';
    holder.appendChild(callout);
    holder.appendChild(popup);
    popup.classList.toggle('is-wide', !vertical);
    popup.classList.remove('is-on'); popupOpen = false;
    svg = el('svg', { viewBox: vertical ? '0 0 340 680' : '0 0 680 262', 'aria-hidden': 'true', focusable: 'false' });
    svg.setAttribute('class', 'ai-belt__svg' + (vertical ? ' is-v' : ''));
    lane = el('g', { 'class': 'ai-belt__lane' });
    stations = [];

    if (vertical) {
      svg.appendChild(el('line', { 'class': 'ai-belt__track', x1: 44, x2: 44, y1: 0, y2: 680 }));
      var tops = [96, 180, 264, 348, 432, 620];
      steps.forEach(function (li, i) {
        var t = tops[i], c = t + 30;
        var g = el('g', { 'class': 'ai-belt__station' });
        g.appendChild(el('line', { 'class': 'ai-belt__drop', x1: 51, x2: 90, y1: c, y2: c }));
        g.appendChild(el('rect', { x: 90, y: t, width: 244, height: 60, rx: 8 }));
        g.appendChild(el('text', { 'class': 'ai-belt__num', x: 106, y: t + 24 }, '0' + (i + 1)));
        g.appendChild(el('text', { 'class': 'ai-belt__title', x: 134, y: t + 25 }, li.querySelector('h4').textContent));
        g.appendChild(el('text', { 'class': 'ai-belt__sub', x: 106, y: t + 46 }, li.dataset.short || ''));
        svg.appendChild(g); stations.push(g);
      });
      lane.appendChild(el('rect', { 'class': 'ai-belt__lanebox', x: 90, y: 526, width: 244, height: 44, rx: 8 }));
      lane.appendChild(el('text', { 'class': 'ai-belt__sub', x: 106, y: 553 }, T.lanelabel));
      svg.insertBefore(lane, svg.firstChild);
    } else {
      lane.appendChild(el('line', { 'class': 'ai-belt__track', x1: 508, x2: 620, y1: 217, y2: 217 }));
      lane.appendChild(el('text', { 'class': 'ai-belt__sub', x: 564, y: 248 }, T.lanelabel));
      svg.appendChild(lane);
      svg.appendChild(el('line', { 'class': 'ai-belt__track', x1: 20, x2: 660, y1: 157, y2: 157 }));
      steps.forEach(function (li, i) {
        var x = 60 + i * 112;
        var g = el('g', { 'class': 'ai-belt__station' });
        g.appendChild(el('rect', { x: x - 50, y: 18, width: 100, height: 72, rx: 8 }));
        g.appendChild(el('text', { 'class': 'ai-belt__num', x: x, y: 36 }, '0' + (i + 1)));
        g.appendChild(el('text', { 'class': 'ai-belt__title', x: x, y: 56 }, li.querySelector('h4').textContent));
        g.appendChild(el('text', { 'class': 'ai-belt__sub', x: x, y: 75 }, li.dataset.short || ''));
        svg.appendChild(g); stations.push(g);
        svg.appendChild(el('line', { 'class': 'ai-belt__drop', x1: x, x2: x, y1: 90, y2: 124 }));
      });
    }
    stations.forEach(function (station, i) {
      if (i !== 1 && i !== 3 && i !== 4) return;
      station.style.cursor = 'help';
      station.addEventListener('mouseenter', function () {
        hoveredStation = i;
        if (i === 1) openPopup();
        else if (i === 3) openReviewPopup();
        else openHandoffPopup();
      });
      station.addEventListener('mouseleave', function () {
        hoveredStation = -1;
        closePopup(true);
      });
    });
    pkg = el('g', { 'class': 'ai-belt__pkg' });
    pkg.appendChild(el('rect', { x: -38, y: -11, width: 76, height: 22, rx: 4 }));
    pkgText = el('text', { x: 0, y: 4 }, T.task);
    pkg.appendChild(pkgText);
    svg.appendChild(pkg);
    holder.appendChild(svg);
  }

  /* ---------- trajetória ---------- */
  var d = 0, j = 0, dwell = 0, end = 0, phase = 0, prof = 0, mode = 'cycle';
  var running = false, inView = !('IntersectionObserver' in window), visible = inView && !document.hidden;
  var last = 0, V = 95, userPlay = !reduce, hoveredStation = -1;

  function placeCaption() {
    if (mq.matches) mobileStatus.appendChild(cap);
    else belt.insertBefore(cap, ctl);
  }
  function updateMobileStatus() {
    mobileStatus.hidden = !mq.matches || !visible;
    mobileStatus.style.setProperty('--flow-stage-color', getComputedStyle(root).getPropertyValue('--flow-stage-color').trim());
  }

  function build() {
    var b = chk.checked;
    if (vertical) {
      pts = [[44, 0], [44, 680]];
      stops = [126, 210, 294, 378, 462].map(function (y, k) { return { d: y, k: k }; });
      if (b) stops.push({ d: 548, k: 'lane' });
      stops.push({ d: 650, k: 5 });
    } else {
      pts = [[20, 138], [60, 138], [172, 138], [284, 138], [396, 138], [508, 138]];
      var idx = [{ i: 1, k: 0 }, { i: 2, k: 1 }, { i: 3, k: 2 }, { i: 4, k: 3 }, { i: 5, k: 4 }];
      if (b) { pts.push([508, 203], [564, 203], [620, 203], [620, 138]); idx.push({ i: 7, k: 'lane' }, { i: 9, k: 5 }); }
      else { pts.push([620, 138]); idx.push({ i: 6, k: 5 }); }
      pts.push([660, 138]);
    }
    cum = [0];
    for (var n = 1; n < pts.length; n++) cum.push(cum[n - 1] + Math.hypot(pts[n][0] - pts[n - 1][0], pts[n][1] - pts[n - 1][1]));
    total = cum[cum.length - 1];
    if (!vertical) { stops = idx; stops.forEach(function (s) { s.d = cum[s.i]; }); }
    lane.classList.toggle('is-active', b);
    reset();
  }
  function at(dd) {
    var n = 1;
    while (n < cum.length - 1 && cum[n] < dd) n++;
    var t = (dd - cum[n - 1]) / (cum[n] - cum[n - 1] || 1);
    return [pts[n - 1][0] + (pts[n][0] - pts[n - 1][0]) * t, pts[n - 1][1] + (pts[n][1] - pts[n - 1][1]) * t];
  }
  function place() {
    var p = at(d);
    pkg.setAttribute('transform', 'translate(' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')');
    moveCallout(p);
  }
  /* celular: popup grande com o card completo do perfil, acima da tarefa */
  function openPopup() {
    var pr = profiles[prof];
    clearTimeout(popupTimer);
    popupIn.textContent = '';
    popupIn.className = 'ai-belt__popup-in p' + prof;
    var head = html('div', 'ai-belt__popup-head');
    head.appendChild(html('span', 'ai-belt__badge', 'P' + prof));
    head.appendChild(html('strong', '', pr.querySelector('h4').textContent.replace(/^P\d\s*/, '')));
    popupIn.appendChild(head);
    [].slice.call(pr.querySelector('.ai-flow__fold-in').children).forEach(function (c) {
      popupIn.appendChild(c.cloneNode(true));
    });
    popup.classList.add('is-on');
    var sr = svg.getBoundingClientRect(), hr = holder.getBoundingClientRect();
    var ox = sr.left - hr.left, oy = sr.top - hr.top, left, w, bottom, ax;
    if (vertical) {
      var k = sr.width / 340;
      w = 328 * k; left = ox + 6 * k; bottom = oy + (210 - 40) * k; ax = 38 * k;
    } else {
      var kh = sr.width / 680, px = 172 * kh;
      w = Math.min(hr.width, Math.max(360 * kh, 340));
      left = Math.max(0, Math.min(ox + px - 90 * kh, hr.width - w));
      bottom = oy + 128 * kh; ax = ox + px - left;
    }
    popup.style.width = w.toFixed(1) + 'px';
    popup.style.setProperty('--ax', ax.toFixed(1) + 'px');
    popup.style.transform = 'translate(' + left.toFixed(1) + 'px,' + Math.max(-140, bottom - popup.offsetHeight).toFixed(1) + 'px)';
    popupIn.classList.remove('is-closing');
    void popupIn.offsetWidth;
    popupIn.classList.add('is-opening');
    popupOpen = true;
    callout.classList.remove('is-on'); calloutKey = '';
  }
  function openReviewPopup() {
    var list = root.querySelector('.ai-flow__review-steps');
    if (!list) return;
    clearTimeout(popupTimer);
    popupIn.textContent = '';
    popupIn.className = 'ai-belt__popup-in review p' + prof;
    var head = html('div', 'ai-belt__popup-head');
    head.appendChild(html('span', 'ai-belt__badge', '04'));
    head.appendChild(html('strong', '', steps[3].querySelector('h4').textContent));
    popupIn.appendChild(head);
    var summary = html('ol', 'ai-flow__review-steps');
    [].slice.call(list.children).forEach(function (item) {
      summary.appendChild(html('li', '', item.dataset.popup));
    });
    popupIn.appendChild(summary);
    popup.classList.add('is-on');
    var sr = svg.getBoundingClientRect(), hr = holder.getBoundingClientRect();
    var box = stations[3].getBBox(), scale = sr.width / (vertical ? 340 : 680);
    var ox = sr.left - hr.left, oy = sr.top - hr.top;
    var anchor = ox + (box.x + box.width / 2) * scale;
    var w = vertical ? 328 * scale : Math.min(hr.width, Math.max(420 * scale, 360));
    var left = Math.max(0, Math.min(anchor - w / 2, hr.width - w));
    var bottom = oy + (vertical ? box.y : 128) * scale;
    popup.style.width = w.toFixed(1) + 'px';
    popup.style.setProperty('--ax', (anchor - left).toFixed(1) + 'px');
    popup.style.transform = 'translate(' + left.toFixed(1) + 'px,' + Math.max(-140, bottom - popup.offsetHeight).toFixed(1) + 'px)';
    popupIn.classList.remove('is-closing');
    void popupIn.offsetWidth;
    popupIn.classList.add('is-opening');
    popupOpen = true;
    callout.classList.remove('is-on'); calloutKey = '';
  }
  function openHandoffPopup() {
    clearTimeout(popupTimer);
    popupIn.textContent = '';
    popupIn.className = 'ai-belt__popup-in handoff p' + prof;
    var head = html('div', 'ai-belt__popup-head');
    head.appendChild(html('span', 'ai-belt__badge', '05'));
    head.appendChild(html('strong', '', steps[4].querySelector('h4').textContent));
    popupIn.appendChild(head);
    popupIn.appendChild(html('p', '', T.handoff));
    popup.classList.add('is-on');
    var sr = svg.getBoundingClientRect(), hr = holder.getBoundingClientRect();
    var box = stations[4].getBBox(), scale = sr.width / (vertical ? 340 : 680);
    var ox = sr.left - hr.left, oy = sr.top - hr.top;
    var anchor = ox + (box.x + box.width / 2) * scale;
    var w = vertical ? 328 * scale : Math.min(hr.width, Math.max(360 * scale, 340));
    var left = Math.max(0, Math.min(anchor - w / 2, hr.width - w));
    var bottom = oy + (vertical ? box.y : 128) * scale;
    popup.style.width = w.toFixed(1) + 'px';
    popup.style.setProperty('--ax', (anchor - left).toFixed(1) + 'px');
    popup.style.transform = 'translate(' + left.toFixed(1) + 'px,' + Math.max(-140, bottom - popup.offsetHeight).toFixed(1) + 'px)';
    popupIn.classList.remove('is-closing');
    void popupIn.offsetWidth;
    popupIn.classList.add('is-opening');
    popupOpen = true;
    callout.classList.remove('is-on'); calloutKey = '';
  }
  function closePopup(now) {
    if (!popupOpen) return;
    popupOpen = false;
    clearTimeout(popupTimer);
    if (now) { popup.classList.remove('is-on'); return; }
    popupIn.classList.remove('is-opening');
    popupIn.classList.add('is-closing');
    popupTimer = setTimeout(function () { popup.classList.remove('is-on'); }, 380);
  }
  /* celular: o card do perfil acompanha a tarefa, logo acima dela */
  function moveCallout(p) {
    var show = vertical && phase > 0 && !popupOpen;
    callout.classList.toggle('is-on', show);
    if (!show) { calloutKey = ''; return; }
    var key = String(prof);
    if (key !== calloutKey) {
      calloutKey = key;
      var pr = profiles[prof];
      calloutIn.textContent = '';
      calloutIn.className = 'ai-belt__callout-in p' + prof;
      var b = html('span', 'ai-belt__badge', 'P' + prof);
      var t = html('strong', '', pr.querySelector('h4').textContent.replace(/^P\d\s*/, ''));
      var sc = html('small', '', pr.querySelector('.ai-flow__scope').textContent);
      calloutIn.appendChild(b); calloutIn.appendChild(t); calloutIn.appendChild(sc);
      void calloutIn.offsetWidth;
      calloutIn.classList.add('pop');
    }
    var sr = svg.getBoundingClientRect(), hr = holder.getBoundingClientRect();
    var k = sr.width / 340;
    callout.style.width = (328 * k).toFixed(1) + 'px';
    callout.style.transform = 'translate(' + (sr.left - hr.left + 6 * k).toFixed(1) + 'px,' +
      (sr.top - hr.top + (p[1] - 34) * k - callout.offsetHeight).toFixed(1) + 'px)';
  }
  function clearOn() { stations.forEach(function (s) { s.classList.remove('is-on'); }); }
  function markProfile(on) {
    if (on) root.classList.add('has-active');
    profiles.forEach(function (p, i) { p.classList.toggle('is-active', on && i === prof); });
  }
  function paint() {
    pkg.setAttribute('class', 'ai-belt__pkg' + (phase ? ' p' + prof : ''));
    pkgText.textContent = phase === 0 ? T.task :
      phase === 1 ? 'P' + prof : 'P' + prof + ' ' + (phase === 2 ? T.tested : T.merged);
    root.dataset.activeProfile = prof;
    updateMobileStatus();
    profiles.forEach(function (p, i) { p.classList.toggle('is-current', i === prof); });
    stagePicks.forEach(function (btn, i) { btn.setAttribute('aria-pressed', String(i === prof)); });
    if (stageSelect) stageSelect.value = mode === 'fixed' ? String(prof) : '';
  }
  function reset() {
    d = 0; j = 0; dwell = 0; end = 0; phase = 0;
    closePopup(true);
    clearOn(); paint(); place();
  }
  function stepText(i) {
    var li = steps[i];
    return '0' + (i + 1) + ' ' + li.querySelector('h4').textContent + ': ' + li.querySelector('p').textContent;
  }
  function followStage(i) {
    if (!vertical || !visible || typeof i !== 'number') return;
    var box = stations[i].getBoundingClientRect();
    var y = box.top + box.height / 2;
    if (y < 112 || y > window.innerHeight - 112) {
      window.scrollTo({ top: Math.max(0, window.scrollY + y - window.innerHeight * .55), behavior: 'smooth' });
    }
  }
  function arrive(k) {
    clearOn();
    if (k === 'lane') { cap.textContent = T.lane; dwell = 1.6; return; }
    followStage(k);
    stations[k].classList.add('is-on');
    if (k === 1) {
      phase = 1; paint(); markProfile(true);
      var sc = profiles[prof].querySelector('.ai-flow__scope').textContent;
      var nm = profiles[prof].querySelector('h4').textContent.replace(/^P\d\s*/, '');
      cap.textContent = stepText(1) + ' ' + T.thistask + ' P' + prof + ' ' + nm + ' (' + sc + ').';
      openPopup();
      dwell = 3.4 + profiles[prof].querySelectorAll('li').length * 0.6;
      return;
    }
    if (k === 3) { phase = 2; paint(); cap.textContent = stepText(k); openReviewPopup(); dwell = 3.5; return; }
    if (k === 4 && chk.checked) { cap.textContent = stepText(k); openHandoffPopup(); dwell = 3.5; return; }
    if (k === 5) { phase = 3; paint(); }
    cap.textContent = (k === 4 && !chk.checked) ? T.nohand : stepText(k);
    dwell = 1.1;
  }

  /* ---------- laço ---------- */
  function frame(ts) {
    if (!running) return;
    var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
    if (end > 0) {
      end -= dt;
      if (end <= 0) { if (mode === 'cycle') prof = (prof + 1) % 4; reset(); }
    } else if (dwell > 0) {
      dwell -= dt;
      if (popupOpen && hoveredStation < 0 && dwell <= 0.45) closePopup();
    } else {
      clearOn();
      d += V * dt;
      if (j < stops.length && d >= stops[j].d) { d = stops[j].d; arrive(stops[j].k); j++; }
      else if (d >= total) { d = total; end = 1.6; cap.textContent = T.done; }
      place();
    }
    requestAnimationFrame(frame);
  }
  function sync() {
    var want = userPlay && visible;
    root.classList.toggle('is-paused', !want);
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!want) running = false;
    playBtn.textContent = userPlay ? T.pause : T.play;
    playBtn.dataset.playing = String(userPlay);
  }

  playBtn.addEventListener('click', function () { userPlay = !userPlay; sync(); });
  cycBtn.addEventListener('click', function () { mode = 'cycle'; build(); userPlay = true; sync(); });
  chk.addEventListener('change', build);
  function selectProfile(i) { mode = 'fixed'; prof = i; build(); markProfile(true); userPlay = true; sync(); }
  stagePicks.forEach(function (btn, i) {
    btn.addEventListener('click', function () { selectProfile(i); });
  });
  if (stageSelect) stageSelect.addEventListener('change', function () {
    if (stageSelect.value !== '') selectProfile(Number(stageSelect.value));
  });

  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) {
      inView = es[0].intersectionRatio >= 0.15;
      visible = inView && !document.hidden;
      updateMobileStatus();
      sync();
    }, { threshold: 0.15 }).observe(belt);
  }
  document.addEventListener('visibilitychange', function () { visible = inView && !document.hidden; updateMobileStatus(); sync(); });
  var onMq = function () {
    if (mq.matches !== vertical) {
      draw(); build(); placeCaption(); updateMobileStatus();
    }
  };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);

  draw();
  build();
  placeCaption();
  updateMobileStatus();
  sync();
})();
