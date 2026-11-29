/* Bol-Khata app logic. All client side. No network calls, no keys.
   Voice input: Web Speech API (SpeechRecognition hi-IN, en-IN fallback).
   Voice output: speechSynthesis hi-IN. Storage: localStorage only. */

(function () {
  "use strict";

  /* ---------- Data: numbers, units, items ---------- */

  var NUMBER_WORDS = {
    ek: 1, do: 2, teen: 3, char: 4, panch: 5, chhe: 6, saat: 7, aath: 8, nau: 9,
    das: 10, gyarah: 11, barah: 12, terah: 13, chaudah: 14, pandrah: 15,
    solah: 16, satrah: 17, atharah: 18, unnees: 19, bees: 20,
    ikkees: 21, baees: 22, teis: 23, chaubees: 24, pachees: 25,
    tees: 30, chalees: 40, pachas: 50, saath: 60, sattar: 70,
    assi: 80, nabbe: 90, sau: 100, hazaar: 1000
  };

  var UNIT_WORDS = {
    kilo: "kilo", kg: "kilo", litre: "litre", liter: "litre",
    packet: "packet", pack: "packet", piece: "piece", dozen: "dozen",
    gram: "gram", gm: "gram", bottle: "bottle"
  };

  /* keyword -> { name, unit } : display name in the ledger */
  var ITEMS = {
    aata: { name: "Aata", unit: "kilo" }, atta: { name: "Aata", unit: "kilo" },
    chawal: { name: "Chawal", unit: "kilo" }, rice: { name: "Chawal", unit: "kilo" },
    daal: { name: "Daal", unit: "kilo" }, dal: { name: "Daal", unit: "kilo" },
    cheeni: { name: "Cheeni", unit: "kilo" }, sugar: { name: "Cheeni", unit: "kilo" },
    tel: { name: "Tel", unit: "litre" }, oil: { name: "Tel", unit: "litre" },
    doodh: { name: "Doodh", unit: "litre" }, milk: { name: "Doodh", unit: "litre" },
    sabun: { name: "Sabun", unit: "piece" }, soap: { name: "Sabun", unit: "piece" },
    chai: { name: "Chai", unit: "kilo" }, tea: { name: "Chai", unit: "kilo" },
    namak: { name: "Namak", unit: "kilo" }, salt: { name: "Namak", unit: "kilo" },
    biscuit: { name: "Biscuit", unit: "packet" }, biscuits: { name: "Biscuit", unit: "packet" },
    aalu: { name: "Aalu", unit: "kilo" }, aloo: { name: "Aalu", unit: "kilo" },
    pyaaz: { name: "Pyaaz", unit: "kilo" }, onion: { name: "Pyaaz", unit: "kilo" },
    tamatar: { name: "Tamatar", unit: "kilo" }, tomato: { name: "Tamatar", unit: "kilo" },
    haldi: { name: "Haldi", unit: "packet" }, mirchi: { name: "Mirchi", unit: "packet" },
    ghee: { name: "Ghee", unit: "litre" },
    maida: { name: "Maida", unit: "kilo" }, besan: { name: "Besan", unit: "kilo" },
    poha: { name: "Poha", unit: "kilo" }, suji: { name: "Suji", unit: "kilo" },
    anda: { name: "Anda", unit: "piece" }, egg: { name: "Anda", unit: "piece" },
    bread: { name: "Bread", unit: "packet" },
    shampoo: { name: "Shampoo", unit: "piece" }, toothpaste: { name: "Toothpaste", unit: "piece" }
  };

  /* Devanagari words and digits, so hi-IN speech that comes back in
     Devanagari script is understood the same as Roman Hinglish. */
  var DEV_WORDS = {
    "रमेश": "ramesh", "सुरेश": "suresh", "प्रिया": "priya",
    "आटा": "aata", "चावल": "chawal", "दाल": "daal", "चीनी": "cheeni",
    "तेल": "tel", "दूध": "doodh", "साबुन": "sabun", "चाय": "chai",
    "नमक": "namak", "बिस्कुट": "biscuit", "आलू": "aalu", "प्याज": "pyaaz",
    "टमाटर": "tamatar", "हल्दी": "haldi", "मिर्ची": "mirchi", "घी": "ghee",
    "मैदा": "maida", "बेसन": "besan", "पोहा": "poha", "सूजी": "suji",
    "किलो": "kilo", "लीटर": "litre", "पैकेट": "packet", "पीस": "piece",
    "दर्जन": "dozen", "उधार": "udhaar", "नकद": "nagad", "रुपये": "rupaye",
    "रुपए": "rupaye", "को": "ko", "हाँ": "haan", "हा": "haan",
    "गलत": "galat", "बदलो": "badlo",
    "एक": "ek", "दो": "do", "तीन": "teen", "चार": "char", "पाँच": "panch",
    "छह": "chhe", "सात": "saat", "आठ": "aath", "नौ": "nau", "दस": "das",
    "बीस": "bees", "तीस": "tees", "चालीस": "chalees", "पचास": "pachas",
    "साठ": "saath", "सत्तर": "sattar", "अस्सी": "assi", "नब्बे": "nabbe",
    "सौ": "sau", "हज़ार": "hazaar",
    "कितना": "kitna", "बचा": "bacha", "कुल": "kul", "आज": "aaj",
    "क्या": "kya", "बिका": "bikra", "बिक्री": "bikri"
  };

  var DEV_DIGITS = { "०": "0", "१": "1", "२": "2", "३": "3", "४": "4", "५": "5", "६": "6", "७": "7", "८": "8", "९": "9" };

  /* ---------- Storage and seed data ---------- */

  var STORE_KEY = "bolkhata_v1";

  function todayISO() {
    var d = new Date();
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  }

  function seedData() {
    var today = todayISO();
    return {
      customers: [
        { name: "Ramesh", balance: 260 },
        { name: "Suresh", balance: 120 },
        { name: "Priya", balance: 0 }
      ],
      stock: [
        { item: "Aata", qty: 50, unit: "kilo", low: 10 },
        { item: "Chawal", qty: 40, unit: "kilo", low: 10 },
        { item: "Daal", qty: 25, unit: "kilo", low: 5 },
        { item: "Cheeni", qty: 30, unit: "kilo", low: 5 },
        { item: "Tel", qty: 20, unit: "litre", low: 5 },
        { item: "Doodh", qty: 15, unit: "litre", low: 5 },
        { item: "Sabun", qty: 40, unit: "piece", low: 10 },
        { item: "Chai", qty: 10, unit: "kilo", low: 3 },
        { item: "Namak", qty: 20, unit: "kilo", low: 5 },
        { item: "Biscuit", qty: 60, unit: "packet", low: 10 }
      ],
      entries: [
        { id: 1, date: today, time: "10:15", customer: "Ramesh", item: "Aata", qty: 2, unit: "kilo", amount: 80, type: "credit" },
        { id: 2, date: today, time: "11:02", customer: "Suresh", item: "Cheeni", qty: 1, unit: "kilo", amount: 45, type: "cash" }
      ],
      nextId: 3
    };
  }

  function loadState() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { /* corrupted storage: reseed below */ }
    var s = seedData();
    saveState(s);
    return s;
  }

  function saveState(s) {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(s)); } catch (e) { /* storage full or blocked */ }
  }

  var state = loadState();
  var pendingDraft = null;

  /* ---------- Text helpers ---------- */

  function escapeHtml(s) {
    return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }

  function titleCase(s) {
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function normalize(text) {
    var t = (text || "").toLowerCase();
    t = t.replace(/[०-९]/g, function (ch) { return DEV_DIGITS[ch]; });
    Object.keys(DEV_WORDS).forEach(function (dev) {
      t = t.split(dev).join(" " + DEV_WORDS[dev] + " ");
    });
    t = t.replace(/[.,!?;:()"₹]/g, " ");
    t = t.replace(/\s+/g, " ").trim();
    return t;
  }

  /* ---------- Number parsing ---------- */

  function isNumericToken(tok) {
    return /^\d+(\.\d+)?$/.test(tok) || Object.prototype.hasOwnProperty.call(NUMBER_WORDS, tok);
  }

  /* Value of a run of numeric tokens. Handles "assi" (80), "do sau" (200),
     "ek sau bees" (120) and plain digits. */
  function valueOfRun(tokens) {
    var total = 0, current = 0;
    tokens.forEach(function (tok) {
      if (tok === "sau" || tok === "hazaar") {
        var mult = NUMBER_WORDS[tok];
        current = (current === 0 ? 1 : current) * mult;
        total += current;
        current = 0;
      } else if (/^\d/.test(tok)) {
        current += parseFloat(tok);
      } else {
        current += NUMBER_WORDS[tok];
      }
    });
    return total + current;
  }

  /* Find every number span in the token list. */
  function findNumberSpans(tokens) {
    var spans = [], i = 0;
    while (i < tokens.length) {
      if (isNumericToken(tokens[i])) {
        var j = i, run = [];
        while (j < tokens.length && isNumericToken(tokens[j])) { run.push(tokens[j]); j++; }
        spans.push({ start: i, end: j - 1, value: valueOfRun(run) });
        i = j;
      } else {
        i++;
      }
    }
    return spans;
  }

  /* ---------- Sale parser ---------- */

  function parseSale(rawText) {
    var text = normalize(rawText);
    var tokens = text ? text.split(" ") : [];
    var spans = findNumberSpans(tokens);

    /* Item: first item keyword found. */
    var itemKey = null, itemInfo = null;
    for (var i = 0; i < tokens.length; i++) {
      if (ITEMS[tokens[i]]) { itemKey = tokens[i]; itemInfo = ITEMS[tokens[i]]; break; }
    }

    /* Quantity: number just before a unit word. */
    var qty = 1, unit = itemInfo ? itemInfo.unit : "kilo", qtySpan = null;
    for (var u = 0; u < tokens.length; u++) {
      if (UNIT_WORDS[tokens[u]]) {
        unit = UNIT_WORDS[tokens[u]];
        for (var s = 0; s < spans.length; s++) {
          if (spans[s].end === u - 1) { qty = spans[s].value; qtySpan = spans[s]; break; }
        }
        break;
      }
    }

    /* Amount: number just before a rupaye word, else the last number that
       is not the quantity number. */
    var amount = null;
    var rupIdx = -1;
    ["rupaye", "rupay", "rupee", "rs", "rupye"].forEach(function (w) {
      var idx = tokens.indexOf(w);
      if (idx !== -1 && rupIdx === -1) rupIdx = idx;
    });
    if (rupIdx !== -1) {
      for (var a = 0; a < spans.length; a++) {
        if (spans[a].end === rupIdx - 1) { amount = spans[a].value; break; }
      }
    }
    if (amount === null) {
      for (var b = spans.length - 1; b >= 0; b--) {
        if (spans[b] !== qtySpan) { amount = spans[b].value; break; }
      }
    }

    /* Customer name: words before "ko", cleaned of numbers and item words. */
    var customer = null;
    var koIdx = tokens.indexOf("ko");
    if (koIdx > 0) {
      var nameParts = tokens.slice(0, koIdx).filter(function (t) {
        return !isNumericToken(t) && !ITEMS[t] && !UNIT_WORDS[t] && t !== "ko";
      });
      if (nameParts.length) customer = titleCase(nameParts.join(" "));
    }

    /* Cash or credit. */
    var type = "cash";
    if (/\b(udhaar|udhar|credit)\b/.test(text)) type = "credit";
    else if (/\b(nagad|nakad|cash)\b/.test(text)) type = "cash";

    return {
      customer: customer,
      item: itemInfo ? itemInfo.name : null,
      itemKey: itemKey,
      qty: qty,
      unit: unit,
      amount: amount,
      type: type,
      raw: rawText
    };
  }

  /* ---------- Speech ---------- */

  var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  var micBtn = document.getElementById("micBtn");
  var micLabel = document.getElementById("micLabel");
  var micHint = document.getElementById("micHint");
  var voiceStatus = document.getElementById("voiceStatus");

  if (SR) {
    voiceStatus.textContent = "Voice ready: tap the mic and speak in Hindi or Hinglish.";
  } else {
    voiceStatus.textContent = "Voice needs Chrome. Type your sale in the box below instead.";
    micBtn.disabled = true;
  }

  function pickHindiVoice() {
    if (!("speechSynthesis" in window)) return null;
    var voices = window.speechSynthesis.getVoices();
    for (var i = 0; i < voices.length; i++) {
      if (voices[i].lang && voices[i].lang.toLowerCase().indexOf("hi") === 0) return voices[i];
    }
    return null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.onvoiceschanged = function () { pickHindiVoice(); };
  }

  function speak(text) {
    return new Promise(function (resolve) {
      if (!("speechSynthesis" in window)) { resolve(); return; }
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(text);
      u.lang = "hi-IN";
      u.rate = 0.95;
      var v = pickHindiVoice();
      if (v) u.voice = v;
      u.onend = resolve;
      u.onerror = resolve;
      window.speechSynthesis.speak(u);
      setTimeout(resolve, 12000); /* safety: never hang the flow */
    });
  }

  function listenOnce(lang) {
    return new Promise(function (resolve) {
      if (!SR) { resolve({ text: "", error: "unsupported" }); return; }
      var rec = new SR();
      rec.lang = lang;
      rec.interimResults = false;
      rec.maxAlternatives = 3;
      var done = false;
      var timer = setTimeout(function () {
        if (!done) { done = true; try { rec.stop(); } catch (e) {} resolve({ text: "", error: "timeout" }); }
      }, 15000);
      rec.onresult = function (ev) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ text: ev.results[0][0].transcript || "", error: null });
      };
      rec.onerror = function (ev) {
        if (done) return;
        done = true;
        clearTimeout(timer);
        resolve({ text: "", error: ev.error || "error" });
      };
      rec.onend = function () {
        if (!done) { done = true; clearTimeout(timer); resolve({ text: "", error: "ended" }); }
      };
      try { rec.start(); } catch (e) { resolve({ text: "", error: "start-failed" }); }
    });
  }

  function listenSale() {
    return listenOnce("hi-IN").then(function (r) {
      if (r.text) return r;
      if (r.error === "language-not-supported" || r.error === "not-allowed") return r;
      return listenOnce("en-IN");
    });
  }

  /* ---------- Rendering ---------- */

  function $(id) { return document.getElementById(id); }

  function todayEntries() {
    var t = todayISO();
    return state.entries.filter(function (e) { return e.date === t; });
  }

  function findCustomer(name) {
    if (!name) return null;
    var low = name.toLowerCase();
    for (var i = 0; i < state.customers.length; i++) {
      if (state.customers[i].name.toLowerCase() === low) return state.customers[i];
    }
    return null;
  }

  function renderAll() {
    renderToday();
    renderLedger();
    renderCustomers();
    renderStock();
  }

  function renderToday() {
    var list = todayEntries();
    var total = 0, cash = 0, credit = 0;
    list.forEach(function (e) {
      total += e.amount;
      if (e.type === "cash") cash += e.amount; else credit += e.amount;
    });
    $("todayTotal").textContent = "Rs " + total;
    $("todaySplit").textContent = "Cash Rs " + cash + " | Udhaar Rs " + credit;
    $("todayCount").textContent = String(list.length);
    $("todayCreditCount").textContent = list.filter(function (e) { return e.type === "credit"; }).length + " udhaar";

    var last = list.slice(-3).reverse();
    $("lastEntries").innerHTML = last.length ? last.map(entryRow).join("") : "<li>Abhi tak koi entry nahi.</li>";
  }

  function entryRow(e) {
    var badge = e.type === "credit"
      ? '<span class="badge credit">udhaar</span>'
      : '<span class="badge cash">nagad</span>';
    return "<li><span>" + escapeHtml(e.customer) + ": " + escapeHtml(e.item) + " " + e.qty + " " + e.unit + badge +
      "</span><span class=\"entry-amount\">Rs " + e.amount + "</span></li>";
  }

  function renderLedger() {
    var list = todayEntries().slice().reverse();
    $("ledgerList").innerHTML = list.length
      ? list.map(function (e) {
          return entryRow(e).replace("</li>", " <span style=\"color:var(--muted)\">" + escapeHtml(e.time) + "</span></li>");
        }).join("")
      : "<li>Abhi tak koi entry nahi.</li>";
  }

  function renderCustomers() {
    var box = $("customerList");
    box.innerHTML = state.customers.map(function (c) {
      var custEntries = state.entries.filter(function (e) { return e.customer === c.name; }).slice(-2).reverse();
      var last = custEntries.length
        ? custEntries.map(function (e) { return e.item + " " + e.qty + " " + e.unit + ", Rs " + e.amount; }).join(" | ")
        : "Koi entry nahi";
      var balClass = c.balance > 0 ? "cust-balance owes" : "cust-balance";
      var balText = c.balance > 0 ? "Rs " + c.balance + " bacha" : "Rs 0, clear";
      return "<div class=\"customer-card\"><div class=\"cust-head\"><span class=\"cust-name\">" +
        escapeHtml(c.name) + "</span><span class=\"" + balClass + "\">" + balText +
        "</span></div><p>" + escapeHtml(last) + "</p></div>";
    }).join("");
  }

  function renderStock() {
    $("stockList").innerHTML = state.stock.map(function (s) {
      var low = s.qty <= s.low ? '<span class="badge low">low stock</span>' : "";
      return "<li><span>" + escapeHtml(s.item) + " " + low + "</span><span class=\"stock-qty\">" +
        s.qty + " " + s.unit + "</span></li>";
    }).join("");
  }

  /* ---------- Draft flow ---------- */

  var itemSelect = $("dItem");
  Object.keys(ITEMS).forEach(function (k) {
    var info = ITEMS[k];
    if (!itemSelect.querySelector('option[value="' + info.name + '"]')) {
      var opt = document.createElement("option");
      opt.value = info.name;
      opt.textContent = info.name;
      itemSelect.appendChild(opt);
    }
  });

  function newBalanceFor(name, amount, type) {
    var c = findCustomer(name);
    var base = c ? c.balance : 0;
    return type === "credit" ? base + amount : base;
  }

  function readbackText(d) {
    var typeWord = d.type === "credit" ? "udhaar" : "nagad";
    var nb = newBalanceFor(d.customer, d.amount || 0, d.type);
    return (d.customer || "Customer") + ", " + (d.item || "item") + " " + d.qty + " " + d.unit +
      ", " + (d.amount || 0) + " rupaye, " + typeWord + ". Naya balance " + nb + " rupaye.";
  }

  function refreshDraftDisplay() {
    if (!pendingDraft) return;
    var d = draftFromFields();
    $("readbackText").textContent = readbackText(d);
    var nb = newBalanceFor(d.customer, d.amount || 0, d.type);
    $("newBalanceText").textContent = "Naya balance: Rs " + nb + (d.type === "credit" ? " (udhaar badhega)" : " (nagad, balance same rahega)");
  }

  function draftFromFields() {
    return {
      customer: $("dName").value.trim(),
      item: $("dItem").value,
      qty: parseFloat($("dQty").value) || 0,
      unit: $("dUnit").value,
      amount: parseFloat($("dAmount").value) || 0,
      type: $("dType").value
    };
  }

  function showDraft(parsed) {
    pendingDraft = parsed;
    $("dName").value = parsed.customer || "";
    if (parsed.item) $("dItem").value = parsed.item;
    $("dQty").value = parsed.qty || 1;
    $("dUnit").value = parsed.unit || "kilo";
    $("dAmount").value = (parsed.amount === null || parsed.amount === undefined) ? "" : parsed.amount;
    $("dType").value = parsed.type || "cash";
    $("draftCard").classList.remove("hidden");
    refreshDraftDisplay();
    $("draftCard").scrollIntoView({ behavior: "smooth", block: "center" });
    speak(readbackText(draftFromFields()));
  }

  function hideDraft() {
    pendingDraft = null;
    $("draftCard").classList.add("hidden");
  }

  function saveDraft() {
    var d = draftFromFields();
    if (!d.customer) { speak("Customer ka naam batayein."); $("dName").focus(); return; }
    if (!d.amount || d.amount <= 0) { speak("Amount batayein."); $("dAmount").focus(); return; }
    var now = new Date();
    var time = String(now.getHours()).padStart(2, "0") + ":" + String(now.getMinutes()).padStart(2, "0");
    var entry = {
      id: state.nextId++, date: todayISO(), time: time,
      customer: titleCase(d.customer), item: d.item, qty: d.qty,
      unit: d.unit, amount: d.amount, type: d.type
    };
    state.entries.push(entry);

    var cust = findCustomer(entry.customer);
    if (!cust) { cust = { name: entry.customer, balance: 0 }; state.customers.push(cust); }
    if (entry.type === "credit") cust.balance += entry.amount;

    var stockRow = null;
    state.stock.forEach(function (s) { if (s.item === entry.item) stockRow = s; });
    if (stockRow) stockRow.qty = Math.max(0, stockRow.qty - entry.qty);
    else state.stock.push({ item: entry.item, qty: 100, unit: entry.unit, low: 5 });

    saveState(state);
    hideDraft();
    renderAll();
    var msg = "Save ho gaya. " + entry.customer + " ka naya balance " + cust.balance + " rupaye.";
    showAnswer(msg);
    speak(msg);
  }

  ["dName", "dItem", "dQty", "dUnit", "dAmount", "dType"].forEach(function (id) {
    $(id).addEventListener("input", refreshDraftDisplay);
    $(id).addEventListener("change", refreshDraftDisplay);
  });

  $("confirmBtn").addEventListener("click", saveDraft);
  $("readAgainBtn").addEventListener("click", function () { speak(readbackText(draftFromFields())); });
  $("discardBtn").addEventListener("click", function () { hideDraft(); showAnswer("Draft discard kar diya."); });
  $("voiceConfirmBtn").addEventListener("click", function () {
    if (!SR) { showAnswer("Voice is not supported in this browser."); return; }
    micHint.textContent = "Suno: haan ya galat hai bolo...";
    listenSale().then(function (r) {
      var t = normalize(r.text);
      if (/\b(haan|ha|yes|sahi|confirm)\b/.test(t)) {
        saveDraft();
      } else if (/\b(galat|badlo|nahi|no)\b/.test(t)) {
        speak("Theek hai. Draft ko badal kar dobara sunao dabayein.");
        showAnswer("Theek hai. Draft me badlav karein, phir dobara sunao dabayein.");
        $("dName").focus();
      } else if (r.text) {
        showAnswer("Samajh nahi aaya: " + r.text + ". Haan ya galat hai bolo, ya button dabayein.");
        speak("Samajh nahi aaya. Haan ya galat hai bolo.");
      } else {
        showAnswer("Kuch sunai nahi diya. Button se confirm karein.");
      }
      micHint.textContent = 'Tap the mic and say a sale, for example: "Ramesh ko do kilo aata udhaar, assi rupaye"';
    });
  });

  /* ---------- Voice queries and closing summary ---------- */

  function showAnswer(text) {
    $("answerText").textContent = text;
    $("answerBox").classList.remove("hidden");
    $("answerBox").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function answerTotal() {
    var list = todayEntries();
    var total = 0, cash = 0, credit = 0;
    list.forEach(function (e) {
      total += e.amount;
      if (e.type === "cash") cash += e.amount; else credit += e.amount;
    });
    var msg = "Aaj ka total " + total + " rupaye. Nagad " + cash + " rupaye, udhaar " + credit + " rupaye. Kul " + list.length + " entries.";
    showAnswer(msg);
    speak(msg);
  }

  function answerBalance(name) {
    var c = name ? findCustomer(name) : null;
    if (!c) {
      var msg = name ? (name + " naam ka customer nahi mila.") : "Kis customer ka balance chahiye? Naam bolo.";
      showAnswer(msg);
      speak(msg);
      return;
    }
    var msg2 = c.name + " ka balance " + c.balance + " rupaye bacha hai.";
    showAnswer(msg2);
    speak(msg2);
  }

  function answerTop() {
    var list = todayEntries();
    if (!list.length) { showAnswer("Aaj abhi tak kuch nahi bikra."); speak("Aaj abhi tak kuch nahi bikra."); return; }
    var byItem = {};
    list.forEach(function (e) {
      byItem[e.item] = byItem[e.item] || { qty: 0, unit: e.unit };
      byItem[e.item].qty += e.qty;
    });
    var top = Object.keys(byItem).sort(function (a, b) { return byItem[b].qty - byItem[a].qty; }).slice(0, 3);
    var parts = top.map(function (it, i) { return (i + 1) + ". " + it + " " + byItem[it].qty + " " + byItem[it].unit; });
    var msg = "Aaj sabse zyada bikra: " + parts.join(", ") + ".";
    showAnswer(msg);
    speak(msg);
  }

  function closingSummary() {
    var list = todayEntries();
    var total = 0, cash = 0, credit = 0, creditCount = 0;
    list.forEach(function (e) {
      total += e.amount;
      if (e.type === "cash") cash += e.amount; else { credit += e.amount; creditCount++; }
    });
    var owing = state.customers.filter(function (c) { return c.balance > 0; })
      .sort(function (a, b) { return b.balance - a.balance; }).slice(0, 3);
    var owingText = owing.length
      ? owing.map(function (c) { return c.name + " " + c.balance + " rupaye"; }).join(", ")
      : "kisi ka udhaar nahi bacha";
    var msg = "Din band. Aaj ka total " + total + " rupaye. Nagad " + cash + " rupaye, udhaar " + credit +
      " rupaye, " + creditCount + " udhaar entries. Sabse zyada udhaar: " + owingText + ".";
    showAnswer(msg);
    speak(msg);
  }

  $("qTotalBtn").addEventListener("click", answerTotal);
  $("qTopBtn").addEventListener("click", answerTop);
  $("qSummaryBtn").addEventListener("click", closingSummary);

  /* ---------- Mic: sale or question ---------- */

  function extractQueryName(text) {
    var tokens = normalize(text).split(" ");
    var kaIdx = tokens.indexOf("ka");
    if (kaIdx > 0) return titleCase(tokens.slice(0, kaIdx).join(" "));
    var koIdx = tokens.indexOf("ko");
    if (koIdx > 0) return titleCase(tokens.slice(0, koIdx).join(" "));
    return null;
  }

  function handleHeard(rawText) {
    micHint.textContent = 'Suna: "' + rawText + '"';
    var norm = normalize(rawText);
    if (/\b(total|kul)\b/.test(norm) && /\b(aaj|kitna)\b/.test(norm)) { answerTotal(); return; }
    if (/\b(kitna bacha|balance)\b/.test(norm)) { answerBalance(extractQueryName(rawText)); return; }
    if (/\b(kya bikra|kya becha)\b/.test(norm)) { answerTop(); return; }
    if (/\b(band karo|closing|summary|din band)\b/.test(norm)) { closingSummary(); return; }

    var parsed = parseSale(rawText);
    if (!parsed.item && parsed.amount === null && !parsed.customer) {
      showAnswer("Samajh nahi aaya. Dobara bolo, jaise: Ramesh ko do kilo aata udhaar, assi rupaye.");
      speak("Samajh nahi aaya. Dobara bolo.");
      return;
    }
    showDraft(parsed);
  }

  micBtn.addEventListener("click", function () {
    if (!SR) return;
    micBtn.disabled = true;
    micBtn.classList.add("listening");
    micLabel.textContent = "Sun raha hoon...";
    micHint.textContent = "Bolo...";
    listenSale().then(function (r) {
      micBtn.disabled = false;
      micBtn.classList.remove("listening");
      micLabel.textContent = "बोलो";
      if (r.text) {
        handleHeard(r.text);
      } else {
        micHint.textContent = "Kuch sunai nahi diya. Dobara mic dabayein, ya type karein.";
        speak("Kuch sunai nahi diya.");
      }
    });
  });

  /* Type fallback: parse typed text the same as speech. */
  $("typeGoBtn").addEventListener("click", function () {
    var v = $("typeInput").value.trim();
    if (!v) return;
    handleHeard(v);
    $("typeInput").value = "";
  });
  $("typeInput").addEventListener("keydown", function (ev) {
    if (ev.key === "Enter") $("typeGoBtn").click();
  });

  /* Reset demo data. */
  $("resetBtn").addEventListener("click", function () {
    if (!window.confirm("Demo data reset karein? Aaj ki entries delete ho jayengi.")) return;
    state = seedData();
    saveState(state);
    hideDraft();
    $("answerBox").classList.add("hidden");
    renderAll();
  });

  renderAll();
})();
