/* Lot report: looks up one address in public records and lays out a one-page report.
   Sources: NC OneMap statewide parcels (values and acreage), Wake County GIS (zoning),
   FEMA National Flood Hazard Layer (flood zone). Owner names are never requested. */
(function () {
  var PARCELS = 'https://services.nconemap.gov/secure/rest/services/NC1Map_Parcels/FeatureServer/';
  var ZONING = 'https://maps.wakegov.com/arcgis/rest/services/Planning/Zoning/MapServer/identify';
  var FLOOD = 'https://hazards.fema.gov/arcgis/rest/services/public/NFHL/MapServer/28/query';
  var COUNTIES = ['Wake', 'Durham', 'Johnston', 'Harnett', 'Orange', 'Chatham', 'Franklin', 'Granville'];
  var FIELDS = 'objectid,parno,siteadd,sunit,scity,cntyname,landval,improvval,parval,gisacres,presentval,transfdate';
  var FINE = 'This report summarizes public records and is for information only. It is not an appraisal, survey, or determination of what can be built. County tax values are not market values. Overlay districts, easements, covenants and stream buffers are not checked here. Confirm zoning, setbacks, and buildability with the town and a licensed professional.';
  var TYPES = 'ST STREET RD ROAD DR DRIVE LN LANE CT COURT AVE AVENUE AV BLVD BOULEVARD PL PLACE WAY CIR CIRCLE TRL TRAIL TR PKWY PARKWAY TER TERRACE HWY HIGHWAY LOOP RUN PLZ PLAZA PT POINT XING CROSSING CV COVE'.split(' ');
  var DIRS = { N: 'N', NORTH: 'N', S: 'S', SOUTH: 'S', E: 'E', EAST: 'E', W: 'W', WEST: 'W' };
  var $ = function (id) { return document.getElementById(id); };
  var report = null, run = 0;

  function parse(text) {
    var parts = text.toUpperCase().replace(/[.'’]/g, '').split(',');
    var street = parts[0].replace(/\s(#|APT|UNIT|STE|SUITE)\s*\S+\s*$/, '').replace(/[^A-Z0-9 ]/g, ' ').trim().split(/\s+/);
    var num = street.shift();
    if (!/^\d+[A-Z]?$/.test(num || '')) return null;
    var dir = DIRS[street[0]] && street.length > 1 ? DIRS[street.shift()] : '';
    var i = -1;
    for (var k = street.length - 1; k > 0; k--) if (TYPES.indexOf(street[k]) > -1) { i = k; break; }
    var words = i > 0 ? street.slice(0, i) : street;
    var rest = parts.slice(1).join(' ') + ' ' + (i > 0 ? street.slice(i + 1).join(' ') : '');
    if (!words.length || words.join('').length < 2) return null;
    return { num: num, dir: dir, words: words, rest: rest.replace(/[^A-Z ]/g, ' ').replace(/\bNC\b|\bNORTH CAROLINA\b/g, ' ').replace(/\s+/g, ' ').trim() };
  }
  async function ask(url, params, post) {
    var q = new URLSearchParams(Object.assign({ f: 'json' }, params));
    var stop = new AbortController(), t = setTimeout(function () { stop.abort(); }, 25000);
    try {
      var r = await fetch(post ? url : url + '?' + q, post ? { method: 'POST', body: q, signal: stop.signal } : { signal: stop.signal });
      if (!r.ok) throw new Error('http ' + r.status);
      var j = await r.json();
      if (j.error) throw new Error(j.error.message || 'service error');
      return j;
    } finally { clearTimeout(t); }
  }
  async function find(a) {
    var j = await ask(PARCELS + '0/query', {
      where: "cntyname IN ('" + COUNTIES.join("','") + "') AND siteadd LIKE '" + a.num + ' %' + a.words.join('%') + "%'",
      outFields: FIELDS, returnGeometry: 'false', resultRecordCount: 200
    });
    var name = a.words.join(' ');
    var list = (j.features || []).map(function (f) { return f.attributes; }).filter(function (p) {
      var s = ' ' + p.siteadd.replace(/\s+/g, ' ') + ' ';
      if (s.indexOf(' ' + name + ' ') < 0) return false;
      var d = (s.match(/^ \S+ ([NSEW]) /) || [])[1] || '';
      return !a.dir || !d || d === a.dir;
    });
    if (a.rest) {
      var town = list.filter(function (p) { return p.scity && a.rest.indexOf(p.scity.toUpperCase()) > -1; });
      if (town.length) list = town;
    }
    return list;
  }
  /* A grid of points inside the lot, so neighboring districts that only share a lot line are left out. */
  function inside(rings) {
    var xs = [], ys = [];
    rings.forEach(function (r) { r.forEach(function (p) { xs.push(p[0]); ys.push(p[1]); }); });
    var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), y0 = Math.min.apply(0, ys), y1 = Math.max.apply(0, ys), out = [], n = 9;
    for (var i = 1; i < n; i++) for (var j = 1; j < n; j++) {
      var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * j / n, hit = false;
      rings.forEach(function (r) {
        for (var a = 0, b = r.length - 1; a < r.length; b = a++)
          if ((r[a][1] > y) !== (r[b][1] > y) && x < (r[b][0] - r[a][0]) * (y - r[a][1]) / (r[b][1] - r[a][1]) + r[a][0]) hit = !hit;
      });
      if (hit) out.push([x, y]);
    }
    return out;
  }
  function uniq(a) { return a.filter(function (v, i) { return v && a.indexOf(v) === i; }); }
  async function zoning(p, rings) {
    if (p.cntyname !== 'Wake') return { text: 'Not looked up', src: 'Ask the town or county planning office' };
    var pts = inside(rings);
    if (!pts.length) throw new Error('no points');
    var xs = pts.map(function (q) { return q[0]; }), ys = pts.map(function (q) { return q[1]; });
    var j = await ask(ZONING, {
      geometry: JSON.stringify({ points: pts, spatialReference: { wkid: 4326 } }), geometryType: 'esriGeometryMultipoint', sr: 4326,
      layers: 'all:14,15,16,17,18,19,20,21,22,23,24,25,26,27', tolerance: 0, imageDisplay: '400,400,96', returnGeometry: 'false',
      mapExtent: [Math.min.apply(0, xs) - .001, Math.min.apply(0, ys) - .001, Math.max.apply(0, xs) + .001, Math.max.apply(0, ys) + .001].join(',')
    }, true);
    var hits = (j.results || []).map(function (r) {
      var v = r.layerId === 23 ? r.attributes.ZONING : r.attributes.CLASS;
      return { v: v && v !== 'Null' ? v.trim() : '', d: r.layerName.replace(' Zoning', '').replace('County', 'Wake County') };
    }).filter(function (h) { return h.v; });
    if (!hits.length) return { text: 'Not found', src: 'Ask the town planning office' };
    return { text: uniq(hits.map(function (h) { return h.v; })).join(', '), src: uniq(hits.map(function (h) { return h.d; })).join(', ') + ' zoning, from Wake County GIS' };
  }
  async function flood(rings) {
    var j = await ask(FLOOD, {
      geometry: JSON.stringify({ rings: rings, spatialReference: { wkid: 4326 } }), geometryType: 'esriGeometryPolygon', inSR: 4326,
      spatialRel: 'esriSpatialRelIntersects', outFields: 'FLD_ZONE,ZONE_SUBTY,SFHA_TF', returnGeometry: 'false'
    }, true);
    var z = uniq((j.features || []).map(function (f) {
      var a = f.attributes, sub = (a.ZONE_SUBTY || '').toUpperCase();
      if (a.SFHA_TF === 'T') return 'Zone ' + a.FLD_ZONE + (/FLOODWAY/.test(sub) ? ', floodway' : '') + ' (FEMA high-risk area)';
      if (/0\.2 PCT/.test(sub)) return 'Zone X (0.2% annual chance area)';
      if (/MINIMAL/.test(sub)) return 'Zone X (minimal flood hazard)';
      return 'Zone ' + a.FLD_ZONE;
    }));
    return { text: z.join('; ') || 'Not mapped', src: 'FEMA National Flood Hazard Layer' + (z.length > 1 ? '. The lot touches more than one zone.' : '') };
  }
  function title(s) {
    return (s || '').replace(/\s+/g, ' ').trim().toLowerCase().replace(/\b[a-z]/g, function (c) { return c.toUpperCase(); }).replace(/\bNc\b/g, 'NC').replace(/\bUs\b/g, 'US');
  }
  function place(p) {
    var s = p.siteadd.replace(/\s+/g, ' ').trim(), c = (p.scity || '').trim();
    if (/\d/.test(c)) c = '';
    if (c && s.toUpperCase().slice(-c.length - 1) === ' ' + c.toUpperCase()) s = s.slice(0, -c.length - 1);
    return title(s) + (p.sunit && p.sunit.trim() ? ' Unit ' + p.sunit.trim() : '') + (c ? ', ' + title(c) : '') + ', NC';
  }
  function usd(n) { return n == null ? 'Not listed' : '$' + Math.round(n).toLocaleString('en-US'); }
  function day(ms) { return new Date(ms).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }); }
  function say(t) { $('lr-status').textContent = t; }

  async function open(p) {
    var me = ++run;
    $('lr-pick').hidden = true; $('lr-out').hidden = true; report = null;
    say('Checking zoning and flood maps...');
    var land = p.landval, total = p.parval, bldg = p.improvval;
    if (bldg == null && land != null && total != null && total >= land) bldg = total - land;
    var sum = land != null && bldg != null ? land + bldg : total;
    var pct = land > 0 && bldg != null && sum > 0 ? Math.round(land / sum * 100) : null;
    var rings = null;
    try {
      var g = await ask(PARCELS + '1/query', { where: "cntyname='" + p.cntyname + "' AND parno='" + String(p.parno).replace(/'/g, "''") + "'", outFields: 'parno', outSR: 4326, maxAllowableOffset: 0.000005, resultRecordCount: 20 });
      rings = [].concat.apply([], g.features.map(function (f) { return f.geometry.rings; }));
    } catch (e) {}
    var fail = function (src) { return function () { return { text: "Couldn't be checked", src: src }; }; };
    var none = { text: "Couldn't be checked", src: 'No lot boundary on file' };
    var both = rings && rings.length ? await Promise.all([zoning(p, rings).catch(fail('Ask the town planning office')), flood(rings).catch(fail('Look it up at fris.nc.gov'))]) : [none, none];
    if (me !== run) return;
    var src = p.cntyname + ' County tax record, from the NC OneMap parcel file' + (p.transfdate ? ' dated ' + day(p.transfdate) : '');
    var notes = '';
    if (p.cntyname === 'Wake') notes = (p.transfdate && p.transfdate < Date.UTC(2027, 0, 1) ? "These are Wake County's January 1, 2024 values." : 'Check with Wake County whether these are 2024 or 2027 values.') + ' The county has a 2027 revaluation. ';
    if (p.presentval === 'Y') notes += 'This property may have a reduced farm or forest tax value. ';
    report = {
      addr: place(p), sub: p.cntyname + ' County | Parcel ' + p.parno, pct: pct,
      say: pct == null ? 'The county does not list a separate land value for this property.' : 'Land is ' + pct + "% of the county's total value for this property.",
      rows: [['County land value', usd(land), src], ['County building value', usd(bldg), src], ['County total value', usd(sum), 'Land plus building'],
        ['Lot size', p.gisacres ? (+p.gisacres.toFixed(2)) + ' acres (about ' + (Math.round(p.gisacres * 435.6) * 100).toLocaleString('en-US') + ' sq ft)' : 'Not listed', 'Measured from the county parcel map, not a survey'],
        ['Zoning district', both[0].text, both[0].src], ['Flood zone', both[1].text, both[1].src]],
      fine: notes + FINE + ' Records looked up ' + day(Date.now()) + '.'
    };
    draw(); say('');
    if (typeof gtag === 'function') gtag('event', 'lot_report', { county: p.cntyname });
  }
  function draw() {
    var r = report;
    $('lr-addr').textContent = r.addr; $('lr-sub').textContent = r.sub; $('lr-say').textContent = r.say;
    $('lr-split').hidden = r.pct == null;
    $('lr-bar').style.width = (r.pct || 0) + '%';
    $('lr-l').textContent = 'Land ' + r.pct + '%'; $('lr-b').textContent = 'Building ' + (100 - r.pct) + '%';
    var dl = $('lr-rows'); dl.textContent = '';
    r.rows.forEach(function (x) {
      var w = document.createElement('div'), a = document.createElement('dt'), b = document.createElement('dd'), m = document.createElement('small');
      a.textContent = x[0]; b.textContent = x[1]; m.textContent = x[2]; b.appendChild(m); w.appendChild(a); w.appendChild(b); dl.appendChild(w);
    });
    $('lr-fine').textContent = r.fine; $('lr-home').value = r.addr;
    $('lr-out').hidden = false; $('lr-out').scrollIntoView({ block: 'start' });
  }
  $('lr-form').addEventListener('submit', async function (e) {
    e.preventDefault();
    var a = parse($('lr-q').value), me = ++run;
    $('lr-out').hidden = true; $('lr-pick').hidden = true; report = null; $('lr-home').value = $('lr-q').value.trim();
    if (!a) return say('Enter a street number and name, such as 4800 Six Forks Rd, Raleigh.');
    say('Looking up the county record...');
    try {
      var list = await find(a);
      if (me !== run) return;
      if (!list.length) return say('No record matched that address. Check the spelling, or leave off the town. This covers ' + COUNTIES.slice(0, -1).join(', ') + ' and ' + COUNTIES.slice(-1) + ' counties.');
      if (list.length === 1) return open(list[0]);
      say(list.length > 20 ? 'Showing the first 20 matches. Add the town to narrow it.' : 'Choose the property.');
      var ul = $('lr-pick'); ul.textContent = '';
      list.slice(0, 20).forEach(function (p) {
        var li = document.createElement('li'), b = document.createElement('button');
        b.type = 'button'; b.textContent = place(p) + ' (' + p.cntyname + ' County, parcel ' + p.parno + ')';
        b.onclick = function () { open(p); }; li.appendChild(b); ul.appendChild(li);
      });
      ul.hidden = false;
    } catch (err) { if (me === run) say("The public records service didn't respond. Try again in a few minutes."); }
  });

  function plain(t) { return String(t).replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/[^\x20-\xff]/g, ''); }
  function pdf(r) {
    var p = new jspdf.jsPDF({ unit: 'pt', format: 'letter' }), L = 54, R = 558, y = 54;
    function T(t, x, o) {
      o = o || {}; p.setFont(o.f || 'helvetica', o.b ? 'bold' : 'normal').setFontSize(o.z || 11).setTextColor.apply(p, o.c || [23, 24, 27]);
      var q = p.splitTextToSize(plain(t), o.w || R - L); p.text(q, x, y, { align: o.a || 'left', lineHeightFactor: 1.25 }); return q.length * (o.z || 11) * 1.25;
    }
    var G = [85, 88, 95];
    T('DASH Carolina', L, { b: 1, z: 13 }); T('Lot report', R, { a: 'right', z: 12 }); y += 10; p.setDrawColor(23, 24, 27).setLineWidth(1.5).line(L, y, R, y); y += 34;
    y += T(r.addr, L, { f: 'times', z: 25 }) - 10; y += T(r.sub, L, { z: 10.5, c: G }) + 20; y += T(r.say, L, { f: 'times', z: 17 }) - 8;
    if (r.pct != null) {
      p.setFillColor(227, 229, 233).rect(L, y, R - L, 40, 'F'); p.setFillColor(51, 54, 61).rect(L, y, (R - L) * r.pct / 100, 40, 'F'); y += 56;
      T('Land ' + r.pct + '%', L, { b: 1 }); T('Building ' + (100 - r.pct) + '%', R, { a: 'right', b: 1 }); y += 24;
    } else y += 20;
    p.setLineWidth(.5).setDrawColor(200, 203, 208);
    r.rows.forEach(function (x) { p.line(L, y - 13, R, y - 13); y += 3; T(x[0], L, { c: G }); y += T(x[1], 220, { b: 1, w: R - 220 }); y += T(x[2], 220, { z: 9, c: G, w: R - 220 }) + 8; });
    p.line(L, y - 13, R, y - 13); y += 6; T(r.fine, L, { z: 9.5, c: [68, 71, 78] });
    y = 694; p.setLineWidth(1.5).setDrawColor(23, 24, 27).line(L, y - 16, R, y - 16);
    T('Andrew Hill, Broker, DASH Carolina', L, { b: 1 }); T('Equal Housing Opportunity', R, { a: 'right', z: 10 });
    ['NC license #320882', '984-464-7329 | andrew.hill@dashnc.com', '4800 Six Forks Rd, Suite 210, Raleigh, NC 27609'].forEach(function (t) { y += 14; T(t, L, { z: 10 }); });
    return p;
  }
  function load() {
    return window.jspdf ? Promise.resolve() : new Promise(function (ok, no) { var s = document.createElement('script'); s.src = 'jspdf.umd.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); });
  }
  $('lr-pdf').addEventListener('click', async function () {
    if (!report) return;
    try { await load(); pdf(report).save('Lot Report ' + plain(report.addr).replace(/[^A-Za-z0-9 ]/g, '') + '.pdf'); }
    catch (e) { $('lr-pdfmsg').textContent = "The PDF couldn't be made. Reload the page and try again."; }
  });
  window.lotReport = { parse: parse, inside: inside, pdf: pdf, load: load, get: function () { return report; } };
})();
