/* GASTRO-X home: food scattered round the kitchen. As you scroll, the notes on the food about to go off
   are crossed out, that food is picked up one piece at a time and tossed into a tight pile on a plate
   drawn in pencil, the rest is pushed to the edges of the page, and the recipe is written under it. */
(function () {
  'use strict';
  var stage = document.getElementById('stage'), table = document.getElementById('table');
  if (!stage || !table) return;
  var still = window.matchMedia('(prefers-reduced-motion: reduce)');

  // w: width in vmin. s: scattered position in a wide window, m: in a tall one (centre, % of the stage, rotation).
  // g: place in the pile, in vmin from the plate centre, with its rotation. e: place at the edge once pushed aside (% of the stage).
  // risk: food about to go in the bin, in the order it is picked up.
  var FOODS = [
    { k: 'courgette', w: 24, s: [20, 46, -14], m: [27, 34, -14], g: [-11, 5, -24], risk: 1 },
    { k: 'onions',    w: 20, s: [85, 75, 16],  m: [82, 68, 16],  g: [12, -7, 18],  risk: 2 },
    { k: 'mushrooms', w: 18, s: [63, 86, 3],   m: [70, 85, 3],   g: [5, 13, -8],   risk: 5 },
    { k: 'pepper',    w: 14, s: [88, 22, 8],   m: [86, 26, 8],   g: [-10, -8, 12], risk: 3 },
    { k: 'eggs',      w: 20, s: [70, 16, -4],  m: [62, 19, -4],  g: [0, -1, -3],   risk: 4 },
    { k: 'apple',     w: 13, s: [12, 19, -8],  m: [14, 21, -8],  e: [3, 30, -22], risk: 0 },
    { k: 'lemon',     w: 13, s: [12, 78, -6],  m: [16, 68, -6],  e: [5, 94, 18],   risk: 0 },
    { k: 'banana',    w: 14, s: [37, 87, 10],  m: [30, 86, 10],  e: [95, 90, -30], risk: 0 },
    { k: 'tomatoes',  w: 15, s: [84, 49, 6],   m: [74, 35, 6],   e: [97, 40, 14], risk: 0 }
  ];
  var UP = 'M2 30 C 22 34, 38 24, 48 6 M48 6 l-9 3 M48 6 l2 9';
  var DOWN = 'M2 8 C 22 4, 38 14, 48 30 M48 30 l-9 -3 M48 30 l1 -9';
  // pencil notes on the food at risk: [dx, dy (vmin), arrow] for wide and tall windows; null hides the note
  var NOTES = [
    { on: 'eggs',      text: 'use by tomorrow', wide: [-30, 10, UP],    tall: [-26, 9, UP] },
    { on: 'courgette', text: 'going soft',      wide: [-10, -12, DOWN], tall: null },
    { on: 'onions',    text: 'wilting',         wide: [-24, 7, UP],     tall: [-24, -6, DOWN] }
  ];
  var WORDS = ['trust', 'cook', 'eat', 'finish'];
  var N_RISK = 5, PICK0 = 0.1, PICK_STEP = 0.07, FLIGHT = 0.26;   // scroll progress at which each piece is picked up, and how long it flies
  var base = stage.getAttribute('data-food');

  function byKey(k) { return FOODS.filter(function (x) { return x.k === k; })[0]; }
  var imgs = FOODS.map(function (f, i) {
    var im = new Image();
    im.src = base + f.k + '.webp'; im.alt = ''; im.className = 'cut'; im.decoding = 'async';
    im.style.viewTransitionName = 'food-' + f.k;   // flies to its place on the next page
    im.addEventListener('load', ask);
    stage.appendChild(im);
    f.spin = (i % 2 ? 1 : -1) * (70 + i * 23);   // extra turn while tossed
    f.arc = (i % 2 ? 1 : -1) * (16 + i * 3);      // how far the flight bows sideways, vmin
    return im;
  });
  var notes = NOTES.map(function (n) {
    var p = document.createElement('p');
    p.className = 'scribble'; p.setAttribute('aria-hidden', 'true');
    p.innerHTML = '<span class="txt">' + n.text + '</span><svg class="arrow" viewBox="0 0 60 40"><path/></svg>';
    stage.appendChild(p);
    return p;
  });
  var NSVG = 'http://www.w3.org/2000/svg';
  var plate = document.createElementNS(NSVG, 'svg'), plateP = document.createElementNS(NSVG, 'path');
  plate.setAttribute('class', 'plate'); plate.setAttribute('viewBox', '0 0 100 100'); plate.setAttribute('aria-hidden', 'true');
  plateP.setAttribute('d', loop()); plateP.setAttribute('pathLength', '1');
  plate.appendChild(plateP); stage.insertBefore(plate, stage.firstChild);
  var question = document.getElementById('question');
  var dinner = document.getElementById('dinner'), title = dinner.querySelector('.hand'), hint = document.getElementById('scroll-hint');

  function loop() {   // a plate drawn in one pencil stroke, ending a little past where it began
    var d = '', a0 = -2.4, n = 72;
    for (var k = 0; k <= n; k++) {
      var f = k / n, a = a0 + (2 * Math.PI + 0.5) * f, r = 46 + 3 * f;
      d += (k ? ' L' : 'M') + (50 + r * Math.cos(a)).toFixed(2) + ' ' + (50 + r * 0.94 * Math.sin(a)).toFixed(2);
    }
    return d;
  }
  function ease(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
  function back(t) { var c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }   // lands with a small settle
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v) { return Math.min(1, Math.max(0, v)); }

  function setMode() { table.classList.toggle('moving', !still.matches); }

  function frame() {
    var W = stage.clientWidth, H = stage.clientHeight, vmin = Math.min(W, H) / 100;
    var tall = W < 640 || W < H * 0.85, scale = W < 640 ? 1.35 : 1;
    var r = table.getBoundingClientRect();
    var p = still.matches ? 0 : clamp(-r.top / Math.max(1, r.height - H));
    var plateX = W / 2, plateY = H * (tall ? 0.56 : 0.58), pr = (tall ? 34 : 29) * vmin * scale;
    var push = ease(clamp((p - 0.08) / 0.3));   // the food that keeps is pushed to the edges

    FOODS.forEach(function (f, i) {
      var el = imgs[i], w = f.w * vmin * scale, at = tall ? f.m : f.s, x0 = at[0] / 100 * W, y0 = at[1] / 100 * H;
      var x, y, rot, k = 1, lift = 0;
      if (f.risk) {
        var t = clamp((p - PICK0 - (f.risk - 1) * PICK_STEP) / FLIGHT), m = ease(t);
        var x1 = plateX + f.g[0] * vmin * scale, y1 = plateY + f.g[1] * vmin * scale;
        // a bowed flight: the path bends away from the straight line, most in the middle
        var dx = x1 - x0, dy = y1 - y0, len = Math.max(1, Math.hypot(dx, dy)), bow = Math.sin(Math.PI * m) * f.arc * vmin;
        x = lerp(x0, x1, m) - dy / len * bow;
        y = lerp(y0, y1, m) + dx / len * bow - Math.sin(Math.PI * m) * 6 * vmin;
        rot = t >= 1 ? f.g[2] : lerp(at[2], f.g[2], back(t)) + f.spin * Math.sin(Math.PI * t) * 0.5;
        lift = Math.sin(Math.PI * t);
        k = 1 + 0.16 * lift + 0.3 * m;
        el.style.zIndex = t > 0 ? 10 + f.risk : 3;
      } else {
        x = lerp(x0, f.e[0] / 100 * W, push); y = lerp(y0, f.e[1] / 100 * H, push);
        rot = lerp(at[2], f.e[2], push); k = lerp(1, 0.9, push);
        el.style.zIndex = 2;
      }
      el.style.width = w + 'px';
      el.style.transform = 'translate(' + (x - w / 2) + 'px,' + (y - el.offsetHeight / 2) + 'px) rotate(' + rot + 'deg) scale(' + k + ')';
      el.style.filter = lift > 0.01 ? 'drop-shadow(' + (2 + 8 * lift) + 'px ' + (4 + 18 * lift) + 'px ' + (3 + 10 * lift) + 'px rgba(40,30,20,' + (0.24 - 0.08 * lift) + '))' : '';
    });

    NOTES.forEach(function (n, i) {
      var f = byKey(n.on), at = tall ? f.m : f.s, o = tall ? n.tall : n.wide, el = notes[i];
      el.hidden = !o;
      if (!o) return;
      var pick = PICK0 + (f.risk - 1) * PICK_STEP;
      el.querySelector('.arrow path').setAttribute('d', o[2]);
      el.style.left = Math.max(8, at[0] / 100 * W + o[0] * vmin * scale) + 'px';
      el.style.top = (at[1] / 100 * H + o[1] * vmin * scale) + 'px';
      // crossed out just before the food is picked up, then rubbed away
      el.querySelector('.txt').style.setProperty('--cross', clamp((p - pick + 0.06) / 0.05));
      el.style.opacity = 1 - clamp((p - pick - 0.02) / 0.06);
    });

    var draw = clamp((p - 0.42) / 0.22);
    plate.style.width = plate.style.height = 2 * pr + 'px';
    plate.style.transform = 'translate(' + (plateX - pr) + 'px,' + (plateY - pr) + 'px) rotate(-8deg)';
    plateP.style.strokeDashoffset = 1 - draw;
    plate.style.opacity = draw > 0 ? 1 : 0;

    question.style.top = lerp(50, tall ? 15 : 17, ease(clamp(p / 0.3))) + '%';
    dinner.style.top = (plateY + pr + 1.2 * vmin) + 'px';
    dinner.style.opacity = clamp((p - 0.68) / 0.06);
    title.style.clipPath = 'inset(-0.3em ' + (100 - 100 * clamp((p - 0.72) / 0.18)) + '% -0.3em 0)';
    hint.style.opacity = still.matches ? 0 : 1 - clamp(p / 0.05);
  }

  var queued = false;
  function ask() { if (!queued) { queued = true; requestAnimationFrame(function () { queued = false; frame(); }); } }
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  still.addEventListener('change', function () { setMode(); ask(); });
  setMode(); frame();

  // the handwritten word keeps trying alternatives
  var word = document.getElementById('word'), n = 0;
  setInterval(function () {
    if (still.matches || document.hidden) return;
    word.style.opacity = 0;
    setTimeout(function () { n = (n + 1) % WORDS.length; word.textContent = WORDS[n]; word.style.opacity = 1; }, 250);
  }, 2200);
})();
