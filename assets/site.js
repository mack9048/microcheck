(function () {
  // SAMPLE DATA: replace names, test counts, report times and prices with MicroCheck's real catalogue.
  var PACKAGES = [
    { id: 'fb1', cat: 'full', name: 'Full Body Checkup Essential', tag: 'Most booked', tests: 64, tat: 24, inc: ['CBC', 'Lipid profile', 'Liver & kidney', 'Thyroid', 'Blood sugar'], fasting: true, price: 1299, mrp: 2600 },
    { id: 'fb2', cat: 'full', name: 'Full Body Checkup Advanced', tag: 'Best value', tests: 86, tat: 24, inc: ['Everything in Essential', 'Vitamin D & B12', 'HbA1c', 'Iron studies'], fasting: true, price: 2199, mrp: 4800 },
    { id: 'fb3', cat: 'full', name: 'Full Body Checkup Basic', tests: 45, tat: 24, inc: ['CBC, ESR', 'Lipid profile', 'Blood sugar', 'Urine routine'], fasting: true, price: 899, mrp: 1800 },
    { id: 'db1', cat: 'diabetes', name: 'Diabetes Screening', tag: 'Recommended', tests: 12, tat: 12, inc: ['HbA1c', 'Fasting sugar', 'PP sugar', 'Urine microalbumin'], fasting: true, price: 699, mrp: 1400 },
    { id: 'db2', cat: 'diabetes', name: 'HbA1c Test', tests: 1, tat: 12, inc: ['3-month average sugar'], fasting: false, price: 349, mrp: 700 },
    { id: 'db3', cat: 'diabetes', name: 'Diabetes Care Advanced', tests: 32, tat: 24, inc: ['HbA1c, FBS, PPBS', 'Kidney profile', 'Lipid profile', 'Microalbumin'], fasting: true, price: 1499, mrp: 3000 },
    { id: 'ht1', cat: 'heart', name: 'Heart Health Checkup', tag: 'Popular', tests: 18, tat: 24, inc: ['Lipid profile', 'hs-CRP', 'Blood sugar'], fasting: true, price: 999, mrp: 2000 },
    { id: 'ht2', cat: 'heart', name: 'Lipid Profile', tests: 8, tat: 12, inc: ['Total cholesterol', 'HDL, LDL', 'Triglycerides'], fasting: true, price: 349, mrp: 700 },
    { id: 'ht3', cat: 'heart', name: 'Cardiac Risk Advanced', tests: 40, tat: 36, inc: ['Lipid profile', 'hs-CRP', 'Apolipoproteins', 'Homocysteine'], fasting: true, price: 2499, mrp: 5200 },
    { id: 'th1', cat: 'thyroid', name: 'Thyroid Profile (T3, T4, TSH)', tests: 3, tat: 12, inc: ['Total T3', 'Total T4', 'TSH'], fasting: false, price: 399, mrp: 800 },
    { id: 'th2', cat: 'thyroid', name: 'Thyroid Profile Advanced', tests: 6, tat: 24, inc: ['Free T3, free T4', 'TSH', 'Anti-TPO'], fasting: false, price: 999, mrp: 2000 },
    { id: 'fv1', cat: 'fever', name: 'Fever Panel', tag: 'Monsoon', tests: 28, tat: 12, inc: ['CBC with ESR', 'Dengue NS1', 'Malaria', 'Typhoid', 'Urine routine'], fasting: false, price: 899, mrp: 1800 },
    { id: 'fv2', cat: 'fever', name: 'Dengue NS1 Antigen', tests: 1, tat: 12, inc: ['Early dengue detection'], fasting: false, price: 499, mrp: 900 },
    { id: 'fv3', cat: 'fever', name: 'Typhoid Test (Widal)', tests: 1, tat: 12, inc: ['Salmonella antibodies'], fasting: false, price: 249, mrp: 500 },
    { id: 'wm1', cat: 'women', name: "Women's Wellness Checkup", tag: 'For her', tests: 70, tat: 24, inc: ['Thyroid', 'Iron studies', 'Vitamin D', 'Calcium', 'CBC'], fasting: true, price: 1799, mrp: 3900 },
    { id: 'wm2', cat: 'women', name: 'PCOD Screening', tests: 14, tat: 36, inc: ['LH, FSH', 'Prolactin', 'Testosterone', 'Insulin'], fasting: true, price: 1499, mrp: 3200 },
    { id: 'vt1', cat: 'vitamin', name: 'Vitamin Check (D + B12)', tests: 2, tat: 24, inc: ['Vitamin D (25-OH)', 'Vitamin B12'], fasting: false, price: 999, mrp: 2400 },
    { id: 'vt2', cat: 'vitamin', name: 'Vitamin D Test', tests: 1, tat: 24, inc: ['Vitamin D (25-OH)'], fasting: false, price: 599, mrp: 1400 },
    { id: 'kd1', cat: 'kidney', name: 'Kidney Function Test', tests: 9, tat: 12, inc: ['Urea, creatinine', 'Uric acid', 'Electrolytes'], fasting: false, price: 549, mrp: 1100 },
    { id: 'lv1', cat: 'liver', name: 'Liver Function Test', tests: 11, tat: 12, inc: ['Bilirubin', 'SGOT, SGPT', 'Albumin, ALP'], fasting: false, price: 549, mrp: 1100 },
    { id: 'al1', cat: 'allergy', name: 'Allergy Screening', tests: 6, tat: 48, inc: ['Total IgE', 'Eosinophil count', 'CBC'], fasting: false, price: 1199, mrp: 2200 },
    { id: 'sn1', cat: 'senior', name: 'Senior Citizen Checkup', tag: 'For parents', tests: 78, tat: 24, inc: ['Full body tests', 'HbA1c', 'Kidney & liver', 'Vitamin D'], fasting: true, price: 1999, mrp: 4200 },
    { id: 'bp1', cat: 'bp', name: 'Hypertension Screening', tests: 14, tat: 24, inc: ['Lipid profile', 'Kidney function', 'Electrolytes', 'Blood sugar'], fasting: true, price: 799, mrp: 1600 },
    { id: 'gt1', cat: 'gut', name: 'Gut Health Panel', tests: 10, tat: 48, inc: ['Stool routine', 'H. pylori', 'Liver function', 'CBC'], fasting: false, price: 1099, mrp: 2200 },
    { id: 'bn1', cat: 'bone', name: 'Bone Health Checkup', tests: 6, tat: 24, inc: ['Calcium', 'Vitamin D', 'Phosphorus', 'ALP'], fasting: false, price: 899, mrp: 1900 },
    { id: 'ob1', cat: 'obesity', name: 'Obesity & Metabolic Panel', tests: 24, tat: 24, inc: ['Lipid profile', 'Thyroid', 'HbA1c', 'Insulin'], fasting: true, price: 1499, mrp: 3100 },
    { id: 'rs1', cat: 'resp', name: 'Respiratory Health Panel', tests: 8, tat: 24, inc: ['CBC with ESR', 'Total IgE', 'Eosinophil count', 'CRP'], fasting: false, price: 799, mrp: 1600 },
    { id: 'ca1', cat: 'cancer', name: 'Cancer Marker Screening', tests: 4, tat: 48, inc: ['PSA (men) / CA-125 (women)', 'CEA', 'AFP'], fasting: false, price: 1999, mrp: 4200 },
    { id: 'ah1', cat: 'alcohol', name: 'Alcohol Impact Panel', tests: 15, tat: 24, inc: ['Liver function', 'GGT', 'Lipid profile', 'CBC'], fasting: true, price: 999, mrp: 2000 },
    { id: 'sx1', cat: 'sexual', name: 'Sexual Wellness Panel', tests: 6, tat: 48, inc: ['HIV', 'VDRL', 'Hepatitis B', 'Hepatitis C'], fasting: false, price: 1499, mrp: 2900 }
  ];
  var POPULAR = ['fb1', 'db1', 'ht1', 'fv1', 'fb2', 'th1', 'wm1', 'sn1'];
  var CATS = {
    full: { label: 'Full Body', icon: 'c-body', c: '#e6f3fc', cf: '#0a5a99' },
    diabetes: { label: 'Diabetes', icon: 'i-drop2', c: '#fde8ef', cf: '#b8264e' },
    heart: { label: 'Heart', icon: 'c-heart', c: '#ffe9e1', cf: '#d9480f' },
    thyroid: { label: 'Thyroid', icon: 'c-thyroid', c: '#efe9ff', cf: '#6741d9' },
    fever: { label: 'Fever', icon: 'c-fever', c: '#fff3df', cf: '#c46a00' },
    women: { label: "Women's Health", icon: 'c-women', c: '#fde8ef', cf: '#b8264e' },
    vitamin: { label: 'Vitamins', icon: 'c-sun', c: '#fff8d6', cf: '#a57d00' },
    senior: { label: 'Senior Citizen', icon: 'c-senior', c: '#e7f7eb', cf: '#1e8a3a', isNew: true },
    kidney: { label: 'Kidney', img: 'images/kidney.webp', c: '#e6f3fc' },
    liver: { label: 'Liver', img: 'images/liver.webp', c: '#e7f7eb' },
    allergy: { label: 'Allergy', icon: 'c-allergy', c: '#e3faf3', cf: '#0c8a63' },
    bp: { label: 'Hypertension', icon: 'c-gauge', c: '#e7e9f6', cf: '#4a55a2' },
    gut: { label: 'Gut Health', icon: 'c-gut', c: '#f6e7da', cf: '#a8622a' },
    bone: { label: 'Bone Health', icon: 'c-bone', c: '#e2f0fb', cf: '#2f6fa8' },
    obesity: { label: 'Obesity', icon: 'c-scale', c: '#e6e9fb', cf: '#4b5cc4' },
    resp: { label: 'Respiratory', icon: 'c-lungs', c: '#e0f6e8', cf: '#1f8a4c' },
    cancer: { label: 'Cancer Screening', icon: 'c-ribbon', c: '#fde4e4', cf: '#c23a3a' },
    alcohol: { label: 'Alcohol & Liver', icon: 'c-glass', c: '#f8ead8', cf: '#9a5b17' },
    sexual: { label: 'Sexual Wellness', icon: 'c-hearts', c: '#fbe9dc', cf: '#c0571f' }
  };
  var CHIP_ORDER = ['all', 'full', 'diabetes', 'heart', 'thyroid', 'fever', 'women', 'vitamin', 'senior'];
  var TAB_ORDER = ['all', 'full', 'diabetes', 'heart', 'women', 'senior'];
  var CONCERN_ORDER = ['diabetes', 'heart', 'bp', 'gut', 'bone', 'alcohol', 'cancer', 'thyroid', 'obesity', 'resp', 'sexual', 'full', 'fever', 'women', 'vitamin', 'senior', 'kidney', 'liver', 'allergy'];
  // Lifestyle card photos: put a background-removed PNG/WebP in images/lifestyle/ and add it here, e.g. diabetes: 'images/lifestyle/diabetes.webp'
  var PHOTOS = {};
  var CARD_TESTS = {};

  var PAGE = window.MC_PAGE || 'home', STUBS = {};
  // Elements a page doesn't have resolve to a detached stub, so one script serves every page.
  var $ = function (id) { return document.getElementById(id) || STUBS[id] || (STUBS[id] = document.createElement('div')); };
  var inr = function (n) { return '₹' + n.toLocaleString('en-IN'); };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var byId = function (id) { return PACKAGES.filter(function (p) { return p.id === id; })[0]; };
  var off = function (p) { return Math.round((1 - p.price / p.mrp) * 100); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var icon = function (c, size) { var d = CATS[c]; return d.img ? '<img src="' + d.img + '" alt="" width="' + size + '" height="' + size + '">' : '<svg width="' + size + '" height="' + size + '"><use href="#' + d.icon + '"/></svg>'; };
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem('mc-cart') || '[]').filter(byId); } catch (e) { cart = []; }
  function save() { try { localStorage.setItem('mc-cart', JSON.stringify(cart)); } catch (e) {} }
  function inCart(id) { return cart.indexOf(id) > -1; }
  function addBtn(p, small) { var a = inCart(p.id); return '<button class="btn btn-navy add' + (small ? ' btn-sm' : '') + (a ? ' added' : '') + '" type="button" data-add="' + p.id + '">' + (a ? '<svg width="14" height="14"><use href="#i-check"/></svg>Added' : '<svg width="14" height="14"><use href="#i-plus"/></svg>Add') + '</button>'; }

  // Category chips (header) + tabs (section)
  var filter = 'all', expanded = PAGE === 'tests';
  $('chips').innerHTML = CHIP_ORDER.map(function (k) {
    if (k === 'all') return '<button class="chip" type="button" data-f="all" aria-pressed="true"><i style="--cf:var(--navy)"><svg width="15" height="15"><use href="#i-home"/></svg></i>All tests</button>';
    var d = CATS[k]; return '<button class="chip" type="button" data-menu="' + k + '" aria-expanded="false" aria-controls="mega" aria-pressed="false" data-chipf="' + k + '" style="--c:' + d.c + ';--cf:' + (d.cf || '#0a5a99') + '"><i>' + icon(k, 15) + '</i>' + d.label + (d.isNew ? '<span class="new">NEW</span>' : '') + '<svg class="chev" width="12" height="12"><use href="#i-chev"/></svg></button>';
  }).join('');
  $('tabs').innerHTML = TAB_ORDER.map(function (k) { return '<button type="button" data-f="' + k + '" aria-pressed="' + (k === 'all') + '">' + (k === 'all' ? 'Most booked' : CATS[k].label) + '</button>'; }).join('');

  function ticket(p) {
    var d = CATS[p.cat];
    return '<article class="tk" style="--c:' + d.c + ';--cf:' + (d.cf || '#0a5a99') + '"><div class="tk-top"><div class="tk-head"><span class="tk-ic" style="--c:' + d.c + ';--cf:' + (d.cf || '#0a5a99') + '">' + icon(p.cat, 22) + '</span><div><h3>' + esc(p.name) + '</h3>' + (p.tag ? '<span class="tag">' + esc(p.tag) + '</span>' : '') + '</div></div>' +
      '<div class="tk-meta"><span><svg width="14" height="14"><use href="#i-tube"/></svg>' + p.tests + (p.tests === 1 ? ' test' : ' tests') + '</span><span><svg width="14" height="14"><use href="#i-clock"/></svg>Report in ' + p.tat + ' hrs</span><span>' + (p.fasting ? 'Fasting needed' : 'No fasting') + '</span></div>' +
      '<div class="tk-inc">' + p.inc.map(function (i) { return '<span>' + esc(i) + '</span>'; }).join('') + '</div></div>' +
      '<div class="tk-bottom"><div class="price"><b>' + inr(p.price) + '</b><s>' + inr(p.mrp) + '</s><em>You save ' + off(p) + '%</em></div>' + addBtn(p) + '</div></article>';
  }
  function syncShelf() {
    var el = $('shelf'), max = el.scrollWidth - el.clientWidth, frac = el.scrollWidth ? el.clientWidth / el.scrollWidth : 1;
    $('shBar').style.width = Math.min(100, frac * 100) + '%';
    $('shBar').style.transform = 'translateX(' + (max > 0 ? (el.scrollLeft / max) * ((1 / Math.min(1, frac)) - 1) * 100 : 0) + '%)';
    $('shPrev').disabled = el.scrollLeft < 4; $('shNext').disabled = el.scrollLeft > max - 4;
  }
  function renderShelf() {
    var list = filter === 'all' ? (expanded ? PACKAGES : POPULAR.map(byId)) : PACKAGES.filter(function (p) { return p.cat === filter; });
    var keep = $('shelf').scrollLeft, same = renderShelf.last === filter + expanded; renderShelf.last = filter + expanded;
    $('shelf').innerHTML = list.map(ticket).join('');
    $('shelf').scrollLeft = same ? keep : 0; syncShelf();
    $('seeAll').hidden = filter === 'all' && expanded;
    document.querySelectorAll('#tabs [data-f], #chips [data-f]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.f === filter)); });
    document.querySelectorAll('[data-chipf]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.chipf === filter)); });
  }
  function setFilter(f, scroll) {
    if (!document.getElementById('shelf')) { location.href = 'tests.html' + (f === 'all' ? '' : '#' + f); return; }
    filter = f; expanded = PAGE === 'tests'; renderShelf(); if (scroll) $('packages').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
  }
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-menu]'); if (m) { if (openKey === m.dataset.menu) closeMenu(); else openMenu(m.dataset.menu); return; }
    var b = e.target.closest('[data-f]'); if (b) { var fromNav = !!b.closest('#chips, #mega, #mnav'); closeMenu(); setFilter(b.dataset.f, fromNav); }
    else if (!e.target.closest('#mega')) closeMenu();
  });

  // Mega menu: why it matters + three packages per category
  var WHY = {
    full: ['Many problems show up in blood before you feel them.', 'One visit covers heart, liver, kidney and sugar.', 'A yearly check makes changes easy to spot.'],
    diabetes: ['Diabetes often has no early symptoms.', 'HbA1c shows your 3-month sugar average.', 'Regular checks help prevent complications.'],
    heart: ['Heart issues often start silently.', 'Cholesterol and inflammation show up in a blood test.', 'Early tests can save lives.'],
    thyroid: ['Thyroid problems are common, especially in women.', 'Tiredness and weight change can be early signs.', 'A simple blood test gives the answer.'],
    fever: ['Dengue, malaria and typhoid can look alike.', 'One panel checks for the common causes.', 'Test early if fever lasts more than 2 days.'],
    women: ['Iron, thyroid and vitamin D problems are common.', 'PCOD can be checked with hormone tests.', 'Regular checks keep you ahead of changes.'],
    vitamin: ['Low vitamin D and B12 cause tiredness and aches.', 'Both are checked with one blood draw.', 'Easy to correct once you know.'],
    senior: ['Health needs change after 60.', 'One package covers sugar, heart, kidney and bones.', 'Collected at home, no travel needed.']
  };
  var openKey = null, closeT;
  function mini(p) {
    return '<div class="mini"><h4>' + esc(p.name) + '</h4>' +
      '<div class="facts"><div class="fact"><i><svg width="16" height="16"><use href="#i-tube"/></svg></i><span><small>Tests included</small><b>' + p.tests + (p.tests === 1 ? ' test' : ' tests') + '</b></span></div><div class="fact"><i><svg width="16" height="16"><use href="#i-clock"/></svg></i><span><small>Report in</small><b>' + p.tat + ' hrs</b></span></div></div>' +
      '<div class="pline"><span class="lto">Limited<br>time offer</span><b>' + inr(p.price) + '</b><s>' + inr(p.mrp) + '</s><span class="off">' + off(p) + '% off</span></div>' +
      '<div class="acts"><button class="know" type="button" data-f="' + p.cat + '">Know more</button>' + addBtn(p, true) + '</div></div>';
  }
  function renderMega() {
    var k = openKey, d = CATS[k], name = d.label.toLowerCase();
    var list = PACKAGES.filter(function (p) { return p.cat === k; }).slice(0, 3);
    $('megaBox').innerHTML = '<div class="mega-why" style="--c:' + d.c + '"><h3>Why ' + esc(name) + ' checkups matter</h3><ul>' + WHY[k].map(function (w) { return '<li><svg width="16" height="16"><use href="#i-check"/></svg>' + esc(w) + '</li>'; }).join('') + '</ul>' +
      '<a class="btn" href="tel:+919143140300">Talk to a health advisor <svg width="16" height="16"><use href="#i-arrow"/></svg></a></div>' +
      '<div class="mega-pk"><div class="row"><h3>Preventive packages for ' + esc(name) + '</h3><button class="all" type="button" data-f="' + k + '">View all →</button></div><div class="mini-grid">' + list.map(mini).join('') + '</div></div>';
  }
  function openMenu(k) {
    clearTimeout(closeT); if (openKey === k) return; openKey = k; renderMega(); $('mega').hidden = false;
    document.querySelectorAll('[data-menu]').forEach(function (b) { b.setAttribute('aria-expanded', String(b.dataset.menu === k)); });
  }
  function closeMenu() { if (!openKey) return; openKey = null; $('mega').hidden = true; document.querySelectorAll('[data-menu]').forEach(function (b) { b.setAttribute('aria-expanded', 'false'); }); }
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $('chips').addEventListener('mouseover', function (e) { var b = e.target.closest('[data-menu]'); if (b) openMenu(b.dataset.menu); else if (e.target.closest('[data-f]')) closeMenu(); });
    document.querySelector('.hdr').addEventListener('mouseleave', function () { closeT = setTimeout(closeMenu, 220); });
    document.querySelector('.hdr').addEventListener('mouseenter', function () { clearTimeout(closeT); });
  }
  $('shelf').addEventListener('scroll', function () { requestAnimationFrame(syncShelf); }, { passive: true });
  window.addEventListener('resize', syncShelf);
  $('shPrev').addEventListener('click', function () { $('shelf').scrollBy({ left: -$('shelf').clientWidth * .9, behavior: reduce ? 'auto' : 'smooth' }); });
  $('shNext').addEventListener('click', function () { $('shelf').scrollBy({ left: $('shelf').clientWidth * .9, behavior: reduce ? 'auto' : 'smooth' }); });
  $('seeAll').addEventListener('click', function (e) { e.preventDefault(); filter = 'all'; expanded = true; renderShelf(); });
  document.querySelectorAll('[data-filter]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); setFilter(a.dataset.filter, true); }); });

  // Concerns
  $('concernGrid').innerHTML = CONCERN_ORDER.map(function (k) {
    var d = CATS[k], list = PACKAGES.filter(function (p) { return p.cat === k; }), n = list.length;
    var min = Math.min.apply(null, list.map(function (p) { return p.price; }));
    var tests = list[0].inc.slice(0, 3);
    var art = PHOTOS[k] ? '<img class="lc-photo" src="' + PHOTOS[k] + '" alt="" loading="lazy">' : '<span class="lc-ph">' + icon(k, d.img ? 52 : 32) + '</span>';
    return '<button class="lc" type="button" data-cat="' + k + '" style="--c:' + d.c + ';--cf:' + (d.cf || '#0a5a99') + '"><span class="lc-blob"></span>' + art +
      '<span class="lc-tests">' + tests.map(function (t) { return '<span>' + esc(t) + '</span>'; }).join('') + '</span>' +
      '<span class="lc-label"><b>' + esc(d.label) + '</b><small>from ' + inr(min) + ' · ' + n + (n === 1 ? ' package' : ' packages') + '</small></span></button>';
  }).join('');
  $('lifeMore').textContent = 'View all ' + CONCERN_ORDER.length + ' categories';
  $('lifeMore').addEventListener('click', function () { var g = $('concernGrid'), open = !g.classList.contains('open'); g.classList.toggle('open', open); this.setAttribute('aria-expanded', String(open)); this.textContent = open ? 'Show fewer' : 'View all ' + CONCERN_ORDER.length + ' categories'; if (!open) $('concerns').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' }); });
  $('concernGrid').addEventListener('click', function (e) { var b = e.target.closest('[data-cat]'); if (b) setFilter(b.dataset.cat, true); });

  // Cart
  function toast(msg) { var t = $('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 2000); }
  function add(id, openAfter) { if (!inCart(id)) { cart.push(id); save(); toast(byId(id).name + ' added'); } renderAll(); if (openAfter) openCart(); }
  function remove(id) { cart.splice(cart.indexOf(id), 1); save(); renderAll(); }
  function totals() { var t = { price: 0, mrp: 0 }; cart.forEach(function (id) { var p = byId(id); t.price += p.price; t.mrp += p.mrp; }); t.online = Math.round(t.price * .10); t.pay = t.price - t.online; return t; }
  function renderCart() {
    var n = cart.length, t = totals();
    $('cartCount').textContent = n; document.body.classList.toggle('has-cart', n > 0);
    $('mnavCount').textContent = n + (n === 1 ? ' item' : ' items'); $('menuDot').hidden = !n;
    $('mTotal').textContent = n ? inr(t.pay) : '₹0';
    $('mItems').textContent = n ? n + (n === 1 ? ' item' : ' items') + ' · free home collection' : 'Your cart is empty';
    if (!n) { $('cartBody').innerHTML = '<div class="empty"><svg width="40" height="40"><use href="#i-cart"/></svg><b>Your cart is empty</b><span>Add a test or package to book a home collection.</span><button class="btn btn-navy btn-sm" type="button" id="browse">Browse packages</button></div>'; $('cartFoot').hidden = true; return; }
    $('cartFoot').hidden = false;
    $('cartBody').innerHTML = cart.map(function (id) { var p = byId(id); return '<div class="line"><div><b>' + esc(p.name) + '</b><small>' + p.tests + (p.tests === 1 ? ' test' : ' tests') + ' · report in ' + p.tat + ' hrs</small></div><div class="pr"><b>' + inr(p.price) + '</b><button class="rm" type="button" data-remove="' + p.id + '">Remove</button></div></div>'; }).join('');
    $('sum').innerHTML = '<div><span>Total MRP</span><span>' + inr(t.mrp) + '</span></div><div class="save"><span>Package discount</span><span>−' + inr(t.mrp - t.price) + '</span></div><div class="save"><span>Extra 10% online discount</span><span>−' + inr(t.online) + '</span></div><div><span>Home sample collection</span><span class="save">Free</span></div><div class="tot"><span>To pay</span><span>' + inr(t.pay) + '</span></div>';
    updateWa();
  }
  function updateWa() {
    if (!cart.length) return;
    var t = totals(), name = $('cName').value.trim(), ph = $('cPhone').value.trim();
    var msg = 'Hi MicroCheck, I want to book a home sample collection.\n\nTests:\n' + cart.map(function (id) { var p = byId(id); return '• ' + p.name + ' (' + inr(p.price) + ')'; }).join('\n') + '\n\nTotal after 10% online discount: ' + inr(t.pay) + '\nDistrict: ' + $('city').value + (name ? '\nName: ' + name : '') + (ph ? '\nMobile: ' + ph : '');
    $('waBook').href = 'https://wa.me/919143140300?text=' + encodeURIComponent(msg);
  }
  function renderAll() { renderShelf(); renderCart(); if (!$('results').hidden) renderResults(); if (openKey) renderMega(); }
  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-add]'); if (a) { if (inCart(a.dataset.add)) openCart(); else add(a.dataset.add); }
    var b = e.target.closest('[data-book]'); if (b) add(b.dataset.book, true);
    var r = e.target.closest('[data-remove]'); if (r) remove(r.dataset.remove);
    if (e.target.closest('#browse')) { closeCart(); $('packages').scrollIntoView(); }
  });
  ['cName', 'cPhone'].forEach(function (id) { $(id).addEventListener('input', updateWa); });
  var lastFocus;
  function openCart() { lastFocus = document.activeElement; $('scrim').hidden = false; $('drawer').hidden = false; $('closeCart').focus(); }
  function closeCart() { $('scrim').hidden = true; $('drawer').hidden = true; if (lastFocus && lastFocus.focus) lastFocus.focus(); }
  $('cartBtn').addEventListener('click', openCart); $('mCart').addEventListener('click', openCart);
  $('closeCart').addEventListener('click', closeCart); $('scrim').addEventListener('click', closeCart);
  $('loginBtn').addEventListener('click', function () { toast('Customer login is coming soon. For now, book and get reports on WhatsApp.'); });

  // Search
  var q = $('q');
  function renderResults() {
    var v = q.value.trim().toLowerCase();
    if (!v) { $('results').hidden = true; return; }
    var hits = PACKAGES.filter(function (p) { return (p.name + ' ' + p.inc.join(' ') + ' ' + p.cat).toLowerCase().indexOf(v) > -1; });
    $('results').innerHTML = hits.length ? hits.map(function (p) { return '<div class="res"><div><b>' + esc(p.name) + '</b><small>' + p.tests + (p.tests === 1 ? ' test' : ' tests') + ' · report in ' + p.tat + ' hrs</small></div><div class="res-r"><b>' + inr(p.price) + '</b>' + addBtn(p, true) + '</div></div>'; }).join('')
      : '<div class="res-empty">No match for “' + esc(q.value) + '”. Call +91 91431 40300 and we will find the right test.</div>';
    $('results').hidden = false;
  }
  q.addEventListener('input', renderResults);
  $('searchForm').addEventListener('submit', function (e) { e.preventDefault(); renderResults(); });
  document.addEventListener('click', function (e) { if (!e.target.closest('.search')) $('results').hidden = true; });

  // District
  try { var c = localStorage.getItem('mc-city'); if (c) $('city').value = c; } catch (e) {}
  $('city').addEventListener('change', function () { try { localStorage.setItem('mc-city', this.value); } catch (e) {} toast('Collection district: ' + this.value); updateWa(); });
  $('rx').addEventListener('change', function () { if (this.files[0]) toast(this.files[0].name + ' attached. Send it to us on WhatsApp to book.'); });

  // Help button + callback
  function setHelp(open) { $('helpPanel').hidden = !open; $('helpBtn').setAttribute('aria-expanded', String(open)); if (open) $('cbPhone').focus(); }
  $('helpBtn').addEventListener('click', function () { setHelp($('helpPanel').hidden); });
  document.addEventListener('click', function (e) { if (!e.target.closest('#help')) setHelp(false); });
  $('cbForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var m = $('cbPhone').value.replace(/\D/g, ''); if (m.length === 12 && m.indexOf('91') === 0) m = m.slice(2);
    var msg = $('cbMsg'); msg.hidden = false;
    if (m.length !== 10) { msg.textContent = 'Enter a 10-digit mobile number.'; $('cbPhone').focus(); return; }
    msg.innerHTML = 'One more step: <a href="https://wa.me/919143140300?text=' + encodeURIComponent('Please call me back on +91 ' + m + ' about a lab test booking.') + '" target="_blank" rel="noopener noreferrer">send the callback request on WhatsApp</a> and an advisor will call +91 ' + m + '.';
  });

  // Video reviews.
  // ADD REAL CUSTOMERS HERE (with their permission): put the video and a poster image in videos/, then add
  // { name: 'Customer name', city: 'District', video: 'videos/file.mp4', poster: 'videos/file.jpg' }
  // Sample slots show only while this list is empty.
  var REVIEWS = [];
  var SAMPLE = [['#7cc7ea', '#1287d6'], ['#8fd49a', '#1e8a3a'], ['#ffb98a', '#e0703e'], ['#f59ab5', '#b8264e'], ['#7cc7ea', '#0a5a99'], ['#8fd49a', '#1e8a3a']];
  var rlist = REVIEWS.length ? REVIEWS : SAMPLE.map(function (c) { return { sample: true, c: c }; });
  var person = '<svg class="ph" viewBox="0 0 100 110" aria-hidden="true"><circle cx="50" cy="34" r="22" fill="#fff"/><path d="M8 110c0-26 19-44 42-44s42 18 42 44Z" fill="#fff"/></svg>';
  var playI = '<span class="play"><svg width="18" height="18"><use href="#i-play"/></svg></span>';
  $('rvTrack').innerHTML = rlist.map(function (v, i) {
    if (v.sample) return '<div class="rv sample" style="--s1:' + v.c[0] + ';--s2:' + v.c[1] + '"><span class="slot">Sample slot</span>' + person + playI + '<span class="who"><b>Customer name</b><span>Kerala district</span></span></div>';
    return '<button class="rv" type="button" data-video="' + i + '" aria-label="Play review from ' + esc(v.name) + ', ' + esc(v.city) + '"><img class="poster" src="' + esc(v.poster) + '" alt="" loading="lazy">' + playI + '<span class="who"><b>' + esc(v.name) + '</b><span>' + esc(v.city) + '</span></span></button>';
  }).join('');
  $('rvNote').hidden = !!REVIEWS.length;
  var track = $('rvTrack');
  function go(dir) { track.scrollBy({ left: dir * track.clientWidth * .8, behavior: reduce ? 'auto' : 'smooth' }); }
  $('rvPrev').addEventListener('click', function () { go(-1); }); $('rvNext').addEventListener('click', function () { go(1); });
  var vLast;
  track.addEventListener('click', function (e) {
    var b = e.target.closest('[data-video]'); if (!b) return; vLast = b; var v = REVIEWS[+b.dataset.video];
    $('vPlayer').src = v.video; $('vPlayer').poster = v.poster || ''; $('vmodal').hidden = false; $('vClose').focus();
    var pr = $('vPlayer').play(); if (pr && pr.catch) pr.catch(function () {});
  });
  function closeVideo() { $('vPlayer').pause(); $('vPlayer').removeAttribute('src'); $('vPlayer').load(); $('vmodal').hidden = true; if (vLast) vLast.focus(); }
  $('vClose').addEventListener('click', closeVideo);
  $('vmodal').addEventListener('click', function (e) { if (e.target === this) closeVideo(); });

  document.addEventListener('keydown', function (e) { if (e.key !== 'Escape') return; closeMenu(); if (!$('vmodal').hidden) closeVideo(); else if (!$('drawer').hidden) closeCart(); setHelp(false); $('results').hidden = true; });

  // Phone menu: search and district move into the menu on small screens
  var mq = matchMedia('(max-width: 640px)');
  function placeNav() {
    var sf = $('searchForm'), loc = $('locEl');
    if (mq.matches) { $('searchSlot').appendChild(sf); $('locSlot').appendChild(loc); }
    else { $('searchHome').after(sf); $('locHome').after(loc); closeNav(); }
  }
  $('mcats').innerHTML = CONCERN_ORDER.map(function (k) {
    var d = CATS[k]; return '<button type="button" data-f="' + k + '" data-mnav><i style="--c:' + d.c + ';--cf:' + (d.cf || '#0a5a99') + '">' + icon(k, d.img ? 22 : 15) + '</i>' + d.label + '</button>';
  }).join('');
  var navLast;
  function openNav() { navLast = document.activeElement; $('mnav').hidden = false; $('mscrim').hidden = false; $('menuBtn').setAttribute('aria-expanded', 'true'); document.documentElement.style.overflow = 'hidden'; $('mClose').focus(); }
  function closeNav() { if ($('mnav').hidden) return; $('mnav').hidden = true; $('mscrim').hidden = true; $('menuBtn').setAttribute('aria-expanded', 'false'); document.documentElement.style.overflow = ''; if (navLast && navLast.focus) navLast.focus({ preventScroll: true }); }
  $('menuBtn').addEventListener('click', openNav); $('mClose').addEventListener('click', closeNav); $('mscrim').addEventListener('click', closeNav);
  $('mnav').addEventListener('click', function (e) { if (e.target.closest('.mlinks a, [data-mnav]')) closeNav(); });
  $('mnavCart').addEventListener('click', function () { closeNav(); openCart(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeNav(); });
  (mq.addEventListener ? mq.addEventListener('change', placeNav) : mq.addListener(placeNav));
  placeNav();

  // How-it-works: a line with an arrow grows from step 1 to 5, lighting each step as it passes; replays while in view
  (function () {
    var tl = document.getElementById('tl'); if (!tl || reduce) return;
    var dots = [].map.call(tl.querySelectorAll('.dot'), function (d) { return d; }), items = tl.querySelectorAll('li');
    var fill = document.createElement('span'); fill.className = 'tl-fill';
    var arrow = document.createElement('span'); arrow.className = 'tl-arrow'; arrow.innerHTML = '<svg width="14" height="14"><use href="#i-arrow"/></svg>';
    tl.appendChild(fill); tl.appendChild(arrow); tl.classList.add('anim');
    var a, bpt, vert, len, raf2 = 0, t0 = 0, visible = false, DRAW = 4200, HOLD = 2200;
    function measure() {
      var r0 = tl.getBoundingClientRect(), c = dots.map(function (d) { var r = d.getBoundingClientRect(); return { x: r.left - r0.left + r.width / 2, y: r.top - r0.top + r.height / 2 }; });
      a = c[0]; bpt = c[c.length - 1]; vert = Math.abs(bpt.x - a.x) < 5; len = vert ? bpt.y - a.y : bpt.x - a.x;
      tl.classList.toggle('vert', vert); tl.style.setProperty('--tl-len', len + 'px');
      tl._c = c;
    }
    function paint(p) {
      var d = len * p;
      if (vert) { fill.style.cssText = 'left:' + (a.x - 1.5) + 'px;top:' + a.y + 'px;width:3px;height:' + d + 'px'; arrow.style.left = a.x + 'px'; arrow.style.top = (a.y + d) + 'px'; }
      else { fill.style.cssText = 'left:' + a.x + 'px;top:' + (a.y - 1.5) + 'px;height:3px;width:' + d + 'px'; arrow.style.left = (a.x + d) + 'px'; arrow.style.top = a.y + 'px'; }
      var reached = tl._c.map(function (c) { return vert ? c.y - a.y : c.x - a.x; });
      [].forEach.call(items, function (li, i) { li.classList.toggle('on', d >= reached[i] - 2); });
      arrow.classList.toggle('done', p >= 1);
    }
    function loop(now) {
      if (!visible) return;
      if (!t0) t0 = now;
      var e = now - t0, p = Math.min(1, e / DRAW);
      paint(1 - Math.pow(1 - p, 1.6) * (1 - p * .0)); // gentle ease-out
      if (e > DRAW + HOLD) t0 = now;
      raf2 = requestAnimationFrame(loop);
    }
    measure(); paint(0);
    window.addEventListener('resize', function () { measure(); });
    if ('IntersectionObserver' in window) new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      cancelAnimationFrame(raf2);
      if (visible) { measure(); t0 = 0; raf2 = requestAnimationFrame(loop); }
    }, { threshold: .35 }).observe(tl);
    else { visible = true; raf2 = requestAnimationFrame(loop); }
  })();


  // Count-up numbers when the proof band comes into view
  (function () {
    var els = document.querySelectorAll('.nums b'); if (!els.length || reduce || !('IntersectionObserver' in window)) return;
    els.forEach(function (b) {
      var node = b.firstChild; if (!node || node.nodeType !== 3) return;
      var m = node.textContent.match(/^(\d+)(.*)$/); if (!m) return;
      var to = +m[1], rest = m[2]; node.textContent = '0' + rest;
      var io = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting) return; io.disconnect();
        var t0 = performance.now();
        (function step(now) { var k = Math.min(1, (now - t0) / 1400), e = 1 - Math.pow(1 - k, 3); node.textContent = Math.round(to * e) + rest; if (k < 1) requestAnimationFrame(step); })(t0);
      }, { threshold: .6 });
      io.observe(b);
    });
  })();

  // Upcoming clubs (edit this list as new clubs are planned)
  var NEXT_CLUBS = [
    { name: 'Heart & BP Club', icon: 'c-gauge', cf: '#d9480f', text: 'Cholesterol, BP and heart-risk markers tracked over time.' },
    { name: 'Thyroid Care Club', icon: 'c-thyroid', cf: '#6741d9', text: 'Regular TSH and T3/T4 checks with dose-change follow-up.' },
    { name: 'Kidney Care Club', img: 'images/kidney.webp', cf: '#1287d6', text: 'Creatinine, eGFR and urine protein trends.' },
    { name: 'Immunity Shield Club', icon: 'i-shield', cf: '#0c8a63', text: 'Seasonal checks and vitamin levels for the whole family.' },
    { name: 'Allergy Care Club', icon: 'c-allergy', cf: '#c46a00', text: 'Allergy panels with guided follow-up at home.' }
  ];
  $('nextClubs').innerHTML = NEXT_CLUBS.map(function (c) {
    var ic = c.img ? '<img src="' + c.img + '" alt="" width="30" height="30">' : '<svg width="22" height="22"><use href="#' + c.icon + '"/></svg>';
    return '<div class="nc" style="--cf:' + c.cf + '"><span class="soon">Coming soon</span><i>' + ic + '</i><b>' + esc(c.name) + '</b><p>' + esc(c.text) + '</p>' +
      '<a class="btn btn-sm" href="https://wa.me/919143140300?text=' + encodeURIComponent('Please notify me when the ' + c.name + ' opens.') + '" target="_blank" rel="noopener noreferrer">Notify me</a></div>';
  }).join('');
  $('news').addEventListener('submit', function (e) { e.preventDefault(); toast('Thanks! You are subscribed.'); this.reset(); });
  $('yr').textContent = new Date().getFullYear();
  if (PAGE === 'tests') {
    var fromHash = function () { var h = location.hash.slice(1); if (h && (CATS[h] || h === 'all')) setFilter(h, false); };
    fromHash(); addEventListener('hashchange', fromHash);
    $('concernGrid').classList.add('open');
  }
  renderShelf(); renderCart();
})();
