/* ===== عباقرة الدراسات مع مستر جاد — بعثة الأطلس الأفريقي — محرك اللعبة ===== */
(function () {
  'use strict';
  const G = window.GAME;
  const CFG = Object.assign({
    grade: 'أولى إعدادي', gradeFull: 'الصف الأول الإعدادي',
    teacher: 'أ. محمد جمال جاد', brandLine: 'مهندس الدراسات · أ. محمد جمال جاد', phone: '01155661264',
    titleFull: 'عباقرة الدراسات مع مستر جاد', expedition: 'بعثة الأطلس الأفريقي',
    certLine: 'بعثة الأطلس الأفريقي — الصف الأول الإعدادي',
    siteUrl: 'mrgad-geostd.github.io/mr-gad-genius-prep1', storageKey: 'mrGadAtlasPrep1_v1'
  }, window.GAME_CONFIG || {});
  const STORE = CFG.storageKey;
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const TOTAL = G.stages.length;
  const MAX_STARS = TOTAL * 3;
  const ar = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { const x = a.slice(); for (let i = x.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const starsOf = n => '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n);

  /* ---------- الحالة ---------- */
  const blank = () => ({ name: '', avatar: 0, points: 0, stages: {}, exam: null, notifs: [], sound: true, started: false, resume: null, tab: 'af' });
  let S = blank();
  try { const raw = localStorage.getItem(STORE); if (raw) S = Object.assign(blank(), JSON.parse(raw)); } catch (e) {}
  function save() { try { localStorage.setItem(STORE, JSON.stringify(S)); mirror(); } catch (e) {} }

  /* ===== حفظ التقدم: ملف منفصل لكل اسم + استكمال من نفس المكان ===== */
  const PROF_KEY = STORE + '_profiles';
  const normName = n => String(n || '').trim().replace(/\s+/g, ' ');
  function readProfiles() { try { return JSON.parse(localStorage.getItem(PROF_KEY) || '{}') || {}; } catch (e) { return {}; } }
  function writeProfiles(p) { try { localStorage.setItem(PROF_KEY, JSON.stringify(p)); } catch (e) {} }
  function mirror() { const n = normName(S.name); if (!n) return; const p = readProfiles(); p[n] = S; writeProfiles(p); }
  function loadProfile(n) { const p = readProfiles(); return p[normName(n)] || null; }
  function saveResume() {
    if (!R) return;
    S.resume = { mode: R.mode, idx: R.idx, n: R.n, attempts: R.attempts, points: R.points,
      firstTry: R.firstTry, correct: R.correct, ids: (R.list || []).map(q => q.id),
      wrong: (R.wrong || []).map(q => q.id), at: Date.now() };
    save();
  }
  function restoreRun() {
    const r = S.resume; if (!r || !R) return false;
    const byId = {}; (R.list || []).forEach(q => { byId[q.id] = q; });
    const list = (r.ids || []).map(id => byId[id]).filter(Boolean);
    if (!list.length) return false;
    R.list = list; R.n = Math.min(r.n || 0, list.length - 1);
    R.attempts = r.attempts || 0; R.points = r.points || 0;
    R.firstTry = r.firstTry || 0; R.correct = r.correct || 0;
    R.wrong = (r.wrong || []).map(id => list.filter(q => q.id === id)[0]).filter(Boolean);
    return true;
  }
  function nextStageIdx() {
    for (let i = 0; i < TOTAL; i++) if (!(S.stages[i] && S.stages[i].done)) return i;
    return -1;
  }
  function lastSpotLabel() {
    if (S.resume && S.resume.mode === 'exam') return { t: 'الامتحان الشامل', sub: 'وقفت عند سؤال ' + ar((S.resume.n || 0) + 1) + ' من ' + ar((S.resume.ids || []).length), exam: true };
    if (S.resume && typeof S.resume.idx === 'number') {
      const st = G.stages[S.resume.idx] || {};
      return { t: 'المرحلة ' + ar(S.resume.idx + 1) + (st.t ? ': ' + st.t : ''), sub: 'وقفت عند سؤال ' + ar((S.resume.n || 0) + 1) + ' من ' + ar((S.resume.ids || []).length), idx: S.resume.idx };
    }
    const nx = nextStageIdx();
    if (nx < 0) return { t: 'الامتحان الشامل', sub: 'كل المراحل خلصت — فاضل الامتحان الشامل', exam: true };
    const st = G.stages[nx] || {};
    return { t: 'المرحلة ' + ar(nx + 1) + (st.t ? ': ' + st.t : ''), sub: 'المرحلة الجاية في انتظارك', idx: nx };
  }
  function renderResumeCard() {
    const has = S.name && (doneCount() > 0 || S.exam || S.resume);
    const old = document.getElementById('resume-card');
    if (!has) { if (old) old.remove(); return; }
    const spot = lastSpotLabel();
    if (!old) {
      const card = document.createElement('div');
      card.id = 'resume-card';
      card.innerHTML = '<div class="rc-hello">أهلاً يا <b id="rc-name"></b> 👋</div>' +
        '<div class="rc-spot" id="rc-spot"></div>' +
        '<div class="rc-actions">' +
        '<button class="btn btn-gold" id="rc-continue">كمّل من حيث وقفت</button>' +
        '<button class="btn btn-ghost" id="rc-fresh">ابدأ من جديد</button></div>';
      const box = document.getElementById('intro-actions') || document.querySelector('.intro-actions') ||
        (document.getElementById('btn-start') ? document.getElementById('btn-start').parentNode : null) ||
        document.getElementById('screen-intro');
      if (!box) return;
      box.insertBefore(card, box.firstChild);
      const stl = document.createElement('style');
      stl.textContent = '#resume-card{background:#fffdf6;border:2px solid #D4AC0D;border-radius:18px;padding:14px 16px;margin:0 0 14px;box-shadow:0 8px 24px rgba(27,79,114,.14);text-align:center}' +
        '#resume-card .rc-hello{font-weight:900;font-size:1.12rem;color:#1B4F72}' +
        '#resume-card .rc-spot{font-weight:700;color:#2b3d4a;margin-top:4px;font-size:.98rem}' +
        '#resume-card .rc-sub{color:#5f7280;font-weight:600;font-size:.86rem;margin-top:2px}' +
        '#resume-card .rc-actions{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;margin-top:12px}' +
        '#resume-card .btn{min-width:160px}';
      document.head.appendChild(stl);
      document.getElementById('rc-continue').addEventListener('click', function () {
        sfx.tap();
        if (S.resume) {
          if (S.resume.mode === 'exam') startExam(); else openStage(S.resume.idx);
          speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل من نفس المكان.');
        } else {
          paintHud(); renderMap(); show('screen-map');
          speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل.');
        }
      });
      document.getElementById('rc-fresh').addEventListener('click', function () {
        sfx.tap();
        if (!confirm('متأكد؟ ده هيمسح كل تقدمك في اللعبة دي — المراحل والنجوم والمفاتيح ونتيجة الامتحان. مش هينفع نرجّعها.')) return;
        const name = S.name, avatar = S.avatar, sound = S.sound;
        S = blank(); S.name = name; S.avatar = avatar; S.sound = sound; S.started = true; save();
        const c = document.getElementById('resume-card'); if (c) c.remove();
        const b0 = document.getElementById('btn-start'); if (b0) { b0.textContent = 'يلا نبدأ الرحلة'; b0.hidden = false; }
        openSignup();
      });
    }
    document.getElementById('rc-name').textContent = S.name;
    document.getElementById('rc-spot').innerHTML = spot.t + '<div class="rc-sub">' + spot.sub + '</div>';
    const bs = document.getElementById('btn-start'), br = document.getElementById('btn-resume');
    if (bs) bs.hidden = true;
    if (br) br.hidden = true;
  }

  const doneCount = () => Object.values(S.stages).filter(v => v.done).length;
  const totalStars = () => Object.values(S.stages).reduce((s, v) => s + (v.stars || 0), 0);
  const arabicDate = () => {
    const months = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
    const d = new Date(); return ar(d.getDate()) + ' ' + months[d.getMonth()] + ' ' + ar(d.getFullYear());
  };

  /* ---------- أيقونات ---------- */
  const S2 = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  const ICON = {
    compass: '<svg viewBox="0 0 24 24" ' + S2 + '><circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/></svg>',
    star: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>',
    gem: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M6 3h12l3 6-9 12L3 9z"/></svg>',
    stamp: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M6 20h12"/><path d="M8 16h8v-3a4 4 0 1 0-8 0z"/><path d="M12 4v3"/></svg>',
    sound: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 9a4 4 0 0 1 0 6"/></svg>',
    mute: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M4 10v4h3l4 4V6L7 10z"/><path d="M16 10l4 4M20 10l-4 4"/></svg>',
    bell: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M6 9a6 6 0 1 1 12 0c0 4 1.5 5 1.5 5H4.5S6 13 6 9z"/><path d="M10 18a2 2 0 0 0 4 0"/></svg>',
    map: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/></svg>',
    globe: '<svg viewBox="0 0 24 24" ' + S2 + '><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14 0 18M12 3c-3 3.5-3 14 0 18"/></svg>',
    mountain: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M3 19l6-11 4 6 3-4 5 9z"/><path d="M8.5 10l1.5 1 1.5-1"/></svg>',
    water: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M12 3s5 5.5 5 9a5 5 0 0 1-10 0c0-3.5 5-9 5-9z"/></svg>',
    leaf: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M20 4C10 4 5 8 5 15c0 3 2 5 5 5 7 0 10-6 10-16z"/><path d="M5 20c3-6 7-9 12-12"/></svg>',
    paw: '<svg viewBox="0 0 24 24" fill="currentColor"><circle cx="7" cy="9" r="2"/><circle cx="12" cy="7" r="2"/><circle cx="17" cy="9" r="2"/><path d="M12 12c3 0 5 2.5 5 5s-2 3-5 3-5-.5-5-3 2-5 5-5z"/></svg>',
    sun: '<svg viewBox="0 0 24 24" ' + S2 + '><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M19 5l-1.5 1.5M6.5 17.5L5 19"/></svg>',
    tree: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M12 3l5 7h-3l4 5H6l4-5H7z"/><path d="M12 15v6"/></svg>',
    mosque: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M4 20V11a8 8 0 0 1 16 0v9"/><path d="M4 20h16"/><path d="M10 20v-5a2 2 0 0 1 4 0v5"/></svg>',
    pyramid: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M12 3l9 17H3z"/><path d="M12 3l3 17"/></svg>',
    crown: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M3 8l4 4 5-7 5 7 4-4v10H3z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" ' + S2 + '><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>',
    check: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M4 12l5 5L20 6"/></svg>',
    trophy: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 5H5v2a3 3 0 0 0 3 3M16 5h3v2a3 3 0 0 1-3 3"/><path d="M12 13v4M9 21h6"/></svg>',
    medal: '<svg viewBox="0 0 24 24" ' + S2 + '><circle cx="12" cy="15" r="5"/><path d="M9 3l3 6 3-6"/></svg>',
    bulb: '<svg viewBox="0 0 24 24" ' + S2 + '><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 1 3 11v3H9v-3a6 6 0 0 1 3-11z"/></svg>'
  };
  const paintIcons = root => (root || document).querySelectorAll('[data-icon]').forEach(el => {
    const k = el.getAttribute('data-icon'); if (ICON[k]) el.innerHTML = ICON[k];
  });

  /* ---------- شخصية مستر جاد (نفس المرجع المعتمد في الألعاب الحالية) ---------- */
  function mrGad(size) {
    return '<svg viewBox="0 0 200 240" width="' + (size || 160) + '" role="img" aria-label="مستر جاد">' +
      '<defs>' +
      '<linearGradient id="scarf" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#C62828"/><stop offset=".45" stop-color="#ffffff"/><stop offset="1" stop-color="#1d1d1d"/></linearGradient>' +
      '<linearGradient id="skin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f8d5b6"/><stop offset="1" stop-color="#e3ab80"/></linearGradient>' +
      '<linearGradient id="coat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#255f86"/><stop offset="1" stop-color="#123a55"/></linearGradient>' +
      '</defs>' +
      '<ellipse cx="100" cy="234" rx="58" ry="8" fill="rgba(0,0,0,.2)"/>' +
      '<path d="M40 236c0-42 26-66 60-66s60 24 60 66z" fill="url(#coat)"/>' +
      '<path d="M84 174 100 206 116 174 100 170z" fill="#ffffff"/>' +
      '<path d="M78 176c8 16 36 16 44 0l-6-8H84z" fill="url(#scarf)"/>' +
      '<circle cx="100" cy="182" r="7" fill="#D4AC0D" stroke="#8a6b00" stroke-width="2"/>' +
      '<path d="M88 152h24v22H88z" fill="#e3ab80"/>' +
      '<ellipse cx="100" cy="112" rx="47" ry="51" fill="url(#skin)"/>' +
      '<ellipse cx="53" cy="118" rx="8" ry="10" fill="#efbb92"/><ellipse cx="147" cy="118" rx="8" ry="10" fill="#efbb92"/>' +
      '<path d="M53 104c0-32 20-52 47-52s47 20 47 52c-3-9-9-16-17-20-13-7-31-9-47-7-13 1-24 7-28 19-1 3-2 5-2 8z" fill="#2b2b2b"/>' +
      '<path d="M96 58c10-2 22 0 30 6-9-2-20-3-30-2z" fill="#3d3d3d"/>' +
      '<path d="M68 96c6-4 14-4 20 0" stroke="#3a2a22" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<path d="M112 96c6-4 14-4 20 0" stroke="#3a2a22" stroke-width="5" fill="none" stroke-linecap="round"/>' +
      '<circle cx="79" cy="115" r="16" fill="#ffffff" fill-opacity=".55" stroke="#2b2b2b" stroke-width="4"/>' +
      '<circle cx="121" cy="115" r="16" fill="#ffffff" fill-opacity=".55" stroke="#2b2b2b" stroke-width="4"/>' +
      '<path d="M95 114h10" stroke="#2b2b2b" stroke-width="4"/>' +
      '<path d="M63 113l-10 2M137 113l10 2" stroke="#2b2b2b" stroke-width="4" stroke-linecap="round"/>' +
      '<circle cx="79" cy="116" r="5.5" fill="#20303a"/><circle cx="121" cy="116" r="5.5" fill="#20303a"/>' +
      '<circle cx="81" cy="113" r="1.8" fill="#fff"/><circle cx="123" cy="113" r="1.8" fill="#fff"/>' +
      '<path d="M100 124c3 5 3 8-2 9" stroke="#cf8f66" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M86 142c9 9 19 9 28 0" stroke="#8a4a3a" stroke-width="4.5" fill="none" stroke-linecap="round"/>' +
      '<path d="M93 145c4 3 10 3 14 0" fill="#fff"/>' +
      '<circle cx="68" cy="132" r="7" fill="#e88f7f" opacity=".45"/><circle cx="132" cy="132" r="7" fill="#e88f7f" opacity=".45"/>' +
      '<g transform="translate(152 198)"><circle r="21" fill="#F2C94C" stroke="#8a6b00" stroke-width="3"/><circle r="15" fill="#fffdf6"/>' +
      '<path d="M0-11 5 0 0 11-5 0z" fill="#C62828"/><path d="M0-11 5 0H-5z" fill="#1B4F72"/></g></svg>';
  }
  const COMPANIONS = [
    { id: 0, name: 'نور', tag: 'خبيرة الخرائط',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="34" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M34 132c0-26 12-42 26-42s26 16 26 42z" fill="#0F6B5C"/>' +
        '<circle cx="60" cy="66" r="28" fill="#f7cba8"/><path d="M32 60c0-18 13-30 28-30s28 12 28 30c0-6-6-12-14-14-10-2-20-5-28-1-6 3-9 8-10 15z" fill="#3a2a22"/>' +
        '<circle cx="50" cy="66" r="3.6" fill="#2a2a2a"/><circle cx="70" cy="66" r="3.6" fill="#2a2a2a"/>' +
        '<path d="M53 78c4 4 10 4 14 0" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<rect x="70" y="96" width="30" height="22" rx="4" fill="#FFF9EF" stroke="#E9B44C" stroke-width="2" transform="rotate(-12 85 107)"/>' +
        '<path d="M74 104h20M74 110h14" stroke="#0F6B5C" stroke-width="2"/></svg>' },
    { id: 1, name: 'سيف', tag: 'مهندس الآثار',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="34" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M34 132c0-26 12-42 26-42s26 16 26 42z" fill="#C6552F"/>' +
        '<circle cx="60" cy="66" r="28" fill="#f0bd94"/><path d="M34 58c4-16 14-24 26-24s22 8 26 24c-6-4-16-6-26-6s-20 2-26 6z" fill="#152420"/>' +
        '<path d="M34 58h52v6H34z" fill="#0F6B5C"/><circle cx="60" cy="42" r="4" fill="#E9B44C"/>' +
        '<circle cx="50" cy="68" r="3.6" fill="#2a2a2a"/><circle cx="70" cy="68" r="3.6" fill="#2a2a2a"/>' +
        '<path d="M53 80c4 4 10 4 14 0" stroke="#8a4a3a" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<rect x="14" y="104" width="22" height="26" rx="3" fill="#E9B44C"/><path d="M18 110h14M18 116h14" stroke="#8a6b00" stroke-width="2"/></svg>' },
    { id: 2, name: 'فهد', tag: 'رفيق البعثة',
      svg: '<svg viewBox="0 0 120 140"><ellipse cx="60" cy="134" rx="30" ry="6" fill="rgba(0,0,0,.15)"/>' +
        '<path d="M60 44c16 0 30 12 30 30 0 20-14 40-30 40S30 94 30 74c0-18 14-30 30-30z" fill="#C79A5B"/>' +
        '<path d="M32 74c-14 2-22 10-24 20 10 2 20-4 26-12z" fill="#A87F45"/><path d="M88 74c14 2 22 10 24 20-10 2-20-4-26-12z" fill="#A87F45"/>' +
        '<circle cx="50" cy="66" r="5" fill="#fff"/><circle cx="70" cy="66" r="5" fill="#fff"/>' +
        '<circle cx="50" cy="67" r="2.6" fill="#1d1d1d"/><circle cx="70" cy="67" r="2.6" fill="#1d1d1d"/>' +
        '<path d="M60 74l-7 10h14z" fill="#E9B44C"/>' +
        '<path d="M52 92c5 4 11 4 16 0" stroke="#4a3524" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M60 30l4-10 4 10z" fill="#C79A5B"/></svg>' }
  ];

  /* ---------- أصوات ---------- */
  let actx = null;
  function tone(freq, dur, type, when, gain) {
    if (!S.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      const t0 = actx.currentTime + (when || 0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(gain || 0.1, t0 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.05);
    } catch (e) {}
  }
  const sfx = {
    tap: () => tone(540, 0.06, 'triangle', 0, 0.05),
    ok: () => { tone(660, 0.12, 'sine', 0, 0.09); tone(880, 0.16, 'sine', 0.09, 0.09); },
    soft: () => { tone(300, 0.12, 'sine', 0, 0.05); tone(220, 0.16, 'sine', 0.1, 0.04); },
    star: () => { [720, 900, 1080].forEach((f, i) => tone(f, 0.15, 'sine', i * 0.09, 0.08)); },
    win: () => { [620, 780, 940, 1180].forEach((f, i) => tone(f, 0.2, 'triangle', i * 0.12, 0.09)); }
  };

  /* ---------- الكلام ---------- */
  let voice = null;
  function pickVoice() {
    try {
      const vs = window.speechSynthesis ? speechSynthesis.getVoices() : [];
      if (!vs || !vs.length) return null;
      voice = vs.filter(v => /ar[-_]?(EG|eg|EGY)/i.test(v.lang || ''))[0]
        || vs.filter(v => /^ar/i.test(v.lang || ''))[0] || null;
      return voice;
    } catch (e) { return null; }
  }
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function speak(text) {
    if (!S.sound || !text || !window.speechSynthesis) return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text).replace(/[«»]/g, ''));
      u.lang = (voice && voice.lang) || 'ar-EG';
      if (voice) u.voice = voice;
      u.rate = 0.94; u.pitch = 1;
      speechSynthesis.speak(u);
    } catch (e) {}
  }
  function hush() { try { speechSynthesis.cancel(); } catch (e) {} }

  /* ---------- إشعارات وتوست ---------- */
  function toast(t) {
    const el = $('#toast'); if (!el) return;
    el.textContent = t; el.classList.add('show');
    clearTimeout(el._t); el._t = setTimeout(() => el.classList.remove('show'), 2400);
  }
  function pushNotif(text) {
    S.notifs = S.notifs || [];
    S.notifs.unshift({ t: text, d: Date.now() });
    S.notifs = S.notifs.slice(0, 40); save(); paintBell();
  }
  function paintBell() {
    const n = (S.notifs || []).length;
    const b = $('#bell-badge'); if (!b) return;
    b.textContent = ar(n); b.classList.toggle('hidden', !n);
  }
  function renderNotifs() {
    const l = $('#notif-list'); if (!l) return;
    if (!(S.notifs || []).length) { l.innerHTML = '<div class="notif-empty">مفيش إشعارات لسه.</div>'; return; }
    l.innerHTML = S.notifs.map(n => '<div class="notif-item"><i data-icon="star"></i><span>' + esc(n.t) + '</span></div>').join('');
    paintIcons(l);
  }

  /* ---------- الشاشات ---------- */
  function show(id) {
    if (id !== 'screen-stage') hush();
    $$('.screen').forEach(s => s.classList.remove('active'));
    const el = document.getElementById(id); if (el) el.classList.add('active');
    const tb = $('#topbar');
    if (tb) tb.classList.toggle('hidden', id === 'screen-intro' || id === 'screen-signup' || id === 'screen-stage');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }
  function paintHud() {
    $('#hud-stars').textContent = ar(totalStars());
    $('#hud-points').textContent = ar(S.points);
    $('#hud-keys').textContent = ar(doneCount());
    $('#player-name').textContent = S.name || '—';
    const sb = $('#btn-sound'); if (sb) { sb.innerHTML = S.sound ? ICON.sound : ICON.mute; }
    paintBell();
  }

  /* ---------- الخريطة ---------- */
  const MD = window.MAPDATA;
  const MAPS = { af: MD.africa, eg: MD.egypt };
  const merc = lat => Math.log(Math.tan(Math.PI / 4 + (Math.max(Math.min(lat, 84), -84) * Math.PI / 180) / 2)) * 180 / Math.PI;
  function proj(mk) {
    const m = MAPS[mk], p = m.proj;
    const y0 = merc(p.lat0), y1 = merc(p.lat1);
    const sx = m.w / (p.lon1 - p.lon0);
    const h = Math.abs(y1 - y0) * sx;
    const top = Math.min(y0, y1);
    return {
      w: m.w, h: h,
      pt: (lon, lat) => [ (lon - p.lon0) * sx, h - (merc(lat) - top) * sx ]
    };
  }
  const PROJ = { af: proj('af'), eg: proj('eg') };

  function seaLabels(mk, P) {
    const L = mk === 'af'
      ? [['المحيط الأطلنطي', -6.5, 9.0, 25, 0], ['البحر المتوسط', 18.0, 35.6, 27, 0], ['المحيط الهندي', 44.0, -21.0, 28, 0], ['البحر الأحمر', 37.6, 20.0, 24, -66], ['خليج غينيا', 3.0, 3.0, 20, 0]]
      : [['البحر المتوسط', 31.0, 33.4, 27, 0], ['البحر الأحمر', 35.8, 25.0, 24, -70], ['ليبيا', 17.5, 27.5, 30, 0], ['السودان', 30.6, 22.4, 30, 0]];
    return L.map(function (s) {
      const p = P.pt(s[1], s[2]);
      return '<text x="' + p[0].toFixed(1) + '" y="' + p[1].toFixed(1) + '" text-anchor="middle" font-size="' + s[3] +
        '" font-weight="800" fill="#2C6C7E" font-family="Cairo,sans-serif" opacity=".85"' +
        (s[4] ? ' transform="rotate(' + s[4] + ' ' + p[0].toFixed(1) + ' ' + p[1].toFixed(1) + ')"' : '') + '>' + s[0] + '</text>';
    }).join('');
  }

  function mapSVG(mk, opts) {
    const m = MAPS[mk], P = PROJ[mk], o = opts || {};
    let s = '<svg viewBox="0 0 ' + m.w + ' ' + m.h.toFixed(1) + '" role="img" aria-label="' + (mk === 'af' ? 'خريطة قارة أفريقيا' : 'خريطة مصر') + '">';
    s += '<rect x="0" y="0" width="' + m.w + '" height="' + m.h.toFixed(1) + '" fill="#D6EDE6"/>';
    /* دوائر العرض */
    [['eq', 'خط الاستواء'], ['can', 'مدار السرطان'], ['cap', 'مدار الجدي']].forEach(function (g) {
      const y = m.gr[g[0]]; if (y == null) return;
      s += '<line x1="0" y1="' + y.toFixed(1) + '" x2="' + m.w + '" y2="' + y.toFixed(1) + '" stroke="#8FBDB0" stroke-width="1.4" stroke-dasharray="8 6"/>';
      s += '<text x="95" y="' + (y - 9).toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="800" fill="#4F857A" font-family="Cairo,sans-serif" stroke="#D6EDE6" stroke-width="4" paint-order="stroke" stroke-linejoin="round">' + g[1] + '</text>';
    });
    /* الدول */
    m.countries.forEach(function (c) {
      let fill = '#F4E7C9', stroke = '#BBA57C';
      if (mk === 'eg') {
        if (c.id === 'EGY') { fill = '#F7D9A4'; stroke = '#9A6B24'; }
        else { fill = '#E7DFCC'; stroke = '#C2B79E'; }
      } else if (c.id === 'EGY') { fill = '#F7D9A4'; stroke = '#9A6B24'; }
      s += '<path d="' + c.d + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="' + (mk === 'eg' ? 1.4 : 0.9) + '"/>';
    });
    /* البحيرات والأنهار */
    (m.lakes || []).forEach(function (l) { s += '<path d="' + l.d + '" fill="#8FCBE0" stroke="#5FA8C4" stroke-width="0.7"/>'; });
    (m.rivers || []).forEach(function (r) {
      if (r.sr > 5) return;
      s += '<path d="' + r.d + '" fill="none" stroke="#3E93BE" stroke-width="' + (r.sr <= 2 ? 3 : 2) + '" stroke-linecap="round" stroke-linejoin="round" opacity=".9"/>';
    });
    if (o.labels !== false) {
      const lim = mk === 'af' ? 16 : 1;
      const avoid = (o.avoid || []);
      m.countries.slice(0, lim).forEach(function (c) {
        if (avoid.some(a => Math.hypot(a[0] - c.cx, a[1] - c.cy) < 78)) return;
        const fs = mk === 'eg' ? 30 : (c.area > 150 ? 26 : 22);
        const half = (c.n || '').length * fs * 0.31;
        let lx = c.cx, anch = 'middle';
        if (lx - half < 8) { anch = 'start'; lx = 8; }
        else if (lx + half > m.w - 8) { anch = 'end'; lx = m.w - 8; }
        s += '<text x="' + lx.toFixed(1) + '" y="' + c.cy.toFixed(1) + '" text-anchor="' + anch + '" font-size="' + fs +
          '" font-weight="800" fill="#7C6A48" font-family="Cairo,sans-serif" opacity=".95" stroke="#FFF9EF" stroke-width="4.5" paint-order="stroke" stroke-linejoin="round">' + esc(c.n) + '</text>';
      });
    }
    s += seaLabels(mk, P);
    if (mk === 'eg') {
      const nm = [['الإسكندرية', 29.92, 31.2, 'start']];
      nm.forEach(function (n) {
        const p = P.pt(n[1], n[2]);
        s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="3.2" fill="#8A4B1E"/>' +
          '<text x="' + (p[0] + 6).toFixed(1) + '" y="' + (p[1] + 4).toFixed(1) + '" font-size="15" font-weight="800" fill="#6B3D14" font-family="Cairo,sans-serif" stroke="#FFF9EF" stroke-width="3" paint-order="stroke" stroke-linejoin="round">' + n[0] + '</text>';
      });
    }
    return s + (o.inner || '') + '</svg>';
  }

  function pinSVG(P, lon, lat, num, label, tone, off) {
    const p0 = P.pt(lon, lat);
    const p = [p0[0] + ((off && off[0]) || 0), p0[1] + ((off && off[1]) || 0)];
    const col = tone || '#C6552F';
    let s = '';
    if (off && (off[0] || off[1])) {
      s += '<line x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + p[0].toFixed(1) + '" y2="' + p[1].toFixed(1) + '" stroke="#C6552F" stroke-width="2" stroke-dasharray="4 4" opacity=".8"/><circle cx="' + p0[0].toFixed(1) + '" cy="' + p0[1].toFixed(1) + '" r="4.5" fill="#C6552F"/>';
    }
    s += '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="22" fill="#ffffff" opacity=".9"/>' +
      '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="19" fill="' + col + '" stroke="#ffffff" stroke-width="3.2"/>' +
      '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 7).toFixed(1) + '" text-anchor="middle" font-size="20" font-weight="900" fill="#fff" font-family="Cairo,sans-serif">' + ar(num) + '</text>';
    if (label) {
      s += '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 32).toFixed(1) + '" text-anchor="middle" font-size="17" font-weight="800" fill="#14453C" font-family="Cairo,sans-serif" stroke="#FFFFFF" stroke-width="4" paint-order="stroke" stroke-linejoin="round">' + esc(label) + '</text>';
    }
    return s;
  }

  const MK_OFF = [[0, 0], [0, -46], [0, 46], [46, 0], [-46, 0], [46, -46], [-46, -46], [46, 46], [-46, 46], [0, -84], [0, 84], [84, 0], [-84, 0], [84, -70], [-84, -70], [84, 70], [-84, 70]];
  function stagePins(mk) {
    const P = PROJ[mk], used = [];
    let out = '';
    G.stages.forEach(function (st, i) {
      if ((st.map || 'af') !== mk) return;
      const p0 = P.pt(st.place[0], st.place[1]);
      let off = MK_OFF[0];
      for (let k = 0; k < MK_OFF.length; k++) {
        const c = [p0[0] + MK_OFF[k][0], p0[1] + MK_OFF[k][1]];
        if (!used.some(u => Math.hypot(u[0] - c[0], u[1] - c[1]) < 62)) { off = MK_OFF[k]; break; }
      }
      const x = p0[0] + off[0], y = p0[1] + off[1];
      used.push([x, y]);
      const rec = S.stages[i], unlocked = stageUnlocked(i), done = !!(rec && rec.done);
      const next = unlocked && !done;
      const col = done ? '#2E7D46' : (next ? '#C6552F' : (unlocked ? '#0F6B5C' : '#9AA7A1'));
      out += '<g class="st-pin" data-i="' + i + '" role="button" tabindex="0" aria-label="' + esc('المحطة ' + ar(i + 1) + ': ' + st.t) + '" style="cursor:pointer">';
      if (off[0] || off[1]) out += '<line x1="' + p0[0].toFixed(1) + '" y1="' + p0[1].toFixed(1) + '" x2="' + x.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="#0F6B5C" stroke-width="2" stroke-dasharray="4 4" opacity=".7"/><circle cx="' + p0[0].toFixed(1) + '" cy="' + p0[1].toFixed(1) + '" r="4" fill="#0F6B5C"/>';
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="30" fill="transparent"/>';
      if (next) out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="20" fill="none" stroke="#C6552F" stroke-width="3" opacity=".55"><animate attributeName="r" values="15;24;15" dur="1.8s" repeatCount="indefinite"/></circle>';
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="13" fill="' + col + '" stroke="#ffffff" stroke-width="2.6"/>';
      out += '<text x="' + x.toFixed(1) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="middle" font-size="14.5" font-weight="900" fill="#fff" font-family="Cairo,sans-serif">' + ar(i + 1) + '</text>';
      if (done) out += '<text x="' + (x + 13).toFixed(1) + '" y="' + (y - 10).toFixed(1) + '" text-anchor="middle" font-size="14" fill="#2E7D46" stroke="#fff" stroke-width="3" paint-order="stroke">✓</text>';
      out += '</g>';
    });
    return out;
  }

  function stageUnlocked(i) {
    if (i === 0) return true;
    if (S.stages[i] && S.stages[i].done) return true;
    return !!(S.stages[i - 1] && S.stages[i - 1].done);
  }
  const examUnlocked = () => doneCount() >= TOTAL;

  function renderMap() {
    const mk = S.tab || 'af';
    $$('#map-tabs .tab').forEach(t => t.classList.toggle('active', t.dataset.m === mk));
    const inner = stagePins(mk) + (mk === 'af' && examUnlocked() ? examPin('af') : '');
    $('#map-canvas').innerHTML = mapSVG(mk, { inner: inner });
    $$('#map-canvas .st-pin').forEach(function (n) {
      const go = function () {
        const i = +n.dataset.i;
        if (!stageUnlocked(i)) { toast('المحطة دي مقفولة — خلّص اللي قبلها الأول'); sfx.soft(); return; }
        openStage(i);
      };
      n.addEventListener('click', go);
      n.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
    });
    /* قائمة المحطات */
    $('#stations').innerHTML = G.stages.map(function (st, i) {
      if ((st.map || 'af') !== mk) return '';
      const rec = S.stages[i], done = !!(rec && rec.done), unlocked = stageUnlocked(i);
      const cls = 'st-row' + (done ? ' done' : '') + (!done && unlocked ? ' next' : '') + (!unlocked ? ' locked' : '');
      return '<button class="' + cls + '" data-i="' + i + '">' +
        '<span class="st-num">' + (unlocked ? ar(i + 1) : '<i data-icon="lock"></i>') + '</span>' +
        '<span class="st-info"><b>' + esc(st.t) + '</b><small>' + esc(st.placeName || '') + '</small></span>' +
        '<span class="st-stars">' + (done ? starsOf(rec.stars || 1) : (unlocked ? 'ابدأ' : '')) + '</span></button>';
    }).join('');
    paintIcons($('#stations'));
    $$('#stations .st-row').forEach(function (b) {
      b.addEventListener('click', function () {
        const i = +b.dataset.i;
        if (!stageUnlocked(i)) { toast('المحطة دي مقفولة — خلّص اللي قبلها الأول'); sfx.soft(); return; }
        openStage(i);
      });
    });
    $('#unit-progress').innerHTML = G.units.map(function (u, ui) {
      const ids = G.stages.map((s, i) => s.u === ui ? i : -1).filter(i => i >= 0);
      const done = ids.filter(i => S.stages[i] && S.stages[i].done).length;
      return '<div class="up-row"><span>' + esc(u.title) + '</span><span class="up-bar"><i style="width:' +
        Math.round(done / ids.length * 100) + '%"></i></span><span>' + ar(done) + '/' + ar(ids.length) + '</span></div>';
    }).join('');
    const ex = $('#btn-exam');
    ex.hidden = !examUnlocked();
    ex.textContent = S.exam ? 'أعد الامتحان الشامل' : 'يلا للامتحان الشامل';
    $('#map-sub').textContent = S.name
      ? ('يا ' + S.name + ' — ' + ar(doneCount()) + ' من ' + ar(TOTAL) + ' محطة خلصت، ومعاك ' + ar(totalStars()) + ' نجمة.')
      : 'افتح المحطات بالترتيب، واجمع النجوم والأختام.';
    paintHud();
  }
  function examPin(mk) {
    const P = PROJ[mk], p = P.pt(mk === 'af' ? 26 : 31.6, mk === 'af' ? -33 : 27.5);
    return '<g class="st-pin" data-i="exam" role="button" tabindex="0" style="cursor:pointer" aria-label="الامتحان الشامل">' +
      '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="30" fill="transparent"/>' +
      '<circle cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="16" fill="#E9B44C" stroke="#fff" stroke-width="2.6"/>' +
      '<text x="' + p[0].toFixed(1) + '" y="' + (p[1] + 6).toFixed(1) + '" text-anchor="middle" font-size="16" fill="#4A3200">★</text></g>';
  }
  $$('#map-tabs .tab').forEach(function (t) {
    t.addEventListener('click', function () { sfx.tap(); S.tab = t.dataset.m; save(); renderMap(); });
  });
  $('#btn-exam') && $('#btn-exam').addEventListener('click', function () {
    if (!examUnlocked()) { toast('لازم تخلّص الـ' + ar(TOTAL) + ' محطة الأول'); return; }
    sfx.tap(); startExam();
  });
  $('#btn-home') && $('#btn-home').addEventListener('click', function () { sfx.tap(); renderMap(); show('screen-map'); });

  /* ---------- المحطة ---------- */
  let R = null;
  function paintScene(st) {
    const box = $('#stage-scene'), art = $('#scene-art');
    const pal = (st && st.pal) || ['#0F6B5C', '#E9B44C'];
    box.style.setProperty('--st-a', pal[0]);
    box.style.setProperty('--st-b', pal[1]);
    art.innerHTML = ICON[(st && st.icon) || 'globe'] || ICON.globe;
  }
  function openStage(i) {
    const st = G.stages[i];
    R = { mode: 'stage', idx: i, list: G.questions.filter(q => q.s === i), n: 0, attempts: 0, points: 0, firstTry: 0, wrong: [] };
    if (S.resume && S.resume.mode === 'stage' && S.resume.idx === i) restoreRun();
    saveResume();
    $('#stage-kicker').textContent = 'الوحدة ' + ['الأولى', 'الثانية', 'الثالثة'][st.u] + ' · ' + G.units[st.u].title;
    $('#stage-title').textContent = 'المحطة ' + ar(i + 1) + ': ' + st.t;
    $('#stage-place').textContent = st.placeName || '';
    paintScene(st);
    $('#coach-bubble').textContent = st.line || 'أنا معاك! فكّر كويس وأنا هساعدك.';
    show('screen-stage');
    showStory(i, st, function () { renderQuestion(); });
  }
  function startExam() {
    R = { mode: 'exam', idx: -1, list: G.exam.slice(), n: 0, attempts: 0, points: 0, firstTry: 0, wrong: [] };
    if (S.resume && S.resume.mode === 'exam') restoreRun();
    $('#stage-kicker').textContent = 'الختام';
    $('#stage-title').textContent = 'الامتحان الشامل — ' + ar(R.list.length) + ' سؤال';
    $('#stage-place').textContent = 'كل المنهج';
    paintScene({ pal: ['#6A4E8C', '#E9B44C'], icon: 'trophy' });
    $('#coach-bubble').textContent = 'خد وقتك وفكر كويس. دي آخر خطوة قبل الشهادة.';
    show('screen-stage');
    speak('يلا يا بطل، الامتحان الشامل! خد وقتك وفكر كويس.');
    renderQuestion();
  }
  function showStory(i, st, done) {
    const m = $('#story-modal');
    if (!m || !st.story) { done(); return; }
    const pal = st.pal || ['#0F6B5C', '#E9B44C'];
    $('#story-art').style.setProperty('--st-a', pal[0]);
    $('#story-art').style.setProperty('--st-b', pal[1]);
    $('#story-art').innerHTML = ICON[st.icon || 'globe'] || ICON.globe;
    $('#story-kicker').textContent = 'المحطة ' + ar(i + 1) + ' من ' + ar(TOTAL) + ' · ' + (st.country || '');
    $('#story-title').textContent = st.t;
    $('#story-place').textContent = st.placeName || '';
    $('#story-text').textContent = st.story;
    m.classList.remove('hidden');
    speak(st.story);
    const go = function () { m.classList.add('hidden'); $('#story-go').removeEventListener('click', go); done(); };
    $('#story-go').addEventListener('click', go);
    $('#story-listen').onclick = function () { sfx.tap(); speak(st.story); };
  }
  $('#btn-quit') && $('#btn-quit').addEventListener('click', function () {
    if (!confirm('تخرج من المحطة؟ تقدمك في المحطة دي هيتصفر.')) return;
    sfx.tap(); hush(); renderMap(); show('screen-map');
  });
  $('#btn-review') && $('#btn-review').addEventListener('click', function () {
    if (!R) return;
    sfx.tap();
    const idx = R.mode === 'exam' ? null : R.idx;
    const list = (idx != null && G.recaps[idx]) ? G.recaps[idx] : ['المراجعة موجودة في كروت «افتكر كده» بعد كل محطة.'];
    $('#recap-sub').textContent = idx != null ? ('المحطة ' + ar(idx + 1) + ': ' + G.stages[idx].t) : 'مراجعة سريعة';
    $('#recap-list').innerHTML = list.map((t, k) => '<div class="recap-item"><b>' + ar(k + 1) + '</b><span>' + esc(t) + '</span></div>').join('');
    $('#btn-recap-next').textContent = 'رجوع للسؤال';
    $('#btn-recap-next').onclick = function () { sfx.tap(); show('screen-stage'); };
    show('screen-recap');
  });

  /* ---------- الأسئلة ---------- */
  const TYPES = { mcq: 'اختيار من متعدد', tf: 'صح أو خطأ', match: 'توصيل', order: 'ترتيب', sort: 'تصنيف', map: 'سؤال خريطة' };
  function kindLabel(q) {
    if (q.k === 'why') return 'بم تفسر';
    return TYPES[q.t] || 'سؤال';
  }
  function renderQuestion() {
    const q = R.list[R.n];
    R.attempts = 0; R.revealed = false;
    $('#q-badge').textContent = kindLabel(q);
    $('#qcount').textContent = 'سؤال ' + ar(R.n + 1) + ' من ' + ar(R.list.length);
    $('#progress-fill').style.width = Math.round((R.n + 1) / R.list.length * 100) + '%';
    $('#q-text').textContent = q.q;
    $('#q-hint').classList.add('hidden');
    $('#q-hint').textContent = q.h || '';
    $('#q-feedback').className = 'q-feedback';
    $('#q-feedback').textContent = '';
    $('#btn-next').hidden = true;
    $('#btn-hint').disabled = false;
    try { window.scrollTo({ top: 0, behavior: 'auto' }); } catch (e) {}
    speak(q.q);
    const area = $('#q-area');
    area.innerHTML = '';
    ({ mcq: renderMcq, tf: renderTf, match: renderMatch, order: renderOrder, sort: renderSort, map: renderMapQ }[q.t] || renderMcq)(q, area);
    saveResume();
  }
  const lockArea = () => $$('#q-area button').forEach(b => { b.disabled = true; });

  function succeed(q, msg) {
    const pts = R.attempts === 0 ? 100 : 40;
    if (R.attempts === 0) R.firstTry++;
    R.points += pts; S.points += pts; save(); paintHud(); saveResume();
    sfx.ok();
    const fb = $('#q-feedback');
    fb.className = 'q-feedback ok show';
    fb.innerHTML = esc(msg || 'إجابة صح! عاش يا بطل.') + ' <span style="opacity:.75">(+' + ar(pts) + ' نقطة)</span>' +
      (q.h ? '<div class="fb-hint">' + esc(q.h) + '</div>' : '') +
      (q.info ? '<div class="info-card"><b>معلومة تفتكرها</b><span>' + esc(q.info) + '</span></div>' : '');
    $('#btn-next').hidden = false;
    $('#btn-next').textContent = (R.n + 1 >= R.list.length)
      ? (R.mode === 'exam' ? 'خلّصت.. شوف النتيجة' : 'شوف نتيجة المحطة')
      : 'السؤال اللي بعده';
    speak(R.attempts === 0 ? 'إجابة صح! عاش يا بطل.' : 'أهو كده، إجابة صح.');
  }
  function correctText(q) {
    if (q.t === 'mcq') return q.o[q.a];
    if (q.t === 'tf') return q.a ? 'صح' : 'خطأ';
    if (q.t === 'map') return q.a;
    return '';
  }
  function fail(q) {
    R.attempts++; sfx.soft(); saveResume();
    if (R.wrong && !R.wrong.some(w => w.id === q.id)) R.wrong.push(q);
    const fb = $('#q-feedback');
    fb.className = 'q-feedback try show';
    let html = '<div class="fb-line">مش دي — ولا يهمك، فكر تاني. إحنا بنتعلم مع بعض.</div>';
    if (q.h) html += '<div class="fb-hint">' + esc(q.h) + '</div>';
    const reveal = R.attempts >= 2 && ['mcq', 'tf', 'map'].indexOf(q.t) >= 0;
    if (reveal) {
      R.revealed = true;
      html += '<div class="fb-show">الإجابة الصح: <b>' + esc(correctText(q)) + '</b></div>';
      lockArea();
      $('#btn-next').hidden = false;
      $('#btn-next').textContent = (R.n + 1 >= R.list.length)
        ? (R.mode === 'exam' ? 'خلّصت.. شوف النتيجة' : 'شوف ملخص المحطة')
        : 'السؤال اللي بعده';
    }
    fb.innerHTML = html;
    $('#coach-bubble').textContent = 'خد وقتك، مفيش استعجال. أنا معاك.';
    if (reveal) speak('الإجابة الصح هي ' + correctText(q));
  }

  function renderMcq(q, area) {
    const list = shuffle(q.o.map((t, i) => ({ t: t, ok: i === q.a })));
    list.forEach(function (o, k) {
      const b = document.createElement('button');
      b.className = 'opt'; b.type = 'button';
      b.innerHTML = '<span class="k">' + 'أبجد'[k] + '</span><span>' + esc(o.t) + '</span>';
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (o.ok) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      area.appendChild(b);
    });
  }
  function renderTf(q, area) {
    [['صح', true, '✔'], ['خطأ', false, '✘']].forEach(function (p) {
      const b = document.createElement('button');
      b.className = 'opt'; b.type = 'button';
      b.innerHTML = '<span class="k">' + p[2] + '</span><span>' + p[0] + '</span>';
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (p[1] === q.a) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      area.appendChild(b);
    });
  }
  function renderMapQ(q, area) {
    const mk = q.map || 'af';
    const used = [];
    const inner = (q.pins || []).map(function (p) {
      const base = PROJ[mk].pt(p[1], p[2]);
      let off = [0, 0];
      for (let k = 0; k < MK_OFF.length; k++) {
        const c = [base[0] + MK_OFF[k][0], base[1] + MK_OFF[k][1]];
        if (!used.some(u => Math.hypot(u[0] - c[0], u[1] - c[1]) < 64)) { off = MK_OFF[k]; break; }
      }
      used.push([base[0] + off[0], base[1] + off[1]]);
      return pinSVG(PROJ[mk], p[1], p[2], p[0], null, null, off);
    }).join('');
    const avoid = used;
    area.innerHTML = '<div class="map-q"><div class="map-inner">' + mapSVG(mk, { inner: inner, avoid: avoid }) + '</div>' +
      '<div class="map-cap">' + (mk === 'af' ? 'خريطة قارة أفريقيا — الأرقام بتشير لأماكن على الخريطة' : 'خريطة مصر — الأرقام بتشير لأماكن على الخريطة') + '</div>' +
      '<div class="map-opt" id="map-opts"></div></div>';
    const opts = shuffle((q.o || []).map(t => ({ t: t, ok: t === q.a })));
    opts.forEach(function (o, k) {
      const b = document.createElement('button');
      b.className = 'opt'; b.type = 'button';
      b.innerHTML = '<span class="k">' + 'أبجد'[k] + '</span><span>' + esc(o.t) + '</span>';
      b.addEventListener('click', function () {
        if (b.disabled) return;
        if (o.ok) { b.classList.add('ok'); lockArea(); succeed(q); }
        else { b.classList.add('bad'); b.disabled = true; fail(q); }
      });
      $('#map-opts').appendChild(b);
    });
  }
  function renderMatch(q, area) {
    const left = shuffle(q.pairs.map((p, i) => ({ t: p[0], i: i })));
    const right = shuffle(q.pairs.map((p, i) => ({ t: p[1], i: i })));
    let sel = null, done = 0;
    area.innerHTML = '<div class="match-wrap"><div class="match-col" id="m-left"></div><div class="match-col" id="m-right"></div></div>';
    const mk = function (obj, side) {
      const b = document.createElement('button');
      b.className = 'm-item'; b.type = 'button'; b.textContent = obj.t; b.dataset.i = obj.i;
      b.addEventListener('click', function () {
        if (b.classList.contains('paired')) return;
        sfx.tap();
        if (side === 'l') { $$('#m-left .m-item').forEach(x => x.classList.remove('sel')); b.classList.add('sel'); sel = b; return; }
        if (!sel) { toast('اختار من الشمال الأول'); return; }
        if (sel.dataset.i === b.dataset.i) {
          sel.classList.remove('sel'); sel.classList.add('paired'); b.classList.add('paired');
          sel = null; done++; sfx.ok();
          if (done === q.pairs.length) succeed(q, 'وصلت كل الكلمات صح!');
        } else {
          b.classList.add('wrong'); setTimeout(() => b.classList.remove('wrong'), 420); fail(q);
        }
      });
      return b;
    };
    left.forEach(o => $('#m-left').appendChild(mk(o, 'l')));
    right.forEach(o => $('#m-right').appendChild(mk(o, 'r')));
  }
  function renderOrder(q, area) {
    const correct = q.items, pool = shuffle(correct), chosen = [];
    area.innerHTML = '<div class="order-slots" id="o-slots"></div><div class="order-pool" id="o-pool"></div>';
    function paint() {
      const slots = $('#o-slots');
      slots.innerHTML = chosen.length
        ? chosen.map((c, i) => '<span class="slot filled" data-k="' + i + '">' + ar(i + 1) + '. ' + esc(c) + '</span>').join('')
        : '<span style="color:#8d9a94;font-size:.82rem;font-weight:700">دوس على العناصر بالترتيب الصح…</span>';
      const p = $('#o-pool'); p.innerHTML = '';
      pool.forEach(function (t) {
        if (chosen.indexOf(t) >= 0) return;
        const b = document.createElement('button');
        b.className = 'm-item'; b.type = 'button'; b.textContent = t;
        b.addEventListener('click', function () {
          chosen.push(t); sfx.tap(); paint();
          if (chosen.length === correct.length) {
            const ok = chosen.every((v, i) => v === correct[i]);
            if (ok) { succeed(q, 'ترتيب مظبوط ١٠٠٪!'); lockArea(); }
            else { fail(q); }
          }
        });
        p.appendChild(b);
      });
      $$('#o-slots .slot').forEach(function (s) {
        s.addEventListener('click', function () {
          if ($('#q-feedback').classList.contains('ok')) return;
          chosen.splice(+s.dataset.k, 1); paint();
        });
      });
    }
    paint();
  }
  function renderSort(q, area) {
    const pool = shuffle(q.items.map((it, i) => ({ t: it[0], b: it[1], i: i })));
    const placed = {};
    let sel = null, done = false, suppress = false;
    const HINT0 = 'دوس على الكارت اللي فوق (هيتحدد بإطار دهبي)، وبعدين دوس على المربع اللي تحته — أو اسحب الكارت بصباعك وحطه جوه المربع.';
    const HINT1 = 'الكارت اتحدد ✓ — دوس دلوقتي على المربع اللي هو تبعها.';
    area.innerHTML = '<div class="sort-hint" id="sort-hint">' + HINT0 + '</div>' +
      '<div class="sort-pool" id="s-pool"></div>' +
      '<div class="sort-bins">' + q.bins.map((b, i) => '<div class="bin" data-b="' + i + '"><h4>' + esc(b) + '</h4><div class="bin-items" id="bin-' + i + '"></div></div>').join('') + '</div>';

    function paint() {
      const p = $('#s-pool'); p.innerHTML = '';
      const left = pool.filter(o => placed[o.i] === undefined);
      if (!left.length) p.innerHTML = '<div class="pool-done">كل العناصر اتوزعت ✓</div>';
      left.forEach(function (o) {
        const b = document.createElement('button');
        b.className = 'm-item' + (sel === o.i ? ' sel' : '');
        b.type = 'button'; b.textContent = o.t;
        b.setAttribute('aria-pressed', sel === o.i ? 'true' : 'false');
        b.addEventListener('click', function () {
          if (done) return;
          if (suppress) { suppress = false; return; }
          sel = (sel === o.i ? null : o.i); sfx.tap(); paint();
        });
        attachDrag(b, o);
        p.appendChild(b);
      });
      q.bins.forEach(function (_, bi) {
        const box = $('#bin-' + bi); box.innerHTML = '';
        pool.forEach(function (o) {
          if (placed[o.i] !== bi) return;
          const ok = q.items[o.i][1] === bi;
          const chip = document.createElement('span');
          chip.className = 'bin-chip' + (ok ? ' ok' : ' bad');
          chip.dataset.i = o.i;
          chip.innerHTML = '<b>' + esc(o.t) + '</b>' + (ok ? '<i>✓</i>' : '<i class="x">✕</i>');
          box.appendChild(chip);
        });
      });
      $$('#q-area .bin').forEach(function (bin) {
        bin.classList.toggle('active', sel !== null);
        bin.onclick = function () {
          if (done) return;
          if (sel === null) { toast('دوس على كارت من فوق الأول، وبعدين دوس على المربع'); return; }
          place(sel, +bin.dataset.b);
        };
      });
      const hint = $('#sort-hint');
      if (hint) hint.textContent = done ? 'تمام! دوس على «السؤال اللي بعده» تحت.' : (sel === null ? HINT0 : HINT1);
    }
    function place(i, bi) {
      if (done) return;
      sel = null; placed[i] = bi;
      const right = q.items[i][1] === bi;
      paint();
      if (!right) {
        sfx.soft();
        const bad = document.querySelector('.bin-chip.bad[data-i="' + i + '"]');
        if (bad) bad.classList.add('shake');
        toast('مش دي — جرّب المربع التاني');
        setTimeout(function () {
          if (placed[i] === bi) { delete placed[i]; paint(); }
          fail(q);
        }, 850);
        return;
      }
      sfx.ok();
      if (q.items.every((it, k) => placed[k] === it[1])) { done = true; paint(); succeed(q, 'تصنيف كامل صح! كل عنصر في مكانه.'); }
    }
    function attachDrag(el, o) {
      el.addEventListener('pointerdown', function (ev) {
        if (done) return;
        const sx = ev.clientX, sy = ev.clientY;
        let ghost = null, active = false;
        function mv(e) {
          if (!active && Math.hypot(e.clientX - sx, e.clientY - sy) > 9) {
            active = true;
            ghost = document.createElement('div');
            ghost.className = 'drag-ghost'; ghost.textContent = o.t;
            document.body.appendChild(ghost); el.classList.add('dragging');
          }
          if (active && ghost) {
            ghost.style.left = e.clientX + 'px'; ghost.style.top = e.clientY + 'px';
            const under = document.elementFromPoint(e.clientX, e.clientY);
            const bin = under && under.closest ? under.closest('.bin') : null;
            $$('#q-area .bin').forEach(b => b.classList.toggle('hot', b === bin));
          }
        }
        function up(e) {
          document.removeEventListener('pointermove', mv);
          document.removeEventListener('pointerup', up);
          document.removeEventListener('pointercancel', up);
          if (ghost) ghost.remove();
          el.classList.remove('dragging');
          $$('#q-area .bin').forEach(b => b.classList.remove('hot'));
          suppress = true; setTimeout(function () { suppress = false; }, 80);
          if (!active) { sel = (sel === o.i ? null : o.i); sfx.tap(); paint(); return; }
          const under = document.elementFromPoint(e.clientX, e.clientY);
          const bin = under && under.closest ? under.closest('.bin') : null;
          if (bin) place(o.i, +bin.dataset.b); else paint();
        }
        document.addEventListener('pointermove', mv);
        document.addEventListener('pointerup', up);
        document.addEventListener('pointercancel', up);
      });
    }
    paint();
  }

  /* ---------- أزرار السؤال ---------- */
  $('#btn-speak') && $('#btn-speak').addEventListener('click', function () {
    const q = R && R.list[R.n]; if (!q) return;
    sfx.tap(); speak(q.q);
  });
  $('#btn-hint') && $('#btn-hint').addEventListener('click', function () {
    const q = R && R.list[R.n]; if (!q || !q.h) return;
    if (S.points < 20) { toast('معاك نقاط قليلة.. جاوب صح الأول'); return; }
    S.points -= 20; q._hintUsed = true; save(); paintHud();
    const h = $('#q-hint'); h.textContent = q.h; h.classList.remove('hidden');
    $('#btn-hint').disabled = true; sfx.tap(); speak(q.h);
  });
  $('#btn-next') && $('#btn-next').addEventListener('click', function () {
    sfx.tap(); R.n++;
    if (R.n >= R.list.length) { R.mode === 'exam' ? finishExam() : finishStage(); return; }
    renderQuestion();
  });

  /* ---------- نتيجة المحطة ---------- */
  function finishStage() {
    const i = R.idx, acc = R.firstTry / R.list.length;
    const stars = acc >= 0.9 ? 3 : acc >= 0.65 ? 2 : 1;
    const prev = S.stages[i];
    S.stages[i] = { done: true, stars: Math.max(stars, (prev && prev.stars) || 0), points: Math.max((prev && prev.points) || 0, R.points) };
    S.resume = null;
    save();
    sfx.star(); setTimeout(() => sfx.win(), 320);
    const recaps = (G.recaps && G.recaps[i]) || [];
    if (recaps.length) {
      $('#recap-sub').textContent = 'المحطة ' + ar(i + 1) + ': ' + G.stages[i].t + ' — أهم المعلومات اللي جت فيها.';
      $('#recap-list').innerHTML = recaps.map((t, k) => '<div class="recap-item"><b>' + ar(k + 1) + '</b><span>' + esc(t) + '</span></div>').join('');
      $('#btn-recap-next').textContent = 'شوف نتيجتك';
      $('#btn-recap-next').onclick = function () { sfx.tap(); showStageResult(i, stars); };
      show('screen-recap');
      speak('قبل ما تكمل، افتكر الحاجات المهمة دي.');
    } else {
      showStageResult(i, stars);
    }
    pushNotif('خلصت محطة ' + G.stages[i].t + ' ونجمتك ' + ar(stars) + (i === TOTAL - 1 ? ' — وفتحت الامتحان الشامل!' : ''));
    speak('مبروك يا ' + S.name + '! خدت ختم المحطة.');
  }
  function showStageResult(i, stars) {
    const st = G.stages[i];
    $('#result-stars').textContent = starsOf(stars);
    $('#result-title').textContent = stars === 3 ? 'عبقري! محطة كاملة ★★★' : stars === 2 ? 'شغل حلو جدًا ★★' : 'خلصت المحطة ★';
    $('#result-line').textContent = 'المحطة ' + ar(i + 1) + ': ' + st.t + ' — جاوبت صح من أول مرة ' + ar(R.firstTry) + ' من ' + ar(R.list.length) + '.';
    $('#result-stats').innerHTML =
      '<div class="stat"><b>' + ar(R.points) + '</b><span>نقاط المحطة</span></div>' +
      '<div class="stat"><b>' + ar(totalStars()) + '</b><span>إجمالي النجوم</span></div>' +
      '<div class="stat"><b>' + ar(doneCount()) + '/' + ar(TOTAL) + '</b><span>أختام المحطات</span></div>';
    const isLast = i === TOTAL - 1;
    const nx = $('#btn-result-next');
    nx.textContent = isLast ? (examUnlocked() ? 'يلا للامتحان الشامل' : 'رجوع للخريطة') : 'المحطة اللي بعدها';
    nx.onclick = function () {
      sfx.tap();
      if (isLast) { if (examUnlocked()) { startExam(); } else { renderMap(); show('screen-map'); } return; }
      openStage(i + 1);
    };
    $('#btn-result-again').onclick = function () { sfx.tap(); openStage(i); };
    $('#btn-result-map').onclick = function () { sfx.tap(); renderMap(); show('screen-map'); };
    renderWrong('#result-wrong');
    show('screen-result');
  }
  function renderWrong(sel) {
    const el = $(sel); if (!el) return;
    const list = (R && R.wrong) || [];
    if (!list.length) { el.innerHTML = '<div class="wrong-empty">مفيش غلطات هنا — جاوبت كل حاجة صح من أول مرة! ★</div>'; return; }
    el.innerHTML = '<h3 class="wrong-h">غلطاتي (' + ar(list.length) + ')</h3>' + list.map(function (q, k) {
      return '<div class="wrong-item"><div class="w-q">' + ar(k + 1) + '. ' + esc(q.q) + '</div>' +
        (correctText(q) ? '<div class="w-a">الإجابة الصح: <b>' + esc(correctText(q)) + '</b></div>' : '') +
        (q.info ? '<div class="w-h">' + esc(q.info) + '</div>' : '') + '</div>';
    }).join('');
  }

  /* ---------- الامتحان ---------- */
  const gradeOf = p => p >= 90 ? 'ممتاز' : p >= 80 ? 'جيد جدًا' : p >= 65 ? 'جيد' : p >= 50 ? 'مقبول' : 'محتاج مراجعة';
  function finishExam() {
    const total = R.list.length, score = R.firstTry, pct = Math.round(score / total * 100);
    const grade = gradeOf(pct);
    S.exam = { score: score, total: total, pct: pct, grade: grade, date: Date.now(), best: Math.max(score, (S.exam && S.exam.best) || 0) };
    S.resume = null;
    save(); sfx.star(); setTimeout(() => sfx.win(), 380);
    $('#exam-medal').innerHTML = pct >= 80 ? ICON.trophy : pct >= 50 ? ICON.medal : ICON.star;
    $('#exam-score').textContent = ar(score) + ' / ' + ar(total);
    $('#exam-grade').textContent = grade + ' — ' + ar(pct) + '٪';
    renderWrong('#exam-wrong');
    $('#exam-stats').innerHTML =
      '<div class="stat"><b>' + ar(pct) + '٪</b><span>النسبة</span></div>' +
      '<div class="stat"><b>' + ar(totalStars()) + '/' + ar(MAX_STARS) + '</b><span>نجوم المحطات</span></div>' +
      '<div class="stat"><b>' + ar(S.points) + '</b><span>إجمالي النقاط</span></div>';
    show('screen-exam');
    pushNotif('نتيجة الامتحان الشامل: ' + ar(score) + ' من ' + ar(total) + ' — ' + grade);
    speak('مبروك يا ' + S.name + '! نتيجتك ' + ar(score) + ' من ' + ar(total) + '. شهادتك جاهزة.');
  }
  $('#btn-exam-again') && $('#btn-exam-again').addEventListener('click', function () { sfx.tap(); startExam(); });
  $('#btn-exam-map') && $('#btn-exam-map').addEventListener('click', function () { sfx.tap(); renderMap(); show('screen-map'); });
  $('#btn-to-cert') && $('#btn-to-cert').addEventListener('click', async function () { sfx.tap(); show('screen-cert'); await drawCert(); });
  $('#btn-cert-map') && $('#btn-cert-map').addEventListener('click', function () { sfx.tap(); renderMap(); show('screen-map'); });

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function drawDiamonds(ctx, cx, cy, halfW) {
    ctx.save();
    ctx.strokeStyle = 'rgba(15,107,92,.3)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx - halfW, cy); ctx.lineTo(cx - 40, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx + 40, cy); ctx.lineTo(cx + halfW, cy); ctx.stroke();
    [[-halfW, 6], [halfW, 6]].forEach(function (d) {
      ctx.save(); ctx.translate(cx + d[0], cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = '#E9B44C'; ctx.fillRect(-d[1], -d[1], d[1] * 2, d[1] * 2); ctx.restore();
    });
    for (var i = -2; i <= 2; i++) {
      var sz = i === 0 ? 9 : (Math.abs(i) === 1 ? 6 : 4);
      ctx.save(); ctx.translate(cx + i * 26, cy); ctx.rotate(Math.PI / 4);
      ctx.fillStyle = i === 0 ? '#E9B44C' : 'rgba(233,180,76,.6)';
      ctx.fillRect(-sz, -sz, sz * 2, sz * 2); ctx.restore();
    }
    ctx.restore();
  }

  /* ---------- الشهادة ---------- */
  async function drawCert() {
    try { if (document.fonts && document.fonts.ready) await document.fonts.ready; } catch (e) {}
    const cv = $('#cert-canvas'), ctx = cv.getContext('2d');
    const W = cv.width, H = cv.height;
    ctx.clearRect(0, 0, W, H);
    ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const bg = ctx.createLinearGradient(0, 0, W, H);
    bg.addColorStop(0, '#FFFDF7'); bg.addColorStop(.55, '#FFF6E6'); bg.addColorStop(1, '#F5E7CC');
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    /* إطار */
    ctx.strokeStyle = '#0F6B5C'; ctx.lineWidth = 16; ctx.strokeRect(26, 26, W - 52, H - 52);
    ctx.strokeStyle = '#E9B44C'; ctx.lineWidth = 5; ctx.strokeRect(56, 56, W - 112, H - 112);
    /* شريط علوي */
    ctx.fillStyle = '#0F6B5C'; ctx.fillRect(96, 96, W - 192, 92);
    ctx.fillStyle = '#F7DFAE'; ctx.font = '700 30px Cairo, sans-serif';
    ctx.fillText('مهندس الدراسات  ·  الدراسات الاجتماعية  ·  أ. محمد جمال جاد', W / 2, 143);
    /* العنوان */
    ctx.fillStyle = '#0A4A40'; ctx.font = '900 78px Cairo, sans-serif';
    ctx.fillText('شهادة عبقري الدراسات', W / 2, 280);
    ctx.fillStyle = '#C6552F'; ctx.font = '700 28px Cairo, sans-serif';
    ctx.fillText('بعثة الأطلس الأفريقي — الصف الأول الإعدادي', W / 2, 350);
    ctx.strokeStyle = 'rgba(15,107,92,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(300, 392); ctx.lineTo(W - 300, 392); ctx.stroke();
    /* الاسم داخل لوحة دهبية */
    ctx.fillStyle = '#6B7A73'; ctx.font = '600 30px Cairo, sans-serif';
    ctx.fillText('تُمنح هذه الشهادة بكل فخر إلى', W / 2, 448);
    const plaqueW = 860, plaqueH = 156, plaqueY = 478;
    roundRect(ctx, W / 2 - plaqueW / 2, plaqueY, plaqueW, plaqueH, 28);
    ctx.fillStyle = 'rgba(255,255,255,.94)'; ctx.fill();
    ctx.strokeStyle = 'rgba(233,180,76,.95)'; ctx.lineWidth = 4; ctx.stroke();
    roundRect(ctx, W / 2 - plaqueW / 2 + 11, plaqueY + 11, plaqueW - 22, plaqueH - 22, 20);
    ctx.strokeStyle = 'rgba(15,107,92,.22)'; ctx.lineWidth = 2; ctx.stroke();
    const nm = S.name || 'بطل الدراسات';
    let size = 84;
    ctx.font = '900 ' + size + 'px Cairo, sans-serif';
    while (size > 40 && ctx.measureText(nm).width > plaqueW - 90) { size -= 4; ctx.font = '900 ' + size + 'px Cairo, sans-serif'; }
    ctx.fillStyle = '#0F6B5C';
    ctx.fillText(nm, W / 2, plaqueY + plaqueH / 2 + 6);
    /* النص — من غير أي أرقام أو درجات (طلب مستر جاد) */
    ctx.fillStyle = '#2C3E38'; ctx.font = '700 31px Cairo, sans-serif';
    ctx.fillText('لإتمامه بعثة الأطلس الأفريقي في الدراسات الاجتماعية بنجاح،', W / 2, 690);
    ctx.fillText('وإظهاره حماسًا وشغفًا في كل تحدٍّ واجهه.', W / 2, 738);

    drawDiamonds(ctx, W / 2, 798, 300);

    /* شريط التشجيع */
    ctx.fillStyle = '#0F6B5C'; ctx.fillRect(W / 2 - 410, 836, 820, 70);
    ctx.strokeStyle = '#E9B44C'; ctx.lineWidth = 3; ctx.strokeRect(W / 2 - 410, 836, 820, 70);
    ctx.fillStyle = '#F7DFAE'; ctx.font = '700 27px Cairo, sans-serif';
    ctx.fillText('كل خطوة بتخطيها بتقرّبك من حلمك… استمر يا بطل.', W / 2, 872);

    /* التاريخ */
    ctx.fillStyle = '#6B7A73'; ctx.font = '700 26px Cairo, sans-serif';
    ctx.fillText('التاريخ: ' + arabicDate(), W / 2, 950);
    /* الختم */
    ctx.beginPath(); ctx.arc(W / 2, 1054, 74, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(15,107,92,.08)'; ctx.fill();
    ctx.strokeStyle = '#C6552F'; ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(W / 2, 1054, 58, 0, Math.PI * 2); ctx.strokeStyle = 'rgba(198,85,47,.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#C6552F'; ctx.font = '900 26px Cairo, sans-serif';
    ctx.fillText('ختم', W / 2, 1040); ctx.fillText('البعثة', W / 2, 1072);
    /* التوقيع */
    ctx.fillStyle = '#0F6B5C'; ctx.font = '900 40px Cairo, sans-serif';
    ctx.fillText('أ. محمد جمال جاد', W / 2, 1192);
    ctx.fillStyle = '#6B7A73'; ctx.font = '700 26px Cairo, sans-serif';
    ctx.fillText('مدرس الدراسات الاجتماعية', W / 2, 1234);
    ctx.fillStyle = '#0A4A40'; ctx.font = '700 24px Cairo, sans-serif';
    ctx.fillText(CFG.siteUrl, W / 2, 1286);
    ctx.fillStyle = '#6B7A73'; ctx.font = '700 24px Cairo, sans-serif';
    ctx.fillText('واتساب: ' + CFG.phone, W / 2, 1324);
    ctx.fillStyle = 'rgba(15,107,92,.5)'; ctx.font = '700 22px Cairo, sans-serif';
    ctx.fillText('«مع مستر جاد... هتلعب بالدراسات لعب»', W / 2, 1368);
  }
  $('#btn-download-cert') && $('#btn-download-cert').addEventListener('click', function () {
    sfx.tap();
    try {
      const cv = $('#cert-canvas');
      const url = cv.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url; a.download = 'شهادة-عباقرة-الدراسات-' + (S.name || 'بطل').replace(/\s+/g, '-') + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      toast('نزّلت الشهادة — تقدر تبعتها لمستر جاد على واتساب');
    } catch (e) { toast('مش قادر أنزّل الشهادة — خد سكرين شوت'); }
  });

  /* ---------- البداية والتسجيل ---------- */
  function initIntro() {
    $('#intro-mascot').innerHTML = mrGad(200);
    const has = S.name && (doneCount() > 0 || S.exam);
    $('#btn-resume').hidden = !has;
    renderResumeCard();
    if (has) $('#btn-start').textContent = 'امسح التقدم وابدأ من الأول';
  }
  $('#btn-start') && $('#btn-start').addEventListener('click', function () {
    sfx.tap();
    if (S.name && doneCount() > 0) {
      if (!confirm('متأكد؟ ده هيمسح كل تقدمك: المحطات والنجوم والأختام ونتيجة الامتحان.')) return;
      const name = S.name, avatar = S.avatar, sound = S.sound;
      S = blank(); S.name = name; S.avatar = avatar; S.sound = sound; S.started = true; save();
    }
    openSignup();
  });
  $('#btn-resume') && $('#btn-resume').addEventListener('click', function () {
    sfx.tap(); paintHud(); renderMap(); show('screen-map');
    speak('أهلاً بيك تاني يا ' + S.name + '! يلا نكمل البعثة.');
  });
  function openSignup() { paintCompanions(); $('#input-name').value = S.name || ''; show('screen-signup'); }
  function paintCompanions() {
    $('#companions').innerHTML = COMPANIONS.map(c =>
      '<div class="companion' + (S.avatar === c.id ? ' sel' : '') + '" data-a="' + c.id + '">' + c.svg +
      '<b>' + c.name + '</b><small>' + c.tag + '</small></div>').join('');
    $$('#companions .companion').forEach(function (el) {
      el.addEventListener('click', function () {
        S.avatar = +el.dataset.a; sfx.tap(); paintCompanions();
        speak('أنا ' + COMPANIONS[S.avatar].name + '، هكون معاك في البعثة.');
      });
    });
  }
  $('#btn-back-intro') && $('#btn-back-intro').addEventListener('click', function () { sfx.tap(); show('screen-intro'); });
  $('#btn-go') && $('#btn-go').addEventListener('click', function () {
    const v = ($('#input-name').value || '').trim().replace(/\s+/g, ' ');
    if (v.length < 3) {
      $('#name-hint').classList.add('bad');
      $('#name-hint').textContent = 'اكتب اسمك كامل (٣ حروف على الأقل) عشان يطلع على الشهادة.';
      $('#input-name').focus(); sfx.soft(); return;
    }
    $('#name-hint').classList.remove('bad');
    $('#name-hint').textContent = 'من ٣ حروف على الأقل، وممكن بالعربي أو الإنجليزي.';
    const prof = loadProfile(v);
    if (prof && normName(prof.name) !== normName(S.name)) { S = Object.assign(blank(), prof); S.name = v; S.started = true; save(); paintHud(); }
    else { S.name = v; S.started = true; save(); paintHud(); }
    pushNotif('أهلاً بيك يا ' + v + ' في بعثة الأطلس الأفريقي!');
    renderMap(); show('screen-map');
    speak('أهلاً بيك يا ' + v + ' في بعثة الأطلس الأفريقي! يلا نبدأ.');
  });
  $('#input-name') && $('#input-name').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('#btn-go').click(); });

  /* ---------- إشعارات / صوت / إزاي نلعب ---------- */
  $('#btn-bell') && $('#btn-bell').addEventListener('click', function () { sfx.tap(); renderNotifs(); $('#notif-panel').classList.remove('hidden'); });
  $('#btn-close-notif') && $('#btn-close-notif').addEventListener('click', function () { $('#notif-panel').classList.add('hidden'); });
  $('#btn-sound') && $('#btn-sound').addEventListener('click', function () {
    S.sound = !S.sound; save(); paintHud();
    if (!S.sound) hush(); else { sfx.tap(); toast('الصوت شغال'); }
  });
  $('#btn-howto') && $('#btn-howto').addEventListener('click', function () { sfx.tap(); $('#howto-modal').classList.remove('hidden'); });
  $('#btn-howto-close') && $('#btn-howto-close').addEventListener('click', function () { $('#howto-modal').classList.add('hidden'); });


  /* ---------- تشغيل ---------- */
  paintIcons(document);
  initIntro();
  paintHud();
})();
