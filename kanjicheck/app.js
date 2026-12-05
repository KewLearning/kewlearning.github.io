/* app.js — かんじチェック, the kanji self-check.

   WHAT THIS IS, AND WHERE IT CAME FROM. It was a rung inside もじ until
   2026-12-05, when Andrew asked for it as an app of its own, sitting on
   the hub's Start here shelf beside the grammar self-check. The rung is
   lifted whole rather than rewritten: the two passes, the five questions,
   the ceiling, the ranked report and every run kept are the same code
   that was checked there, so a student who used it in もじ meets the same
   screens here.

   WHAT CHANGED IN THE MOVE.
     - It is two tabs now, チェック and けっか, rather than one rung among
       nine. The report was always a second screen; now it has a tab.
     - The hand-off to flashcards used to switch rung inside もじ. Across
       apps it copies the kanji you did not tick and opens もじ's カード,
       which has a paste box for exactly this.
     - Its runs live under kanjicheck-v1. The first time this app opens in
       a browser that used the rung in もじ, it carries the old runs across
       from vcekanji-v1 rather than starting a student at nothing. It
       never writes to that key.

   WHAT DID NOT CHANGE. No points and no sound: ticking a box you marked
   yourself is not getting something right. Every run is kept, dated, and
   nothing is overwritten.                                              */
