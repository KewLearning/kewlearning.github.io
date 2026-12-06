/* app.js — かなチェック, kana recognition at speed.

   WHAT ANDREW ASKED FOR, 2026-12-05: a kana checker on the Start here
   shelf that checks recognition with "fast moving multiple choice or tap
   matching", with "no manual tapping for next because it slows down
   learning", a "really cool and colourful UI with big tiles", and quick
   feedback. And: can it remember what a student got wrong and bring those
   back next session, if the next session is immediately after rather than
   the next day.

   SO NOTHING HERE WAITS FOR A PRESS. A tap on an answer is the only input
   the round takes. Right, and the next card is up in 300ms, which is about
   as long as it takes to register the green. Wrong, and the card holds for
   1.4 seconds with the right answer lit, because a wrong answer with no
   answer beside it teaches nothing and a student needs time to read it.
   Run out of time and it moves on by itself. There is no Next button on
   any screen, and that is the point of the app rather than an oversight.

   RECOGNITION, NOT RECALL. Four tiles, one right. もじ's かな rung is the
   slower version of this with explanations and both directions; this one
   is the speed drill, and it is the one a student does in the first two
   minutes of a lesson.

   THE CARDS ARE もじ's, copied: data/kana.js there, generated from the
   rōmaji table メガセンテンス uses, 204 cards in six sets.

   WHAT CARRIES OVER BETWEEN ROUNDS. Every card missed goes into a basket
   with the time it was missed. Start another round within the hour and
   those cards are dealt first, before anything new, and the screen says
   so. Come back tomorrow and the basket is empty: a miss from yesterday
   is not the same fact about a student as a miss from four minutes ago,
   and dragging it back would make the app feel like it is nagging. An
   hour is the window, GAP below, and it is measured from the last miss
   rather than from when the app was opened.

   NO ACCOUNTS, NO SOUND, NO LEDGER. One key in this browser.          */
