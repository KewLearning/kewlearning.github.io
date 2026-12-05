/* kew-years.js — the year each kanji is first taught at Kew, from Andrew.
   ---------------------------------------------------------------------------
   THIS IS HIS SEQUENCE, not a published list. He sent Years 7, 8 and 9 on
   2026-11-27, which answers Q34 and replaces the Japanese primary years as
   the thing the app bands by. Years 7 to 9 are his own placements; the
   Japanese years stay in levels.js, used now only as a second clue in
   あてる and to break ties inside one of his years.

   WHAT IT COVERS. 93 of the 200, every one of them on his list, no kanji
   in two years and none repeated. The other 107 are not placed here, and
   the app reads those as Years 10 to 12: the 200 is the VCE list and his
   sequence runs to the end of Year 9, so what is left is met in Years 10,
   11 and 12. The app says that on screen rather than implying he placed
   them.

   Year 7: 21 kanji.  Year 8: 26.  Year 9: 46.  Years 10 to 12: 107.

   々 is the repeat sign rather than a kanji and has no Japanese school
   year, but he teaches it in Year 9, so here it has one.

   Edit this file when his sequence changes, and run tools/kew-check.js,
   which holds it against the 200.

   One window. line, then pure JSON. No comments inside the object.      */

window.KANJI_KEW = {
 "schema_version": 1,
 "source": "Andrew, 2026-11-27",
 "means": "the year a kanji is first taught at Kew, in his own sequence",
 "covers": "Years 7, 8 and 9. The other 107 of the 200 are not placed here, and the app reads them as Years 10 to 12.",
 "year": {
  "一": 7,
  "二": 7,
  "三": 7,
  "四": 7,
  "五": 7,
  "六": 7,
  "七": 7,
  "八": 7,
  "九": 7,
  "十": 7,
  "百": 8,
  "千": 8,
  "万": 8,
  "本": 7,
  "人": 7,
  "円": 8,
  "春": 8,
  "夏": 8,
  "秋": 8,
  "冬": 8,
  "日": 7,
  "月": 7,
  "火": 7,
  "水": 7,
  "木": 7,
  "金": 7,
  "土": 7,
  "曜": 7,
  "年": 8,
  "時": 8,
  "分": 8,
  "半": 8,
  "毎": 9,
  "週": 9,
  "間": 9,
  "今": 9,
  "先": 9,
  "目": 8,
  "口": 8,
  "耳": 8,
  "手": 8,
  "上": 8,
  "中": 8,
  "下": 8,
  "右": 9,
  "左": 9,
  "前": 8,
  "東": 9,
  "西": 9,
  "南": 9,
  "北": 9,
  "外": 9,
  "学": 8,
  "校": 8,
  "英": 9,
  "語": 9,
  "父": 9,
  "母": 9,
  "家": 9,
  "友": 9,
  "私": 9,
  "男": 9,
  "女": 9,
  "大": 8,
  "小": 8,
  "好": 9,
  "安": 9,
  "高": 9,
  "新": 9,
  "行": 9,
  "来": 9,
  "休": 7,
  "出": 9,
  "入": 9,
  "生": 8,
  "見": 9,
  "書": 9,
  "話": 9,
  "読": 9,
  "買": 9,
  "食": 9,
  "飲": 9,
  "住": 9,
  "会": 9,
  "聞": 9,
  "国": 9,
  "町": 9,
  "電": 9,
  "車": 9,
  "々": 9,
  "何": 8,
  "社": 9,
  "名": 9
 }
};
