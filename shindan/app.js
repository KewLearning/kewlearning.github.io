/* app.js — しんだん, the Year 10 into Year 11 self-check.

   Andrew's paper Head Start booklet, on a screen. A Year 10 about to start
   Unit 1 works through it, finds out where they are, and gets one page
   back that says what to do next. The paper version gets filled in once
   and lost; this one marks itself and can be done again in March.

   SIX SECTIONS ARE PLANNED. Two are here:

     ぶんぽう   the booklet's Grammar summary, all 65 patterns in his seven
                groups, with his own two ticks: Understand and Use. The gap
                between them is the whole point — a student who understands
                sixty patterns and uses twenty does not need more grammar
                taught, they need to write.
     けっか     the report. It ranks the sections rather than naming a
                worst one, keeps every run beside the last, and copies as
                plain text.

   The kanji section is built and lives in かんじチェック, its own app,
   because the 200 kanji, their readings and 559 example words are already
   there and a second copy would drift from the first. The report links to
   it rather than repeating it.

   Particles, kana, the map and the goals page are still to come.

   NOTHING IS MARKED AND NOTHING IS SCORED. This is a student telling you
   what they know; there is no ledger in this app and no sound. Everything
   stays in this browser.                                                */
"use strict";
(function(){
  var G = window.SHINDAN_GRAMMAR;
  var $ = function(id){ return document.getElementById(id); };
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"']/g, function(c){
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[c];
    });
  }
  function each(scope, sel, fn){
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll(sel), fn);
  }

  /* ---- every pattern, flat, for counting ---- */
  var ALL = [];
  G.groups.forEach(function(g){
    g.items.forEach(function(it){ ALL.push({ g: g, it: it }); });
  });

  /* ================= the particles =================
     Andrew asked for the particle section next. The 97 drill items and the
     definitions behind it are じょし's, copied in whole rather than written
     again: data/joshi.js here is byte for byte that app's file, and
     tools/joshi-check.js stops the run if the two ever differ.

     A tick row is one thing a particle MARKS rather than one particle. A
     student who can use を for the object and cannot use it for the street
     they walk along knows one of the two, and a single を row would hide
     that. So で・に is four rows, not two.

     The ninth group is the one じょし does not carry: when no particle is
     needed at all. data/joshi-none.js says where its sentences come from
     and why two words off his sheets are missing from it.               */
  var JP = (window.JOSHI && window.JOSHI.panels) || [];
  var JN = (window.JOSHI_NONE && window.JOSHI_NONE.panel) || null;
  var JGROUPS = JP.slice();
  if (JN) JGROUPS.push(JN);

  /* One example per row, matched to the particle that row is about. The
     marks and the examples are written in the same order in じょし's file,
     so taking the first example not already used that carries this row's
     particle lands them together; anything left over takes the next
     example in line rather than none. */
  function joshiRows(panel){
    var used = {}, egs = panel.egs || [];
    return (panel.marks || []).map(function(m, i){
      var want = String(m[0]).split("・")[0].replace(/\[[^\]]*\]/g, "");
      var eg = null;
      for (var k = 0; k < egs.length; k++){
        if (used[k]) continue;
        if (egs[k][0].indexOf(want) >= 0){ eg = egs[k]; used[k] = 1; break; }
      }
      if (!eg) for (var j = 0; j < egs.length; j++)
        if (!used[j]){ eg = egs[j]; used[j] = 1; break; }
      return { id: panel.id + ":" + i, what: m[0], marks: m[1],
               eg: eg ? { ja: eg[0], en: eg[1] } : null };
    });
  }
  var JROWS = {};        /* panel id -> its rows */
  var JALL = [];         /* every row, with the panel it came from */
  JGROUPS.forEach(function(g){
    JROWS[g.id] = joshiRows(g);
    JROWS[g.id].forEach(function(r){ JALL.push({ g: g, r: r }); });
  });

  /* Furigana in じょし's file is written 漢字[かんじ]. On screen that is
     clutter: 今日[きょう]学校[がっこう]へ行[い]きます reads worse than the
     sentence it stands for. So the brackets become ruby here, the same way
     じょし draws them, with the same rule for how much of the word the
     reading sits over: the run of kanji at the end of the base. */
  function lead(base){
    var n = 0;
    for (var i = base.length - 1; i >= 0; i--){
      if (/[一-鿿々]/.test(base[i])) n++; else break;
    }
    return n || base.length;
  }
  function ruby(t){
    return esc(t).replace(/([^\[\]]+?)\[([^\]]+)\]/g, function(m, base, read){
      return base.slice(0, -lead(base)) + "<ruby>" + base.slice(-lead(base))
        + "<rt>" + read + "</rt></ruby>";
    });
  }

  /* ================= what this browser remembers =================
     Andrew, 2026-11-24: "sit the March run beside the one now (do not
     overwrite)". So runs is a list from the first commit. History cannot
     be added to a store that only ever kept the latest: by the time
     anyone wants it, the early runs are gone.                          */
  var KEY = "shindan-v1";
  var S = { en:true, now:{ und:{}, use:{} }, jo:{ und:{}, use:{} }, runs:[] };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) S = Object.assign(S, JSON.parse(raw) || {});
  } catch (e){}
  if (!S.now) S.now = { und:{}, use:{} };
  if (!S.now.und) S.now.und = {};
  if (!S.now.use) S.now.use = {};
  /* The particle ticks are their own pair of maps. Sharing the grammar's
     would put 34 particle rows into a count that says "of 65 patterns". */
  if (!S.jo) S.jo = { und:{}, use:{} };
  if (!S.jo.und) S.jo.und = {};
  if (!S.jo.use) S.jo.use = {};
  if (!S.runs) S.runs = [];
  var saveT = null;
  function write(){
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e){}
  }
  function save(){ clearTimeout(saveT); saveT = setTimeout(write, 200); }
  window.addEventListener("pagehide", write);
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") write();
  });

  function today(){
    var d = new Date();
    function two(n){ return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
  }
  function countOf(map, list){
    var n = 0;
    (list || ALL).forEach(function(x){ if (map[x.it.id]) n++; });
    return n;
  }
  function jCount(map, list){
    var n = 0;
    (list || JALL).forEach(function(x){ if (map[x.r.id]) n++; });
    return n;
  }

  /* ================= the sections ================= */
  var STEPS = [
    { id:"bunpou", ja:"ぶんぽう", en:"Grammar" },
    { id:"joshi",  ja:"じょし",   en:"Particles" },
    { id:"kekka",  ja:"けっか",   en:"Your result" }
  ];
  var RULES = {
    bunpou: "Go through the patterns and tick what you can do. Understand "
          + "means you know what it means when you read it. Use means you "
          + "can write it yourself without looking it up. Tick a whole "
          + "group at once with the buttons, then untick what you cannot "
          + "do. Nothing is marked and nothing is sent anywhere.",
    joshi: "Go through the particles and tick what you can do. Understand "
         + "means you know what the particle marks when you read it. Use "
         + "means you would put it in yourself without looking it up. One "
         + "row is one job a particle does, so を has a row for the object "
         + "and another for the street you walk along. Nothing is marked "
         + "here: practise them in じょし and the page will point you at "
         + "the groups to open.",
    kekka: "Your result, with every run you have done. Copy it into a "
         + "document or an email if you want it later: this page lives in "
         + "this browser and clearing the browser loses it."
  };
  var at = TABS.start(KEY, STEPS.map(function(s){ return s.id; }));
  var DRAW = {};

  function paintSteps(){
    $("steps").innerHTML = STEPS.map(function(s, i){
      return '<button data-i="' + i + '"' + (i === at ? ' aria-current="step"' : '')
        + '><b>' + esc(s.ja) + '</b><i>' + esc(s.en) + '</i></button>';
    }).join("");
    each($("steps"), "[data-i]", function(b){
      b.onclick = function(){ at = +b.dataset.i; draw(); };
    });
  }
  function ruleFor(id){
    return '<div class="rule"><b>' + esc(STEPS[at].en) + '</b>'
      + esc(RULES[id] || "") + '</div>';
  }
  function foot(html){
    return '<div class="foot"><span class="hint" id="sc"></span>'
      + '<span class="sp"></span>' + (html || "") + '</div>';
  }
  function draw(){
    document.body.dataset.rung = STEPS[at].id;
    paintSteps();
    TABS.keep(KEY, STEPS[at].id);
    TABS.inview($("steps"));
    $("main").innerHTML = "";
    DRAW[STEPS[at].id]();
  }

  /* ================= 1. ぶんぽう ================= */
  DRAW.bunpou = function(){
    $("main").innerHTML = ruleFor("bunpou")
      + '<div class="work">'
      + '<div class="allrow">'
      + '<b>Quick way in</b>'
      + '<button class="btn sm" id="allund">Understand all ' + ALL.length + '</button>'
      + '<button class="btn sm" id="alluse">Use all ' + ALL.length + '</button>'
      + '<button class="btn ghost sm" id="allnone">Clear all</button>'
      + '<span>Tick the lot, then untick what you cannot do. Or work down '
      + 'the groups one at a time.</span>'
      + '</div>'
      + '<div id="groups"></div></div>'
      + foot('<button class="btn sm" id="gdone">See my result</button>');

    $("groups").innerHTML = G.groups.map(function(g, gi){
      return '<section class="grp"><h2>' + esc(g.en)
        + '<i>' + g.items.length + '</i>'
        + '<button class="grpall" data-g="' + gi + '" data-w="und"></button>'
        + '<button class="grpall" data-g="' + gi + '" data-w="use"></button>'
        + '</h2>'
        + '<div class="rows">' + g.items.map(function(it){
            return row(it);
          }).join("") + '</div></section>';
    }).join("");

    function row(it){
      var eg = it.egs[0] || { ja:"", en:"" };
      return '<div class="prow" data-id="' + esc(it.id) + '">'
        + '<div class="pat"><b>' + esc(it.p) + '</b>'
          + (it.mean ? '<span>' + esc(it.mean) + '</span>' : "")
          + (it.note ? '<em>' + esc(it.note) + '</em>' : "")
        + '</div>'
        + '<div class="eg">' + it.egs.map(function(e){
            return '<p lang="ja">' + esc(e.ja) + '</p><p class="een">'
              + esc(e.en) + '</p>';
          }).join("") + '</div>'
        + '<div class="pticks">'
        + '<button class="ptick" data-w="und" data-k="' + esc(it.id) + '">'
          + '<b></b>Understand</button>'
        + '<button class="ptick" data-w="use" data-k="' + esc(it.id) + '">'
          + '<b></b>Use</button>'
        + '</div></div>';
    }

    each($("groups"), "[data-k]", function(b){
      b.onclick = function(){
        var map = S.now[b.dataset.w], k = b.dataset.k;
        if (map[k]) delete map[k]; else map[k] = 1;
        /* Use without Understand is not a thing a student means. Ticking
           Use ticks Understand with it, and unticking Understand takes Use
           away, so the pair can never say "I can write it but I cannot
           read it". */
        if (b.dataset.w === "use" && map[k]) S.now.und[k] = 1;
        if (b.dataset.w === "und" && !map[k]) delete S.now.use[k];
        save(); paint();
      };
    });
    each($("groups"), "[data-g]", function(b){
      b.onclick = function(){
        var g = G.groups[+b.dataset.g], w = b.dataset.w;
        var all = g.items.every(function(it){ return S.now[w][it.id]; });
        g.items.forEach(function(it){
          if (all){
            delete S.now[w][it.id];
            if (w === "und") delete S.now.use[it.id];
          } else {
            S.now[w][it.id] = 1;
            if (w === "use") S.now.und[it.id] = 1;
          }
        });
        save(); paint();
      };
    });
    $("allund").onclick = function(){
      ALL.forEach(function(x){ S.now.und[x.it.id] = 1; });
      save(); paint();
    };
    $("alluse").onclick = function(){
      ALL.forEach(function(x){ S.now.und[x.it.id] = 1; S.now.use[x.it.id] = 1; });
      save(); paint();
    };
    $("allnone").onclick = function(){
      S.now = { und:{}, use:{} }; save(); paint();
    };
    $("gdone").onclick = function(){ bank(); at = 2; draw(); };
    paint();

    function paint(){
      each($("groups"), ".prow", function(r){
        var k = r.dataset.id;
        each(r, "[data-w]", function(b){
          var on = !!S.now[b.dataset.w][k];
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
      each($("groups"), "[data-g]", function(b){
        var g = G.groups[+b.dataset.g], w = b.dataset.w;
        var n = g.items.filter(function(it){ return S.now[w][it.id]; }).length;
        b.textContent = (n === g.items.length ? "Untick " : "All ")
          + (w === "und" ? "understand" : "use");
        b.setAttribute("aria-pressed", n === g.items.length ? "true" : "false");
      });
      $("sc").innerHTML = '<b>' + countOf(S.now.und) + '</b> understand &middot; <b>'
        + countOf(S.now.use) + '</b> use &middot; of ' + ALL.length;
    }
  };

  /* ================= 2. じょし =================
     The same screen as ぶんぽう, because a student who has just done that
     one should not have to learn a second way of ticking. What is
     different is the hand-off underneath: じょし drills every one of these
     and this app marks nothing, so each group carries a button that opens
     its panel over there.                                               */
  DRAW.joshi = function(){
    $("main").innerHTML = ruleFor("joshi")
      + '<div class="work">'
      + '<div class="allrow">'
      + '<b>Quick way in</b>'
      + '<button class="btn sm" id="jund">Understand all ' + JALL.length + '</button>'
      + '<button class="btn sm" id="juse">Use all ' + JALL.length + '</button>'
      + '<button class="btn ghost sm" id="jnone">Clear all</button>'
      + '<span>Tick the lot, then untick what you cannot do.</span>'
      + '</div>'
      + '<div id="jgroups"></div></div>'
      + foot('<button class="btn sm" id="jdone">See my result</button>');

    $("jgroups").innerHTML = JGROUPS.map(function(g, gi){
      var rows = JROWS[g.id];
      return '<section class="grp"><h2>' + esc(g.ja) + ' · ' + esc(g.en)
        + '<i>' + rows.length + '</i>'
        + '<span class="grpalls">'
        + '<button class="grpall" data-jg="' + gi + '" data-w="und"></button>'
        + '<button class="grpall" data-jg="' + gi + '" data-w="use"></button>'
        + '</span></h2>'
        + (g.note ? '<p class="gnote">' + esc(g.note) + '</p>' : "")
        + '<div class="rows">' + rows.map(jrow).join("") + '</div>'
        + (g.id === "nashi"
            ? '<p class="gnote">じょし does not drill this group yet. It '
              + 'drills the eight above it.</p>'
            : '<div class="grphand"><a class="btn ghost sm" '
              + 'href="../joshi/?tab=' + esc(g.id) + '">Practise '
              + esc(g.ja) + ' in じょし</a></div>')
        + '</section>';
    }).join("");

    function jrow(r){
      return '<div class="prow" data-jid="' + esc(r.id) + '">'
        + '<div class="pat"><b>' + ruby(r.what) + '</b>'
          + '<span>' + ruby(r.marks) + '</span></div>'
        + '<div class="eg">'
        + (r.eg ? '<p lang="ja">' + ruby(r.eg.ja) + '</p>'
                  + '<p class="een">' + esc(r.eg.en) + '</p>' : "")
        + '</div>'
        + '<div class="pticks">'
        + '<button class="ptick" data-w="und" data-jk="' + esc(r.id) + '">'
          + '<b></b>Understand</button>'
        + '<button class="ptick" data-w="use" data-jk="' + esc(r.id) + '">'
          + '<b></b>Use</button>'
        + '</div></div>';
    }

    each($("jgroups"), "[data-jk]", function(b){
      b.onclick = function(){
        var map = S.jo[b.dataset.w], k = b.dataset.jk;
        if (map[k]) delete map[k]; else map[k] = 1;
        /* the same coupling the grammar rows use */
        if (b.dataset.w === "use" && map[k]) S.jo.und[k] = 1;
        if (b.dataset.w === "und" && !map[k]) delete S.jo.use[k];
        save(); jpaint();
      };
    });
    each($("jgroups"), "[data-jg]", function(b){
      b.onclick = function(){
        var g = JGROUPS[+b.dataset.jg], w = b.dataset.w, rows = JROWS[g.id];
        var all = rows.every(function(r){ return S.jo[w][r.id]; });
        rows.forEach(function(r){
          if (all){
            delete S.jo[w][r.id];
            if (w === "und") delete S.jo.use[r.id];
          } else {
            S.jo[w][r.id] = 1;
            if (w === "use") S.jo.und[r.id] = 1;
          }
        });
        save(); jpaint();
      };
    });
    $("jund").onclick = function(){
      JALL.forEach(function(x){ S.jo.und[x.r.id] = 1; });
      save(); jpaint();
    };
    $("juse").onclick = function(){
      JALL.forEach(function(x){ S.jo.und[x.r.id] = 1; S.jo.use[x.r.id] = 1; });
      save(); jpaint();
    };
    $("jnone").onclick = function(){
      S.jo = { und:{}, use:{} }; save(); jpaint();
    };
    $("jdone").onclick = function(){ bank(); at = 2; draw(); };
    jpaint();

    function jpaint(){
      each($("jgroups"), ".prow", function(r){
        var k = r.dataset.jid;
        each(r, "[data-w]", function(b){
          var on = !!S.jo[b.dataset.w][k];
          b.classList.toggle("on", on);
          b.setAttribute("aria-pressed", on ? "true" : "false");
        });
      });
      each($("jgroups"), "[data-jg]", function(b){
        var g = JGROUPS[+b.dataset.jg], w = b.dataset.w, rows = JROWS[g.id];
        var n = rows.filter(function(r){ return S.jo[w][r.id]; }).length;
        b.textContent = (n === rows.length ? "Untick " : "All ")
          + (w === "und" ? "understand" : "use");
        b.setAttribute("aria-pressed", n === rows.length ? "true" : "false");
      });
      $("sc").innerHTML = '<b>' + jCount(S.jo.und) + '</b> understand &middot; <b>'
        + jCount(S.jo.use) + '</b> use &middot; of ' + JALL.length;
    }
  };

  /* the run goes in as a dated entry of its own; nothing is overwritten */
  function bank(){
    var per = {};
    G.groups.forEach(function(g){
      var list = ALL.filter(function(x){ return x.g === g; });
      per[g.id] = { n: g.items.length,
                    und: countOf(S.now.und, list),
                    use: countOf(S.now.use, list) };
    });
    /* The particle half of the same run. An older run has no jo block at
       all, and the report reads it as "not done yet" rather than nought
       out of 34, which would be a different thing to tell a student. */
    var jper = {};
    JGROUPS.forEach(function(g){
      var rows = JROWS[g.id].map(function(r){ return { r: r }; });
      jper[g.id] = { n: rows.length,
                     und: jCount(S.jo.und, rows),
                     use: jCount(S.jo.use, rows) };
    });
    var jund = jCount(S.jo.und), juse = jCount(S.jo.use);
    S.runs.push({ at: today(), n: ALL.length,
                  und: countOf(S.now.und), use: countOf(S.now.use),
                  per: per,
                  jo: (jund || juse)
                    ? { n: JALL.length, und: jund, use: juse, per: jper }
                    : null,
                  gaps: ALL.filter(function(x){
                    return S.now.und[x.it.id] && !S.now.use[x.it.id];
                  }).map(function(x){ return x.it.id; }) });
    save();
  }

  /* ---- the kanji half, read from where it already is ----
     The kanji self-check is an app of its own, かんじチェック, because
     Andrew asked for it on the Start here shelf beside this one. All
     three sit on one site, so they share this browser's storage, and
     しんだん reads the run that app saved
     instead of making a student do it twice or asking them to copy a
     number across. It only ever reads: the kanji rung owns that key.

     If the key is missing, malformed, or from a browser where the kanji
     check has never been opened, this returns null and the report says
     so with a link. It never throws: a student who has done the grammar
     and not the kanji still gets their grammar page. */
  /* The live site serves these siblings from /kanjicheck/ and /joshi/,
     which is why the links below use those names and not the dev
     folders'. Every cross-app link in ジャプリ is written for the live
     site. */
  /* The kanji check became an app of its own on 2026-12-05 and writes
     kanjicheck-v1. もじ's old key is still read, because a student who
     did the check in November has their run there and nothing should
     make them do it twice. Newest wins when both hold a run. */
  var KANJI_KEYS = ["kanjicheck-v1", "vcekanji-v1"];
  var KANJI_TOTAL = 200;
  function kanjiRun(){
    var best = null, seen = 0;
    KANJI_KEYS.forEach(function(key){
      try {
        var raw = localStorage.getItem(key);
        if (!raw) return;
        var k = JSON.parse(raw);
        var runs = k && k.shin && k.shin.runs;
        if (!runs || !runs.length) return;
        seen += runs.length;
        var last = runs[runs.length - 1];
        if (!last || typeof last.n !== "number") return;
        if (!best || String(last.at) > String(best.at))
          best = { at: last.at, n: last.n,
                   band: typeof last.band === "string" ? last.band : "" };
      } catch (e){}
    });
    if (!best) return null;
    best.runs = seen;
    return best;
  }
  function kanjiCard(){
    var k = kanjiRun();
    if (!k)
      return '<div class="hand"><b>Kanji</b>'
        + '<p>Not done yet. The kanji check is its own app now. '
        + 'Do it and your result shows up here.</p>'
        + '<a class="btn" href="../kanjicheck/">Open かんじチェック</a></div>';
    return '<div class="hand"><b>Kanji</b>'
      + '<p>' + k.n + ' of ' + KANJI_TOTAL + ' VCE kanji ticked on '
      + esc(k.at) + '.' + (k.runs > 1 ? ' ' + k.runs + ' runs so far.' : '')
      /* かんじチェック works out where the ticks thin out and stores it
         lands in. Reading the name costs nothing here and tells a student
         which year to go back to, which a count on its own does not. */
      + (k.band ? ' Your ticks thin out around ' + esc(k.band) + '.' : '')
      + '</p>'
      + '<a class="btn ghost" href="../kanjicheck/">Open かんじチェック</a></div>';
  }

  /* ================= 2. けっか ================= */
  DRAW.kekka = function(){
    if (!S.runs.length){
      $("main").innerHTML = ruleFor("kekka")
        + '<div class="work"><div class="ask">'
        + '<p class="lead">No grammar run yet. Go through the grammar and '
        + 'press See my result.</p>'
        + '<div class="quick"><button id="togram"><b>Start the grammar</b>'
        + '<span>ぶんぽう</span></button></div>'
        + kanjiCard() + toCome() + '</div></div>' + foot("");
      $("togram").onclick = function(){ at = 0; draw(); };
      return;
    }
    var r = S.runs[S.runs.length - 1];
    var prev = S.runs.length > 1 ? S.runs[S.runs.length - 2] : null;
    /* ranked, not judged. Andrew, 2026-11-24: "Rank the six". A ranking
       shows the same thing as naming a worst subject and leaves a
       sixteen-year-old somewhere to stand. */
    var ranked = G.groups.map(function(g){
      var p = r.per[g.id];
      return { g: g, p: p, share: p.n ? p.use / p.n : 0 };
    }).sort(function(a, b){ return b.share - a.share; });

    $("main").innerHTML = ruleFor("kekka")
      + '<div class="work"><div class="ask" id="rep">'
      + '<div class="head"><b>' + r.use + '</b><span>of ' + r.n
      + ' grammar patterns you can use</span>'
      + (prev ? '<i>' + (r.use - prev.use >= 0 ? "+" : "") + (r.use - prev.use)
                + ' since ' + esc(prev.at) + '</i>' : "")
      + '</div>'
      + '<p class="lead">You understand ' + r.und + ' of them. '
      + (r.und > r.use
          ? 'The ' + (r.und - r.use) + ' you understand but cannot use yet are '
            + 'where the marks are: reading them is not the same as writing them.'
          : 'You can use everything you understand.')
      + '</p>'
      + '<div class="lvl">Your groups, strongest first</div>'
      + '<div class="prof">' + ranked.map(function(x){
          var pc = Math.round(x.share * 100);
          return '<div class="prow2"><b>' + esc(x.g.en) + '</b>'
            + '<span class="meter"><i style="width:' + pc + '%"></i></span>'
            + '<u>' + x.p.use + ' of ' + x.p.n + '</u></div>';
        }).join("") + '</div>'
      + '<div class="hand"><b>What to do next</b>'
      + '<p>Open the Grammar Hub and practise the patterns you understand '
      + 'but cannot use yet.</p>'
      + '<a class="btn" href="../../index.html">Grammar Hub</a>'
      + '</div>'
      + joshiCard(r)
      + kanjiCard()
      + toCome()
      + runList()
      + '<p class="note">This page lives in this browser only. Clearing '
      + 'your browser, or using a different device, loses it. Copy it into '
      + 'a document or an email if you want it in March.</p>'
      + '</div></div>'
      + foot('<button class="btn ghost sm" id="copy">Copy my result</button>'
             + '<button class="btn sm" id="again">Do it again</button>');

    $("again").onclick = function(){ at = 0; draw(); };
    if ($("tojoshi")) $("tojoshi").onclick = function(){ at = 1; draw(); };
    $("copy").onclick = function(){
      var txt = asText(r, ranked);
      function fallback(){ window.prompt("Copy this", txt); }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(function(){
            var c = $("copy"); c.textContent = "Copied";
            setTimeout(function(){ c.textContent = "Copy my result"; }, 2500);
          }, fallback);
        } else fallback();
      } catch (e){ fallback(); }
    };
  };

  /* ---- the particle half ----
     Ranked the way the grammar groups are, because Andrew ruled on that
     once already and a second ordering on one page would be a second
     thing to learn. The hand-off names the weakest group and opens it in
     じょし: "work on で・に" is a sentence a student can act on, where
     "3 of 4" is only a number. */
  function joshiCard(r){
    if (!r.jo)
      return '<div class="hand"><b>Particles</b>'
        + '<p>Not done yet. Tick the particles you can use and your result '
        + 'shows up here.</p>'
        + '<button class="btn" id="tojoshi">Start the particles</button></div>';
    var ranked = JGROUPS.map(function(g){
      var pp = r.jo.per[g.id] || { n: 0, und: 0, use: 0 };
      return { g: g, p: pp, share: pp.n ? pp.use / pp.n : 0 };
    }).sort(function(a, b){ return b.share - a.share; });
    var weak = ranked[ranked.length - 1];
    return '<div class="hand"><b>Particles</b>'
      + '<p>' + r.jo.use + ' of ' + r.jo.n + ' particle jobs you can use, '
      + r.jo.und + ' you understand.</p>'
      + '<div class="prof">' + ranked.map(function(x){
          var pc = Math.round(x.share * 100);
          return '<div class="prow2"><b>' + esc(x.g.ja) + '</b>'
            + '<span class="meter"><i style="width:' + pc + '%"></i></span>'
            + '<u>' + x.p.use + ' of ' + x.p.n + '</u></div>';
        }).join("") + '</div>'
      + (weak && weak.share < 1
          ? '<p>Start with <b>' + esc(weak.g.ja) + '</b>, which is the one '
            + 'you ticked least.</p>'
            + (weak.g.id === "nashi"
                ? '<a class="btn" href="../joshi/">Open じょし</a>'
                : '<a class="btn" href="../joshi/?tab=' + esc(weak.g.id)
                  + '">Open ' + esc(weak.g.ja) + ' in じょし</a>')
          : '<p>You ticked every one of them. Check yourself in じょし: '
            + 'ticking is not the same as choosing the right one under '
            + 'pressure.</p>'
            + '<a class="btn" href="../joshi/">Open じょし</a>')
      + '</div>';
  }

  /* Say what is not here yet, so a student does not go looking for it. */
  function toCome(){
    return '<p class="note">Kana, the map of Japan and your goals page are '
      + 'still being built. They will show up here.</p>';
  }
  function runList(){
    if (S.runs.length < 2) return "";
    return '<div class="runs"><b>Every run you have done</b>'
      + S.runs.map(function(x){
          return '<span class="run">' + esc(x.at) + '<i>' + x.use + ' of '
            + x.n + '</i></span>';
        }).join("") + '</div>';
  }

  /* Plain text, padded with spaces rather than tabs: a tab lands
     differently in every editor a student might paste into. */
  function asText(r, ranked){
    function pad(s, n){
      s = String(s);
      while (s.length < n) s += " ";
      return s;
    }
    var out = [];
    out.push("しんだん · grammar · " + r.at);
    out.push(r.use + " of " + r.n + " patterns you can use");
    out.push(r.und + " of " + r.n + " you understand");
    if (r.und > r.use)
      out.push((r.und - r.use) + " you understand but cannot use yet");
    out.push("");
    out.push("Your groups, strongest first:");
    ranked.forEach(function(x){
      out.push("  " + pad(x.p.use + " of " + x.p.n, 10) + x.g.en);
    });
    out.push("");
    if (r.jo){
      out.push("Particles: " + r.jo.use + " of " + r.jo.n + " you can use, "
               + r.jo.und + " you understand");
      JGROUPS.map(function(g){
        var pp = r.jo.per[g.id] || { n: 0, use: 0 };
        return { g: g, p: pp, share: pp.n ? pp.use / pp.n : 0 };
      }).sort(function(a, b){ return b.share - a.share; })
        .forEach(function(x){
          out.push("  " + pad(x.p.use + " of " + x.p.n, 10) + x.g.ja
                   + " " + x.g.en);
        });
    } else out.push("Particles: not done yet");
    var k = kanjiRun();
    out.push("");
    out.push(k ? "Kanji: " + k.n + " of " + KANJI_TOTAL + " ticked on " + k.at
               : "Kanji: not done yet");
    if (S.runs.length > 1){
      out.push("");
      out.push("Every run:");
      S.runs.forEach(function(x){
        out.push("  " + x.at + "  " + x.use + " of " + x.n);
      });
    }
    return out.join("\n");
  }

  /* ---- a seam, so a check can drive this without clicking 65 rows ---- */
  window.SHINDAN = {
    patterns: function(){ return ALL.length; },
    groups: function(){
      return G.groups.map(function(g){ return { en: g.en, n: g.items.length }; });
    },
    now: function(){
      return { und: countOf(S.now.und), use: countOf(S.now.use) };
    },
    tick: function(w, ids){
      ids.forEach(function(k){
        S.now[w][k] = 1;
        if (w === "use") S.now.und[k] = 1;
      });
      save();
      return countOf(S.now[w]);
    },
    ids: function(){ return ALL.map(function(x){ return x.it.id; }); },
    /* the particle half, for tools/joshi-check.js */
    joshi: function(){
      return { groups: JGROUPS.map(function(g){
                 return { id: g.id, ja: g.ja, en: g.en,
                          n: JROWS[g.id].length,
                          rows: JROWS[g.id].map(function(r){
                            return { id: r.id, what: r.what,
                                     eg: r.eg ? r.eg.ja : null };
                          }) };
               }),
               n: JALL.length,
               und: jCount(S.jo.und), use: jCount(S.jo.use) };
    },
    jtick: function(w, ids){
      ids.forEach(function(k){
        S.jo[w][k] = 1;
        if (w === "use") S.jo.und[k] = 1;
      });
      save();
      return jCount(S.jo[w]);
    },
    runs: function(){ return S.runs.slice(); },
    at: function(){ return STEPS[at].id; },
    kanji: function(){ return kanjiRun(); }
  };

  draw();
})();
