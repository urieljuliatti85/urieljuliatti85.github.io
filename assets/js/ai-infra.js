/* "Infrastructure security by stage": arquitetura animada que cresce do MVP à escala.
   Os textos dos controles vêm da própria página (listas por estágio); os rótulos do desenho vêm do JSON embutido.
   Desktop: diagrama horizontal. Celular e tablet estreito (<= 900px): diagrama vertical, sem rolagem lateral. */
(function () {
  'use strict';
  var root = document.querySelector('.ai-infra[data-infra]');
  if (!root || !window.requestAnimationFrame) return;
  var data;
  try { data = JSON.parse(root.querySelector('.ai-infra__data').textContent); } catch (e) { return; }
  var UI = data.ui, N = data.nodes;
  var arts = [].slice.call(root.querySelectorAll('.ai-infra__stage'));
  if (arts.length !== 3) return;
  var lists = arts.map(function (a) { return [].slice.call(a.querySelectorAll('li')); });
  var total = lists.reduce(function (n, l) { return n + l.length; }, 0);

  var NS = 'http://www.w3.org/2000/svg';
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

  /* ---------- geometria ---------- */
  var ST = { client: 1, edge: 2, app: 1, db: 1, github: 1, staging: 2, logs: 3, backup: 3 };
  var G = {
    h: {
      vb: '0 0 680 300',
      nodes: { client: [10, 118, 100, 64], edge: [150, 118, 110, 64], app: [300, 118, 110, 64], db: [450, 118, 110, 64],
               github: [300, 20, 110, 56], staging: [300, 224, 110, 56], logs: [150, 224, 110, 56], backup: [450, 224, 110, 56] },
      links: [['c-app', 1, 110, 150, 300, 150], ['app-db', 1, 410, 150, 450, 150], ['gh', 1, 355, 76, 355, 118],
              ['app-st', 2, 355, 182, 355, 224], ['edge-logs', 3, 205, 182, 205, 224], ['db-bk', 3, 505, 182, 505, 224]],
      good: [[110, 150], [505, 150]],
      bad: { 1: [[110, 150], [300, 150]], 2: [[110, 150], [150, 150]] },
      alert: [[205, 150], [205, 224]], logsAt: [205, 252],
      tag: function (b) { return [b[0] + 4, 106, 'start']; }, speed: 150
    },
    v: {
      vb: '0 0 340 356',
      nodes: { client: [10, 8, 150, 56], edge: [10, 78, 150, 56], app: [10, 148, 150, 56], db: [10, 218, 150, 56],
               logs: [182, 78, 148, 56], github: [182, 148, 148, 56], backup: [182, 218, 148, 56], staging: [10, 288, 150, 56] },
      links: [['c-app', 1, 85, 64, 85, 148], ['app-db', 1, 85, 204, 85, 218], ['gh', 1, 160, 176, 182, 176],
              ['edge-logs', 3, 160, 106, 182, 106], ['db-bk', 3, 160, 246, 182, 246]],
      good: [[85, 64], [85, 246]],
      bad: { 1: [[85, 64], [85, 148]], 2: [[85, 64], [85, 78]] },
      alert: [[85, 106], [182, 106]], logsAt: [256, 106],
      tag: function (b) { return [b[0] + 12, b[1] - 8, 'start']; }, speed: 120
    }
  };

  /* ---------- estrutura fixa ---------- */
  var heading = root.querySelector('.ai-flow__heading');
  var scene = html('div', 'ai-infra__scene');
  var holder = html('div', 'ai-infra__holder');
  var cap = html('p', 'ai-infra__caption');
  var capT = html('strong', '', ''), capX = html('span', '', '');
  cap.appendChild(capT); cap.appendChild(capX);
  var bar = html('div', 'ai-infra__bar');
  var playBtn = html('button', 'ai-belt__btn', UI.play); playBtn.type = 'button';
  var meter = html('div', 'ai-infra__meter');
  var fill = html('span', 'ai-infra__fill');
  var meterTrack = html('div', 'ai-infra__track'); meterTrack.appendChild(fill);
  var count = html('span', 'ai-infra__count', '');
  meter.appendChild(meterTrack); meter.appendChild(count);
  bar.appendChild(playBtn); bar.appendChild(meter);
  scene.appendChild(holder); scene.appendChild(cap); scene.appendChild(bar);
  var lead = root.querySelector('.ai-infra__lead');
  var stages = root.querySelector('.ai-infra__stages');
  (stages || lead || heading).parentNode.insertBefore(scene, (stages || lead || heading).nextSibling);
  root.classList.add('is-live');

  /* ---------- desenho ---------- */
  var popup = html('div', 'ai-infra__popup');
  popup.setAttribute('aria-hidden', 'true');
  var popupIn = html('div', 'ai-infra__popup-in');
  popup.appendChild(popupIn);
  root.insertBefore(popup, stages || scene);
  var popupOpen = false, popupTimer = 0, step = 3, held = false, tickedLi = null;
  var vertical = false, geo, svg, nodeEls, linkEls, pktLayer, tagEl;
  function placeResponsiveContent() {
    if (mq.matches) {
      popupIn.appendChild(cap);
      popupIn.appendChild(meter);
    } else {
      scene.insertBefore(cap, bar);
      bar.appendChild(meter);
    }
  }
  function appendMobilePopupExtras() {
    if (!mq.matches) return;
    var footer = root.querySelector('.ai-infra__footer');
    if (footer) popupIn.appendChild(html('p', 'ai-infra__popup-summary', footer.textContent));
    popupIn.appendChild(meter);
  }
  function draw() {
    vertical = mq.matches; geo = vertical ? G.v : G.h;
    holder.textContent = '';
    popupIn.textContent = '';
    svg = el('svg', { viewBox: geo.vb, 'aria-hidden': 'true', focusable: 'false' });
    svg.setAttribute('class', 'ai-infra__svg' + (vertical ? ' is-v' : ''));
    linkEls = geo.links.map(function (l) {
      var ln = el('line', { 'class': 'ai-infra__link s' + l[1], x1: l[2], y1: l[3], x2: l[4], y2: l[5] });
      ln.dataset.st = l[1]; svg.appendChild(ln); return ln;
    });
    nodeEls = {};
    Object.keys(geo.nodes).forEach(function (id) {
      var b = geo.nodes[id];
      var g = el('g', { 'class': 'ai-infra__node s' + ST[id] + ' is-off' });
      g.dataset.id = id;
      g.appendChild(el('rect', { x: b[0], y: b[1], width: b[2], height: b[3], rx: 9 }));
      g.appendChild(el('text', { 'class': 'ai-infra__nt', x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 - 2 }, N[id].t));
      var sub = el('text', { 'class': 'ai-infra__ns', x: b[0] + b[2] / 2, y: b[1] + b[3] / 2 + 15 }, '');
      g.appendChild(sub); g._sub = sub; svg.appendChild(g); nodeEls[id] = g;
    });
    pktLayer = el('g', {}); svg.appendChild(pktLayer);
    tagEl = el('text', { 'class': 'ai-infra__tag' }, ''); svg.appendChild(tagEl);
    holder.appendChild(svg);
    popup.classList.remove('is-on'); popup.setAttribute('aria-hidden', 'true'); popupOpen = false;
    placeResponsiveContent();
    pkts = [];
  }

  /* ---------- estado ---------- */
  var stage = 1, ticked = 0, wait = 0, finished = false;
  var userPlay = !reduce, visible = true, running = false, last = 0;
  var pkts = [], goodT = 0.4, badT = 1.2;

  function applyNodes(animate) {
    var delay = 0;
    Object.keys(nodeEls).forEach(function (id) {
      var g = nodeEls[id], on = ST[id] <= stage, was = !g.classList.contains('is-off');
      g.style.transitionDelay = (animate && on && !was) ? (delay += 0.14) + 's' : '0s';
      g.classList.toggle('is-off', !on);
      var s = N[id].s, txt = '';
      for (var i = 0; i < 3; i++) if (i < stage && s[i] !== undefined && s[i] !== '') txt = s[i];
      g._sub.textContent = txt;
    });
    linkEls.forEach(function (ln) { ln.classList.toggle('is-off', +ln.dataset.st > stage); });
  }
  function applyLists() {
    lists.forEach(function (l, i) {
      l.forEach(function (li, j) {
        var done = i < stage - 1 || (i === stage - 1 && j < ticked);
        li.classList.toggle('is-done', done);
        li.classList.remove('is-now');
      });
      arts[i].classList.toggle('is-active', i === stage - 1);
      arts[i].classList.toggle('is-inherited', i < stage - 1);
      arts[i].classList.toggle('is-current', i === stage - 1);
      if (i !== stage - 1) arts[i].open = false;
    });
    root.classList.add('has-active');
  }
  function meterUpdate() {
    var done = 0;
    for (var i = 0; i < stage - 1; i++) done += lists[i].length;
    done += ticked;
    fill.style.width = (done / total * 100).toFixed(1) + '%';
    count.textContent = done + ' / ' + total + ' ' + UI.counter;
  }
  function setCaption(item) {
    var a = arts[stage - 1];
    capT.textContent = UI.stages[stage - 1] + ' · ';
    capX.textContent = item ? item : a.querySelector('.ai-infra__goal').textContent;
  }
  /* popup do estágio: abre sobre o diagrama, dá tempo de ler e fecha */
  function areasOf(i) {
    var seen = {}, out = [];
    lists[i].forEach(function (li) {
      var b = li.querySelector('b'); if (!b) return;
      var t = b.textContent; if (!seen[t]) { seen[t] = 1; out.push(t); }
    });
    return out;
  }
  function readTime(i) { return 5.2 + areasOf(i).length * 0.45; }
  function openPopup() {
    var a = arts[stage - 1];
    clearTimeout(popupTimer);
    popupIn.textContent = '';
    popupIn.className = 'ai-infra__popup-in s' + stage;
    var head = html('div', 'ai-infra__popup-head');
    head.appendChild(html('span', 'ai-infra__badge', String(stage)));
    head.appendChild(html('strong', '', a.querySelector('.ai-infra__pick').textContent.replace(/^\d+\s*/, '')));
    popupIn.appendChild(head);
    if (mq.matches) popupIn.appendChild(cap);
    else popupIn.appendChild(html('p', 'ai-infra__popup-goal', a.querySelector('.ai-infra__goal').textContent));
    var chips = html('div', 'ai-infra__chips');
    areasOf(stage - 1).forEach(function (t) { chips.appendChild(html('span', '', t)); });
    popupIn.appendChild(chips);
    popupIn.appendChild(html('p', 'ai-infra__popup-count', lists[stage - 1].length + ' ' + UI.controls));
    appendMobilePopupExtras();
    popup.classList.add('is-on');
    popup.setAttribute('aria-hidden', 'false');
    popupIn.classList.remove('is-closing'); void popupIn.offsetWidth; popupIn.classList.add('is-opening');
    popupOpen = true;
  }
  /* popup de cada controle que recebe o check */
  function itemText(li) {
    var c = li.cloneNode(true), b = c.querySelector('b');
    if (b) b.parentNode.removeChild(b);
    return c;
  }
  function itemTime(li) {
    var words = itemText(li).textContent.trim().split(/\s+/).length;
    return Math.max(5, words / 3 + 2);
  }
  function openItemPopup(li) {
    clearTimeout(popupTimer);
    var b = li.querySelector('b'), n = ticked, len = lists[stage - 1].length;
    popupIn.textContent = '';
    popupIn.className = 'ai-infra__popup-in is-item s' + stage;
    var head = html('div', 'ai-infra__popup-head');
    head.appendChild(html('span', 'ai-infra__badge', String(stage)));
    head.appendChild(html('strong', '', b ? b.textContent : ''));
    head.appendChild(html('span', 'ai-infra__ck'));
    popupIn.appendChild(head);
    if (mq.matches) popupIn.appendChild(cap);
    else {
      var body = html('p', 'ai-infra__popup-item');
      var src = itemText(li);
      while (src.firstChild) body.appendChild(src.firstChild);
      popupIn.appendChild(body);
    }
    popupIn.appendChild(html('p', 'ai-infra__popup-count', UI.stages[stage - 1] + ' · ' + n + ' / ' + len));
    appendMobilePopupExtras();
    popup.classList.add('is-on');
    popup.setAttribute('aria-hidden', 'false');
    popupIn.classList.remove('is-closing'); void popupIn.offsetWidth; popupIn.classList.add('is-opening');
    popupOpen = true;
  }
  function closePopup(now) {
    if (!popupOpen) return;
    popupOpen = false; clearTimeout(popupTimer);
    popup.setAttribute('aria-hidden', 'true');
    if (now) { popup.classList.remove('is-on'); return; }
    popupIn.classList.remove('is-opening'); popupIn.classList.add('is-closing');
    popupTimer = setTimeout(function () { popup.classList.remove('is-on'); }, 380);
  }
  function setStage(s, instant) {
    arts.forEach(function (a) { a.open = false; });
    stage = s; ticked = instant ? lists[s - 1].length : 0; finished = instant; held = false;
    closePopup(true);
    step = instant ? 3 : 0;
    wait = instant ? 0 : 1.3;
    applyNodes(!instant); applyLists(); meterUpdate(); setCaption(null);
    pkts.forEach(function (p) { if (p.el.parentNode) p.el.parentNode.removeChild(p.el); }); pkts = [];
  }
  function followStage() {
    if (!mq.matches || !visible) return;
    var bounds = root.getBoundingClientRect();
    if (bounds.top >= window.innerHeight || bounds.bottom <= 0) return;
    var target = popup.classList.contains('is-on') ? popup : arts[stage - 1];
    var block = target.getBoundingClientRect();
    if (Math.abs(block.top - 88) > 32) {
      window.scrollTo({ top: Math.max(0, window.scrollY + block.top - 88), behavior: 'smooth' });
    }
  }
  function tickOne() {
    var li = lists[stage - 1][ticked];
    ticked++;
    if (ticked === 1) followStage();
    applyLists(); li.classList.add('is-now'); meterUpdate();
    tickedLi = li;
    var area = li.querySelector('b');
    setCaption((area ? area.textContent + ': ' : '') + li.textContent.replace(area ? area.textContent : '', '').trim());
  }

  /* ---------- pacotes ---------- */
  function pathOf(pts) {
    var cum = [0];
    for (var i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    return { pts: pts, cum: cum, total: cum[cum.length - 1] };
  }
  function spawn(kind, pts, onEnd) {
    var c = el('circle', { 'class': 'ai-infra__pkt ' + kind, r: 5, cx: pts[0][0], cy: pts[0][1] });
    pktLayer.appendChild(c);
    pkts.push({ el: c, path: pathOf(pts), d: 0, onEnd: onEnd });
  }
  function posAt(p) {
    var n = 1;
    while (n < p.path.cum.length - 1 && p.path.cum[n] < p.d) n++;
    var t = (p.d - p.path.cum[n - 1]) / (p.path.cum[n] - p.path.cum[n - 1] || 1), a = p.path.pts[n - 1], b = p.path.pts[n];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  }
  function pulse(id) {
    var g = nodeEls[id]; if (!g) return;
    g.classList.remove('is-pulse'); void g.getBoundingClientRect(); g.classList.add('is-pulse');
    setTimeout(function () { g.classList.remove('is-pulse'); }, 700);
  }
  function burst(pt) {
    var r = el('circle', { 'class': 'ai-infra__burst', cx: pt[0], cy: pt[1], r: 6 });
    pktLayer.appendChild(r);
    setTimeout(function () { if (r.parentNode) r.parentNode.removeChild(r); }, 800);
    var t = geo.tag(pt);
    tagEl.setAttribute('x', t[0]); tagEl.setAttribute('y', t[1]); tagEl.setAttribute('text-anchor', t[2]);
    tagEl.textContent = (stage === 1 ? data.blocks[0] : data.blocks[1]) + ' ✕';
    tagEl.classList.remove('is-show'); void tagEl.getBoundingClientRect(); tagEl.classList.add('is-show');
  }
  function spawnGood() { spawn('good', geo.good, function () { pulse('db'); }); }
  function spawnBad() {
    var path = geo.bad[stage === 1 ? 1 : 2];
    spawn('bad', path, function () {
      var end = path[path.length - 1];
      burst(end);
      if (stage === 3) spawn('alert', geo.alert, function () { pulse('logs'); });
    });
  }

  /* ---------- laço ---------- */
  function frame(ts) {
    if (!running) return;
    var dt = Math.min((ts - last) / 1000, 0.05); last = ts;
    wait -= dt;
    if (wait <= 0 && step < 3) {
      if (step === 0) { openPopup(); wait = readTime(stage - 1); step = 1; }
      else if (step === 1) { closePopup(); wait = 0.6; step = 2; }
      else { step = 3; wait = 0.2; }
    } else if (wait <= 0) {
      if (step === 4) { closePopup(); step = 5; wait = 0.55; }
      else if (step === 5) { step = 3; wait = 0.1; }
      else if (ticked < lists[stage - 1].length) {
        tickOne(); openItemPopup(tickedLi); step = 4; wait = itemTime(tickedLi);
      }
      else if (!held) { held = true; wait = 1.6; }
      else { held = false; setStage(stage < 3 ? stage + 1 : 1, false); }
    }
    goodT -= dt; badT -= dt;
    if (goodT <= 0) { spawnGood(); goodT = 1.7; }
    if (badT <= 0) { spawnBad(); badT = 2.5; }
    for (var i = pkts.length - 1; i >= 0; i--) {
      var p = pkts[i]; p.d += geo.speed * dt;
      if (p.d >= p.path.total) {
        if (p.el.parentNode) p.el.parentNode.removeChild(p.el);
        pkts.splice(i, 1); if (p.onEnd) p.onEnd();
      } else {
        var xy = posAt(p); p.el.setAttribute('cx', xy[0].toFixed(1)); p.el.setAttribute('cy', xy[1].toFixed(1));
      }
    }
    requestAnimationFrame(frame);
  }
  function sync() {
    var want = userPlay && visible;
    root.classList.toggle('is-paused', !want);
    if (want && !running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
    else if (!want) running = false;
    playBtn.textContent = userPlay ? UI.pause : UI.play;
    playBtn.dataset.playing = String(userPlay);
  }

  /* ---------- eventos ---------- */
  playBtn.addEventListener('click', function () { userPlay = !userPlay; sync(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (es) { visible = es[0].isIntersecting; sync(); }, { threshold: 0.01 }).observe(root);
  }
  document.addEventListener('visibilitychange', function () { visible = !document.hidden; sync(); });
  var onMq = function () { if (mq.matches !== vertical) { draw(); applyNodes(false); } };
  if (mq.addEventListener) mq.addEventListener('change', onMq); else mq.addListener(onMq);

  draw();
  setStage(1, reduce);
  sync();
})();
