/** The playable question card on the home page. Nothing is stored or sent anywhere. */
(() => {
  const card = document.getElementById('quiz');
  if (!card) return;
  const zh = document.documentElement.lang !== 'en';
  const SECONDS = 15;
  // [question, options, index of the answer, one line shown after answering]
  const BANK = zh
    ? [
        ['台灣最高的山是哪一座？', ['雪山', '玉山', '合歡山', '阿里山'], 1, '玉山主峰標高 3,952 公尺。'],
        ['珍珠奶茶的珍珠，主要是用什麼粉做的？', ['糯米粉', '綠豆粉', '木薯粉', '麵粉'], 2, '木薯粉煮過才會 QQ 的。'],
        ['章魚有幾顆心臟？', ['1 顆', '2 顆', '3 顆', '8 顆'], 2, '兩顆負責鰓，一顆負責全身。'],
        ['一副撲克牌，不算鬼牌有幾張？', ['48 張', '50 張', '52 張', '54 張'], 2, '4 種花色，每種 13 張。'],
        ['陽光從太陽到地球，大約要多久？', ['8 秒', '8 分鐘', '8 小時', '8 天'], 1, '你現在看到的，是 8 分多鐘前的太陽。'],
      ]
    : [
        ['What is the highest mountain in Taiwan?', ['Snow Mountain', 'Yushan', 'Hehuanshan', 'Alishan'], 1, 'The main peak of Yushan stands 3,952 m high.'],
        ['What are bubble tea pearls mainly made from?', ['Glutinous rice', 'Mung bean', 'Tapioca starch', 'Wheat flour'], 2, 'Tapioca starch is what makes them chewy.'],
        ['How many hearts does an octopus have?', ['1', '2', '3', '8'], 2, 'Two serve the gills, one serves the rest.'],
        ['How many cards are in a deck, without jokers?', ['48', '50', '52', '54'], 2, 'Four suits of thirteen.'],
        ['About how long does sunlight take to reach Earth?', ['8 seconds', '8 minutes', '8 hours', '8 days'], 1, 'You see the Sun as it was over 8 minutes ago.'],
      ];
  const W = zh
    ? { n: (i) => `第 ${i} / ${BANK.length} 題`, right: '答對了！', combo: (c) => `連對 ${c} 題！`, wrong: '差一點！', late: '時間到！', next: '下一題', last: '看成績', again: '再考一次', score: (s) => `答對 ${s} 題`,
        end: ['沒關係，柯基也常常答錯。', '暖身完成，再來一次？', '不錯喔，可以上台了。', '全對！換你考別人了。'] }
    : { n: (i) => `Question ${i} / ${BANK.length}`, right: 'Correct!', combo: (c) => `${c} in a row!`, wrong: 'So close!', late: 'Time is up!', next: 'Next question', last: 'See my score', again: 'Play again', score: (s) => `${s} of ${BANK.length} correct`,
        end: ['No worries, the corgi misses plenty too.', 'Warmed up. One more round?', 'Nice, you are ready for the stage.', 'Perfect! Your turn to quiz someone.'] };

  const $ = (s) => card.querySelector(s);
  const el = { num: $('.q-num'), q: $('.q-text'), opts: $('.q-opts'), bar: $('.q-bar i'), clock: $('.q-bar'), note: $('.q-note'), next: $('.q-next') };
  let i = 0, score = 0, combo = 0, timer = 0, open = true;

  const options = () => [...el.opts.querySelectorAll('button')];
  function show() {
    const [q, opts] = BANK[i];
    open = true;
    card.dataset.state = 'ask';
    el.num.textContent = W.n(i + 1);
    el.q.textContent = q;
    options().forEach((b, k) => { b.disabled = false; b.className = ''; b.querySelector('span').textContent = opts[k]; });
    el.opts.hidden = false;
    el.note.textContent = '';
    el.next.hidden = true;
    clearTimeout(timer);
    el.clock.classList.remove('run');
    if (i > 0) { // the first question waits for you; the clock starts with the second
      void el.bar.offsetWidth;
      el.clock.classList.add('run');
      timer = setTimeout(() => settle(-1), SECONDS * 1000);
    }
  }
  function settle(pick) {
    if (!open) return;
    open = false;
    clearTimeout(timer);
    el.clock.classList.add('stop');
    const [, , answer, why] = BANK[i];
    const ok = pick === answer;
    combo = ok ? combo + 1 : 0;
    score += ok;
    card.dataset.state = ok ? 'right' : 'wrong';
    options().forEach((b, k) => { b.disabled = true; b.className = k === answer ? 'yes' : k === pick ? 'no' : 'dim'; });
    el.note.textContent = `${ok ? (combo > 1 ? W.combo(combo) : W.right) : pick < 0 ? W.late : W.wrong} ${why}`;
    el.next.firstChild.textContent = i + 1 < BANK.length ? W.next : W.last;
    el.next.hidden = false;
    el.next.focus({ preventScroll: true });
  }
  function finish() {
    card.dataset.state = 'done';
    el.num.textContent = W.score(score);
    el.q.textContent = W.end[score === BANK.length ? 3 : score >= 3 ? 2 : score >= 1 ? 1 : 0];
    el.opts.hidden = true;
    el.note.textContent = '';
    el.next.firstChild.textContent = W.again;
    i = -1;
  }
  options().forEach((b, k) => b.addEventListener('click', () => settle(k)));
  el.next.addEventListener('click', () => {
    el.clock.classList.remove('run', 'stop');
    if (card.dataset.state === 'done') { score = 0; combo = 0; i = 0; return show(); }
    if (++i < BANK.length) { show(); options()[0].focus({ preventScroll: true }); } else finish();
  });
  show();
})();