(function(){
  "use strict";

  var K = window.KANJI_VCE || { kanji: [], cats: [] };
  var LV = (window.KANJI_LEVELS && window.KANJI_LEVELS.grade) || {};
  /* Andrew's own sequence, Q34. The tick list runs in it. */
  var KEW = (window.KANJI_KEW && window.KANJI_KEW.year) || {};
  var KEW_EN = { 7:"Year 7", 8:"Year 8", 9:"Year 9", 10:"Years 10 to 12" };
  function kewOf(ch){ return KEW[ch] || 10; }
  function haveKew(){
    for (var k in KEW) if (KEW.hasOwnProperty(k)) return true;
    return false;
  }

  function $(id){ return document.getElementById(id); }
  function esc(s){
    return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
      return { "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;" }[c];
    });
  }
  function each(scope, sel, fn){
    if (!scope) return;
    Array.prototype.forEach.call(scope.querySelectorAll(sel), fn);
  }
  function shuffle(a){
    for (var i = a.length - 1; i > 0; i--){
      var j = Math.floor(Math.random() * (i + 1)), t = a[i];
      a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  /* ================= what this browser remembers =================
     One key of its own. The old rung's runs are read once, on the first
     open, so a student who ticked 140 kanji in もじ in November does not
     come back to an empty page in March. もじ keeps its own key and this
     app never writes there. */
  var KEY = "kanjicheck-v1";
  var OLD = "vcekanji-v1";
  var S = { shin: { runs: [] } };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) S = Object.assign(S, JSON.parse(raw) || {});
  } catch (e){}
  if (!S.shin || !S.shin.runs) S.shin = { runs: [] };
  if (!S.carried){
    try {
      var old = JSON.parse(localStorage.getItem(OLD) || "null");
      var runs = old && old.shin && old.shin.runs;
      if (runs && runs.length) S.shin.runs = runs.concat(S.shin.runs);
    } catch (e){}
    S.carried = 1;
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e){}
  }
  var saveT = null;
  function write(){
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e){}
  }
  function save(){ clearTimeout(saveT); saveT = setTimeout(write, 200); }
  window.addEventListener("pagehide", write);
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") write();
  });

  /* ================= the two tabs ================= */
  var STEPS = [
    { id:"shin",  ja:"チェック", en:"Tick what you know" },
    { id:"kekka", ja:"けっか",   en:"Your result" }
  ];
  var RULES = {
    shin: "Tap every kanji you can read, easiest first. Know most of "
        + "them? Tick all 200 and untick the ones you cannot read. Then "
        + "answer five questions about eight of them. You get a page "
        + "showing how many of the 200 you know, where your kanji thin "
        + "out, and what to open next. Nothing is marked and nothing is "
        + "sent anywhere.",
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
  /* もじ flashed these in its points tip. There is no ledger here, so the
     word lands on the button that was pressed and clears itself. */
  var flashT = null;
  function flash(cls, text){
    var b = $("shincopy") || $("shincards");
    if (!b) return;
    var was = b.textContent;
    b.textContent = text;
    clearTimeout(flashT);
    flashT = setTimeout(function(){ b.textContent = was; }, 2500);
  }
  function draw(){
    document.body.dataset.rung = STEPS[at].id;
    paintSteps();
    TABS.keep(KEY, STEPS[at].id);
    TABS.inview($("steps"));
    $("main").innerHTML = "";
    DRAW[STEPS[at].id]();
  }

  /* ================= 1. チェック =================
     The kanji half of the Head Start booklet, on a screen. Andrew's paper
     version asks five things about each of the 200 — meaning, can write,
     音読み, 訓読み, and a word it appears in — and he wants all five kept.
     Five times two hundred is a thousand decisions and nobody finishes
     that, so this asks them in two passes:

       pass 1   every kanji, one tap: can you read this one at all?
       pass 2   eight of the ones ticked, all five questions each

     Pass 1 gives the number that matters for VCE, which is a count out of
     200 and needs no arithmetic. Pass 2 gives the shape of what a tick
     means for this student, because "I know 一" covers everything from
     recognising it to writing いち、ひと（つ）、一日 from memory.

     THE ORDER IS EASIEST FIRST, and easiest means the school year a kanji
     is taught in Japan, out of data/levels.js. It is a published fact
     rather than anyone's judgement, it is not the order Andrew teaches
     them in, and the page says so where a student reads it. Q34 would
     replace it with his own sequence.

     NO POINTS AND NO SOUND. The ledger pays for getting something right,
     and ticking a box you marked yourself is not that: a student who
     ticked all 200 would be the highest scorer in the class. Finishing
     marks the rung done and nothing else.

     EVERY RUN IS KEPT. Andrew, 2026-11-24: "sit the March run beside the
     one now (do not overwrite)." So the store holds a list of dated runs
     from the start, because history cannot be added to a single record
     after the fact — by the time anyone wants it, the early runs are gone.
     localStorage still forgets when a browser is cleared, so the report
     says to print it.                                                   */
  var SHIN_SAMPLE = 8;      /* how many kanji pass 2 asks all five about */
  var SHIN_WIN = 10;        /* the window the ceiling is measured over */

  /* Andrew, on the first build: "it says 'I know the 音読み・訓読み'.
     Most students won't know what this is." A question a student cannot
     read is not a diagnostic, it is a guess. So each one carries a plain
     English name and a line saying what the thing is. The Japanese term
     stays as the heading, because it is the word he uses in class and
     the word the study design uses. */
  var FACETS = [
    { id:"mean",  ja:"いみ",   en:"Meaning",
      note:"What it means in English." },
    { id:"write", ja:"かく",   en:"Writing",
      note:"How to write it from memory, strokes and all." },
    { id:"on",    ja:"音読み", en:"On reading",
      note:"The sound borrowed from Chinese. Most compound words use it." },
    { id:"kun",   ja:"訓読み", en:"Kun reading",
      note:"The original Japanese word. The kanji on its own usually uses it." },
    { id:"word",  ja:"ことば", en:"A word it is in",
      note:"Any word this kanji appears in, and what that word means." }
  ];
  /* A kanji with no 音読み on Andrew's list cannot be asked for one, and
     counting it as a gap would mark a student down for his data. */
  function facetFits(k, f){
    if (f === "on") return k.on.length > 0;
    if (f === "kun") return k.kun.length > 0;
    if (f === "word") return k.words.length > 0;
    return true;
  }
  var GRADE_EN = { 1:"Year 1 in Japan", 2:"Year 2 in Japan",
                   3:"Year 3 in Japan", 4:"Year 4 in Japan",
                   5:"Year 5 in Japan", 6:"Year 6 in Japan",
                   8:"Junior high in Japan", 0:"Not a kanji" };
  function gradeOf(k){ return LV[k.k] || 0; }
  /* ---- the order the tick list runs in ----
     His own sequence, since Q34. A Year 10 ticking this list now works
     down the years they were taught in, which is what makes "my ticks
     thin out around Year 9" a sentence they can act on. Inside one of his
     years the Japanese school year breaks the tie, because within a year
     that is still the only published measure of difficulty, and his list
     order breaks the rest.                                              */
  var SHIN_ORDER = K.kanji.slice().sort(function(a, b){
    var ya = kewOf(a.k), yb = kewOf(b.k);
    if (ya !== yb) return ya - yb;
    var ga = gradeOf(a) || 99, gb = gradeOf(b) || 99;
    return ga - gb || K.kanji.indexOf(a) - K.kanji.indexOf(b);
  });
  function shinBands(){
    var out = [], last = null;
    SHIN_ORDER.forEach(function(k){
      var y = kewOf(k.k);
      if (!last || last.y !== y){ last = { y: y, g: gradeOf(k), list: [] };
                                  out.push(last); }
      last.list.push(k);
    });
    return out;
  }
  function shinBandName(b){ return KEW_EN[b.y] || GRADE_EN[b.g] || "No year"; }

  var shinState = null;     /* null = not started; else the run in progress */
  function shinStore(){
    if (!S.shin || !S.shin.runs) S.shin = { runs: [] };
    return S.shin;
  }
  function shinToday(){
    var d = new Date();
    function two(n){ return (n < 10 ? "0" : "") + n; }
    return d.getFullYear() + "-" + two(d.getMonth() + 1) + "-" + two(d.getDate());
  }
  /* Where the ticks thin out: the first place in the ordered list where
     fewer than half of the next ten are ticked. That is a ceiling in the
     running-record sense — the point where a reader stops being fluent —
     and it is more use to a student than a raw total. */
  function shinCeiling(known){
    var n = SHIN_ORDER.length;
    for (var i = 0; i + SHIN_WIN <= n; i++){
      var hit = 0;
      for (var j = i; j < i + SHIN_WIN; j++)
        if (known[SHIN_ORDER[j].k]) hit++;
      if (hit * 2 < SHIN_WIN) return i;
    }
    return n;
  }
  /* Eight spread across what they ticked, not eight from the front: a
     sample taken off the easy end would say everybody can write anything.

     Andrew, after two runs: "一 came up both times first." It would have
     come up every time. The old version took the first kanji of each
     slice, and the first slice starts at the first kanji on the list. So
     the slices stay, because they are what makes the sample spread, and
     the pick inside each slice is now random. The eight are then shuffled
     so the order asked is not easiest to hardest either. */
  function shinSample(known){
    var yes = SHIN_ORDER.filter(function(k){ return known[k.k]; });
    if (yes.length <= SHIN_SAMPLE) return shuffle(yes.slice());
    var out = [], step = yes.length / SHIN_SAMPLE;
    for (var i = 0; i < SHIN_SAMPLE; i++){
      var from = Math.floor(i * step), to = Math.floor((i + 1) * step);
      if (to <= from) to = from + 1;
      out.push(yes[from + Math.floor(Math.random() * (to - from))]);
    }
    return shuffle(out);
  }

  /* The check tab is the run and nothing else: ticking, then the five
     questions. Once a run is banked the report belongs to けっか, so
     coming back here offers a fresh start rather than last week's
     result, and opening けっか cold does not leave a half-state behind
     that the check tab would then try to draw. */
  DRAW.shin = function(){
    var st = shinState;
    if (st && st.phase === "pick") return shinPick();
    if (st && st.phase === "five") return shinFive();
    return shinStart();
  };

  /* ================= 2. けっか =================
     The report had always been the end of the run. As a tab it is also
     the way back to a result from a week ago, without ticking 200 kanji
     again to see it. */
  DRAW.kekka = function(){
    var runs = shinStore().runs;
    if (!runs.length){
      $("main").innerHTML = ruleFor("kekka")
        + '<div class="work"><div class="ask">'
        + '<p class="startlead">No run yet. Tick the kanji you can read and '
        + 'your result shows up here.</p>'
        + '<div class="quick"><button id="tocheck"><b>Start the check</b>'
        + '<span>チェック</span></button></div></div></div>' + foot("");
      $("tocheck").onclick = function(){ at = 0; draw(); };
      return;
    }
    /* shinReport reads the run in progress for the list of what is still
       ahead. Opened cold, the ticks of the last run stand in for it. */
    if (!shinState){
      var last = runs[runs.length - 1];
      var known = {};
      (last.known || "").split("").forEach(function(c){ known[c] = 1; });
      shinState = { phase:"done", known: known, at:0, facets:{}, sample:[] };
    }
    shinReport();
  };

  function shinStart(){
    var runs = shinStore().runs;
    var last = runs.length ? runs[runs.length - 1] : null;
    $("main").innerHTML = ruleFor("shin")
      + '<div class="work"><div class="ask">'
      + '<p class="startlead">Tap every kanji you can read. Then answer five '
      + 'questions about eight of them. It takes about three minutes.</p>'
      + (last
          ? '<p class="startnote">Last time, on ' + esc(last.at) + ', you ticked '
            + last.n + ' of ' + SHIN_ORDER.length + '. This run sits beside '
            + 'that one and does not replace it.</p>'
          : '<p class="startnote">Nothing here is marked and nothing is sent '
            + 'anywhere. The result is yours.</p>')
      + '<div class="quick"><button id="shingo"><b>Start</b>'
      + '<span>はじめる</span></button></div>'
      + (runs.length ? shinHistory() : "")
      + '</div></div>' + foot("");
    $("shingo").onclick = function(){
      shinState = { phase:"pick", known:{}, at:0, facets:{}, sample:[] };
      DRAW.shin();
    };
  }

  function shinPick(){
    var st = shinState;
    var bands = shinBands();
    /* ---- tick everything, then take away what you do not know ----
       Andrew: "students can then uncheck ones they don't know. This will
       be much more efficient ... so they don't waste time clicking 179
       kanji." A Year 11 who knows most of the list was doing nearly two
       hundred taps to say so. The row sits above the kanji, before the
       first tap, because a shortcut found at the end is no shortcut, and
       each year gets its own as well: knowing all of year 1 and none of
       year 3 is the ordinary shape of this, and the whole-list button
       alone would make that two hundred taps again. */
    $("main").innerHTML = ruleFor("shin")
      + '<div class="work">'
      + '<div class="shinall">'
      + '<b>Quick way in</b>'
      + '<button class="btn sm" id="shinall">Tick all '
      + SHIN_ORDER.length + '</button>'
      + '<button class="btn ghost sm" id="shinnone">Clear all</button>'
      + '<span>Tick the lot, then untick the ones you cannot read.</span>'
      + '</div>'
      + '<div class="shinwrap" id="bands"></div></div>'
      + foot('<button class="btn sm" id="shindone">See my result</button>');
    $("bands").innerHTML = bands.map(function(b, i){
      return '<div class="shinband"><div class="lvl">'
        + esc(shinBandName(b)) + ' <i>' + b.list.length + '</i>'
        + '<button class="shinband-all" data-band="' + i + '"></button>'
        + '</div>'
        + '<div class="chips">' + b.list.map(function(k){
            return '<button class="chip cat-' + esc(k.cat)
              + (st.known[k.k] ? " on" : "") + '" data-k="' + esc(k.k)
              + '" aria-pressed="' + (st.known[k.k] ? "true" : "false")
              + '" title="' + esc(k.en) + '">' + esc(k.k) + '</button>';
          }).join("") + '</div></div>';
    }).join("")
      + '<p class="startnote">'
      + (haveKew()
          ? 'The order is the year you meet each kanji at school. Years 7, '
            + '8 and 9 are the ones your teacher has set out. The rest of '
            + 'the 200 come in Years 10 to 12.'
          : 'Easiest first, by the school year each kanji is taught in '
            + 'Japan. That is not the order you met them in class.')
      + '</p>';
    each($("bands"), "[data-k]", function(b){
      b.onclick = function(){
        var k = b.dataset.k;
        if (st.known[k]) delete st.known[k]; else st.known[k] = 1;
        paint();
      };
    });
    each($("bands"), "[data-band]", function(b){
      b.onclick = function(){
        var band = bands[+b.dataset.band];
        var all = band.list.every(function(k){ return st.known[k.k]; });
        band.list.forEach(function(k){
          if (all) delete st.known[k.k]; else st.known[k.k] = 1;
        });
        paint();
      };
    });
    $("shinall").onclick = function(){
      SHIN_ORDER.forEach(function(k){ st.known[k.k] = 1; });
      paint();
    };
    $("shinnone").onclick = function(){ st.known = {}; paint(); };
    paint();
    /* One pass over the page rather than a redraw, so the list does not
       jump back to the top under a student halfway down it. */
    function paint(){
      each($("bands"), "[data-k]", function(b){
        var on = !!st.known[b.dataset.k];
        b.classList.toggle("on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      each($("bands"), "[data-band]", function(b){
        var band = bands[+b.dataset.band];
        var n = band.list.filter(function(k){ return st.known[k.k]; }).length;
        b.textContent = n === band.list.length
          ? "Untick these" : "Tick all " + band.list.length;
        b.setAttribute("aria-pressed", n === band.list.length ? "true" : "false");
      });
      $("sc").innerHTML = '<b>' + Object.keys(st.known).length + '</b> of '
        + SHIN_ORDER.length + ' ticked';
    }
    $("shindone").onclick = function(){
      st.sample = shinSample(st.known);
      st.at = 0;
      st.phase = st.sample.length ? "five" : "report";
      DRAW.shin();
    };
  }

  function shinFive(){
    var st = shinState, k = st.sample[st.at];
    var fits = FACETS.filter(function(f){ return facetFits(k, f.id); });
    $("main").innerHTML = ruleFor("shin")
      + '<div class="work"><div class="ask">'
      + '<div class="runbar"><div class="runfill" style="width:'
      + Math.round((st.at / st.sample.length) * 100) + '%"></div>'
      + '<span class="runsay">' + (st.at + 1) + ' of ' + st.sample.length
      + '</span></div>'
      + '<p class="startlead">Which of these do you have for this kanji?</p>'
      + '<div class="shinbig cat-' + esc(k.cat) + '">' + esc(k.k) + '</div>'
      + '<div class="ticks shinfive">' + fits.map(function(f){
          var on = (st.facets[k.k] || {})[f.id];
          return '<button class="tick' + (on ? " on" : "") + '" data-f="'
            + esc(f.id) + '" aria-pressed="' + (on ? "true" : "false") + '">'
            + '<b></b>' + esc(f.en) + '<span>' + esc(f.ja) + '</span>'
            + '<i class="tnote">' + esc(f.note) + '</i></button>';
        }).join("") + '</div>'
      + '<div class="quick"><button id="shinnext"><b>'
      + (st.at + 1 >= st.sample.length ? "See my result" : "Next")
      + '</b><span>' + (st.at + 1 >= st.sample.length ? "けっか" : "つぎ")
      + '</span></button></div>'
      + '</div></div>' + foot("");
    each($("main"), "[data-f]", function(b){
      b.onclick = function(){
        var box = st.facets[k.k] || (st.facets[k.k] = {});
        var f = b.dataset.f;
        if (box[f]) delete box[f]; else box[f] = 1;
        b.classList.toggle("on", !!box[f]);
        b.setAttribute("aria-pressed", box[f] ? "true" : "false");
      };
    });
    $("shinnext").onclick = function(){
      st.at++;
      if (st.at >= st.sample.length){
        st.phase = "report"; shinSave();
        /* the run is banked, so the report is けっか's screen now */
        at = 1; draw(); return;
      }
      DRAW.shin();
    };
  }

  /* The run goes in as a dated entry of its own. Nothing is overwritten. */
  function shinSave(){
    var st = shinState, store = shinStore();
    var known = SHIN_ORDER.filter(function(k){ return st.known[k.k]; })
                          .map(function(k){ return k.k; });
    var tally = {}, asked = {};
    FACETS.forEach(function(f){ tally[f.id] = 0; asked[f.id] = 0; });
    st.sample.forEach(function(k){
      FACETS.forEach(function(f){
        if (!facetFits(k, f.id)) return;
        asked[f.id]++;
        if ((st.facets[k.k] || {})[f.id]) tally[f.id]++;
      });
    });
    /* The band name goes in beside the index because しんだん reads this
       run from storage and has no copy of the kanji list to work it out
       from. A name survives a change to the list's order; an index does
       not. */
    var ceilAt = shinCeiling(st.known);
    store.runs.push({ at: shinToday(), n: known.length, known: known.join(""),
                      sample: st.sample.map(function(k){ return k.k; }).join(""),
                      tally: tally, asked: asked,
                      ceil: ceilAt,
                      band: ceilAt < SHIN_ORDER.length
                        ? (KEW_EN[kewOf(SHIN_ORDER[ceilAt].k)] || "") : "" });
    save();
    /* もじ ticked its rung off here. This app is the check, so there is
       no rung to tick and nothing to mark: finishing is the report. */
  }

  function shinHistory(){
    var runs = shinStore().runs;
    if (!runs.length) return "";
    return '<div class="shinruns"><b>Every run you have done</b>'
      + runs.map(function(r){
          return '<span class="shinrun">' + esc(r.at) + '<i>' + r.n + ' of '
            + SHIN_ORDER.length + '</i></span>';
        }).join("") + '</div>';
  }

  function shinReport(){
    var st = shinState;
    var runs = shinStore().runs, r = runs[runs.length - 1];
    var prev = runs.length > 1 ? runs[runs.length - 2] : null;
    /* Worked out from the kanji this run ticked, not from the index it
       stored: the list order changed when his sequence arrived, and an
       index into the old order would now point at the wrong kanji. */
    var mark = {};
    (r.known || "").split("").forEach(function(c){ mark[c] = 1; });
    var ceilAt = r.known ? shinCeiling(mark) : r.ceil;
    var n = SHIN_ORDER.length;
    var ahead = SHIN_ORDER.filter(function(k){ return !st.known[k.k]; });
    var band = ceilAt < n
      ? (haveKew() ? KEW_EN[kewOf(SHIN_ORDER[ceilAt].k)]
                   : GRADE_EN[gradeOf(SHIN_ORDER[ceilAt])])
      : null;

    /* The five facets, measured on the sample and carried across the
       whole tick list as a proportion. The sample is eight, so the figure
       is a rough one and the page says the sample size next to it rather
       than printing a number that looks surveyed. */
    var prof = FACETS.map(function(f){
      var got = r.tally[f.id], ask = r.asked[f.id];
      var across = ask ? Math.round((got / ask) * r.n) : null;
      return { f: f, got: got, ask: ask, across: across };
    }).filter(function(p){ return p.ask > 0; });
    var weakest = prof.slice().sort(function(a, b){
      return (a.got / a.ask) - (b.got / b.ask);
    })[0];

    $("main").innerHTML = ruleFor("kekka")
      + '<div class="work"><div class="ask shinrep" id="rep">'
      + '<div class="shinhead"><b>' + r.n + '</b><span>of ' + n
      + ' VCE kanji ticked</span>'
      + (prev ? '<i>' + (r.n - prev.n >= 0 ? "+" : "") + (r.n - prev.n)
                + ' since ' + esc(prev.at) + '</i>' : '')
      + '</div>'
      + '<p class="startlead">'
      + (band
          ? 'Your ticks thin out around <b>' + esc(band) + '</b>. That is where '
            + 'to start, not the beginning of the list.'
          : 'You ticked your way to the end of the list without thinning out.')
      + '</p>'
      + '<div class="lvl">What a tick means for you <i>sample of '
      + r.sample.length + '</i></div>'
      + '<div class="shinprof">' + prof.map(function(p){
          var pc = Math.round((p.got / p.ask) * 100);
          return '<div class="shinrow"><b>' + esc(p.f.en)
            + '<u>' + esc(p.f.ja) + '</u></b>'
            + '<span class="shinbar"><i style="width:' + pc + '%"></i></span>'
            + '<u>' + p.got + ' of ' + p.ask + '</u>'
            + '<em>about ' + p.across + ' of your ' + r.n + '</em></div>';
        }).join("") + '</div>'
      + (weakest
          ? '<p class="startnote">Weakest of the five is <b>'
            + esc(weakest.f.en) + '</b> (' + esc(weakest.f.ja) + '). '
            + esc(shinNext(weakest.f.id)) + '</p>'
          : "")
      /* Andrew asked whether a student could copy the kanji they did not
         tick and paste them into the app to practise. They can, and the
         paste box in カード is there for a list from anywhere. But inside
         the app nothing needs copying at all: the kanji are already here,
         so this button loads them onto the flashcards and opens them. The
         copy route is kept for the list that came off a worksheet, or off
         somebody else's screen. */
      + (ahead.length
          ? '<div class="shinhand"><b>Practise these now</b>'
            + '<button class="btn" id="shincards">Put the ' + ahead.length
            + ' on flashcards</button>'
            + '<span>Opens カード with them chosen. Nothing to copy.</span>'
            + '</div>'
          : "")
      + '<div class="lvl">Still ahead of you <i>' + ahead.length + '</i></div>'
      + '<div class="chips shinahead">' + ahead.slice(0, 60).map(function(k){
          return '<span class="chip cat-' + esc(k.cat) + '" title="'
            + esc(k.en) + '">' + esc(k.k) + '</span>';
        }).join("")
        + (ahead.length > 60
            ? '<span class="shinmore">and ' + (ahead.length - 60) + ' more</span>'
            : "")
      + '</div>'
      + shinHistory()
      + '<p class="startnote">This page lives in this browser only. Clearing '
      + 'your browser, or using a different device, loses it. Copy it into a '
      + 'document or an email if you want it in March.</p>'
      + '</div></div>'
      + foot('<button class="btn ghost sm" id="shincopy">Copy my result</button>'
             + '<button class="btn sm" id="shinagain">Do it again</button>');
    /* Andrew: "I don't think we need a print option but instead make it
       easily copied and pasted." Plain text, no markup, so it lands the
       same in an email, a Word file or a Google Doc. The clipboard needs
       a permission a school browser sometimes refuses, so a refusal puts
       the text in a box the student can select by hand rather than
       failing silently. */
    $("shincopy").onclick = function(){
      var txt = shinText(r, prof, ahead, band);
      function fallback(){ window.prompt("Copy this", txt); }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(function(){
            flash("up", "copied");
          }, fallback);
        } else fallback();
      } catch (e){ fallback(); }
    };
    $("shinagain").onclick = function(){ shinState = null; at = 0; draw(); };
    /* The flashcards are in もじ, so this copies the kanji you did not
       tick and opens that app's カード rung, which has a paste box built
       for exactly this. Inside もじ the button switched rung; across two
       apps a clipboard and a link is the honest version, and the student
       can see what they are carrying over. */
    if ($("shincards")) $("shincards").onclick = function(){
      var txt = ahead.map(function(k){ return k.k; }).join("");
      function go(){ window.open("../vcekanji/?tab=cards", "_blank", "noopener"); }
      /* Where the clipboard is not available, and on a school iPad it
         often is not, the kanji go in a box a student can copy by hand
         rather than vanishing. Opening もじ with nothing to paste is
         worse than not opening it. */
      function byHand(){
        window.prompt("Copy these, then paste them into カード", txt);
        go();
      }
      try {
        if (navigator.clipboard && navigator.clipboard.writeText){
          navigator.clipboard.writeText(txt).then(function(){
            flash("up", "copied, opening もじ");
            setTimeout(go, 600);
          }, byHand);
        } else byHand();
      } catch (e){ byHand(); }
    };
  }
  /* The report as plain text. Columns are padded with spaces rather than
     tabs, because a tab lands differently in every editor a student might
     paste into. */
  function shinText(r, prof, ahead, band){
    function pad(s, n){
      s = String(s);
      while (s.length < n) s += " ";
      return s;
    }
    var out = [];
    out.push("\u304b\u3093\u3058\u30c1\u30a7\u30c3\u30af \u00b7 " + r.at);
    out.push(r.n + " of " + SHIN_ORDER.length + " VCE kanji ticked");
    out.push(band ? "Ticks thin out around: " + band
                  : "Ticked to the end of the list without thinning out");
    out.push("");
    out.push("What a tick means, on a sample of " + r.sample.length + ":");
    prof.forEach(function(x){
      out.push("  " + pad(x.f.en, 16) + pad(x.got + " of " + x.ask, 9)
               + "about " + x.across + " of " + r.n);
    });
    out.push("");
    out.push("Still ahead (" + ahead.length + "):");
    out.push("  " + ahead.map(function(k){ return k.k; }).join(" "));
    var runs = shinStore().runs;
    if (runs.length > 1){
      out.push("");
      out.push("Every run:");
      runs.forEach(function(x){
        out.push("  " + x.at + "  " + x.n + " of " + SHIN_ORDER.length);
      });
    }
    return out.join("\n");
  }
  /* Which rung fixes which gap. The diagnostic is only worth doing if it
     ends by naming the next thing to open. */
  function shinNext(id){
    if (id === "write") return "かく asks you to produce the kanji, not pick it.";
    if (id === "on" || id === "kun")
      return "よみかた drills which reading a kanji takes in which word.";
    if (id === "word") return "さがす lists every word each kanji appears in.";
    return "カード puts the ones you did not tick on flashcards.";
  }

  /* a seam, so tools/browser-check.js can drive this without 200 taps */
  window.KANJI_CHECK = {
    at: function(){ return STEPS[at].id; },
    shin: function(){
      var st = shinState;
      return { phase: st ? st.phase : null,
               order: SHIN_ORDER.map(function(k){ return k.k; }),
               grades: SHIN_ORDER.map(gradeOf),
               years: SHIN_ORDER.map(function(k){ return kewOf(k.k); }),
               ticked: st ? Object.keys(st.known).length : 0,
               sample: st ? st.sample.map(function(k){ return k.k; }) : [],
               runs: (S.shin && S.shin.runs ? S.shin.runs : []).map(function(r){
                 return { at: r.at, n: r.n, ceil: r.ceil, band: r.band,
                          tally: r.tally, asked: r.asked };
               }),
               ceiling: st ? shinCeiling(st.known) : null };
    },
    shinTick: function(chars){
      if (!shinState) return 0;
      String(chars).split("").forEach(function(c){ shinState.known[c] = 1; });
      save();
      return Object.keys(shinState.known).length;
    },
    go: function(id){
      for (var i = 0; i < STEPS.length; i++)
        if (STEPS[i].id === id){ at = i; draw(); return id; }
      return null;
    }
  };

  draw();
})();
