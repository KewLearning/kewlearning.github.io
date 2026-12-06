/* mixups.js — the kana learners actually mix up.
   ---------------------------------------------------------------------------
   WHAT THIS IS FOR. Andrew, 2026-12-06: "the difficulty of choosing from
   sounds is good but I would like more commonly mistaken character sounds
   to be shown together in more difficult level."

   So the hard level builds its three wrong answers out of these groups. Ask
   a student for し and the other three tiles read tsu, so and te, because
   those are the characters that look like it. Ask for が and one of the
   tiles reads ka, because missing the dakuten is the mistake. On the easy
   level the wrong answers come from anywhere in the set and look nothing
   alike; in the middle they share a first sound, which is what the app did
   before this file existed.

   WHERE IT COMES FROM. Written here, from what trips students up when they
   read kana: shapes that differ by a stroke or its direction, and marks
   that are easy not to see. シ ツ ソ ン is the famous one. NOBODY HAS
   CHECKED IT against Andrew's teaching, which is why the hard level says on
   screen that these are drafted. If a group is wrong or one is missing, it
   is one line in this file.

   WHAT IS NOT HERE, because the app works it out itself:
     - dakuten against its plain kana, が against か, ば against は. Every
       one of those pairs comes out of the code points, so typing them
       would be typing the same fact twice.
     - the small ya, yu and yo against each other and against the big
       kana they are built on: きゃ against きゅ, きゃ against き. Also
       worked out, from the reading.

   One window. line, then pure JSON. No comments inside the object.      */

window.KANA_MIXUPS = {
 "schema_version": 1,
 "source": "written for this repo, 2026-12-06, not checked by Andrew",
 "groups": [
  ["あ", "お", "ぬ", "め"],
  ["い", "り"],
  ["う", "つ", "ら"],
  ["き", "さ", "ち"],
  ["く", "へ"],
  ["け", "は", "ほ", "ま"],
  ["こ", "に"],
  ["し", "つ", "そ", "て"],
  ["す", "む"],
  ["そ", "ろ", "ふ"],
  ["た", "な", "ね"],
  ["ぬ", "め", "ね"],
  ["ね", "れ", "わ"],
  ["ま", "も"],
  ["る", "ろ"],
  ["ゆ", "や"],

  ["ア", "マ", "ム"],
  ["ウ", "ワ", "フ", "ク"],
  ["オ", "ホ"],
  ["カ", "ガ", "セ"],
  ["コ", "ユ", "ロ"],
  ["サ", "セ", "ヤ"],
  ["シ", "ツ", "ソ", "ン"],
  ["ス", "ヌ", "メ"],
  ["タ", "ク", "ケ"],
  ["チ", "テ"],
  ["ナ", "メ"],
  ["ノ", "リ", "ソ", "ン"],
  ["ハ", "ヘ"],
  ["ホ", "オ"],
  ["マ", "ム", "ア"],
  ["ラ", "ウ"],
  ["レ", "ル"],
  ["ヲ", "ワ"]
 ]
};
