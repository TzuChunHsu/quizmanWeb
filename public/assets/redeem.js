/**
 * The redemption page. It signs the visitor in to the game's own account (Supabase Auth: Google or Apple with PKCE,
 * or a code by email), and hands the code to the
 * game server, which decides everything. The code is never stored here, and the sign-in is forgotten with the tab.
 */
(() => {
  const root = document.getElementById('redeem');
  if (!root) return;
  const { api, auth, authKey, siteKey } = root.dataset;
  const zh = document.documentElement.lang !== 'en';
  const T = zh
    ? { coins: '柯基幣', credits: '靈感', gems: '汪鑽', items: (n) => `${n} 個造型`, net: '連不上伺服器，請檢查網路後再試一次。', expired: '登入已過期，請再登入一次。',
        noPlayer: '這個帳號還沒有綁定遊戲。請先照下面的步驟在遊戲裡綁定，再用同一個帳號登入。', guest: '這個帳號還是訪客，請先在遊戲裡綁定。', cancelled: '沒有完成登入。',
        shape: '兌換碼是 8 到 32 個英文和數字。', human: '真人驗證沒有通過，請再試一次。', humanWait: '請先完成上面的真人驗證。', blocked: '真人驗證載入不了。請關掉廣告阻擋程式，或換一個瀏覽器。',
        closed: '目前沒有開放兌換。', badEmail: '這個 Email 好像打錯了，再檢查一次。', noEmail: '這個 Email 還沒有綁定遊戲。', badOtp: '驗證碼不對，或已經過期了。', mailBusy: '現在寄不出驗證碼，請過一會兒再試。', mailOff: '現在沒辦法用 Email 登入，請用其他方式。', send: '寄驗證碼', resend: '重新寄送', wait: (s) => `${s} 秒後可以再寄`, lock: (m) => `試太多次了，請過 ${m} 分鐘再試。`, banned: '這個帳號目前被停權，不能兌換。', deleted: '這個帳號已經刪除，不能兌換。', other: '沒有兌換成功，請稍後再試。',
        why: { INVALID: '這組兌換碼不正確，請再檢查一次。', NOT_STARTED: '這個活動還沒開始。', ENDED: '這個活動已經結束。', PAUSED: '這個活動暫停中，請稍後再試。', EXHAUSTED: '這組兌換碼已經兌換完了。', ALREADY_REDEEMED: '你已經兌換過這組了。', NOT_ELIGIBLE: '這組兌換碼不適用於你的帳號。' } }
    : { coins: 'corgi coins', credits: 'sparks', gems: 'gems', items: (n) => `${n} cosmetic${n > 1 ? 's' : ''}`, net: 'Cannot reach the server. Check your connection and try again.', expired: 'Your sign-in has expired. Sign in again.',
        noPlayer: 'This account is not linked to a player yet. Link it in the game first (steps below), then sign in with the same account.', guest: 'This account is still a guest. Link it in the game first.', cancelled: 'Sign-in was not completed.',
        shape: 'A code is 8 to 32 letters and digits.', human: 'The human check did not pass. Try again.', humanWait: 'Finish the human check above first.', blocked: 'The human check cannot load. Turn off your ad blocker or use another browser.',
        closed: 'Codes cannot be redeemed right now.', badEmail: 'This email address looks wrong. Check it again.', noEmail: 'No player has linked this email address.', badOtp: 'The code is wrong or has expired.', mailBusy: 'The code cannot be sent right now. Try again in a while.', mailOff: 'Email sign-in is not available right now. Use another way.', send: 'Send a code', resend: 'Send again', wait: (s) => `Send again in ${s} s`, lock: (m) => `Too many tries. Try again in ${m} min.`, banned: 'This account is suspended and cannot redeem codes.', deleted: 'This account has been deleted and cannot redeem codes.', other: 'The code was not redeemed. Try again later.',
        why: { INVALID: 'This code is not correct. Check it and try again.', NOT_STARTED: 'This event has not started yet.', ENDED: 'This event has ended.', PAUSED: 'This event is paused. Try again later.', EXHAUSTED: 'This code has been used up.', ALREADY_REDEEMED: 'You have already redeemed this code.', NOT_ELIGIBLE: 'This code is not for your account.' } };

  const $ = (s) => root.querySelector(s);
  const form = $('[data-view=form]'), input = $('#code'), submit = form.querySelector('[type=submit]'), say = $('#redeem-say');
  const TOKEN = 'quizman.redeem.token', VERIFIER = 'quizman.redeem.verifier';
  // storage can be blocked; signing in then works until the page is left
  const keep = { get: (k) => { try { return sessionStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { v ? sessionStorage.setItem(k, v) : sessionStorage.removeItem(k); } catch { /* not kept */ } } };
  let token = keep.get(TOKEN), proof = null, widget = null, key = null;

  const view = (name, message = '') => {
    root.querySelectorAll('[data-view]').forEach((v) => { v.hidden = v.dataset.view !== name; });
    say.textContent = message;
  };
  const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

  async function signIn(provider) {
    const verifier = b64(crypto.getRandomValues(new Uint8Array(48)));
    const challenge = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
    keep.set(VERIFIER, verifier);
    const q = new URLSearchParams({ provider, redirect_to: location.origin + location.pathname, code_challenge: challenge, code_challenge_method: 's256' });
    if (provider === 'google') q.set('prompt', 'select_account');
    location.assign(`${auth}/auth/v1/authorize?${q}`);
  }

  /** One request to the sign-in service: its answer, or an Error with its code. */
  async function authCall(path, body) {
    let res, out;
    try {
      res = await fetch(`${auth}/auth/v1/${path}`, { method: 'POST', headers: { apikey: authKey, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      out = await res.json().catch(() => ({}));
    } catch {
      throw Object.assign(new Error('network'), { code: 'NETWORK' });
    }
    if (!res.ok) throw Object.assign(new Error('auth'), { code: out.error_code ?? out.code, wait: Number(/after (\d+) second/.exec(out.msg ?? '')?.[1] ?? 0) });
    return out;
  }
  const mailText = (code) => ({ NETWORK: T.net, validation_failed: T.badEmail, email_address_invalid: T.badEmail, otp_disabled: T.noEmail, otp_expired: T.badOtp, over_email_send_rate_limit: T.mailBusy, over_request_rate_limit: T.mailBusy, user_banned: T.banned }[code] ?? T.mailOff);
  const email = $('#email'), otp = $('#otp');
  let address = '', until = 0, ticking = 0, sending = false;
  /** The sign-in service sends one mail a minute to an address; both send buttons show the wait. */
  const tick = () => {
    const left = Math.max(0, Math.ceil((until - Date.now()) / 1000));
    root.querySelectorAll('[data-send]').forEach((b) => { b.disabled = sending || left > 0; b.textContent = left ? T.wait(left) : b.type === 'submit' ? T.send : T.resend; });
    if (!left) { clearInterval(ticking); ticking = 0; }
  };
  const waitFor = (s) => { until = Date.now() + s * 1000; ticking ||= setInterval(tick, 500); tick(); };
  async function sendMail() {
    if (sending || Date.now() < until) return;
    sending = true;
    say.textContent = '';
    tick();
    try {
      // never makes an account: an unknown address is refused
      await authCall('otp', { email: address, create_user: false });
      sending = false;
      waitFor(60);
      $('[data-sent]').textContent = address;
      otp.value = '';
      view('otp');
      otp.focus();
    } catch (e) {
      sending = false;
      if (e.wait) waitFor(Math.min(e.wait, 60));
      else { tick(); say.textContent = mailText(e.code); }
    }
  }
  $('[data-view=email]').addEventListener('submit', (ev) => {
    ev.preventDefault();
    // full-width characters from a Chinese keyboard become plain ones, as in the app
    address = email.value.normalize('NFKC').replace(/\s+/g, '').toLowerCase();
    if (!/^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/.test(address)) { say.textContent = T.badEmail; email.focus(); return; }
    void sendMail();
  });
  $('[data-view=otp] [data-send]').addEventListener('click', () => void sendMail());
  $('[data-view=otp]').addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const b = ev.target.querySelector('[type=submit]'), digits = otp.value.normalize('NFKC').replace(/\D/g, '');
    if (b.disabled) return;
    if (digits.length !== 6 && digits.length !== 8) { say.textContent = T.badOtp; otp.focus(); return; }
    b.disabled = true;
    say.textContent = '';
    try {
      token = (await authCall('verify', { type: 'email', email: address, token: digits })).access_token;
      keep.set(TOKEN, token);
      await open();
    } catch (e) {
      otp.value = '';
      say.textContent = mailText(e.code);
      otp.focus();
    } finally {
      b.disabled = false;
    }
  });
  root.querySelectorAll('[data-to-email]').forEach((b) => b.addEventListener('click', () => { view('email'); email.focus(); }));
  $('[data-to-login]').addEventListener('click', () => view('login'));
  [email, otp].forEach((i) => i.addEventListener('input', () => { say.textContent = ''; }));

  function forget() {
    // ends this one sign-in at the server too; the game on the phone stays signed in
    if (token) fetch(`${auth}/auth/v1/logout?scope=local`, { method: 'POST', headers: { apikey: authKey, Authorization: `Bearer ${token}` }, keepalive: true }).catch(() => {});
    token = null;
    keep.set(TOKEN, null);
  }

  /** The answer's data, or an Error with the server's code and details. */
  async function call(path, init = {}) {
    let res, body;
    try {
      res = await fetch(api + path, { ...init, headers: { Authorization: `Bearer ${token}`, ...init.headers } });
      body = await res.json();
    } catch {
      throw Object.assign(new Error('network'), { code: 'NETWORK' });
    }
    if (body.error) throw Object.assign(new Error(body.error.code), { code: body.error.code, details: body.error.details ?? {} });
    return body.data;
  }
  function explain(e) {
    const d = e.details ?? {};
    if (T.why[d.reason]) return T.why[d.reason];
    if (d.check === 'HUMAN_CHECK') return T.human;
    return { NETWORK: T.net, VALIDATION_FAILED: T.shape, RATE_LIMITED: T.lock(Math.max(1, Math.ceil((d.retryAfterMs ?? 60000) / 60000))), BANNED: T.banned, MODE_DISABLED: T.closed, FEATURE_UNAVAILABLE: T.closed, MAINTENANCE: T.closed }[e.code] ?? T.other;
  }
  /** A sign-in that cannot be used goes back to the first step; true when it did. */
  function signedOut(e) {
    const text = e.details?.check === 'NO_PLAYER' ? T.noPlayer : e.details?.reason === 'ACCOUNT_DELETED' ? T.deleted : { GUEST_NOT_ALLOWED: T.guest, UNAUTHORIZED: T.expired }[e.code];
    if (!text) return false;
    forget();
    view('login', text);
    return true;
  }

  const ready = () => { submit.disabled = !proof; };
  function humanCheck() {
    proof = null;
    ready();
    if (widget !== null) return window.turnstile.reset(widget);
    const draw = () => {
      widget = window.turnstile.render($('.human'), {
        sitekey: siteKey, action: 'redeem', theme: 'light', size: 'flexible', language: zh ? 'zh-tw' : 'en',
        callback: (t) => { proof = t; ready(); },
        'expired-callback': () => { proof = null; ready(); },
        'error-callback': () => { proof = null; ready(); say.textContent = T.blocked; return true; },
      });
    };
    if (window.turnstile) return draw();
    const s = document.createElement('script');
    s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
    s.onload = draw;
    s.onerror = () => { s.remove(); say.textContent = T.blocked; };
    document.head.append(s);
  }

  async function open() {
    if (!token) return view('login');
    view('busy');
    try {
      const me = await call('/v1/web/player');
      $('[data-name]').textContent = me.nickname;
      view('form');
      humanCheck();
    } catch (e) {
      if (!signedOut(e)) view('login', explain(e));
    }
  }

  function prize(r) {
    const rows = [['coin', r.coins, T.coins], ['spark', r.credits, T.credits], ['gem', r.gems, T.gems]].filter(([, n]) => n > 0);
    $('.prize').replaceChildren(...rows.map(([art, n, name]) => {
      const li = document.createElement('li'), img = new Image(56, 56), b = document.createElement('b');
      img.src = `/assets/art/${art}.webp`;
      img.alt = '';
      b.textContent = n.toLocaleString('en-US');
      li.append(img, b, ` ${name}`);
      return li;
    }), ...(r.items > 0 ? [Object.assign(document.createElement('li'), { textContent: T.items(r.items) })] : []));
    $('[data-title]').textContent = r.title;
    view('done');
    $('[data-view=done] h2').focus();
  }

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (submit.disabled && proof) return;
    const code = input.value.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    if (!/^[A-Z0-9]{8,32}$/.test(code)) { say.textContent = T.shape; input.focus(); return; }
    if (!proof) { say.textContent = T.humanWait; return; }
    submit.disabled = true;
    say.textContent = '';
    // one key per code until the server answers, so a lost answer can never use the code twice
    if (key?.code !== code) key = { code, id: crypto.randomUUID() };
    try {
      const r = await call('/v1/web/redeem', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Idempotency-Key': key.id, 'X-Turnstile-Token': proof }, body: JSON.stringify({ code }) });
      key = null;
      input.value = '';
      prize(r);
    } catch (e) {
      if (e.code !== 'NETWORK') key = null;
      if (signedOut(e)) return;
      humanCheck(); // a proof works once
      say.textContent = explain(e);
      input.focus();
    }
  });
  input.addEventListener('input', () => { say.textContent = ''; });
  root.querySelectorAll('[data-provider]').forEach((b) => b.addEventListener('click', () => void signIn(b.dataset.provider)));
  $('[data-signout]').addEventListener('click', () => { forget(); view('login'); });
  $('[data-again]').addEventListener('click', () => { view('form'); humanCheck(); input.focus(); });

  (async () => {
    // back from Google or Apple: trade the one-time code for a sign-in and take it out of the address bar at once
    const q = new URLSearchParams(location.search);
    const back = q.get('code'), failed = q.has('error');
    if (back || failed) history.replaceState(null, '', location.pathname);
    const verifier = keep.get(VERIFIER);
    keep.set(VERIFIER, null);
    if (failed || (back && !verifier)) return view('login', T.cancelled);
    if (back) {
      try {
        token = (await authCall('token?grant_type=pkce', { auth_code: back, code_verifier: verifier })).access_token;
        keep.set(TOKEN, token);
      } catch (e) {
        return view('login', e.code === 'NETWORK' ? T.net : T.cancelled);
      }
    }
    await open();
  })();
})();
