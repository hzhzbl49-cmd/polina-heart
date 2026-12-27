/* Сердечко из слов «я тебя люблю» на разных языках.
   Как в видео: строки слов плотно укладываются и обрезаются по контуру
   сердца (маска clip). Силуэт всегда ровный и чёткий, слова физически
   не могут вылезти за границы. Заполнение идёт снизу вверх. */
(function () {
  "use strict";

  var canvas = document.getElementById("heart");
  var ctx = canvas.getContext("2d");
  var intro = document.getElementById("intro");
  var btn = document.getElementById("secretBtn");
  var hint = document.getElementById("hint");
  var line1 = document.getElementById("line1");
  var line2 = document.getElementById("line2");
  var line3 = document.getElementById("line3");

  /* ---------- Telegram Mini App ---------- */
  var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
  if (tg) {
    try {
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor("#000000");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#000000");
    } catch (e) { /* вне Telegram просто игнорируем */ }
  }

  /* палитра: красный — от светлого к тёмному, без неона */
  var COLORS = [
    [0.05, "#ff8877"],
    [0.13, "#f24a34"],
    [0.30, "#e02616"],
    [0.28, "#bd1408"],
    [0.16, "#8c0d05"],
    [0.08, "#5a0703"]
  ];

  var FONTS = [
    'system-ui, -apple-system, "Segoe UI", sans-serif',
    'Georgia, "Times New Roman", serif',
    '"Trebuchet MS", "Segoe UI", sans-serif'
  ];

  var OUTLINE_MS = 1400;   /* прорисовка контура */
  var FILL_MS = 4200;      /* заполнение словами снизу вверх */
  var PHRASE_AT = FILL_MS + 300;

  /* ---------- интро ---------- */
  function wait(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  function esc(s) {
    return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  }

  function typeInto(el, text, speed) {
    return new Promise(function (resolve) {
      var i = 0;
      (function step() {
        el.innerHTML = esc(text.slice(0, i)) + '<span class="caret"></span>';
        if (i >= text.length) { resolve(); return; }
        i += 1;
        setTimeout(step, speed + Math.random() * 28);
      })();
    });
  }

  function runIntro() {
    typeInto(line1, "[system] Initializing heart.PROTOCOL_v2.0...", 26)
      .then(function () { return wait(240); })
      .then(function () {
        line2.innerHTML = '<span class="dim">[status]</span> <span class="ok">READY</span>';
        return wait(430);
      })
      .then(function () {
        return typeInto(line3, "> Полина, у меня есть кое-что важное", 34);
      })
      .then(function () {
        btn.classList.add("show");
        hint.classList.add("show");
      });
  }

  /* ---------- сердце ---------- */
  var WORDS = [];
  var POLY = [];
  var W = 0, H = 0, DPR = 1;
  var unit = 1, cx = 0, cy = 0;
  var topY = 0, bottomY = 0;
  var started = false;
  var running = false;
  var startedAt = 0;

  function pickColor() {
    var r = Math.random(), acc = 0;
    for (var i = 0; i < COLORS.length; i++) {
      acc += COLORS[i][0];
      if (r <= acc) return COLORS[i][1];
    }
    return COLORS[COLORS.length - 1][1];
  }

  function easeOut(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  /* лёгкий «перелёт» — слово чуть проскакивает размер и садится на место */
  function easeOutBack(x) {
    var c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  /* двойной удар сердца, 0..1 */
  function heartbeat(sec) {
    var x = sec % 1.35;
    function lobe(center, width) {
      var d = (x - center) / width;
      return Math.exp(-d * d);
    }
    return lobe(0.12, 0.085) + 0.6 * lobe(0.42, 0.11);
  }

  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth;
    H = window.innerHeight;
    canvas.width = Math.floor(W * DPR);
    canvas.height = Math.floor(H * DPR);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }

  /* контур сердца: x = 16 sin^3 t, y = 13 cos t - 5 cos 2t - 2 cos 3t - cos 4t */
  function heartXY(t) {
    return {
      x: 16 * Math.pow(Math.sin(t), 3),
      y: 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)
    };
  }

  function buildPath() {
    var pts = [];
    var STEPS = 420;
    var i, t, p;
    for (i = 0; i <= STEPS; i++) {
      t = (i / STEPS) * Math.PI * 2;
      p = heartXY(t);
      pts.push({ x: cx + p.x * unit, y: cy - p.y * unit });
    }
    /* список начинаем с нижнего острия — с него рисуем контур */
    var lowest = 0;
    for (i = 1; i < pts.length; i++) if (pts[i].y > pts[lowest].y) lowest = i;
    POLY = pts.slice(lowest).concat(pts.slice(1, lowest + 1));
  }

  function tracePath(c) {
    c.beginPath();
    for (var i = 0; i < POLY.length; i++) {
      if (i === 0) c.moveTo(POLY[i].x, POLY[i].y);
      else c.lineTo(POLY[i].x, POLY[i].y);
    }
    c.closePath();
  }

  /* горизонтальные границы сердца на заданной высоте */
  function xRangeAt(y) {
    var min = Infinity, max = -Infinity;
    for (var i = 0; i < POLY.length - 1; i++) {
      var a = POLY[i], b = POLY[i + 1];
      if ((a.y <= y && b.y >= y) || (a.y >= y && b.y <= y)) {
        var k = (y - a.y) / ((b.y - a.y) || 1e-6);
        var x = a.x + (b.x - a.x) * k;
        if (x < min) min = x;
        if (x > max) max = x;
      }
    }
    if (min === Infinity) return null;
    return { left: min, right: max };
  }

  function buildWords() {
    unit = Math.min((W * 0.96) / 32, (H * 0.86) / 29.13);
    cx = W / 2;
    cy = H / 2 - 2.435 * unit;          /* визуальное центрирование */
    topY = cy - 12.13 * unit;
    bottomY = cy + 17 * unit;

    buildPath();

    var measure = document.createElement("canvas").getContext("2d");
    var baseFont = unit * 1.0;           /* крупно — каждое слово читается */
    var rowH = baseFont * 1.18;          /* воздух между строками */
    var list = [];
    var y, range, x, fs, font, text, wdt, gap;

    for (y = topY + rowH * 0.5; y < bottomY; y += rowH) {
      range = xRangeAt(y);
      if (!range) continue;

      x = range.left - baseFont * 0.15;

      while (x < range.right - baseFont * 0.1) {
        var rr = Math.random();
        fs = baseFont * (rr < 0.12
          ? 1.18 + Math.random() * 0.18          /* иногда заметно крупнее */
          : rr < 0.45
            ? 1.02 + Math.random() * 0.14
            : 0.9 + Math.random() * 0.14);

        font = FONTS[(Math.random() * FONTS.length) | 0];
        text = LOVE_WORDS[(Math.random() * LOVE_WORDS.length) | 0];

        measure.font = fs.toFixed(1) + "px " + font;
        wdt = measure.measureText(text).width;

        /* слово не должно быть шире самого сердца */
        if (wdt > range.right - range.left + baseFont) {
          x += baseFont * 0.5;
          continue;
        }

        list.push({
          x: x + wdt / 2,
          y: y + (Math.random() - 0.5) * rowH * 0.05,
          fs: fs,
          font: font,
          text: text,
          color: pickColor(),
          alpha: 0.9 + Math.random() * 0.1,
          delay: 0,
          dur: 620
        });

        gap = baseFont * (0.26 + Math.random() * 0.3);   /* просветы между словами */
        x += wdt + gap;
      }
    }

    /* заполнение: снизу вверх и мягко слева-направо — плавной волной */
    var span = Math.max(1, bottomY - topY);
    var halfW = 16 * unit;
    var leftX = cx - halfW;
    for (var i = 0; i < list.length; i++) {
      var depth = (bottomY - list[i].y) / span;          /* 0 внизу, 1 сверху */
      var nx = Math.min(1, Math.max(0, (list[i].x - leftX) / (2 * halfW)));
      list[i].delay = depth * FILL_MS * 0.82 + nx * FILL_MS * 0.18 + Math.random() * 70;
    }

    WORDS = list;
  }

  /* слово плавно проявляется и мягко «приподнимается» на место — без вспышек */
  function paintWord(c, w, p) {
    var e = easeOut(p);
    c.save();
    c.translate(w.x, w.y + (1 - e) * w.fs * 0.5);
    c.globalAlpha = w.alpha * e;
    c.font = w.fs.toFixed(1) + "px " + w.font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = w.color;
    c.fillText(w.text, 0, 0);
    c.restore();
  }

  var PHRASE = "Полина, ты будешь со мной навсегда?";

  /* только фраза — крупно, каллиграфическим шрифтом, красным градиентом.
     Под ней мягкая тёмная виньетка (эллипс, растворяется к краям),
     поэтому текст читается поверх слов и не выглядит баннером. */
  function paintPhrase(c, np) {
    var inP = easeOut(Math.min(1, np / 0.6));

    var FONT = "'Marck Script', 'Segoe Script', 'Playfair Display', Georgia, cursive";
    var maxW = W * 0.9;
    var fs = unit * 2.3;

    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";

    c.font = fs.toFixed(1) + "px " + FONT;
    var tw = c.measureText(PHRASE).width;
    if (tw > maxW) {
      fs *= maxW / tw;
      c.font = fs.toFixed(1) + "px " + FONT;
      tw = maxW;
    }

    var py = cy + 0.6 * unit;

    /* --- мягкая эллиптическая виньетка под фразой --- */
    if (inP > 0.001) {
      var hR = Math.max(tw * 0.62, unit * 8);
      var vR = unit * 5.2;
      c.save();
      c.translate(cx, py);
      c.scale(1, vR / hR);
      var vig = c.createRadialGradient(0, 0, 0, 0, 0, hR);
      vig.addColorStop(0,   "rgba(0,0,0,0.9)");
      vig.addColorStop(0.5, "rgba(0,0,0,0.74)");
      vig.addColorStop(0.8, "rgba(0,0,0,0.34)");
      vig.addColorStop(1,   "rgba(0,0,0,0)");
      c.globalAlpha = inP;
      c.fillStyle = vig;
      c.beginPath();
      c.arc(0, 0, hR, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    /* --- мягкий тёмный ореол, чтобы читалось поверх слов --- */
    c.globalAlpha = inP * 0.9;
    c.fillStyle = "#000";
    c.shadowColor = "rgba(0,0,0,0.95)";
    c.shadowBlur = fs * 0.42;
    c.fillText(PHRASE, cx, py);
    c.fillText(PHRASE, cx, py);

    /* --- сам текст: красный градиент --- */
    var grad = c.createLinearGradient(0, py - fs * 0.5, 0, py + fs * 0.5);
    grad.addColorStop(0,   "#ff8a70");
    grad.addColorStop(0.5, "#ff4030");
    grad.addColorStop(1,   "#e0180e");
    c.globalAlpha = inP;
    c.shadowColor = "rgba(0,0,0,0.5)";
    c.shadowBlur = fs * 0.06;
    c.shadowOffsetY = fs * 0.03;
    c.fillStyle = grad;
    c.fillText(PHRASE, cx, py);
    c.shadowBlur = 0;
    c.shadowOffsetY = 0;

    c.restore();
  }

  function frame(now) {
    if (!running) return;

    var t = now - startedAt;
    var beat = heartbeat(t / 1000);
    var s = 1 + 0.010 * beat;              /* очень мягкое «дыхание» */

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    /* ВАЖНО: контур и слова живут в одном трансформе — иначе контур «уезжает» */
    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);

    /* 1) слова строго внутри маски-контура */
    ctx.save();
    tracePath(ctx);
    ctx.clip();

    for (var i = 0; i < WORDS.length; i++) {
      var w = WORDS[i];
      var p = (t - w.delay) / w.dur;
      if (p <= 0) continue;
      paintWord(ctx, w, Math.min(1, p));
    }
    ctx.restore();

    /* 2) контур сердца: рисуется от острия по кругу и растворяется */
    var op = Math.min(1, t / OUTLINE_MS);
    var fade = t < FILL_MS
      ? 0.45
      : Math.max(0, 0.45 * (1 - (t - FILL_MS) / 900));

    if (fade > 0.01) {
      var n = POLY.length - 1;
      var upto = Math.max(1, Math.floor(op * n));
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(POLY[0].x, POLY[0].y);
      for (i = 1; i <= upto; i++) ctx.lineTo(POLY[i].x, POLY[i].y);
      ctx.strokeStyle = "rgba(215,45,30," + fade.toFixed(3) + ")";
      ctx.lineWidth = 1.2;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();
    }

    /* 3) фраза в центре */
    var np = (t - PHRASE_AT) / 1400;
    if (np > 0) {
      paintPhrase(ctx, Math.min(1, np));
    }

    ctx.restore();

    requestAnimationFrame(frame);
  }

  function startHeart() {
    if (started) return;
    started = true;

    intro.classList.add("hide");
    setTimeout(function () { intro.style.display = "none"; }, 620);

    canvas.classList.add("on");
    resize();
    buildWords();

    startedAt = performance.now();
    running = true;
    requestAnimationFrame(frame);
  }

  document.addEventListener("click", startHeart);

  var resizeTimer = null;
  window.addEventListener("resize", function () {
    if (!started) return;
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      resize();
      buildWords();
    }, 180);
  });

  /* #auto в адресе — сразу показать сердце без интро (удобно для проверки) */
  if (window.location.hash === "#auto") {
    startHeart();
  } else {
    runIntro();
  }
})();
