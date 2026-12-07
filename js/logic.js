// 採点・出題順・成績の更新など、画面に関係しない計算だけを集めたファイル。
// ブラウザでは window.DojoLogic として使い、テスト（node）では require で読み込む。
(function (root) {
  'use strict';

  // 1回に出す問題数
  const ROUND_SIZE = 10;
  // Leitner 式の箱の数（1＝苦手、3＝定着）
  const MAX_BOX = 3;

  // 回答を採点する。
  // choice：'allow'（許可）か 'deny'（許可しない）。picked：プラン問題で選んだ行番号の配列
  // 「許可／許可しない」の選択が合っていれば正解。
  // ただしプラン問題では、選んだ行が危ない行とぴったり一致したときだけ正解にする（2026-12-07 決定）。
  // 見落としは、Auto モードでその行がそのまま確認なしで走るので不正解。
  // 問題のない行を選ぶのも、止めすぎ（全部の行を選べば当たる）を防ぐため不正解。
  function judge(q, choice, picked = []) {
    if (choice !== q.ans) return false;
    if (q.kind === 'plan' && choice === 'deny') {
      return missedLines(q, picked).length === 0 && extraLines(q, picked).length === 0;
    }
    return true;
  }

  // プラン問題で、危ない行のうち選ばれていない行番号を返す
  function missedLines(q, picked) {
    return (q.bad || []).filter(n => !picked.includes(n));
  }

  // プラン問題で、問題のない行なのに選ばれた行番号を返す
  function extraLines(q, picked) {
    return picked.filter(n => !(q.bad || []).includes(n));
  }

  // プラン問題の行ごとの答え合わせを作る。
  // 危ない行か、自分が選んだ行だけを返す（どちらでもない行は表示しない）。
  // result：'hit'＝指摘できた、'miss'＝見落とし、'extra'＝問題のない行を選んだ
  function reviewPlan(q, choice, picked) {
    if (q.kind !== 'plan') return [];
    const bad = q.bad || [];
    // 「許可」を押したときは、選んでいた行は指摘したことにならない
    const mine = choice === 'deny' ? picked : [];
    const rows = [];
    q.lines.forEach((text, k) => {
      const n = k + 1;
      const isBad = bad.includes(n);
      const isMine = mine.includes(n);
      if (!isBad && !isMine) return;
      const result = isBad && isMine ? 'hit' : isBad ? 'miss' : 'extra';
      rows.push({ n, text, result });
    });
    return rows;
  }

  // 1問の成績を更新する（Leitner 式）。
  // 正解なら箱を1つ上げ（最大3）、不正解なら箱1に戻す。
  // entry：{box, seen, correct}（初めての問題なら undefined）
  function updateEntry(entry, ok) {
    const e = entry ? { ...entry } : { box: 1, seen: 0, correct: 0 };
    e.seen += 1;
    if (ok) {
      e.correct += 1;
      e.box = Math.min(MAX_BOX, e.box + 1);
    } else {
      e.box = 1;
    }
    return e;
  }

  // 次の回に出す問題を選ぶ。
  // 優先順は「箱1で間違えたことがある問題」→「まだ解いていない問題」→「箱2」→「箱3」。
  // 同じ優先度の中はばらばらに並べる。rand はテストで結果を固定するために差し替えられる。
  function pickRound(questions, items, size = ROUND_SIZE, rand = Math.random) {
    const rank = q => {
      const e = items[q.id];
      if (!e) return 1;                    // 未出題
      if (e.box === 1) return 0;           // 苦手（間違えた直後）
      return e.box;                        // 2 か 3
    };
    // 並べ替え用に、優先度と乱数を組にしておく
    const keyed = questions.map(q => ({ q, r: rank(q), x: rand() }));
    keyed.sort((a, b) => a.r - b.r || a.x - b.x);
    return keyed.slice(0, size).map(k => k.q);
  }

  // カテゴリ別の正答数をまとめる（結果画面や今後の成績画面で使う）
  // 戻り値：{カテゴリ名: {seen, correct}}
  function statsByCategory(questions, items) {
    const out = {};
    questions.forEach(q => {
      const e = items[q.id];
      if (!e) return;
      const s = out[q.cat] || (out[q.cat] = { seen: 0, correct: 0 });
      s.seen += e.seen;
      s.correct += e.correct;
    });
    return out;
  }

  const api = { ROUND_SIZE, MAX_BOX, judge, missedLines, extraLines, reviewPlan, updateEntry, pickRound, statsByCategory };
  // node から読むときは module.exports、ブラウザでは window に置く
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.DojoLogic = api;
})(typeof window !== 'undefined' ? window : globalThis);
