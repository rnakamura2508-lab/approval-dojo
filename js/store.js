// 成績を端末の中（localStorage）に保存・読み込みするファイル。
// 保存する形：{version: 1, items: {問題ID: {box, seen, correct}}}
// 個人情報は保存しない。問題IDと回数だけを持つ。
(function (root) {
  'use strict';

  const KEY = 'approval-dojo:v1';

  // 空の成績
  const empty = () => ({ version: 1, items: {} });

  // 読み込む。壊れたデータや、保存できない環境（プライベートブラウズ等）では空の成績を返す
  function load() {
    try {
      const raw = root.localStorage.getItem(KEY);
      if (!raw) return empty();
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || typeof data.items !== 'object') return empty();
      return data;
    } catch (e) {
      return empty();
    }
  }

  // 保存する。失敗しても画面は止めない（その回の成績が残らないだけ）
  function save(data) {
    try {
      root.localStorage.setItem(KEY, JSON.stringify(data));
      return true;
    } catch (e) {
      return false;
    }
  }

  root.DojoStore = { KEY, load, save };
})(window);
