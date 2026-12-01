/* joshi-none.js — the ninth group: when no particle is needed.
   ---------------------------------------------------------------------------
   WHY THIS FILE EXISTS. Andrew's own Topic 1 particle sheets say, at the top
   of every section, "If a particle is not required, write a dash", and most
   of the marks on them turn on exactly that: 毎日, ときどき, よく and あした
   carry no particle, while 七時 and 月曜日 carry に. data/joshi.js has 97
   checked items and not one of them is about leaving a particle out, so the
   self-check would have missed the thing his own test drills hardest.

   WHERE THE SENTENCES COME FROM. Here. They are written for this file and
   nobody has checked them, which is why the group says so on screen.

   They are NOT from his sheets. Those are Gakkoo Seikatsu Teacher CD-ROM,
   © Keiko Aitchison 2002, Macmillan Education Australia, and the permission
   printed on them covers photocopying inside the school that bought them,
   not publishing them on a public web page. The site is public. So the
   sheets were read for what they teach, which is not anybody's property,
   and every sentence below is a fresh one.

   ウイークエンド AND 来週, answered 2026-12-01 (Q36). Both are on his
   sheets and both looked arguable, so they were left out and asked about
   rather than guessed. His answer: は is the preferred one, and に, には
   or no particle at all are all accepted. They are one row below, and the
   row says both halves of that, because a student who writes に and is
   told only that は is right learns the wrong lesson.

   One window. line, then pure JSON. No comments inside the object.      */

window.JOSHI_NONE = {
 "schema_version": 1,
 "source": "written for this repo, 2026-11-30; the ウイークエンド row is his ruling of 2026-12-01",
 "panel": {
  "id": "nashi",
  "ja": "なし",
  "en": "Time words, and what each one takes",
  "note": "Drafted here, not from the booklet. Your teacher has ruled on the last row.",
  "marks": [
   ["よく・ときどき・いつも", "take no particle. They sit in front of the verb."],
   ["きのう・あした・今日[きょう]", "take no particle when they say when."],
   ["毎日[まいにち]", "takes no particle either. How often is not a place or a time on a clock."],
   ["あるいて", "takes no particle. It says how you went."],
   ["七時[しちじ]・月曜日[げつようび]", "DO take に, because a clock time or a day is one point in time."],
   ["ウイークエンド・来週[らいしゅう]", "take は when they set the scene. に, には and no particle are accepted too."]
  ],
  "egs": [
   ["よくテレビを見[み]ます。", "I often watch TV."],
   ["あした学校[がっこう]へ行[い]きます。", "I am going to school tomorrow."],
   ["毎日[まいにち]ピアノをれんしゅうします。", "I practise the piano every day."],
   ["あるいて帰[かえ]りました。", "I walked home."],
   ["七時[しちじ]に起[お]きます。", "I get up at seven."],
   ["ウイークエンドはサッカーをします。", "On the weekend I play soccer."]
  ]
 }
};
