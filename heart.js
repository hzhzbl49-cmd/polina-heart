(function () {
  "use strict";

  /* автоподключение шрифта Montserrat и Telegram SDK без лишних тегов в HTML */
  (function injectAssets() {
    var fontLink = document.createElement("link");
    fontLink.rel = "stylesheet";
    fontLink.href = "https://fonts." + "googleapis.com";
    document.head.appendChild(fontLink);

    var tgScript = document.createElement("script");
    tgScript.src = "https://telegram." + "org/js/telegram-web-app.js";
    document.head.appendChild(tgScript);
  })();

  var WORDS_LIST = window.LOVE_WORDS || [
    "я тебя люблю", "I love you", "Te amo", "Je t'aime", "Ich liebe dich",
    "Ti amo", "Eu te amo", "Σ' αγαπώ", "愛してる", "好きだよ",
    "我爱你", "사랑해", "أحبك", "אני אוהב אותך", "मैं तुमसे प्यार करता हूँ",
    "Seni seviyorum", "Kocham cię", "Я тебе кохаю", "Miluji tě", "Jag älskar dig",
    "Rakastan sinua", "Ik hou van jou", "Anh yêu em", "ฉันรักเธอ", "Aku cinta kamu",
    "Te iubesc", "Szeretlek", "Обичам те", "Волим те", "Volim te",
    "Ľúbim ťa", "Ljubim te", "Aš tave myliu", "Es mīlu tevi", "Ma armastan sind",
    "Я цябе кахаю", "მე შენ მიყვარხარ", "Ես սիրում եմ քեզ", "Mən səni sevirəm", "Мен сені сүйемін",
    "Men seni sevaman", "Мен сени сүйөм", "Би чамд хайртай", "دوستت دارم", "زه تا سره مينه لرم",
    "مجھے تم سے محبت ہے", "আমি তোমাকে ভালোবাসি", "ਮੈਂ ਤੈਨੂੰ ਪਿਆਰ ਕਰਦਾ ਹਾਂ", "நான் உன்னை காதலிக்கிறேன்", "నేను నిన్ను ప్రేమిస్తున్నాను",
    "ನಾನು ನಿನ್ನನ್ನು ಪ್ರೀತಿಸುತ್ತೇನೆ", "ഞാൻ നിന്നെ സ്നേഹിക്കുന്നു", "මම ඔයාට ආදරෙයි", "ខ្ញុំស្រលាញ់អ្នក", "ຂ້ອຍຮັກເຈົ້າ",
    "ငါ မင်းကို ချစ်တယ်", "म तिमीलाई माया गर्छु", "T'estimo", "Maite zaitut", "Quérote",
    "Ég elska þig", "Is breá liom tú", "Të dua", "Те сакам", "Ek is lief vir jou",
    "Nakupenda", "እወድሻለሁ", "Waan ku jeclahay", "Ez te hez dikim", "Saya cinta awak",
    "Mahal kita", "Mi amas vin", "Rwy'n dy garu di", "Tha gaol agam ort", "Mwen renmen ou",
    "איך ליבע דיך"
  ];

  var canvas = document.getElementById("heart");
  var ctx = canvas.getContext("2d");
  var intro = document.getElementById("intro");
  var btn = document.getElementById("secretBtn");
  var hint = document.getElementById("hint");
  var line1 = document.getElementById("line1");
  var line2 = document.getElementById("line2");
  var line3 = document.getElementById("line3");
  var bgLayer = document.getElementById("bg");
  var choice = document.getElementById("choice");
  var yesBtn = document.getElementById("yesBtn");
  var noBtn = document.getElementById("noBtn");
  var finalEl = document.getElementById("final");
  var finalText = document.getElementById("finalText");

  (function loadBg() {
    if (!bgLayer) return;
    var probe = new Image();
    probe.onload = function () { bgLayer.classList.add("ready"); };
    probe.src = "bg.jpg";
  })();

  function initTg() {
    var tg = window.Telegram && window.Telegram.WebApp ? window.Telegram.WebApp : null;
    if (!tg) return;
    try {
      tg.ready();
      tg.expand();
      if (tg.disableVerticalSwipes) tg.disableVerticalSwipes();
      if (tg.setHeaderColor) tg.setHeaderColor("#fffafb");
      if (tg.setBackgroundColor) tg.setBackgroundColor("#fffafb");
    } catch (e) {}
  }
  initTg();
  setTimeout(initTg, 600);

  var COLORS = [
    [0.08, "#fb7185"],
    [0.20, "#f43f5e"],
    [0.32, "#e11d48"],
    [0.22, "#be123c"],
    [0.12, "#9f1239"],
    [0.06, "#881337"]
  ];

  var WEIGHTS = ["500", "600", "700"];

  var OUTLINE_MS = 1400;
  var FILL_MS = 4200;
  var PHRASE_AT = FILL_MS + 300;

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
        setTimeout(step, speed + Math.random() * 24);
      })();
    });
  }

  function runIntro() {
    if (!line1 || !line2 || !line3) return;
    line1.innerHTML = '<span class="dim">ДЛЯ САМОЙ ЛУЧШЕЙ</span>';
    wait(280)
      .then(function () {
        line2.innerHTML = '<span class="dim">СТАТУС: <span class="ok">ОСОБЕННЫЙ МОМЕНТ</span></span>';
        return wait(380);
      })
      .then(function () {
        return typeInto(line3, "Полина, у меня есть кое-что важное...", 34);
      })
      .then(function () {
        if (btn) btn.classList.add("show");
        if (hint) hint.classList.add("show");
      });
  }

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
    cy = H / 2 - 2.435 * unit;
    topY = cy - 12.13 * unit;
    bottomY = cy + 17 * unit;

    buildPath();

    var measure = document.createElement("canvas").getContext("2d");
    var baseFont = unit * 0.92;
    var rowH = baseFont * 1.22;
    var list = [];
    var y, range, x, fs, weight, fontStr, text, wdt, gap;

    for (y = topY + rowH * 0.5; y < bottomY; y += rowH) {
      range = xRangeAt(y);
      if (!range) continue;

      x = range.left - baseFont * 0.15;

      while (x < range.right - baseFont * 0.1) {
        var rr = Math.random();
        fs = baseFont * (rr < 0.12
          ? 1.15 + Math.random() * 0.15
          : rr < 0.45
            ? 1.0 + Math.random() * 0.12
            : 0.88 + Math.random() * 0.12);

        weight = WEIGHTS[(Math.random() * WEIGHTS.length) | 0];
        fontStr = weight + " " + fs.toFixed(1) + 'px "Montserrat", sans-serif';
        text = WORDS_LIST[(Math.random() * WORDS_LIST.length) | 0];

        measure.font = fontStr;
        wdt = measure.measureText(text).width;

        if (wdt > range.right - range.left + baseFont) {
          x += baseFont * 0.5;
          continue;
        }

        list.push({
          x: x + wdt / 2,
          y: y + (Math.random() - 0.5) * rowH * 0.05,
          fs: fs,
          font: fontStr,
          text: text,
          color: pickColor(),
          alpha: 0.94 + Math.random() * 0.06,
          delay: 0,
          dur: 620
        });

        gap = baseFont * (0.28 + Math.random() * 0.28);
        x += wdt + gap;
      }
    }

    var span = Math.max(1, bottomY - topY);
    var halfW = 16 * unit;
    var leftX = cx - halfW;
    for (var i = 0; i < list.length; i++) {
      var depth = (bottomY - list[i].y) / span;
      var nx = Math.min(1, Math.max(0, (list[i].x - leftX) / (2 * halfW)));
      list[i].delay = depth * FILL_MS * 0.82 + nx * FILL_MS * 0.18 + Math.random() * 70;
    }

    WORDS = list;
  }

  function paintWord(c, w, p) {
    var e = easeOut(p);
    c.save();
    c.translate(w.x, w.y + (1 - e) * w.fs * 0.5);
    c.globalAlpha = w.alpha * e;
    c.font = w.font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = w.color;
    c.fillText(w.text, 0, 0);
    c.restore();
  }

  var PHRASE = "Полина, ты будешь со мной навсегда?";
  var YES_TEXT = "Ты моя навсегда ❤";
  var NO_TEXT = "Ты всё равно будешь всегда со мной ❤";

  var mode = "choice";
  var choiceShown = false;
  var answerFade = 0;
  var zoom = 1;
  var particles = [];
  var flash = 0;
  var lastNow = 0;

  function paintPhrase(c, np, mul) {
    if (mul === undefined) mul = 1;
    var inP = easeOut(Math.min(1, np / 0.6));
    inP *= mul;
    if (inP <= 0.001) return;

    var maxW = W * 0.88;
    var fs = unit * 1.95;

    c.save();
    c.textAlign = "center";
    c.textBaseline = "middle";

    c.font = '800 ' + fs.toFixed(1) + 'px "Montserrat", sans-serif';
    var tw = c.measureText(PHRASE).width;
    if (tw > maxW) {
      fs *= maxW / tw;
      c.font = '800 ' + fs.toFixed(1) + 'px "Montserrat", sans-serif';
      tw = maxW;
    }

    var py = cy + 0.6 * unit;

    if (inP > 0.001) {
      var hR = Math.max(tw * 0.65, unit * 8.5);
      var vR = unit * 4.8;
      c.save();
      c.translate(cx, py);
      c.scale(1, vR / hR);
      var vig = c.createRadialGradient(0, 0, 0, 0, 0, hR);
      vig.addColorStop(0,    "rgba(255, 255, 255, 0.96)");
      vig.addColorStop(0.58, "rgba(255, 255, 255, 0.82)");
      vig.addColorStop(0.86, "rgba(255, 255, 255, 0.34)");
      vig.addColorStop(1,    "rgba(255, 255, 255, 0)");
      c.globalAlpha = inP;
      c.fillStyle = vig;
      c.beginPath();
      c.arc(0, 0, hR, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }

    var grad = c.createLinearGradient(0, py - fs * 0.5, 0, py + fs * 0.5);
    grad.addColorStop(0,   "#f43f5e");
    grad.addColorStop(0.5, "#e11d48");
    grad.addColorStop(1,   "#be123c");
    c.globalAlpha = inP;
    c.shadowColor = "rgba(255, 255, 255, 0.95)";
    c.shadowBlur = fs * 0.22;
    c.fillStyle = grad;
    c.fillText(PHRASE, cx, py);
    c.shadowBlur = 0;

    c.restore();
  }

  function traceHeart(c, size) {
    c.beginPath();
    for (var i = 0; i <= 64; i++) {
      var t = (i / 64) * Math.PI * 2;
      var hx = 16 * Math.pow(Math.sin(t), 3);
      var hy = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
      var px = hx / 17 * size;
      var py = -hy / 17 * size;
      if (i === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
  }

  function burst() {
    for (var i = 0; i < 75; i++) {
      var a = Math.random() * Math.PI * 2;
      var sp = 2 + Math.random() * 7;
      particles.push({
        x: cx, y: cy,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 2.4,
        g: 5.2,
        size: unit * (0.5 + Math.random() * 1.7),
        rot: (Math.random() - 0.5) * 0.6,
        vr: (Math.random() - 0.5) * 0.07,
        life: 0,
        max: 1.5 + Math.random() * 1.6,
        color: pickColor()
      });
    }
  }

  function riseOne() {
    particles.push({
      x: Math.random() * W,
      y: H + unit,
      vx: (Math.random() - 0.5) * 0.7,
      vy: -(0.7 + Math.random() * 1.5),
      g: -0.05,
      size: unit * (0.4 + Math.random() * 1.3),
      rot: (Math.random() - 0.5) * 0.5,
      vr: (Math.random() - 0.5) * 0.05,
      life: 0,
      max: 6 + Math.random() * 5,
      color: pickColor()
    });
  }

  function stepParticles(c, dt) {
    for (var i = particles.length - 1; i >= 0; i--) {
      var p = particles[i];
      p.life += dt;
      if (p.life > p.max) { particles.splice(i, 1); continue; }
      p.vy += p.g * dt;
      p.x += p.vx * dt * 60;
      p.y += p.vy * dt * 60;
      p.rot += p.vr;
      if (p.y > H + unit * 4 || p.x < -unit * 4 || p.x > W + unit * 4) continue;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      c.globalAlpha = Math.max(0, 1 - p.life / p.max) * 0.95;
      c.fillStyle = p.color;
      traceHeart(c, p.size);
      c.fill();
      c.restore();
    }
  }

  function showChoice() {
    if (choiceShown) return;
    choiceShown = true;
    if (choice) choice.classList.add("show");
  }

  function answerYes() {
    if (mode === "yes" || mode === "no") return;
    mode = "yes";
    if (choice) choice.classList.remove("show");
    if (finalText) finalText.textContent = YES_TEXT;
    if (finalEl) finalEl.classList.add("show", "glow");
    flash = 0.65;
    burst();
  }

  function answerNo() {
    if (mode === "yes" || mode === "no") return;
    mode = "no";
    if (choice) choice.classList.remove("show");
    if (finalText) finalText.textContent = NO_TEXT;
    if (finalEl) finalEl.classList.add("show");
  }

  if (yesBtn) yesBtn.addEventListener("click", function (e) { e.stopPropagation(); answerYes(); });
  if (noBtn) noBtn.addEventListener("click", function (e) { e.stopPropagation(); answerNo(); });

  function frame(now) {
    if (!running) return;

    var dt = lastNow ? Math.min(0.05, (now - lastNow) / 1000) : 0;
    lastNow = now;

    var t = now - startedAt;
    var beat = heartbeat(t / 1000);

    if (mode === "yes" || mode === "no") {
      answerFade = Math.min(1, answerFade + dt * 1.3);
      if (mode === "yes") zoom = Math.min(1.45, zoom + dt * 0.9);
    }

    var s = (1 + 0.010 * beat) * zoom;

    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);

    ctx.save();
    ctx.translate(cx, cy);
    ctx.scale(s, s);
    ctx.translate(-cx, -cy);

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
      ctx.strokeStyle = "rgba(225,29,72," + fade.toFixed(3) + ")";
      ctx.lineWidth = 1.4;
      ctx.lineJoin = "round";
      ctx.stroke();
      ctx.restore();
    }

    var np = (t - PHRASE_AT) / 1400;
    if (np > 0) {
      paintPhrase(ctx, Math.min(1, np), 1 - answerFade);
      if (np >= 1) showChoice();
    }

    ctx.restore();

    if (mode === "yes") {
      if (particles.length < 85 && Math.random() < 0.6) riseOne();
      stepParticles(ctx, dt);
    }

    if (flash > 0.001) {
      ctx.save();
      ctx.globalAlpha = flash;
      ctx.fillStyle = "#ffe4e6";
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
      flash = Math.max(0, flash - dt * 1.7);
    }

    requestAnimationFrame(frame);
  }

  function startHeart() {
    if (started) return;
    started = true;

    if (intro) {
      intro.classList.add("hide");
      setTimeout(function () { intro.style.display = "none"; }, 620);
    }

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

  if (window.location.hash === "#auto") {
    startHeart();
  } else {
    runIntro();
  }
})();