(function(){
  "use strict";

  var DATA = window.KANA || { groups: [] };
  var GROUPS = DATA.groups || [];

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
  function cardId(g, c){ return g + ":" + c; }

  /* ================= the sets a student can pick =================
     Six from the data, plus two that mix: all of one script. ぜんぶ is
     deliberately last and not the default, because 204 cards at speed is
     a test rather than a drill. */
  var SETS = [
    { id:"hira-basic", ja:"ひらがな", en:"Hiragana", sub:"the basic 46",
      hue:"a", of:["hira-basic"] },
    { id:"hira-daku",  ja:"だくおん", en:"Dakuten", sub:"が, ざ, だ, ば, ぱ",
      hue:"b", of:["hira-daku"] },
    { id:"hira-you",   ja:"ようおん", en:"Small ya yu yo", sub:"きゃ, しゅ, ちょ",
      hue:"c", of:["hira-you"] },
    { id:"kata-basic", ja:"カタカナ", en:"Katakana", sub:"the basic 46",
      hue:"d", of:["kata-basic"] },
    { id:"kata-daku",  ja:"ダクオン", en:"Katakana dakuten", sub:"ガ, ザ, ダ, バ, パ",
      hue:"e", of:["kata-daku"] },
    { id:"kata-you",   ja:"ヨウオン", en:"Katakana small ya yu yo", sub:"キャ, シュ, チョ",
      hue:"f", of:["kata-you"] },
    { id:"hira-all",   ja:"ひらがな ぜんぶ", en:"All hiragana", sub:"102 cards",
      hue:"g", of:["hira-basic","hira-daku","hira-you"] },
    { id:"kata-all",   ja:"カタカナ ぜんぶ", en:"All katakana", sub:"102 cards",
      hue:"h", of:["kata-basic","kata-daku","kata-you"] }
  ];
  function setOf(id){
    for (var i = 0; i < SETS.length; i++) if (SETS[i].id === id) return SETS[i];
    return null;
  }
  function chosen(){
    return S.sets.map(setOf).filter(Boolean);
  }
  function chosenName(){
    var c = chosen();
    return c.length === 1 ? c[0].ja : c.length + " sets";
  }
  /* every card in a set, each tagged with the group it came from so a
     wrong one can be found again next round */
  function cardsInAll(){
    var out = [], seen = {};
    chosen().forEach(function(set){
      cardsIn(set).forEach(function(c){
        if (seen[c.id]) return;        /* ひらがな and ひらがな ぜんぶ overlap */
        seen[c.id] = 1; out.push(c);
      });
    });
    return out;
  }
  function cardsIn(set){
    var out = [];
    set.of.forEach(function(gid){
      GROUPS.forEach(function(g){
        if (g.id !== gid) return;
        g.cards.forEach(function(c){
          out.push({ id: cardId(g.id, c.c), c: c.c, r: c.r, g: g.id,
                     script: g.script });
        });
      });
    });
    return out;
  }

  /* ================= which kana get mistaken for which =================
     Three levels, and the only thing the level changes is where the three
     wrong answers come from.

       easy    anywhere in the set. Nothing looks alike, so the question
               is only whether you know the character.
       medium  the same first sound: ka against ki, ku, ke. This is what
               the app did before there was a chooser.
       hard    the characters that get mistaken for this one. し is asked
               against tsu, so and te; が is asked against ka, because
               not seeing the dakuten is the mistake; きゃ is asked
               against kya's neighbours and against ki.

     data/mixups.js holds the look-alike groups, written here and not
     checked by Andrew, which the hard level says on screen. The other two
     families are worked out rather than typed:

       dakuten   が ↔ か, ば ↔ は ↔ ぱ, and the katakana of each. The code
                 points do the work: a dakuten kana sits one or two above
                 its plain one, and the small-tsu and the rest never
                 collide because the reading has to match the pattern too.
       yōon      きゃ ↔ きゅ ↔ きょ, and each against き. Worked out from
                 the reading: same first sound, one with a small kana and
                 one without.                                            */
  var MIX = (window.KANA_MIXUPS && window.KANA_MIXUPS.groups) || [];
  var LOOKALIKE = {};
  MIX.forEach(function(g){
    g.forEach(function(c){
      LOOKALIKE[c] = (LOOKALIKE[c] || []).concat(g.filter(function(x){
        return x !== c;
      }));
    });
  });
  /* か → が, は → ば and ぱ, and back again.
     Built from the READINGS, not the code points. The first version
     stepped one and two characters along the block, which is right for
     か が but wrong everywhere a kana has no voiced partner: it paired
     よ with ら and り, and the check caught it offering those as the
     mix-ups for よ. A reading cannot drift like that. */
  var VOICED = { ka:"ga", ki:"gi", ku:"gu", ke:"ge", ko:"go",
                 sa:"za", shi:"ji", su:"zu", se:"ze", so:"zo",
                 ta:"da", te:"de", to:"do",
                 ha:"ba", hi:"bi", fu:"bu", he:"be", ho:"bo" };
  var PLOSIVE = { ha:"pa", hi:"pi", fu:"pu", he:"pe", ho:"po" };
  var DAKU = {};
  (function(){
    var byScript = {};
    GROUPS.forEach(function(g){
      g.cards.forEach(function(c){
        (byScript[g.script] = byScript[g.script] || {})[c.r] = c.c;
      });
    });
    function join(script, a, b){
      var m = byScript[script] || {};
      if (!m[a] || !m[b]) return;
      DAKU[m[a]] = (DAKU[m[a]] || []).concat([m[b]]);
      DAKU[m[b]] = (DAKU[m[b]] || []).concat([m[a]]);
    }
    Object.keys(byScript).forEach(function(script){
      Object.keys(VOICED).forEach(function(plain){
        join(script, plain, VOICED[plain]);
      });
      Object.keys(PLOSIVE).forEach(function(plain){
        join(script, plain, PLOSIVE[plain]);
        /* ば against ぱ as well: the two marks are what gets missed */
        join(script, VOICED[plain], PLOSIVE[plain]);
      });
    });
  })();
  /* きゃ ↔ きゅ ↔ きょ, and each against き */
  function yoonMates(card, pool){
    if (card.c.length < 2) return [];
    var stem = card.r.slice(0, card.r.length - 1);   /* kya -> ky */
    return pool.filter(function(c){
      if (c.id === card.id) return false;
      if (c.c.length > 1) return c.r.indexOf(stem) === 0;
      /* the big kana it is built on: き for きゃ */
      return c.c === card.c.charAt(0);
    });
  }
  var LEVELS = [
    { id:"easy", ja:"やさしい", en:"Easy",   note:"wrong answers from anywhere" },
    { id:"mid",  ja:"ふつう",   en:"Medium", note:"wrong answers share a sound" },
    { id:"hard", ja:"むずかしい", en:"Hard", note:"wrong answers are the ones people mix up" }
  ];

  /* how long a card may sit there, and how many cards a round deals */
  var CLOCKS = [
    { id:"off",  secs:0,   ja:"なし",   en:"No clock" },
    { id:"slow", secs:6,   ja:"ゆっくり", en:"6 seconds" },
    { id:"mid",  secs:4,   ja:"ふつう",  en:"4 seconds" },
    { id:"fast", secs:2.5, ja:"はやい",  en:"2.5 seconds" }
  ];
  var LENGTHS = [10, 20, 40];
  var RIGHT_MS = 300;        /* how long a right answer shows before moving */
  var WRONG_MS = 1400;       /* longer, because the right answer is on screen */
  var GAP = 60 * 60 * 1000;  /* the window a miss is carried across */

  /* ================= what this browser remembers ================= */
  var KEY = "kanacheck-v1";
  var S = { sets:["hira-basic"], clock:"mid", n:20, dir:"k2r", level:"mid",
            best:{}, carry:{ at:0, ids:[] }, runs:0 };
  try {
    var raw = localStorage.getItem(KEY);
    if (raw) S = Object.assign(S, JSON.parse(raw) || {});
  } catch (e){}
  if (!S.best) S.best = {};
  /* one set used to be a string. A browser that played the old build has
     that string saved, so it becomes the first of the list rather than
     dropping a student back to hiragana. */
  if (!Array.isArray(S.sets)) S.sets = [S.set || "hira-basic"];
  S.sets = S.sets.filter(function(id){ return !!setOf(id); });
  if (!S.sets.length) S.sets = ["hira-basic"];
  if (LEVELS.map(function(l){ return l.id; }).indexOf(S.level) < 0) S.level = "mid";
  if (!S.carry || typeof S.carry !== "object") S.carry = { at:0, ids:[] };
  if (!S.carry.ids) S.carry.ids = [];
  var saveT = null;
  function write(){
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e){}
  }
  function save(){ clearTimeout(saveT); saveT = setTimeout(write, 200); }
  window.addEventListener("pagehide", write);
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") write();
  });

  /* The basket of missed cards, if the last miss was within the hour.
     Reading it also clears a stale one, so a student who comes back the
     next day starts clean without being told about yesterday. */
  function carried(){
    if (!S.carry.ids.length) return [];
    if (Date.now() - (S.carry.at || 0) > GAP){
      S.carry = { at:0, ids:[] };
      save();
      return [];
    }
    return S.carry.ids.slice();
  }
  function remember(ids){
    var have = carried();
    ids.forEach(function(id){ if (have.indexOf(id) < 0) have.push(id); });
    S.carry = { at: Date.now(), ids: have.slice(-40) };
    save();
  }
  function forget(ids){
    var have = carried().filter(function(id){ return ids.indexOf(id) < 0; });
    S.carry = { at: have.length ? (S.carry.at || Date.now()) : 0, ids: have };
    save();
  }

  /* ================= the round ================= */
  var round = null, tick = null, hold = null;

  function dealRound(){
    var pool = cardsInAll();
    var byId = {};
    pool.forEach(function(c){ byId[c.id] = c; });
    /* the ones missed in the last hour come first, then the rest at
       random, up to the length asked for */
    var back = carried().map(function(id){ return byId[id]; })
                        .filter(function(c){ return !!c; });
    var rest = shuffle(pool.filter(function(c){
      return back.indexOf(c) < 0;
    }));
    var list = back.concat(rest).slice(0, Math.min(S.n, pool.length));
    /* the carried ones are in there, but not all at the front: a student
       who misses six and sees the same six first learns the order */
    round = { name: chosenName(), list: shuffle(list), at: 0, right: 0,
              missed: [], back: back.length, pool: pool, t0: Date.now() };
    return round;
  }

  /* three wrong answers that look or sound close to the right one: same
     first letter first, then the same set, then anything. A round whose
     wrong answers are obviously wrong is a round about nothing. */
  function optionsFor(card){
    var pool = round.pool.filter(function(c){ return c.id !== card.id; });
    var out = [];
    if (S.level === "hard"){
      /* the ones people mix up with this character: look-alikes first,
         then its dakuten or plain partner, then its small-kana family */
      var want = (LOOKALIKE[card.c] || []).concat(DAKU[card.c] || []);
      shuffle(pool.filter(function(c){ return want.indexOf(c.c) >= 0; }))
        .forEach(function(c){ if (out.length < 3) out.push(c); });
      shuffle(yoonMates(card, pool)).forEach(function(c){
        if (out.length < 3 && out.indexOf(c) < 0) out.push(c);
      });
    }
    /* medium, and whatever hard could not fill: the same first sound */
    var near = pool.filter(function(c){
      return c.r[0] === card.r[0] && out.indexOf(c) < 0;
    });
    if (S.level !== "easy")
      shuffle(near).forEach(function(c){ if (out.length < 3) out.push(c); });
    var same = pool.filter(function(c){ return out.indexOf(c) < 0; });
    shuffle(same).forEach(function(c){
      if (out.length < 3 && out.indexOf(c) < 0) out.push(c);
    });
    /* never offer the same answer twice: two cards can share a reading
       (じ and ぢ both read ji in some tables) */
    out = out.filter(function(c, i){
      return c.r !== card.r
        && out.findIndex(function(x){ return x.r === c.r; }) === i;
    }).slice(0, 3);
    while (out.length < 3){
      var pick = pool[Math.floor(Math.random() * pool.length)];
      if (pick && pick.r !== card.r
          && !out.some(function(x){ return x.r === pick.r; })) out.push(pick);
    }
    return shuffle(out.concat([card]));
  }

  /* ================= the screens ================= */
  var DRAW = {};

  function draw(){
    clearTimeout(hold); stopClock();
    document.body.dataset.rung = round ? "play" : "pick";
    $("main").innerHTML = "";
    (round ? (round.at >= round.list.length ? DRAW.end : DRAW.play) : DRAW.pick)();
  }

  /* ---- picking a set, which is tiles too ---- */
  /* ---- picking a set IS starting ----
     The first build put a Start button under the tiles and the three
     setting rows. On a 390px phone that landed 17px below the window,
     and the shell gives body overflow:hidden, so the page could not be
     scrolled to it: Andrew could not start the app at all.

     The button is gone rather than moved. Tapping a set deals that set
     and the round begins, which is what a tile that size invites and
     what the rest of the app does anyway. The settings sit above the
     tiles now, so they are read before the thing that starts the round
     rather than hidden under it, and the whole screen scrolls inside
     .work like every other app in ジャプリ. */
  function levelNote(){
    var l = null;
    LEVELS.forEach(function(x){ if (x.id === S.level) l = x; });
    if (!l) return "";
    return l.id === "hard"
      ? "Hard: the wrong answers are the characters people mix this one up "
        + "with. Those groups are a draft, not from your teacher."
      : "The wrong answers " + l.note.replace(/^wrong answers /, "") + ".";
  }
  DRAW.pick = function(){
    var back = carried().length;
    var total = cardsInAll().length;
    $("main").innerHTML =
      '<div class="work"><div class="kc">'
      + (back
          ? '<p class="carry">You missed <b>' + back + '</b> in the last hour. '
            + 'They come back in the next round.</p>'
          : '<p class="lead">Tap the reading as fast as you can. The next '
            + 'card comes up by itself.</p>')
      + '<p class="pickme">Tap the sets you want</p>'
      + '<div class="tiles" id="sets">'
      + SETS.map(function(s){
          var best = S.best[s.id];
          var on = S.sets.indexOf(s.id) >= 0;
          return '<button class="tile hue-' + s.hue + (on ? ' picked' : '')
            + '" data-set="' + esc(s.id) + '"'
            + ' aria-pressed="' + (on ? "true" : "false") + '">'
            + '<b lang="ja">' + esc(s.ja) + '</b>'
            + '<span>' + esc(s.en) + '</span>'
            + '<i>' + esc(s.sub) + (best ? ' · best ' + best + '%' : '') + '</i>'
            + '</button>';
        }).join("")
      + '</div>'
      + '<div class="rowset">'
      + '<div class="opt-row" id="dirs"><span class="rl">Which way</span>'
      + '<button data-dir="k2r"' + (S.dir === "k2r" ? ' class="on"' : '')
      + '>Kana, pick the sound</button>'
      + '<button data-dir="r2k"' + (S.dir === "r2k" ? ' class="on"' : '')
      + '>Sound, pick the kana</button></div>'
      + '<div class="opt-row" id="clocks"><span class="rl">Clock</span>'
      + CLOCKS.map(function(c){
          return '<button data-clock="' + c.id + '"'
            + (S.clock === c.id ? ' class="on"' : '') + '>' + esc(c.en) + '</button>';
        }).join("")
      + '</div>'
      + '<div class="opt-row" id="levels"><span class="rl">How hard</span>'
      + LEVELS.map(function(l){
          return '<button data-level="' + l.id + '"'
            + (S.level === l.id ? ' class="on"' : '')
            + ' title="' + esc(l.note) + '">' + esc(l.en) + '</button>';
        }).join("")
      + '</div>'
      + '<p class="lvlnote">' + esc(levelNote()) + '</p>'
      + '<div class="opt-row" id="lens"><span class="rl">How many</span>'
      + LENGTHS.map(function(n){
          return '<button data-n="' + n + '"' + (S.n === n ? ' class="on"' : '')
            + '>' + n + '</button>';
        }).join("")
      + '</div></div>'
      + '</div></div>'
      /* The Start bar is pinned to the bottom of the screen rather than
         added to the end of the page. The first build put a button under
         everything, and on a phone it landed past the window on a page
         that cannot scroll. Pinned, it cannot go out of reach however
         long the screen gets. */
      + '<div class="startbar"><button class="go" id="go">'
      + 'Start · ' + total + ' card' + (total === 1 ? '' : 's')
      + '</button></div>';

    each($("sets"), "[data-set]", function(b){
      b.onclick = function(){
        var id = b.dataset.set, at = S.sets.indexOf(id);
        if (at >= 0){
          /* never leave a student with nothing chosen and a dead Start */
          if (S.sets.length > 1) S.sets.splice(at, 1);
        } else S.sets.push(id);
        save(); draw();
      };
    });
    each($("main"), "[data-level]", function(b){
      b.onclick = function(){ S.level = b.dataset.level; save(); draw(); };
    });
    $("go").onclick = function(){ dealRound(); draw(); };
    each($("main"), "[data-dir]", function(b){
      b.onclick = function(){ S.dir = b.dataset.dir; save(); draw(); };
    });
    each($("main"), "[data-clock]", function(b){
      b.onclick = function(){ S.clock = b.dataset.clock; save(); draw(); };
    });
    each($("main"), "[data-n]", function(b){
      b.onclick = function(){ S.n = +b.dataset.n; save(); draw(); };
    });
  };

  /* ---- a card ---- */
  function stopClock(){
    if (tick){ clearInterval(tick); tick = null; }
  }

  DRAW.play = function(){
    var card = round.list[round.at];
    var opts = optionsFor(card);
    var asked = false;
    var toRomaji = S.dir === "k2r";
    var pct = Math.round((round.at / round.list.length) * 100);

    $("main").innerHTML =
      '<div class="work"><div class="kc play">'
      + '<div class="meter"><i style="width:' + pct + '%"></i></div>'
      + '<div class="count">' + (round.at + 1) + ' of ' + round.list.length
      + '<span id="clockface"></span></div>'
      + '<div class="prompt' + (toRomaji ? ' jp' : ' lat') + '" id="prompt">'
      + esc(toRomaji ? card.c : card.r) + '</div>'
      + '<div class="tiles four" id="opts">'
      + opts.map(function(o, i){
          return '<button class="tile ans hue-' + "abcd".charAt(i % 4) + '" data-o="'
            + i + '"><b' + (toRomaji ? '' : ' lang="ja"') + '>'
            + esc(toRomaji ? o.r : o.c) + '</b></button>';
        }).join("")
      + '</div></div></div>';

    each($("opts"), "[data-o]", function(b){
      b.onclick = function(){ answer(+b.dataset.o); };
    });

    /* the clock, if one is on. Running out is a miss and the card moves
       on by itself, which is the whole idea: nothing waits for a press. */
    var secs = 0;
    CLOCKS.forEach(function(c){ if (c.id === S.clock) secs = c.secs; });
    if (secs){
      var left = secs * 1000, step = 50;
      var face = $("clockface");
      tick = setInterval(function(){
        left -= step;
        if (face) face.textContent = (left / 1000).toFixed(1) + "s";
        var bar = $("prompt");
        if (bar) bar.style.setProperty("--run", (left / (secs * 1000)) * 100 + "%");
        if (left <= 0){ stopClock(); if (!asked) answer(-1); }
      }, step);
    }

    function answer(i){
      if (asked) return;
      asked = true;
      stopClock();
      var picked = i >= 0 ? opts[i] : null;
      var right = !!picked && picked.id === card.id;
      each($("opts"), "[data-o]", function(b){
        var o = opts[+b.dataset.o];
        b.disabled = true;
        if (o.id === card.id) b.classList.add("yes");
        else if (picked && o.id === picked.id) b.classList.add("no");
        else b.classList.add("dim");
      });
      if (right){
        round.right++;
        forget([card.id]);
      } else {
        round.missed.push(card);
        remember([card.id]);
      }
      hold = setTimeout(function(){
        round.at++;
        draw();
      }, right ? RIGHT_MS : WRONG_MS);
    }
  };

  /* ---- the end of a round ---- */
  DRAW.end = function(){
    var n = round.list.length, got = round.right;
    var pct = Math.round((got / n) * 100);
    /* a best score belongs to one set, so a round of several sets does
       not claim a score for any of them */
    if (S.sets.length === 1){
      var id = S.sets[0];
      if (!S.best[id] || pct > S.best[id]) S.best[id] = pct;
    }
    S.runs = (S.runs || 0) + 1;
    save();
    var missed = round.missed.slice();
    var secs = Math.max(1, Math.round((Date.now() - round.t0) / 1000));

    $("main").innerHTML =
      '<div class="work"><div class="kc">'
      + '<div class="score ' + (pct === 100 ? "all" : "") + '">'
      + '<b>' + got + ' / ' + n + '</b>'
      + '<span>' + esc(round.name) + ' · ' + secs + ' seconds</span></div>'
      + (missed.length
          ? '<p class="lead">These come back in the next round:</p>'
            + '<div class="tiles miss">' + missed.map(function(c){
                return '<span class="tile hue-c flat"><b lang="ja">' + esc(c.c)
                  + '</b><span>' + esc(c.r) + '</span></span>';
              }).join("") + '</div>'
          : '<p class="lead">Every one of them. Nothing to bring back.</p>')
      + '<button class="go" id="again">Go again</button>'
      + '<button class="go ghost" id="back">Pick another set</button>'
      + '</div></div>';
    $("again").onclick = function(){ dealRound(); draw(); };
    $("back").onclick = function(){ round = null; draw(); };
  };

  /* ---- a seam for tools/browser-check.js ---- */
  window.KANA_CHECK = {
    sets: function(){ return SETS.map(function(s){ return s.id; }); },
    cards: function(){ return cardsInAll().length; },
    state: function(){
      return { sets: S.sets.slice(), level: S.level,
               dir: S.dir, clock: S.clock, n: S.n,
               carry: carried(), best: S.best,
               round: round ? { n: round.list.length, at: round.at,
                                right: round.right,
                                missed: round.missed.map(function(c){ return c.id; }),
                                back: round.back } : null };
    },
    answer: function(right){
      /* the check drives a card without knowing which tile is which */
      var card = round && round.list[round.at];
      if (!card) return null;
      var want = null;
      each($("opts"), "[data-o]", function(b){
        var t = b.querySelector("b").textContent;
        var is = S.dir === "k2r" ? t === card.r : t === card.c;
        if (right ? is : !is){ if (want === null) want = b; }
      });
      if (want) want.click();
      return card.id;
    },
    deal: function(set, n){
      if (set) S.sets = Array.isArray(set) ? set.slice() : [set];
      if (n) S.n = n;
      save();
      dealRound();
      draw();
      return round.list.map(function(c){ return c.id; });
    },
    level: function(id){ if (id){ S.level = id; save(); } return S.level; },
    /* what the three wrong answers were, so a check can see where they
       came from without reading the tiles off the screen */
    opts: function(){
      var card = round && round.list[round.at];
      if (!card) return null;
      var shown = [];
      each($("opts"), "[data-o]", function(b){
        shown.push(b.querySelector("b").textContent.trim());
      });
      var mates = (LOOKALIKE[card.c] || []).concat(DAKU[card.c] || []);
      /* only the ones that are actually in the pool can be offered, and
         their readings are what a tile shows */
      var here = round.pool.filter(function(c){ return mates.indexOf(c.c) >= 0; });
      return { card: card.c, reading: card.r, shown: shown,
               mixups: here.map(function(c){ return c.c; }),
               mixupReadings: here.map(function(c){ return c.r; }) };
    },
    mixups: function(){ return LOOKALIKE; },
    stale: function(){
      /* push the basket back in time, the way tomorrow would */
      S.carry.at = Date.now() - (GAP + 60000);
      save();
      return carried().length;
    },
    gap: function(){ return GAP; }
  };

  draw();
})();
