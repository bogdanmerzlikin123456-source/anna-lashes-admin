/* ============================================================
   Студия Анны — панель управления
   ============================================================ */
(function () {
  'use strict';

  var API = 'https://anna-api-a.vercel.app';
  var SITE = 'https://bogdanmerzlikin123456-source.github.io/anna-lashes';
  var TOKEN_KEY = 'anna_admin_token';

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var state = {
    token: localStorage.getItem(TOKEN_KEY) || '',
    content: null,
    leads: [],
    filter: 'all',
    priceDraft: null,
    photoKey: null,
    photoData: null,
    photoDirty: false
  };

  /* ---------- данные по умолчанию ---------- */
  var DEFAULT_PRICES = [
    { name: 'Классика', note: '', price: '2 000' },
    { name: '2D', note: '', price: '2 000' },
    { name: '3D', note: '', price: '2 300' },
    { name: 'Мокрый эффект', note: '', price: '2 300' },
    { name: 'Цветные ресницы', note: '', price: '2 300' },
    { name: 'Голливуд', note: '', price: '2 500' },
    { name: 'Трендовые эффекты', note: '', price: '2 500' },
    { name: 'Креативное наращивание', note: '', price: '2 500' },
    { name: 'Русский мега-объём', note: 'ультратонкими ресницами', price: '2 500' },
    { name: 'Нижние ресницы', note: '', price: '800' },
    { name: 'Коррекция', note: '', price: '1 800' },
    { name: 'Снятие с наращиванием', note: '', price: '' },
    { name: 'Снятие без наращивания', note: '', price: '500' },
    { name: 'Фианиты, вставки, блёстки', note: '', price: '' },
    { name: '«Очень срочно»', note: 'вне записи', price: '+1 000' }
  ];

  var DEFAULT_TEXTS = {
    hero: 'Ресницы,\nкоторые делают\nпод тебя',
    lead: 'Анна Никулина — сертифицированный мастер и преподаватель с опытом больше 10 лет. Работаю на LED-технике и на клее: классика, объёмы, цветные ресницы, мега-объём. Изгиб и эффект подбираю под анатомию глаза, а не по шаблону.',
    phone: '+7 938 430-04-55',
    vk: 'https://vk.com/club236104684',
    address: 'Краснодар, район Мачуги',
    about: 'Сертифицированный мастер и преподаватель по наращиванию ресниц. Больше 10 лет в профессии, постоянное обучение новым техникам.\n\nРаботаю в кабинете с креслом-реклайнером: пока делаю ресницы, вы отдыхаете. Подбираю изгиб и длину под анатомию глаза — поэтому носка комфортная, а взгляд остаётся вашим, а не «как у всех».'
  };

  var PHOTO_SETS = [
    { id: 'hero', key: 'hero', file: 'hero-mobile.jpg', label: 'Главное' },
    { id: 'about', key: 'about', file: 'anna.jpg', label: 'Мастер' },
    { id: 'cabinet', key: 'cabinet', file: 'cabinet.jpg', label: 'Кабинет' }
  ];
  for (var wi = 1; wi <= 14; wi++) {
    var wn = (wi < 10 ? '0' : '') + wi;
    PHOTO_SETS.push({ id: 'work-' + wn, key: 'work-' + wn, file: 'work-' + wn + '.jpg', label: 'Работа ' + wi, group: 'works' });
  }
  for (var ri = 1; ri <= 4; ri++) {
    PHOTO_SETS.push({ id: 'room-' + ri, key: 'room-' + ri, file: 'room-' + ri + '.jpg', label: 'Кабинет ' + ri, group: 'works' });
  }
  ['burgundy', 'blue', 'violet', 'green'].forEach(function (c) {
    PHOTO_SETS.push({ id: 'color-' + c, key: 'color-' + c, file: 'color-' + c + '.jpg', label: c, group: 'works' });
  });

  /* ---------- утилиты ---------- */
  function api(path, opts) {
    opts = opts || {};
    var headers = { 'Content-Type': 'application/json' };
    if (state.token) headers.Authorization = 'Bearer ' + state.token;
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined
    }).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (!r.ok) {
          var err = new Error(j.error || ('HTTP ' + r.status));
          err.status = r.status;
          throw err;
        }
        return j;
      });
    });
  }

  var toastTimer = null;
  function toast(msg, isErr) {
    var el = $('#toast');
    el.textContent = msg;
    el.classList.toggle('err', !!isErr);
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2600);
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function fmtDate(ts) {
    var d = new Date(ts);
    var today = new Date();
    var same = d.toDateString() === today.toDateString();
    var time = d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' });
    if (same) return 'сегодня, ' + time;
    return d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' }) + ', ' + time;
  }

  /* ---------- вход ---------- */
  function initLogin() {
    var form = $('#loginForm');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var btn = $('#loginBtn');
      var pass = $('#pass').value.trim();
      var err = $('#loginErr');
      err.textContent = '';
      if (!pass) return;
      btn.disabled = true;
      btn.textContent = 'Проверяю…';
      api('/api/login', { method: 'POST', body: { password: pass } })
        .then(function (j) {
          state.token = j.token;
          localStorage.setItem(TOKEN_KEY, j.token);
          $('#login').classList.add('hidden');
          $('#app').classList.remove('hidden');
          boot();
        })
        .catch(function (e2) {
          err.textContent = e2.status === 401 ? 'Неверный пароль' : 'Нет связи с сервером. Попробуйте ещё раз.';
        })
        .then(function () {
          btn.disabled = false;
          btn.textContent = 'Войти';
        });
    });
  }

  function logout() {
    state.token = '';
    localStorage.removeItem(TOKEN_KEY);
    $('#app').classList.add('hidden');
    $('#login').classList.remove('hidden');
    $('#pass').value = '';
    $('#loginErr').textContent = '';
  }

  /* ---------- навигация ---------- */
  function showView(name) {
    $$('.view').forEach(function (v) { v.classList.toggle('on', v.id === 'view-' + name); });
    $$('.nav-btn').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-view') === name); });
    if (name === 'dash') renderDash();
    if (name === 'leads') renderLeads();
    if (name === 'price') renderPrice();
    if (name === 'texts') renderTexts();
    if (name === 'photos') renderPhotos();
    if (name === 'settings') renderSettings();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function initNav() {
    $$('.nav-btn').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-view')); });
    });
    $$('[data-goto]').forEach(function (b) {
      b.addEventListener('click', function () { showView(b.getAttribute('data-goto')); });
    });
    $('#exitBtn').addEventListener('click', logout);
    $('#logoutBtn').addEventListener('click', logout);
  }

  /* ---------- загрузка ---------- */
  function loadContent() {
    return api('/api/content').then(function (j) {
      state.content = j.content || {};
      var c = state.content;
      if (!Array.isArray(c.prices) || !c.prices.length) c.prices = DEFAULT_PRICES.map(function (p) { return { name: p.name, note: p.note, price: p.price }; });
      c.texts = Object.assign({}, DEFAULT_TEXTS, c.texts || {});
      c.photos = c.photos || {};
      state.priceDraft = c.prices.map(function (p) { return { name: p.name, note: p.note || '', price: p.price || '' }; });
    });
  }

  function loadLeads() {
    return api('/api/leads').then(function (j) {
      state.leads = j.leads || [];
    }).catch(function (e) {
      if (e.status === 401) { logout(); throw e; }
      state.leads = [];
    });
  }

  function boot() {
    Promise.all([loadContent(), loadLeads()]).then(function () {
      renderDash();
      renderPhotos();
      var badge = $('#newBadge');
      var n = state.leads.filter(function (l) { return !l.done; }).length;
      badge.textContent = n;
      badge.classList.toggle('hidden', !n);
    }).catch(function () {
      toast('Не удалось загрузить данные', true);
    });
  }

  /* ---------- обзор ---------- */
  function renderDash() {
    var c = state.content || {};
    var leads = state.leads || [];
    var now = new Date();
    $('#today').textContent = now.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });

    $('#statAll').textContent = leads.length;
    $('#statNew').textContent = leads.filter(function (l) { return !l.done; }).length;
    $('#statToday').textContent = leads.filter(function (l) {
      return new Date(l.ts).toDateString() === now.toDateString();
    }).length;
    $('#statPrice').textContent = (c.prices || []).length;

    var box = $('#dashLeads');
    if (!leads.length) {
      box.innerHTML = '<div class="dash-empty">Заявки появятся здесь, как только клиент заполнит форму на сайте.</div>';
      return;
    }
    box.innerHTML = leads.slice(0, 5).map(function (l) {
      var initials = (l.name || '?').trim().split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
      return '<div class="dlead">' +
        '<div class="dlead-av">' + esc(initials) + '</div>' +
        '<div class="dlead-txt"><b>' + esc(l.name) + '</b><i>' + esc(l.service || 'Услуга не указана') + ' · ' + esc(l.phone) + '</i></div>' +
        '<div class="dlead-time">' + esc(fmtDate(l.ts)) + '</div>' +
        '</div>';
    }).join('');
  }

  /* ---------- заявки ---------- */
  function renderLeads() {
    var all = state.leads || [];
    var list = all.filter(function (l) {
      if (state.filter === 'new') return !l.done;
      if (state.filter === 'done') return !!l.done;
      return true;
    });

    $('#cntAll').textContent = all.length;
    $('#cntNew').textContent = all.filter(function (l) { return !l.done; }).length;
    $('#cntDone').textContent = all.filter(function (l) { return !!l.done; }).length;

    var body = $('#leadsBody');
    var empty = $('#leadsEmpty');
    if (!list.length) {
      body.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    empty.classList.add('hidden');

    body.innerHTML = list.map(function (l) {
      var phoneClean = String(l.phone || '').replace(/[^\d+]/g, '');
      return '<tr class="' + (l.done ? 'is-done' : '') + '">' +
        '<td class="lead-name"><b>' + esc(l.name) + '</b>' +
          '<a href="tel:' + esc(phoneClean) + '">' + esc(l.phone) + '</a></td>' +
        '<td class="lead-serv">' + esc(l.service || '—') + '<i>' + esc(l.date || '') + '</i></td>' +
        '<td class="lead-date">' + esc(fmtDate(l.ts)) + '</td>' +
        '<td class="lead-comm">' + esc(l.comment || '—') + '</td>' +
        '<td><span class="status ' + (l.done ? 'done' : '') + '">' + (l.done ? 'обработана' : 'новая') + '</span></td>' +
        '<td><div class="lead-acts">' +
          '<a class="icon-btn" href="tel:' + esc(phoneClean) + '" title="Позвонить">' +
            '<svg viewBox="0 0 24 24"><path d="M6 4h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4a2 2 0 01-2 2A16 16 0 014 6a2 2 0 012-2z"/></svg></a>' +
          '<button class="icon-btn ok" data-done="' + l._i + '" title="Отметить обработанной">' +
            '<svg viewBox="0 0 24 24"><path d="M5 12l5 5 9-10"/></svg></button>' +
        '</div></td>' +
      '</tr>';
    }).join('');

    $$('[data-done]').forEach(function (b) {
      b.addEventListener('click', function () {
        var i = b.getAttribute('data-done');
        api('/api/leads?done=' + i, { method: 'POST' }).then(function () {
          return loadLeads();
        }).then(function () {
          renderLeads();
          renderDash();
          var n = state.leads.filter(function (l) { return !l.done; }).length;
          $('#newBadge').textContent = n;
          $('#newBadge').classList.toggle('hidden', !n);
          toast('Готово');
        }).catch(function () { toast('Не сохранилось', true); });
      });
    });
  }

  function initLeads() {
    $$('.tab').forEach(function (t) {
      t.addEventListener('click', function () {
        $$('.tab').forEach(function (x) { x.classList.remove('on'); });
        t.classList.add('on');
        state.filter = t.getAttribute('data-filter');
        renderLeads();
      });
    });
    $('#refreshBtn').addEventListener('click', function () {
      loadLeads().then(function () { renderLeads(); renderDash(); toast('Обновлено'); });
    });
    $('#csvBtn').addEventListener('click', function () {
      if (!state.leads.length) return toast('Заявок нет', true);
      var rows = [['Имя', 'Телефон', 'Услуга', 'Дата', 'Комментарий', 'Получена', 'Статус']];
      state.leads.forEach(function (l) {
        rows.push([l.name, l.phone, l.service || '', l.date || '', l.comment || '', fmtDate(l.ts), l.done ? 'обработана' : 'новая']);
      });
      var csv = '\ufeff' + rows.map(function (r) {
        return r.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(';');
      }).join('\r\n');
      var blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = 'заявки-анна-' + new Date().toISOString().slice(0, 10) + '.csv';
      a.click();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    });
  }

  /* ---------- прайс ---------- */
  function renderPrice() {
    var box = $('#priceRows');
    box.innerHTML = state.priceDraft.map(function (p, i) {
      return '<div class="price-row" data-i="' + i + '">' +
        '<div><input class="pr-name" value="' + esc(p.name) + '" placeholder="Название услуги">' +
          '<input class="pr-note" value="' + esc(p.note) + '" placeholder="Примечание (не обязательно)"></div>' +
        '<input class="pr-price" value="' + esc(p.price) + '" placeholder="бесплатно">' +
        '<button class="pr-del" title="Удалить">×</button>' +
      '</div>';
    }).join('');

    $$('#priceRows .price-row').forEach(function (row) {
      var i = parseInt(row.getAttribute('data-i'), 10);
      $('.pr-name', row).addEventListener('input', function (e) { state.priceDraft[i].name = e.target.value; });
      $('.pr-note', row).addEventListener('input', function (e) { state.priceDraft[i].note = e.target.value; });
      $('.pr-price', row).addEventListener('input', function (e) { state.priceDraft[i].price = e.target.value; });
      $('.pr-del', row).addEventListener('click', function () {
        state.priceDraft.splice(i, 1);
        renderPrice();
      });
    });
  }

  function initPrice() {
    $('#priceAdd').addEventListener('click', function () {
      state.priceDraft.push({ name: '', note: '', price: '' });
      renderPrice();
      var rows = $$('#priceRows .price-row');
      var last = rows[rows.length - 1];
      if (last) $('.pr-name', last).focus();
    });
    $('#priceReset').addEventListener('click', function () {
      if (!confirm('Вернуть исходный прайс? Текущие изменения не сохранятся.')) return;
      state.priceDraft = DEFAULT_PRICES.map(function (p) { return { name: p.name, note: p.note, price: p.price }; });
      renderPrice();
    });
    $('#priceSave').addEventListener('click', function () {
      var clean = state.priceDraft
        .filter(function (p) { return String(p.name).trim(); })
        .map(function (p) { return { name: String(p.name).trim(), note: String(p.note).trim(), price: String(p.price).trim() }; });
      if (!clean.length) return toast('Добавьте хотя бы одну услугу', true);
      saveContent({ prices: clean }).then(function () {
        state.content.prices = clean;
        toast('Прайс сохранён — на сайте уже обновлено');
      });
    });
  }

  function saveContent(patch) {
    var next = Object.assign({}, state.content, patch);
    next.updatedAt = new Date().toISOString();
    return api('/api/content', { method: 'POST', body: { content: next } }).then(function () {
      state.content = next;
    }).catch(function (e) {
      if (e.status === 401) logout();
      toast('Не сохранилось. Проверьте связь.', true);
      throw e;
    });
  }

  /* ---------- тексты ---------- */
  function renderTexts() {
    var t = (state.content && state.content.texts) || DEFAULT_TEXTS;
    $('#tHero').value = t.hero || '';
    $('#tLead').value = t.lead || '';
    $('#tPhone').value = t.phone || '';
    $('#tVk').value = t.vk || '';
    $('#tAddress').value = t.address || '';
    $('#tAbout').value = t.about || '';
  }

  function initTexts() {
    $('#textsSave').addEventListener('click', function () {
      var texts = {
        hero: $('#tHero').value.trim(),
        lead: $('#tLead').value.trim(),
        phone: $('#tPhone').value.trim(),
        vk: $('#tVk').value.trim(),
        address: $('#tAddress').value.trim(),
        about: $('#tAbout').value.trim()
      };
      saveContent({ texts: texts }).then(function () {
        toast('Тексты сохранены');
      });
    });
  }

  /* ---------- фото ---------- */
  function photoUrl(set) {
    var c = state.content || {};
    if (c.photos && c.photos[set.key]) {
      return API + '/api/photo?key=' + encodeURIComponent(set.key) + '&v=' + encodeURIComponent(c.updatedAt || '1');
    }
    return SITE + '/assets/' + set.file;
  }

  function renderPhotos() {
    var map = { hero: 'heroSlots', about: 'heroSlots', cabinet: 'roomSlots' };
    var groups = { heroSlots: [], workSlots: [], roomSlots: [] };
    PHOTO_SETS.forEach(function (set) {
      var g = map[set.id] || (set.group === 'works' ? 'workSlots' : 'roomSlots');
      groups[g].push(set);
    });

    Object.keys(groups).forEach(function (gid) {
      var box = $('#' + gid);
      if (!box) return;
      box.innerHTML = groups[gid].map(function (set) {
        var custom = state.content.photos && state.content.photos[set.key];
        return '<div class="slot ' + (custom ? 'slot-custom' : '') + '" data-key="' + set.key + '">' +
          '<img src="' + photoUrl(set) + '" alt="' + esc(set.label) + '" loading="lazy">' +
          '<span class="slot-tag">' + esc(set.label) + '</span>' +
          '<div class="slot-ov"><svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5M4 17v2h16v-2"/></svg><b>Заменить</b></div>' +
        '</div>';
      }).join('');
    });

    $$('.slot').forEach(function (el) {
      el.addEventListener('click', function () { openPhoto(el.getAttribute('data-key')); });
    });
  }

  function openPhoto(key) {
    var set = PHOTO_SETS.filter(function (s) { return s.key === key; })[0];
    if (!set) return;
    state.photoKey = key;
    state.photoData = null;
    state.photoDirty = false;
    $('#modalTitle').textContent = 'Фото: ' + set.label;
    $('#modalSub').textContent = 'Выберите файл — он сожмётся и сохранится.';
    $('#dropper').classList.remove('hidden');
    $('#preview').classList.add('hidden');
    $('#modalSave').disabled = true;
    $('#modalReset').style.visibility = (state.content.photos && state.content.photos[key]) ? 'visible' : 'hidden';
    $('#modal').classList.remove('hidden');
  }

  function closePhoto() {
    $('#modal').classList.add('hidden');
    $('#fileInput').value = '';
    state.photoData = null;
  }

  function compress(file) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var max = 1400;
        var w = img.width, h = img.height;
        if (Math.max(w, h) > max) {
          var k = max / Math.max(w, h);
          w = Math.round(w * k);
          h = Math.round(h * k);
        }
        var canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        var ctx = canvas.getContext('2d');
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, 0, 0, w, h);
        var q = 0.84;
        var data = canvas.toDataURL('image/jpeg', q);
        while (data.length > 780000 && q > 0.5) {
          q -= 0.06;
          data = canvas.toDataURL('image/jpeg', q);
        }
        resolve({ data: data, w: w, h: h, kb: Math.round(data.length * 0.75 / 1024) });
      };
      img.onerror = reject;
      img.src = url;
    });
  }

  function handleFile(file) {
    if (!file || !/^image\//.test(file.type)) return toast('Нужен файл изображения', true);
    compress(file).then(function (res) {
      state.photoData = res.data;
      state.photoDirty = true;
      $('#previewImg').src = res.data;
      $('#previewMeta').innerHTML = res.w + ' × ' + res.h + ' px<br>~' + res.kb + ' КБ после сжатия';
      $('#preview').classList.remove('hidden');
      $('#dropper').classList.add('hidden');
      $('#modalSave').disabled = false;
    }).catch(function () {
      toast('Не удалось прочитать файл', true);
    });
  }

  function initPhotos() {
    var drop = $('#dropper');
    drop.addEventListener('click', function () { $('#fileInput').click(); });
    $('#fileInput').addEventListener('change', function (e) { handleFile(e.target.files[0]); });
    ['dragenter', 'dragover'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.add('over'); });
    });
    ['dragleave', 'drop'].forEach(function (ev) {
      drop.addEventListener(ev, function (e) { e.preventDefault(); drop.classList.remove('over'); });
    });
    drop.addEventListener('drop', function (e) {
      if (e.dataTransfer.files && e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
    });
    $('#modalX').addEventListener('click', closePhoto);
    $('#modal').addEventListener('click', function (e) { if (e.target === $('#modal')) closePhoto(); });

    $('#modalSave').addEventListener('click', function () {
      if (!state.photoData) return;
      var btn = $('#modalSave');
      btn.disabled = true;
      btn.textContent = 'Сохраняю…';
      api('/api/photo', { method: 'POST', body: { key: state.photoKey, data: state.photoData } })
        .then(function () {
          state.content.photos = state.content.photos || {};
          state.content.photos[state.photoKey] = true;
          return saveContent({ photos: state.content.photos });
        })
        .then(function () {
          closePhoto();
          renderPhotos();
          toast('Фото обновлено на сайте');
        })
        .catch(function (e) {
          if (e.status === 401) logout();
          toast(e.status === 413 ? 'Файл слишком большой' : 'Не сохранилось', true);
        })
        .then(function () {
          btn.disabled = false;
          btn.textContent = 'Сохранить фото';
        });
    });

    $('#modalReset').addEventListener('click', function () {
      if (!confirm('Вернуть исходное фото?')) return;
      api('/api/photo', { method: 'POST', body: { key: state.photoKey, data: null } })
        .then(function () {
          if (state.content.photos) delete state.content.photos[state.photoKey];
          return saveContent({ photos: state.content.photos || {} });
        })
        .then(function () {
          closePhoto();
          renderPhotos();
          toast('Исходное фото возвращено');
        })
        .catch(function () { toast('Не получилось', true); });
    });
  }

  /* ---------- настройки ---------- */
  function renderSettings() {
    $('#apiHost').textContent = API.replace('https://', '');
    var d = $('#apiDot');
    d.className = 'dot ' + (state.content ? 'ok' : '');
    var up = state.content && state.content.updatedAt;
    $('#lastSave').textContent = up ? new Date(up).toLocaleString('ru-RU') : 'ещё не сохраняли';
  }

  /* ---------- старт ---------- */
  function start() {
    initLogin();
    initNav();
    initLeads();
    initPrice();
    initTexts();
    initPhotos();

    if (state.token) {
      $('#login').classList.add('hidden');
      $('#app').classList.remove('hidden');
      boot();
    }
  }

  document.addEventListener('DOMContentLoaded', start);
})();
