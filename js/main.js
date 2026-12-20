/*
 * Sherlock's Pub. Логика страницы.
 * Классический скрипт без сборки: страница открывается двойным щелчком по index.html.
 * Все данные берутся из js/data.js (window.SHERLOCK).
 */
(function () {
  'use strict';

  var D = window.SHERLOCK;
  if (!D) return;

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var el = function (tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  };
  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------ Время ------------------------------ */
  // Ресторан живёт по московскому времени (UTC+3, без перехода на летнее).
  function moscowNow() {
    var t = new Date(Date.now() + 3 * 3600 * 1000);
    return {
      day: t.getUTCDay(),
      minutes: t.getUTCHours() * 60 + t.getUTCMinutes(),
      iso: t.toISOString().slice(0, 10),
    };
  }
  function toMin(hhmm) { var p = hhmm.split(':'); return +p[0] * 60 + +p[1]; }
  function fromMin(min) {
    min = ((min % 1440) + 1440) % 1440;
    var h = Math.floor(min / 60), m = min % 60;
    return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m;
  }
  function hoursFor(day) {
    for (var i = 0; i < D.hours.length; i++) if (D.hours[i].day === day) return D.hours[i];
    return { day: day, closed: true };
  }
  function closesAfterMidnight(h) { return !h.closed && toMin(h.close) <= toMin(h.open); }

  var DAY_ACC = ['в воскресенье', 'в понедельник', 'во вторник', 'в среду', 'в четверг', 'в пятницу', 'в субботу'];
  var MONTH_GEN = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];

  function nextOpen(fromDay) {
    for (var k = 1; k <= 7; k++) {
      var h = hoursFor((fromDay + k) % 7);
      if (!h.closed) return { offset: k, hours: h };
    }
    return null;
  }

  function currentStatus() {
    var now = moscowNow();
    var today = hoursFor(now.day);
    var yesterday = hoursFor((now.day + 6) % 7);

    if (closesAfterMidnight(yesterday) && now.minutes < toMin(yesterday.close)) {
      return { open: true, text: 'Открыто до ' + yesterday.close };
    }
    if (!today.closed) {
      var from = toMin(today.open);
      var till = closesAfterMidnight(today) ? 1440 : toMin(today.close);
      if (now.minutes >= from && now.minutes < till) return { open: true, text: 'Открыто до ' + today.close };
      if (now.minutes < from) return { open: false, text: 'Откроемся сегодня в ' + today.open };
    }
    var next = nextOpen(now.day);
    if (!next) return { open: false, text: 'Сейчас закрыто' };
    var when = next.offset === 1 ? 'завтра' : DAY_ACC[next.hours.day];
    return { open: false, text: 'Сейчас закрыто, откроемся ' + when + ' в ' + next.hours.open };
  }

  function paintStatus() {
    var s = currentStatus();
    $$('[data-status]').forEach(function (node) {
      node.setAttribute('data-open', s.open ? 'true' : 'false');
      var t = $('[data-status-text]', node);
      if (t) t.textContent = s.text;
    });
  }

  /* ------------------------------ Контакты из данных ------------------------------ */
  function bindContacts() {
    $$('[data-phone]').forEach(function (a) { a.href = D.phone.href; a.textContent = D.phone.label; });
    $$('[data-phone-dock]').forEach(function (a) { a.href = D.phone.href; });
    $$('[data-banquet-phone]').forEach(function (a) { a.href = D.banquetPhone.href; a.textContent = D.banquetPhone.label; });
    $$('[data-banquet-wa]').forEach(function (a) { a.href = D.banquetPhone.whatsapp; });
    $$('[data-map]').forEach(function (a) { a.href = D.mapUrl; });
    $$('[data-vk]').forEach(function (a) { a.href = D.vk.href; });
    $$('[data-address]').forEach(function (n) { n.textContent = D.address; });
    $$('[data-city]').forEach(function (n) { n.textContent = D.city; });
    $$('[data-address-note]').forEach(function (n) { n.textContent = D.addressNote; });
    $$('[data-rating-value]').forEach(function (n) { n.textContent = D.rating.value; });
    $$('[data-rating-count]').forEach(function (n) { n.textContent = D.rating.count; });
    $$('[data-rating-url]').forEach(function (a) { a.href = D.rating.url; });
    if (D.demo) {
      var strip = $('#demo-strip');
      if (strip) {
        strip.hidden = false;
        var fit = function () { document.documentElement.style.setProperty('--demo-h', strip.offsetHeight + 'px'); };
        fit();
        window.addEventListener('resize', fit);
      }
      var foot = $('#foot-demo'); if (foot) foot.hidden = false;
    }
  }

  /* ------------------------------ Витраж ------------------------------ */
  // Рисунок бордюра: зелёное поле с редкими цветными вставками, как в окнах зала.
  var STRIP = ['em', 'am', 'em', 'em', 'ru', 'em', 'or', 'em', 'em', 'am', 'em', 'ru', 'em', 'em', 'or', 'em', 'am', 'em'];

  function fillStrips() {
    $$('[data-strip]').forEach(function (strip, s) {
      var frag = document.createDocumentFragment();
      for (var i = 0; i < STRIP.length; i++) {
        var pane = el('span', 'pane g-' + STRIP[(i + s * 5) % STRIP.length]);
        pane.style.setProperty('--i', (i * 0.6 + s * 3).toFixed(1));
        frag.appendChild(pane);
      }
      strip.appendChild(frag);
    });
    // Буквы зажигаются по порядку чтения, табличка последней.
    $$('#glass .word .pane').forEach(function (pane, i) { pane.style.setProperty('--i', 6 + i * 2.2); });
    var sign = $('#glass .sign'); if (sign) sign.style.setProperty('--i', 34);
    // В подвале бордюр горит всегда.
    $$('.foot .pane').forEach(function (pane) { pane.classList.add('is-lit'); pane.style.setProperty('--i', 0); });
  }

  function initWindow() {
    var win = $('#top'), sw = $('#switch'), glass = $('#glass');
    if (!win || !sw) return;
    var label = $('[data-switch-label]', sw);

    function setLit(on) {
      win.setAttribute('data-lit', on ? 'true' : 'false');
      sw.setAttribute('aria-pressed', on ? 'true' : 'false');
      if (label) label.textContent = on ? 'Погасить свет' : 'Зажечь свет';
    }
    sw.addEventListener('click', function () {
      // Повторное включение быстрее первого: без долгой волны по стёклам.
      win.classList.add('is-quick');
      setLit(win.getAttribute('data-lit') !== 'true');
    });

    if (reduceMotion) setLit(true);
    else window.setTimeout(function () { setLit(true); }, 350);

    // Лампа за стеклом идёт за курсором.
    if (glass && window.matchMedia('(hover: hover)').matches && !reduceMotion) {
      var raf = 0, px = 50, py = 38;
      glass.addEventListener('pointermove', function (e) {
        var r = glass.getBoundingClientRect();
        px = ((e.clientX - r.left) / r.width) * 100;
        py = ((e.clientY - r.top) / r.height) * 100;
        if (raf) return;
        raf = window.requestAnimationFrame(function () {
          raf = 0;
          glass.style.setProperty('--mx', px.toFixed(1) + '%');
          glass.style.setProperty('--my', py.toFixed(1) + '%');
        });
      });
    }
  }

  /* ------------------------------ Меню ------------------------------ */
  var NBSP = '\u00a0';
  function money(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, NBSP) + NBSP + '₽'; }
  function priceLabel(p) { return typeof p === 'number' ? money(p) : String(p) + NBSP + '₽'; }
  function norm(s) { return String(s || '').toLowerCase().replace(/ё/g, 'е'); }

  var menuState = { tab: 'kitchen', cat: '', query: '' };

  function initMenu() {
    var list = $('#menu-list'), cats = $('#menu-cats'), search = $('#menu-search'), foot = $('#menu-foot');
    var tabs = $$('[data-tab]');
    if (!list || !cats) return;
    menuState.cat = D.kitchen[0].id;

    function itemNode(it) {
      var item = el('div', 'item');
      var top = el('div', 'item__top');
      top.appendChild(el('span', 'item__name', it[0]));
      top.appendChild(el('span', 'item__dots'));
      top.appendChild(el('span', 'item__price', priceLabel(it[1])));
      item.appendChild(top);
      var extra = [it[2], it[3]].filter(Boolean).join('. ');
      if (extra) item.appendChild(el('p', 'item__desc', extra));
      return item;
    }

    function groupNode(cat, items) {
      var group = el('section', 'group');
      var title = el('div', 'group__title');
      title.appendChild(el('h3', '', cat.title));
      if (cat.note) title.appendChild(el('span', '', cat.note));
      group.appendChild(title);
      var wrap = el('div', 'items');
      items.forEach(function (it) { wrap.appendChild(itemNode(it)); });
      group.appendChild(wrap);
      return group;
    }

    function renderCats() {
      cats.textContent = '';
      var source = D[menuState.tab];
      source.concat([{ id: 'all', title: 'Всё сразу' }]).forEach(function (cat) {
        var b = el('button', '', cat.title);
        b.type = 'button';
        b.setAttribute('aria-pressed', !menuState.query && menuState.cat === cat.id ? 'true' : 'false');
        b.addEventListener('click', function () {
          menuState.cat = cat.id;
          if (menuState.query) { menuState.query = ''; search.value = ''; }
          render();
        });
        cats.appendChild(b);
      });
    }

    function render() {
      renderCats();
      list.textContent = '';
      var q = norm(menuState.query.trim());
      var frag = document.createDocumentFragment();
      var found = 0;

      if (q) {
        // Поиск идёт сразу по кухне и бару.
        D.kitchen.concat(D.bar).forEach(function (cat) {
          var items = cat.items.filter(function (it) { return norm(it[0] + ' ' + (it[2] || '') + ' ' + (it[3] || '')).indexOf(q) > -1; });
          if (items.length) { found += items.length; frag.appendChild(groupNode(cat, items)); }
        });
        if (!found) {
          frag.appendChild(el('p', 'list__empty', 'По запросу «' + menuState.query.trim() + '» ничего нет. Попробуйте другое слово, например «стейк» или «виски».'));
        }
      } else {
        D[menuState.tab].forEach(function (cat) {
          if (menuState.cat !== 'all' && menuState.cat !== cat.id) return;
          frag.appendChild(groupNode(cat, cat.items));
        });
      }
      list.appendChild(frag);

      tabs.forEach(function (t) {
        var on = !q && t.getAttribute('data-tab') === menuState.tab;
        t.setAttribute('aria-selected', on ? 'true' : 'false');
        t.tabIndex = t.getAttribute('data-tab') === menuState.tab ? 0 : -1;
      });
      list.setAttribute('aria-labelledby', 'tab-' + menuState.tab);
      if (foot) {
        foot.textContent = menuState.tab === 'bar' && !q
          ? 'Карта бара приведена для информации о напитках в зале. 18+. Чрезмерное употребление алкоголя вредит вашему здоровью.'
          : 'Вес и состав блюд указаны по меню ресторана. Об аллергенах спросите официанта.';
      }
    }

    function setTab(name, focus) {
      menuState.tab = name;
      menuState.cat = D[name][0].id;
      menuState.query = '';
      if (search) search.value = '';
      render();
      if (focus) { var t = $('[data-tab="' + name + '"]'); if (t) t.focus(); }
    }

    tabs.forEach(function (t) {
      t.addEventListener('click', function () { setTab(t.getAttribute('data-tab')); });
      t.addEventListener('keydown', function (e) {
        if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
        e.preventDefault();
        setTab(menuState.tab === 'kitchen' ? 'bar' : 'kitchen', true);
      });
    });
    if (search) search.addEventListener('input', function () { menuState.query = search.value; render(); });

    render();

    // Лента с фото блюд.
    var track = $('#plates');
    $$('[data-plates]').forEach(function (b) {
      b.addEventListener('click', function () {
        if (!track) return;
        track.scrollBy({ left: +b.getAttribute('data-plates') * track.clientWidth * 0.7, behavior: reduceMotion ? 'auto' : 'smooth' });
      });
    });
  }

  /* ------------------------------ Метод дедукции ------------------------------ */
  function findItem(name) {
    var all = D.kitchen.concat(D.bar);
    for (var i = 0; i < all.length; i++) {
      for (var j = 0; j < all[i].items.length; j++) if (all[i].items[j][0] === name) return all[i].items[j];
    }
    return null;
  }
  // У разливного пива две цены, «0,3 / 0,5 л»: для расчёта берём большую порцию.
  function priceNumber(p) {
    if (typeof p === 'number') return p;
    var nums = String(p).match(/\d+/g);
    return nums ? +nums[nums.length - 1] : 0;
  }

  var WHY_FOOD = {
    meat: 'Вы за мясом. Значит, начинаем с углей: стейки и шашлык здесь жарят на огне.',
    fish: 'Вы за рыбой. Значит, идём от холодной нарезки к грилю.',
    beer: 'Вы пришли к пиву. Значит, на стол всё, что удобно брать руками.',
    light: 'Вы хотите поужинать легко. Значит, салаты, суп и ничего лишнего.',
  };
  var SEAT = {
    2: 'Двоим хватит стола в основном зале.',
    4: 'Вчетвером удобно на диванах в основном зале. Если хочется бильярда, берите VIP-комнату: 600 ₽ в час.',
    8: 'Большой компании стол лучше бронировать заранее. VIP-комната с бильярдом стоит 600 ₽ в час.',
  };

  function initDeduction() {
    var form = $('#deduce-form'), out = $('#verdict');
    if (!form || !out || !D.deduction) return;

    function pick() {
      var get = function (name) { var c = $('input[name="' + name + '"]:checked', form); return c ? c.value : ''; };
      return { size: +get('size') || 2, food: get('food') || 'meat', drink: get('drink') || 'beer' };
    }

    function compose(p) {
      var f = D.deduction.food[p.food], d = D.deduction.drink[p.drink];
      var rows = [];
      var add = function (name, qty, unit) {
        if (!name || !qty) return;
        var it = findItem(name);
        if (!it) return;
        rows.push({ name: name, qty: qty, unit: unit || '', sum: priceNumber(it[1]) * qty });
      };
      if (p.size === 2) {
        add(f.share[0], 1);
        add(f.main[0], 1); add(f.main[1], 1);
        add(f.side[0], 1);
      } else if (p.size === 4) {
        add(f.share[0], 1); add(f.share[1], 1);
        f.main.forEach(function (m) { add(m, 1); });
        add(f.side[0], 2);
      } else {
        add(f.big[0], 1);
        add(f.share[0], 2); add(f.share[1], 2);
        f.main.forEach(function (m) { add(m, 2); });
        add(f.side[0], 2); add(f.side[1], 2);
      }
      add(d.item, d.perTwo ? p.size / 2 : p.size, d.unit);
      return rows;
    }

    function render() {
      var p = pick();
      var rows = compose(p);
      var total = rows.reduce(function (s, r) { return s + r.sum; }, 0);
      var each = Math.round(total / p.size / 50) * 50;

      out.textContent = '';
      out.appendChild(el('h3', '', 'Элементарно'));
      out.appendChild(el('p', 'verdict__why', WHY_FOOD[p.food]));

      var ul = el('ul');
      rows.forEach(function (r) {
        var li = el('li');
        li.appendChild(el('span', '', r.name));
        if (r.qty > 1) li.appendChild(el('i', '', '× ' + r.qty));
        li.appendChild(el('b', '', money(r.sum)));
        ul.appendChild(li);
      });
      out.appendChild(ul);

      var sum = el('p', 'verdict__sum');
      sum.appendChild(el('span', '', 'Примерно ' + money(each) + ' на человека'));
      sum.appendChild(el('strong', '', money(total)));
      out.appendChild(sum);
      out.appendChild(el('p', 'verdict__seat', SEAT[p.size] + ' Это подсказка, а не заказ: цены взяты из меню 2024 года.'));

      var cta = el('a', 'btn btn--em', 'Забронировать под этот ужин');
      cta.href = '#booking';
      cta.addEventListener('click', function () {
        var guests = $('#b-guests'), note = $('#b-note');
        if (guests) guests.value = p.size;
        if (note && !note.value.trim()) {
          note.value = 'Хотим заказать: ' + rows.map(function (r) { return r.name + (r.qty > 1 ? ' × ' + r.qty : ''); }).join(', ') + '.';
        }
      });
      out.appendChild(cta);
    }

    form.addEventListener('change', render);
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    render();
  }

  /* ------------------------------ Неделя ------------------------------ */
  var DAY_GLASS = { 3: 'g-em', 4: 'g-em', 5: 'g-am', 6: 'g-ru' };

  function initWeek() {
    var days = $('#days');
    var now = moscowNow();
    if (days) {
      D.hours.forEach(function (h, i) {
        var li = el('li', 'day pane ' + (h.closed ? 'day--closed g-em' : (DAY_GLASS[h.day] || 'g-em')));
        li.style.setProperty('--i', i * 3);
        if (!h.closed) li.setAttribute('data-open-day', '');
        var name = el('span', 'day__name', h.short);
        name.setAttribute('aria-hidden', 'true');
        li.appendChild(name);
        li.appendChild(el('span', 'visually-hidden', h.name + '.'));
        if (h.day === now.day) li.appendChild(el('span', 'day__today', 'сегодня'));
        if (h.closed) {
          li.appendChild(el('span', 'day__hours', 'Выходной'));
        } else {
          li.appendChild(el('span', 'day__hours', h.open + '–' + h.close));
          li.appendChild(el('span', 'day__small', 'Кухня до ' + h.kitchen));
          (D.weekly[h.day] || []).forEach(function (ev) {
            var p = el('p', 'day__event');
            p.appendChild(el('b', '', ev.time + ' ' + ev.title));
            if (ev.note) p.appendChild(document.createTextNode(ev.note));
            li.appendChild(p);
          });
        }
        days.appendChild(li);
      });

      // Рабочие дни загораются, когда лента появляется на экране.
      var light = function () { $$('[data-open-day]', days).forEach(function (d) { d.classList.add('is-lit'); }); };
      if ('IntersectionObserver' in window && !reduceMotion) {
        var io = new IntersectionObserver(function (entries) {
          if (entries.some(function (e) { return e.isIntersecting; })) { light(); io.disconnect(); }
        }, { threshold: 0.35 });
        io.observe(days);
      } else light();
    }

    var offers = $('#offers');
    if (offers) {
      D.offers.forEach(function (o) {
        var li = el('li');
        li.appendChild(el('b', '', o.value));
        li.appendChild(el('h3', '', o.title));
        li.appendChild(el('p', '', o.text));
        offers.appendChild(li);
      });
    }

    var tbody = $('#hours tbody');
    if (tbody) {
      D.hours.forEach(function (h) {
        var tr = el('tr', (h.day === now.day ? 'is-today ' : '') + (h.closed ? 'is-closed' : ''));
        tr.appendChild(el('td', '', h.name));
        tr.appendChild(el('td', '', h.closed ? 'выходной' : h.open + '–' + h.close));
        tbody.appendChild(tr);
      });
    }
  }

  /* ------------------------------ Бронь ------------------------------ */
  var PLACE = { hall: 'основной зал', vip: 'VIP-комната с бильярдом', banquet: 'банкет, весь зал' };

  function initBooking() {
    var form = $('#booking-form'), ticket = $('#ticket');
    if (!form || !ticket) return;
    var date = $('#b-date'), time = $('#b-time'), guests = $('#b-guests');
    var name = $('#b-name'), phone = $('#b-phone'), note = $('#b-note');
    var hint = $('#b-date-hint'), error = $('#b-error');
    var tText = $('#ticket-text'), tCall = $('#ticket-call'), tVk = $('#ticket-vk'), tWa = $('#ticket-wa');
    var tState = $('#ticket-state'), tEdit = $('#ticket-edit');

    var now = moscowNow();
    function parseISO(iso) { var p = iso.split('-'); return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2])); }
    function addDays(iso, n) { var d = parseISO(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }
    function humanDate(iso) {
      var d = parseISO(iso);
      return hoursFor(d.getUTCDay()).name.toLowerCase() + ', ' + d.getUTCDate() + ' ' + MONTH_GEN[d.getUTCMonth()];
    }
    function slotsFor(iso) {
      var h = hoursFor(parseISO(iso).getUTCDay());
      if (h.closed) return [];
      var from = toMin(h.open);
      var till = (closesAfterMidnight(h) ? toMin(h.close) + 1440 : toMin(h.close)) - 60; // последний стол за час до закрытия
      var out = [];
      for (var m = from; m <= till; m += 30) {
        if (iso === now.iso && m < now.minutes + 30) continue;
        out.push(fromMin(m));
      }
      return out;
    }
    function firstBookable() {
      for (var k = 0; k < 14; k++) { var iso = addDays(now.iso, k); if (slotsFor(iso).length) return iso; }
      return now.iso;
    }
    function place() { var c = $('input[name="place"]:checked', form); return c ? c.value : 'hall'; }

    function paintTime() {
      var iso = date.value;
      var keep = time.value;
      time.textContent = '';
      hint.className = 'form__hint';
      if (!iso) { time.disabled = true; hint.textContent = ''; return; }
      var h = hoursFor(parseISO(iso).getUTCDay());
      var slots = slotsFor(iso);
      if (!slots.length) {
        time.disabled = true;
        time.appendChild(new Option('нет столов', ''));
        hint.classList.add('is-warn');
        var next = firstBookable();
        hint.textContent = (h.closed ? DAY_ACC[h.day].replace(/^./, function (c) { return c.toUpperCase(); }) + ' ресторан не работает.' : 'На этот день бронь уже закрыта.') +
          ' Ближайший день для брони: ' + humanDate(next) + '.';
        return;
      }
      time.disabled = false;
      slots.forEach(function (s) { time.appendChild(new Option(s, s)); });
      var preferred = slots.indexOf(keep) > -1 ? keep : (slots.indexOf('19:00') > -1 ? '19:00' : slots[0]);
      time.value = preferred;
      hint.textContent = h.name + ': открыто с ' + h.open + ' до ' + h.close + ', кухня до ' + h.kitchen + '.' +
        (place() === 'vip' ? ' VIP-комната стоит 600 ₽ в час.' : '');
    }

    date.min = now.iso;
    date.value = firstBookable();
    paintTime();
    date.addEventListener('change', paintTime);
    date.addEventListener('input', paintTime);
    $$('input[name="place"]', form).forEach(function (r) { r.addEventListener('change', paintTime); });

    // Кнопки «Забронировать комнату» и «Обсудить банкет» заранее выбирают место.
    $$('[data-prefill]').forEach(function (a) {
      a.addEventListener('click', function () {
        var r = $('input[name="place"][value="' + a.getAttribute('data-prefill') + '"]', form);
        if (r) { r.checked = true; paintTime(); }
        showForm();
      });
    });

    function validate() {
      var problems = [];
      var mark = function (field, bad, msg) {
        field.setAttribute('aria-invalid', bad ? 'true' : 'false');
        if (bad) problems.push({ field: field, msg: msg });
      };
      mark(date, !date.value || date.value < now.iso || !slotsFor(date.value).length, 'выберите день, когда ресторан открыт');
      mark(time, !time.value, 'выберите время');
      var g = +guests.value;
      mark(guests, !(g >= 1 && g <= 60), 'укажите число гостей от 1 до 60');
      mark(name, !name.value.trim(), 'напишите, как к вам обращаться');
      mark(phone, phone.value.replace(/\D/g, '').length < 10, 'укажите телефон целиком, с кодом');
      return problems;
    }

    function compose() {
      var lines = [
        'Здравствуйте! Хочу забронировать стол в Sherlock’s Pub.',
        'Когда: ' + humanDate(date.value) + ', ' + time.value,
        'Гостей: ' + (+guests.value),
        'Где: ' + PLACE[place()],
        'Имя: ' + name.value.trim(),
        'Телефон: ' + phone.value.trim(),
      ];
      if (note.value.trim()) lines.push('Пожелания: ' + note.value.trim());
      return lines.join('\n');
    }

    function showForm() { ticket.hidden = true; form.hidden = false; }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var problems = validate();
      if (problems.length) {
        error.hidden = false;
        error.textContent = 'Заявку пока не собрать: ' + problems.map(function (p) { return p.msg; }).join('; ') + '.';
        problems[0].field.focus();
        return;
      }
      error.hidden = true;
      var text = compose();
      var banquet = place() === 'banquet';
      tText.textContent = text;
      tCall.href = banquet ? D.banquetPhone.href : D.phone.href;
      tCall.textContent = banquet ? 'Позвонить менеджеру, ' + D.banquetPhone.label : 'Позвонить, ' + D.phone.label;
      tWa.hidden = !banquet;
      tWa.href = D.banquetPhone.whatsapp + '?text=' + encodeURIComponent(text);
      tState.textContent = '';
      form.hidden = true;
      ticket.hidden = false;
      ticket.focus();

      // Свой приёмник заявок, если его адрес вписан в data.js.
      if (D.bookingEndpoint && window.fetch) {
        tState.textContent = 'Отправляем заявку ресторану…';
        window.fetch(D.bookingEndpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: date.value, time: time.value, guests: +guests.value, place: place(), name: name.value.trim(), phone: phone.value.trim(), note: note.value.trim(), text: text }),
        }).then(function (r) {
          if (!r.ok) throw new Error(String(r.status));
          tState.textContent = 'Заявка отправлена ресторану. Вам перезвонят, чтобы подтвердить стол.';
        }).catch(function () {
          tState.textContent = 'Отправить заявку не получилось. Позвоните или отправьте текст сами.';
        });
      }
    });

    function copy(text) {
      if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(text);
      return new Promise(function (resolve, reject) {
        var ta = el('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.cssText = 'position:fixed;left:-999px;top:0';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
        document.body.removeChild(ta);
        if (ok) resolve(); else reject(new Error('copy'));
      });
    }

    tVk.addEventListener('click', function () {
      var text = tText.textContent;
      var open = function () { window.open(D.vk.write, '_blank', 'noopener'); };
      copy(text).then(function () {
        tState.textContent = 'Текст скопирован. Вставьте его в сообщение группе ресторана.';
        open();
      }, function () {
        tState.textContent = 'Скопировать не получилось. Выделите текст заявки и скопируйте вручную.';
        open();
      });
    });
    tEdit.addEventListener('click', function () { showForm(); name.focus(); });
  }

  /* ------------------------------ Навигация ------------------------------ */
  function initNav() {
    var bar = $('#bar'), nav = $('#nav'), burger = $('#burger');
    if (!bar || !nav || !burger) return;
    var label = $('.visually-hidden', burger);

    function setOpen(on) {
      if (on) nav.style.setProperty('--bar-top', Math.round(bar.getBoundingClientRect().bottom) + 'px');
      nav.classList.toggle('is-open', on);
      burger.setAttribute('aria-expanded', on ? 'true' : 'false');
      if (label) label.textContent = on ? 'Закрыть разделы' : 'Открыть разделы';
      document.documentElement.style.overflow = on ? 'hidden' : '';
    }
    burger.addEventListener('click', function () { setOpen(burger.getAttribute('aria-expanded') !== 'true'); });
    nav.addEventListener('click', function (e) { if (e.target.closest('a')) setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && burger.getAttribute('aria-expanded') === 'true') { setOpen(false); burger.focus(); }
    });
    window.addEventListener('resize', function () { if (window.innerWidth > 860) setOpen(false); });

    // Подсветка текущего раздела в шапке.
    if ('IntersectionObserver' in window) {
      var links = {};
      $$('a[href^="#"]', nav).forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
          if (!e.isIntersecting) return;
          Object.keys(links).forEach(function (id) { links[id].removeAttribute('aria-current'); });
          if (links[e.target.id]) links[e.target.id].setAttribute('aria-current', 'true');
        });
      }, { rootMargin: '-45% 0px -50% 0px' });
      $$('main > section[id]').forEach(function (s) { io.observe(s); });
    }
  }

  /* ------------------------------ Запуск ------------------------------ */
  bindContacts();
  fillStrips();
  paintStatus();
  window.setInterval(paintStatus, 60 * 1000);
  initWindow();
  initMenu();
  initDeduction();
  initWeek();
  initBooking();
  initNav();
})();
