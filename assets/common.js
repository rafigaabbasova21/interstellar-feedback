(function () {
  "use strict";

  var cfg = window.APP_CONFIG || {};
  var configured = cfg.SUPABASE_URL && cfg.SUPABASE_URL.indexOf("YOUR-") === -1 &&
                   cfg.SUPABASE_ANON_KEY && cfg.SUPABASE_ANON_KEY.indexOf("YOUR-") === -1;

  var client = null;
  if (configured && window.supabase) {
    client = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_ANON_KEY);
  } else {
    console.warn("Supabase бапталмаған: assets/config.js файлын толтырыңыз.");
  }

  var CRITERIA = [
    { key: "org",        label: "Сабақтың ұйымдастырылуы" },
    { key: "methods",    label: "Әдіс-тәсілдердің тиімділігі" },
    { key: "activity",   label: "Оқушылардың белсенділігі" },
    { key: "creativity", label: "Сабақтың креативтілігі" }
  ];

  var STAR_PATH = "M12 2.6l2.85 6.05 6.6.8-4.88 4.55 1.27 6.55L12 17.3l-5.84 3.25 1.27-6.55L2.55 9.45l6.6-.8z";

  /* ---------- starfield ---------- */
  function starfield(canvas) {
    if (!canvas) return;
    var ctx = canvas.getContext("2d");
    var stars = [], w = 0, h = 0, dpr = 1;
    var still = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    function build() {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round((w * h) / 2600);
      stars = [];
      for (var i = 0; i < n; i++) {
        var big = Math.random() < 0.04;
        stars.push({
          x: Math.random() * w,
          y: Math.random() * h,
          r: big ? 0.9 + Math.random() * 0.7 : 0.25 + Math.random() * 0.6,
          a: 0.25 + Math.random() * 0.6,
          s: 0.4 + Math.random() * 1.4,
          p: Math.random() * Math.PI * 2
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (var i = 0; i < stars.length; i++) {
        var s = stars[i];
        var a = still ? s.a : s.a * (0.6 + 0.4 * Math.sin(t * 0.001 * s.s + s.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#eef1f7";
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      if (!still) requestAnimationFrame(draw);
    }

    build();
    var rt;
    window.addEventListener("resize", function () {
      clearTimeout(rt);
      rt = setTimeout(function () { build(); if (still) draw(0); }, 150);
    });
    requestAnimationFrame(draw);
  }

  function starSvg() {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + STAR_PATH + '"/></svg>';
  }

  function avg(rows, key) {
    if (!rows.length) return 0;
    var s = 0;
    for (var i = 0; i < rows.length; i++) s += rows[i][key];
    return s / rows.length;
  }

  function overall(rows) {
    if (!rows.length) return 0;
    var s = 0;
    CRITERIA.forEach(function (c) { s += avg(rows, c.key); });
    return s / CRITERIA.length;
  }

  function fmt(n) {
    return n ? n.toFixed(1).replace(".", ",") : "—";
  }

  /* ---------- жалпы нәтижелерді тірі бақылау ---------- */
  var watchN = 0;
  function watch(onChange) {
    var rows = new Map();
    if (!client) { onChange([]); return; }
    function emit() {
      onChange(Array.from(rows.values()).sort(function (a, b) { return a.created_at < b.created_at ? 1 : -1; }));
    }
    function load() {
      client.from("feedback_public").select("*").order("created_at", { ascending: false }).then(function (res) {
        if (res.error) { console.error(res.error); return; }
        rows = new Map(res.data.map(function (r) { return [r.id, r]; }));
        emit();
      });
    }
    client.channel("public-feedback-" + (++watchN))
      .on("postgres_changes", { event: "*", schema: "public", table: "feedback_public" }, function (p) {
        if (p.eventType === "INSERT") rows.set(p.new.id, p.new);
        else if (p.eventType === "DELETE" && p.old && p.old.id) rows.delete(p.old.id);
        emit();
      })
      .subscribe(function (status) { if (status === "SUBSCRIBED") load(); });
    setInterval(load, 30000);
    load();
  }

  window.APP = {
    watch: watch,
    client: client,
    configured: !!client,
    config: cfg,
    CRITERIA: CRITERIA,
    starfield: starfield,
    starSvg: starSvg,
    avg: avg,
    overall: overall,
    fmt: fmt
  };

  starfield(document.getElementById("stars"));
})();
