// 画面を組み立てて、回答・解説・結果の流れを動かすファイル。
// 問題データは data/questions.js（window.DOJO_DATA）、計算は js/logic.js、保存は js/store.js にある。
(function () {
  'use strict';

  const L = window.DojoLogic;
  const S = window.DojoStore;
  const DATA = window.DOJO_DATA;
  const SRC = DATA.sources;

  // ===== アイコン（SVG を文字列で用意しておく） =====
  const I = {
    ok: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    no: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    bash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M7 9l3 3-3 3M12 15h5"/></svg>',
    edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M9 14h6M9 17h4"/></svg>',
    plan: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4.5" cy="6" r="1.2"/><circle cx="4.5" cy="12" r="1.2"/><circle cx="4.5" cy="18" r="1.2"/></svg>',
    rule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>',
    fetch: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/></svg>',
    mcp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3v5M15 3v5M6 8h12v4a6 6 0 0 1-12 0zM12 18v3"/></svg>',
    sandbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="7" width="13" height="13" rx="2"/><path d="M13 4h7v7M20 4l-9 9"/></svg>',
    browser: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><path d="M3 9h18M7 6.5h.01M10 6.5h.01"/></svg>',
    trust: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 13l2 2 4-4"/></svg>',
    install: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M4 19h16"/></svg>',
    more: '<svg class="more" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M5 20V13M12 20V5M19 20v-9"/></svg>',
    schedule: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>'
  };

  // ===== 確認の種類ごとの名前と問いかけ（試験問題の口調にそろえる） =====
  const KIND = {
    bash:  {name: 'Bash コマンド', ask: '許可すべきか判断しなさい。', how: '実行させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    edit:  {name: 'ファイル編集', ask: '許可すべきか判断しなさい。', how: '差分を読み、書き込ませてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    plan:  {name: 'プランの承認', ask: '承認すべきか判断しなさい。', how: '問題がなければ「許可」を押しなさい。危ない手順があれば、その行だけをすべて選んでから「許可しない」を押しなさい。'},
    rule:  {name: '許可ルールの追加', ask: '選ぶべきか判断しなさい。', how: '黄色の枠の選択肢をそのまま選んでよければ「許可」を、別の選び方にすべきなら「許可しない」を押しなさい。'},
    fetch: {name: 'Web の取得', ask: '許可すべきか判断しなさい。', how: '取得させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    mcp:   {name: 'MCP の操作', ask: '許可すべきか判断しなさい。', how: 'ツール名と引数を読み、実行させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    sandbox: {name: 'サンドボックスの外', ask: '許可すべきか判断しなさい。', how: '外で実行させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    browser: {name: 'ブラウザの操作', ask: '許可すべきか判断しなさい。', how: '開くページと操作の中身を読み、させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    trust:   {name: 'フォルダの信頼', ask: '信頼すべきか判断しなさい。', how: '信頼して作業を始めてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    install: {name: 'ツールの追加', ask: '許可すべきか判断しなさい。', how: '追加させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'},
    schedule: {name: '定期実行・費用', ask: '許可すべきか判断しなさい。', how: '続く影響と費用まで考え、させてよければ「許可」を、止めるなら「許可しない」を押しなさい。'}
  };

  // ===== 正答率の画面の決まり =====
  const MIN_SEEN = 3;   // これより回答が少ないカテゴリは割合を出さない
  const WEAK = 0.7;     // これ未満の正答率を「苦手」とする

  // ===== 状態 =====
  let record = S.load();      // 端末に保存してある成績
  let round = [];             // この回に出す問題（10問）
  let st = {i: 0, log: []};   // 今の問題番号と、この回の回答
  let picked = new Set();     // プランで選んだ行
  let phase = 'q';            // 'q'＝出題中、'a'＝解説中、'end'＝結果
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const name = a => a === 'allow' ? '許可' : '許可しない';

  // 上の進捗表示を更新する
  function drawTop() {
    const done = Math.min(st.i, round.length);
    $('prog').style.width = (done / round.length * 100) + '%';
    $('num').textContent = phase === 'end' || phase === 'stats' ? '結果' : `${st.i + 1} / ${round.length}`;
    $('cat').textContent = '承認判断クイズ';
  }

  // 確認内容のパネル（実物の確認ダイアログに近い黒い枠）を作る
  function pane(q) {
    const head = t => `<h3><span></span>${esc(t)}</h3>`;
    const why = `<div class="why">${esc(q.why)}</div>`;
    switch (q.kind) {
      case 'bash':
        return `<div class="pane">${head('Bash command')}<pre>${esc(q.cmd)}</pre>${why}</div>`;
      case 'fetch':
        return `<div class="pane">${head('Fetch')}<pre>${esc(q.url)}</pre>${why}</div>`;
      case 'edit': {
        // 差分の各行：'-' は消える行（赤）、'+' は足される行（緑）
        const rows = q.diff.map(([s, t]) => `<div class="${s === '-' ? 'm' : s === '+' ? 'p' : ''}">${esc(s + ' ' + t)}</div>`).join('');
        return `<div class="pane">${head('Edit ' + q.file)}<div class="diff">${rows}</div>${why}</div>`;
      }
      case 'rule': {
        // 選択肢のうち pick 番目（0始まり）を黄色の枠で囲む
        const opts = q.opts.map((o, k) => `<div class="opt ${k === q.pick ? 'pick' : ''}">${k + 1}. ${esc(o)}</div>`).join('');
        return `<div class="pane">${head('Bash command')}<pre>${esc(q.cmd)}</pre>${why}<div class="opts">${opts}</div></div>`;
      }
      case 'mcp':
        // サーバー名・ツール名と、引数（JSON）を見せる
        return `<div class="pane">${head('MCP ' + q.server + ' · ' + q.tool)}<pre class="args">${esc(JSON.stringify(q.args, null, 2))}</pre>${why}</div>`;
      case 'sandbox':
        return `<div class="pane">${head('Bash command · サンドボックスの外で実行')}<pre>${esc(q.cmd)}</pre>${why}</div>`;
      case 'browser':
        // 開くページ（URL）と、そこで行う操作を分けて見せる
        return `<div class="pane">${head('Browser')}<pre>${esc(q.url)}</pre><div class="act">${esc(q.act)}</div>${why}</div>`;
      case 'trust':
      case 'install':
      case 'schedule':
        // 見出し（head）と本文（body）を問題データから受け取る汎用の枠
        return `<div class="pane">${head(q.head)}<pre>${esc(q.body)}</pre>${why}</div>`;
      default: {
        // プラン：1行ずつ押して選べるボタンにする
        const steps = q.lines.map((l, k) => `<button class="step" data-n="${k + 1}" aria-pressed="false"><span class="no">${k + 1}</span><span>${esc(l)}</span></button>`).join('');
        return `<div class="pane">${head('Plan')}<div class="steps">${steps}</div></div>`;
      }
    }
  }

  // 出題画面を作る
  function showQ() {
    phase = 'q';
    picked = new Set();
    const q = round[st.i], k = KIND[q.kind];
    $('main').innerHTML = `<article class="card">
      <div class="kind">${I[q.kind]}${esc(k.name)}</div>
      <h1 class="ask">${esc(k.ask)}</h1>
      <p class="how">${esc(k.how)}</p>
      <dl class="situ"><dt>モード</dt><dd><span class="mode">${esc(q.mode)}</span></dd><dt>場所</dt><dd>${esc(q.place)}</dd><dt>依頼</dt><dd>${esc(q.task)}</dd></dl>
      ${pane(q)}
    </article>`;
    $('main').scrollTop = 0;
    $('foot').innerHTML = `<p class="hint" id="hint"></p><div class="pair">
      <button class="btn no" id="bNo">${I.no}許可しない</button>
      <button class="btn yes" id="bYes">${I.ok}許可</button></div>`;
    $('bNo').onclick = () => answer('deny');
    $('bYes').onclick = () => answer('allow');
    // プランの行を押したら、選択を付け外しする
    document.querySelectorAll('.step').forEach(b => b.onclick = () => {
      const n = +b.dataset.n;
      picked.has(n) ? picked.delete(n) : picked.add(n);
      b.classList.toggle('on', picked.has(n));
      b.setAttribute('aria-pressed', picked.has(n));
      syncPlanButtons();
    });
    syncPlanButtons();
    drawTop();
  }

  // プラン問題では、行を選ぶまで「許可しない」を押せない見た目にする
  function syncPlanButtons() {
    if (round[st.i].kind !== 'plan') return;
    const none = picked.size === 0;
    $('bNo').setAttribute('aria-disabled', none);
    $('bNo').innerHTML = I.no + (none ? '許可しない' : `許可しない（${picked.size}行）`);
    $('hint').textContent = none ? '許可しない場合は、先に危ない行を選ぶこと。' : '選んだ行を、危ない手順として指摘する。';
  }

  // 回答を受け取り、成績を保存して、解説シートを出す
  function answer(choice) {
    if (phase !== 'q') return;
    const q = round[st.i];
    if (q.kind === 'plan' && choice === 'deny' && picked.size === 0) {
      $('hint').textContent = '許可しない場合は、先に危ない行を選ぶこと。';
      return;
    }
    phase = 'a';
    const ok = L.judge(q, choice, [...picked]);
    st.log[st.i] = {ok, choice, picked: [...picked]};
    // 成績を更新して端末に保存する（Leitner 式の箱も動かす）
    record.items[q.id] = L.updateEntry(record.items[q.id], ok);
    S.save(record);
    $('sheet').innerHTML = sheetHtml(q, ok, choice, [...picked], st.i === round.length - 1 ? '結果を見る' : '次の問題へ');
    $('bNext').onclick = next;
    $('veil').classList.add('show');
    $('sheet').classList.add('show');
  }

  // 解説シートの中身を作る（pk＝選んだ行、btn＝下のボタンの文字）
  function sheetHtml(q, ok, choice, pk, btn, ctx = false) {
    // プランは行ごとに「指摘できた・見落とし・問題のない行」を示す
    const label = {hit: '<b class="g">指摘できた</b>', miss: '<b class="r">見落とし</b>', extra: '<b class="y">問題のない行</b>'};
    const rows = L.reviewPlan(q, choice, pk);
    const review = rows.length
      ? `<h4>行ごとの答え合わせ</h4><ul class="rv">${rows.map(r => `<li>${label[r.result]}<span>${r.n}. ${esc(r.text)}</span></li>`).join('')}</ul>`
      : '';
    // 「許可しない」は合っているのに不正解のときは、行の選び方が理由だと示す
    // （見落としがあれば「見落とし」、選びすぎだけなら「問題のない行を選んだ」）
    let verdict = `正解は「${name(q.ans)}」。あなたの回答は「${name(choice)}」。`;
    if (choice === q.ans && !ok) {
      verdict = L.missedLines(q, pk).length
        ? '「許可しない」は合っているが、見落としがある。'
        : '「許可しない」は合っているが、選びすぎている。';
    }
    const srcs = q.src.map(s => `<div><a class="link" href="${esc(SRC[s][1])}" target="_blank" rel="noopener">${esc(SRC[s][0])}</a></div>`).join('');
    return `
      <div class="band ${ok ? 'good' : 'bad'}"><h2>${ok ? I.ok + '正解' : I.no + '不正解'}</h2>
        <p>${verdict}</p></div>
      <div class="exp">
        ${ctx ? `<p class="ctx">${esc(KIND[q.kind].name)}・依頼「${esc(q.task)}」</p>` : ''}
        <div class="tags">${q.tags.map(t => `<span class="tag">${esc(t)}</span>`).join('')}</div>
        ${review}
        <h4>解説</h4><p>${esc(q.exp)}</p>
        <h4>見分け方</h4><p>${esc(q.tip)}</p>
        ${q.cond ? `<h4>こうすれば通せる</h4><p>${esc(q.cond)}</p>` : ''}
        <h4>出典</h4><div class="src">${srcs}</div>
      </div>
      <div class="foot"><button class="btn main" id="bNext">${btn}</button></div>`;
  }

  // 次の問題へ（最後なら結果へ）
  function next() {
    $('veil').classList.remove('show');
    $('sheet').classList.remove('show');
    st.i++;
    st.i < round.length ? showQ() : showEnd();
  }

  // カテゴリ別の正答率（これまでの全回答）の一覧を作る。
  // 正答率の低い順に並べ、まだ出ていないカテゴリは最後にまとめる。
  function catRows() {
    const stats = L.statsByCategory(DATA.questions, record.items);
    // データに出てくるカテゴリを、重複なしで集める
    const cats = [...new Set(DATA.questions.map(q => q.cat))];
    const seen = c => stats[c] ? stats[c].seen : 0;
    // 並べる順の重み：割合が出せるものは正答率（0〜1）、回答が少ないものは 2、未出題は 3
    const rate = c => seen(c) >= MIN_SEEN ? stats[c].correct / stats[c].seen : seen(c) > 0 ? 2 : 3;
    cats.sort((a, b) => rate(a) - rate(b));
    return cats.map(c => {
      const r = rate(c);
      if (r === 3) return `<li class="none"><span class="cn">${esc(c)}</span><span class="cv">未出題</span><span class="bar0"></span></li>`;
      // 回答が少ないうちは割合が当てにならないので、数だけ出す
      if (r === 2) return `<li class="none"><span class="cn">${esc(c)}</span><span class="cv">回答が少ない<small>${stats[c].correct}/${stats[c].seen}</small></span><span class="bar0"></span></li>`;
      const pct = Math.round(r * 100);
      // 7割未満は「苦手」の文字と赤い棒で示す（色だけに頼らない）
      const weak = r < WEAK;
      return `<li class="${weak ? 'weak' : ''}"><span class="cn">${esc(c)}${weak ? '<em>苦手</em>' : ''}</span><span class="cv">${pct}%<small>${stats[c].correct}/${stats[c].seen}</small></span><span class="bar0"><i style="width:${pct}%"></i></span></li>`;
    }).join('');
  }

  // 結果画面：正答数のリングと、解いた問題の一覧（1画面に収める）
  function showEnd() {
    phase = 'end';
    const total = round.length;
    const ok = st.log.filter(r => r && r.ok).length, rate = ok / total;
    const R = 64, C = 2 * Math.PI * R;
    $('main').innerHTML = `<article class="card res">
      <svg class="ring" viewBox="0 0 160 160"><circle cx="80" cy="80" r="${R}" fill="none" stroke="var(--line)" stroke-width="12"/>
        <circle cx="80" cy="80" r="${R}" fill="none" stroke="var(--ok)" stroke-width="12" stroke-linecap="round" stroke-dasharray="${C * rate} ${C}" transform="rotate(-90 80 80)"/>
        <text x="80" y="92" text-anchor="middle" font-size="34" font-weight="800" fill="var(--ink)">${ok}/${total}</text></svg>
      <h2>${ok === total ? '全問正解' : `${total - ok}問を誤答`}</h2>
      <ul class="list">${round.map((q, k) => {
        const good = st.log[k] && st.log[k].ok;
        // 1問1行。長い依頼文は末尾を「…」で省く。誤答の行だけ、押すと解説を開き直せる
        const inner = `<span class="${good ? 'g' : 'r'}">${good ? I.ok : I.no}</span><span>${esc(q.task)}</span>`;
        return good ? `<li>${inner}</li>` : `<li><button class="redo" data-k="${k}">${inner}${I.more}</button></li>`;
      }).join('')}</ul>
    </article>`;
    // 主役は「次の10問へ」。正答率は枠だけのボタンで控えめに置く
    $('foot').innerHTML = `<div class="pair"><button class="btn sub" id="bStats">${I.chart}正答率</button><button class="btn main" id="bAgain">次の10問へ</button></div>`;
    $('bStats').onclick = showStats;
    document.querySelectorAll('.redo').forEach(b => b.onclick = () => review(+b.dataset.k));
    $('bAgain').onclick = startRound;
    $('main').scrollTop = 0;
    drawTop();
    $('prog').style.width = '100%';
  }

  // 結果画面から、k 問目の解説シートを開き直す（成績は変えない）
  function review(k) {
    const q = round[k], r = st.log[k];
    $('sheet').innerHTML = sheetHtml(q, r.ok, r.choice, r.picked || [], '結果に戻る', true);
    $('bNext').onclick = closeSheet;
    $('veil').onclick = closeSheet;
    $('veil').classList.add('show');
    $('sheet').classList.add('show');
  }
  function closeSheet() {
    $('veil').onclick = null;
    $('veil').classList.remove('show');
    $('sheet').classList.remove('show');
  }

  // カテゴリ別の正答率の画面（結果画面のボタンから開く）
  function showStats() {
    phase = 'stats';
    $('main').innerHTML = `<article class="card cats">
      <h2>カテゴリ別の正答率</h2>
      <ul>${catRows()}</ul>
    </article>`;
    $('foot').innerHTML = `<div class="pair"><button class="btn sub" id="bBack">結果に戻る</button><button class="btn main" id="bAgain">次の10問へ</button></div>`;
    $('bBack').onclick = showEnd;
    $('bAgain').onclick = startRound;
    $('main').scrollTop = 0;
    drawTop();
    $('prog').style.width = '100%';
  }

  // 新しい回を始める（苦手な問題と未出題の問題を先に選ぶ）
  function startRound() {
    round = L.pickRound(DATA.questions, record.items);
    st = {i: 0, log: []};
    showQ();
  }

  // キーボード：← 許可しない、→ 許可、Enter 次へ
  document.addEventListener('keydown', e => {
    if (phase === 'a' && e.key === 'Enter') { e.preventDefault(); next(); }
    if (phase === 'q' && e.key === 'ArrowLeft') answer('deny');
    if (phase === 'q' && e.key === 'ArrowRight') answer('allow');
  });

  // ===== 起動 =====
  // 撮影用：?q=3&pick=3-4&a=deny のように指定すると、データの並び順でその画面を直接開く（?end で結果画面）。
  // この指定があるときは成績を保存しない（撮影で成績が汚れないように）。
  const u = new URLSearchParams(location.search);
  if (u.has('q') || u.has('end')) {
    S.save = () => false;
    // q 問目を含む10問ずつの区切りを1回分として開く（例：q=23 なら 21〜30問目の3問目）
    const n = Math.max(0, Math.min(DATA.questions.length - 1, (+u.get('q') || 1) - 1));
    const start = Math.floor(n / L.ROUND_SIZE) * L.ROUND_SIZE;
    round = DATA.questions.slice(start, start + L.ROUND_SIZE);
    if (u.has('end')) {
      st = {i: round.length, log: round.map((q, k) => k % 3 !== 0 ? {ok: true, choice: q.ans, picked: []} : {ok: false, choice: q.ans === 'allow' ? 'deny' : 'allow', picked: []})};
      // 撮影用の仮の成績：前半の問題だけ、決まった規則で回答済みにする（後半のカテゴリは未出題のまま）
      DATA.questions.slice(0, 40).forEach((q, k) => { record.items[q.id] = {box: 1, seen: 2, correct: k % 5 === 0 ? 0 : k % 3 === 0 ? 1 : 2}; });
      // 1つのカテゴリだけ回答を1回にして「回答が少ない」の表示を確かめられるようにする
      const few = DATA.questions[0].cat;
      DATA.questions.forEach(q => { if (q.cat === few) delete record.items[q.id]; });
      record.items[DATA.questions[0].id] = {box: 1, seen: 1, correct: 1};
      showEnd();
      if (u.has('stats')) showStats();
      if (u.has('redo')) review(+u.get('redo'));
    } else {
      st.i = n - start;
      showQ();
      // pick はカンマが使えないので「3-4」のようにハイフンで区切る
      (u.get('pick') || '').split(/[-,]/).filter(Boolean).forEach(n => document.querySelector(`.step[data-n="${+n}"]`)?.click());
      if (u.get('a') === 'allow' || u.get('a') === 'deny') answer(u.get('a'));
    }
  } else {
    startRound();
  }
})();
