(function () {
  'use strict';
  var section = document.querySelector('.ai-engineering');
  var flow = document.querySelector('.ai-flow[data-belt]');
  var infra = document.querySelector('.ai-infra[data-infra]');
  if (!section || !flow || !infra) return;

  var pt = document.documentElement.lang.toLowerCase().indexOf('pt') === 0;
  var targets = [
    {
      region: flow,
      control: flow.querySelector('.ai-belt__controls .ai-belt__btn'),
      label: pt ? 'Fluxo de desenvolvimento' : 'Development flow'
    },
    {
      region: infra,
      control: infra.querySelector('.ai-infra__bar .ai-belt__btn'),
      label: pt ? 'Segurança de infraestrutura por estágio' : 'Infrastructure security by stage'
    }
  ];
  if (targets.some(function (target) { return !target.control; })) return;

  var bar = document.createElement('div');
  bar.className = 'ai-mobile-animation-control';
  bar.hidden = true;
  var aiIcon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  aiIcon.setAttribute('viewBox', '0 0 24 24');
  aiIcon.setAttribute('class', 'ai-mobile-animation-control__mark');
  aiIcon.setAttribute('aria-hidden', 'true');
  [
    'm12 3 1.6 5.4L19 10l-5.4 1.6L12 17l-1.6-5.4L5 10l5.4-1.6L12 3Z',
    'm19 16 .7 2.3L22 19l-2.3.7L19 22l-.7-2.3L16 19l2.3-.7L19 16Z'
  ].forEach(function (pathData) {
    var path = document.createElementNS(aiIcon.namespaceURI, 'path');
    path.setAttribute('d', pathData);
    aiIcon.appendChild(path);
  });
  var button = document.createElement('button');
  button.type = 'button';
  button.className = 'ai-mobile-animation-control__button';
  var icon = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  icon.setAttribute('viewBox', '0 0 24 24');
  icon.setAttribute('aria-hidden', 'true');
  var play = document.createElementNS(icon.namespaceURI, 'path');
  play.setAttribute('d', 'M8 5v14l11-7z');
  play.setAttribute('class', 'is-play');
  var pause = document.createElementNS(icon.namespaceURI, 'path');
  pause.setAttribute('d', 'M7 5h4v14H7zM15 5h4v14h-4z');
  pause.setAttribute('class', 'is-pause');
  icon.appendChild(play);
  icon.appendChild(pause);
  button.appendChild(icon);
  bar.appendChild(aiIcon);
  bar.appendChild(button);
  document.body.appendChild(bar);

  var active = targets[0];
  function render() {
    var playing = active.control.dataset.playing === 'true';
    bar.dataset.playing = String(playing);
    button.setAttribute('aria-label', (playing ? (pt ? 'Pausar' : 'Pause') : (pt ? 'Continuar' : 'Resume')) + ' ' + active.label);
  }
  function update() {
    var bounds = section.getBoundingClientRect();
    bar.hidden = bounds.bottom <= 0 || bounds.top >= window.innerHeight;
    if (bar.hidden) return;
    var center = window.innerHeight / 2;
    var distances = targets.map(function (target) {
      var rect = target.region.getBoundingClientRect();
      return center < rect.top ? rect.top - center : center > rect.bottom ? center - rect.bottom : 0;
    });
    if (distances[1] < distances[0]) active = targets[1];
    else if (distances[0] < distances[1]) active = targets[0];
    render();
  }
  var queued = false;
  function scheduleUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(function () { queued = false; update(); });
  }

  button.addEventListener('click', function () { active.control.click(); render(); });
  targets.forEach(function (target) {
    new MutationObserver(render).observe(target.control, { attributes: true, attributeFilter: ['data-playing'] });
  });
  window.addEventListener('scroll', scheduleUpdate, { passive: true });
  window.addEventListener('resize', scheduleUpdate);
  update();
})();
