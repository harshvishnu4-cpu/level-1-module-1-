/* =========================================================
   LISTEN AND REPEAT
   A separate screen. Bolo (the character) says a word or a
   sentence out loud; the learner says it back into the mic.
   What was heard is checked with the same read-aloud rules as
   the passages (scoreReadAloud in score-reading.js), so skipped
   words, dropped endings, swapped words and so on are judged the
   same way, and names, fillers and self-corrections are not
   counted.

   To change the practice items, edit RP_ITEMS below.
   Needs repeat-rules.js to be loaded first
   (window.RepeatRules: esc, tokenize, align, scoreReadAloud).
   ========================================================= */
(function(){
  const $ = id => document.getElementById(id);
  const { esc, tokenize, align, scoreReadAloud } = window.RepeatRules;
  const tidy = s => s.replace(/\bgood[\s-]+bye\b/gi, "goodbye");   // the recogniser often writes "good bye"
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* Segment 1 phrases (the six Key Words, then two short sentences that join them) */
  const RP_ITEMS = [
    { kind:"Greeting", text:"Good morning",   tip:"Say both words. “Morning” has two parts: “MOR-ning”." },
    { kind:"Greeting", text:"Good afternoon", tip:"“Afternoon” has three parts, with the stress on the last: “af-ter-NOON”." },
    { kind:"Greeting", text:"Good evening",   tip:"“Evening” has two parts: “EEV-ning”." },
    { kind:"Farewell", text:"Goodbye",        tip:"Stress the second part: “good-BYE”." },
    { kind:"Farewell", text:"See you",        tip:"Two short words. Keep the long “ee” sound in “see”." },
    { kind:"Farewell", text:"See you tomorrow", tip:"“Tomorrow” has three parts: “to-MOR-row”." },
    { kind:"Sentence", text:"Good morning, everyone.", tip:"Say all three parts of “ev-ry-one” clearly." },
    { kind:"Sentence", text:"Goodbye. See you tomorrow.", tip:"Pause after “Goodbye”, then say the rest in one go." },
  ];
  const MAX_TRIES = 3;                 // after this many misses, "Move on" becomes the main button
  const TTS = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const NO_TIMING = { speakSecs:0, measured:false, pauses:[], longPauses:0 };

  const view = $("repeatView"); if (!view) return;
  const bolo = $("bolo"), textEl = $("rpText"), heardEl = $("rpHeard");
  const st = { open:false, queue:[], q:0, results:{}, phase:"idle", L:null, utt:null, timers:{}, best:null };

  const item = () => RP_ITEMS[st.queue[st.q]];
  const lang = () => ($("srLang") && $("srLang").value) || "en-IN";
  const later = (name, fn, ms) => { clearTimeout(st.timers[name]); st.timers[name] = setTimeout(fn, ms); };
  const cancel = (...names) => names.forEach(n => clearTimeout(st.timers[n]));

  /* ---------- phase: drives the mic, the label and Bolo's mood ---------- */
  const MIC_LABEL = { idle:"Get ready…", speaking:"Listen…", ready:"Tap to speak", listening:"Listening… tap when you finish", checking:"Checking…" };
  const MOOD = { idle:"idle", speaking:"talk", ready:"idle", listening:"listen", checking:"listen" };
  function setPhase(p, mood){
    st.phase = p; view.dataset.phase = p;
    bolo.dataset.mood = mood || MOOD[p] || "idle";
    const mic = $("rpMic");
    mic.classList.toggle("on", p === "listening");
    mic.disabled = !SR || p === "checking";
    mic.setAttribute("aria-label", p === "listening" ? "Stop listening" : "Start speaking");
    $("rpMicText").textContent = !SR ? "Speaking check needs Chrome or Edge" : (MIC_LABEL[p] || "Tap to speak");
    $("rpKey").hidden = !SR || p !== "ready";
  }
  function note(msg, cls = ""){ heardEl.className = "rp-heard " + cls; heardEl.textContent = msg; }

  /* ---------- the character's voice ---------- */
  function pickVoice(){
    const all = speechSynthesis.getVoices(); if (!all.length) return null;
    const want = lang().toLowerCase(), norm = v => v.lang.replace("_", "-").toLowerCase();
    const rank = v => (norm(v) === want ? 4 : norm(v).startsWith("en") ? 1 : -9) + (/google|natural|premium|enhanced/i.test(v.name) ? 1 : 0) + (v.localService ? 0.5 : 0);
    const best = all.slice().sort((a, b) => rank(b) - rank(a))[0];
    return rank(best) > 0 ? best : null;
  }
  function speak(slow){
    stopListening(true);
    if (!item()) return;
    if (!TTS){ setPhase("ready"); note("This browser can't read it out. Read the words in the bubble, then tap the mic."); return; }
    const it = item(), u = new SpeechSynthesisUtterance(it.text);
    speechSynthesis.cancel();
    u.lang = lang(); const v = pickVoice(); if (v){ u.voice = v; u.lang = v.lang.replace("_", "-"); }
    u.rate = slow ? 0.6 : 0.92; u.pitch = 1.08;
    const starts = []; it.text.replace(/\S+/g, (m, at) => starts.push(at));
    const done = () => { if (st.utt !== u) return; st.utt = null; cancel("say"); spokenWord(-1); if (st.phase === "speaking") setPhase("ready"); };
    u.onboundary = e => { if (st.utt !== u || (e.name && e.name !== "word")) return; let k = 0; starts.forEach((s, i) => { if (s <= e.charIndex) k = i; }); spokenWord(k); };
    u.onend = u.onerror = done;
    st.utt = u; note(""); setPhase("speaking");
    speechSynthesis.speak(u);
    later("say", done, 2500 + it.text.length * (slow ? 190 : 120));   // safety net: some voices never report the end
  }
  function spokenWord(k){ textEl.querySelectorAll(".rp-w").forEach((w, i) => w.classList.toggle("now", i === k)); }
  function hush(){ cancel("say"); st.utt = null; if (TTS) speechSynthesis.cancel(); spokenWord(-1); }

  /* ---------- listening ---------- */
  function listen(){
    if (!SR || st.L) return;
    hush();
    const ref = tokenize(item().text);
    const L = st.L = { segs:[], interim:"", err:"", stopping:false };
    const rec = L.rec = new SR();
    rec.lang = lang(); rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 3;
    rec.onresult = e => {
      if (st.L !== L) return;
      L.segs = []; L.interim = "";
      for (let i = 0; i < e.results.length; i++){ const r = e.results[i]; if (r.isFinal) L.segs.push(Array.from(r, a => a.transcript)); else L.interim += r[0].transcript + " "; }
      const said = topText(L); if (!said) return;
      cancel("nospeech");
      // light up the words as they are heard; stop soon after the last one, or after a short silence
      // (this app's align() takes plain words for what was said and calls a right word "match")
      const hyp = tokenize(said).map(t => t.w), ops = align(ref, hyp), ok = new Set(), okTok = ops.filter(o => o.op === "match");
      okTok.forEach(o => ok.add(ref[o.r].wi));
      textEl.querySelectorAll(".rp-w").forEach((w, i) => w.classList.toggle("heard", ok.has(i)));
      note("“" + said + "”");
      later("silence", () => stopListening(), okTok.length >= ref.length ? 600 : 1800);
    };
    rec.onerror = e => { L.err = e.error; };
    rec.onend = () => { if (st.L === L) finish(L); };
    try { rec.start(); } catch(e){ L.err = "start-failed"; finish(L); return; }
    resetWords(); note("");
    setPhase("listening");
    later("nospeech", () => stopListening(), 8000);
    later("cap", () => stopListening(), 20000);
  }
  const topText = L => tidy(L.segs.map(s => s[0]).join(" ") + " " + L.interim).replace(/\s+/g, " ").trim();
  function stopListening(silent){
    const L = st.L; if (!L) return;
    cancel("silence", "nospeech", "cap");
    if (silent){ st.L = null; cancel("kill"); try { L.rec.abort(); } catch(e){} return; }
    if (L.stopping) return;
    L.stopping = true; setPhase("checking");
    try { L.rec.stop(); } catch(e){}
    later("kill", () => { if (st.L === L) finish(L); }, 2500);
  }
  const SR_ERR = {
    "not-allowed":"The microphone is blocked. Allow it in the address bar, then tap the mic again.",
    "service-not-allowed":"This browser doesn't allow speech recognition here. Try Chrome over https.",
    "audio-capture":"No microphone was found. Plug one in, then tap the mic again.",
    "network":"The speech service couldn't be reached. It needs the internet. Check your connection and try again.",
    "language-not-supported":"This language isn't supported.",
  };
  function finish(L){
    st.L = null; cancel("silence", "nospeech", "cap", "kill");
    // The recogniser gives up to three guesses for what it heard. Use the one closest to the text,
    // so the learner is not marked down for the recogniser's own mishearing.
    const cands = [...new Set([0, 1, 2].map(k => tidy(L.segs.map(s => s[k] || s[0]).join(" ") + " " + L.interim).replace(/\s+/g, " ").trim()))].filter(Boolean);
    if (!cands.length){
      resetWords(); setPhase("ready", "oops");
      note(SR_ERR[L.err] || (L.err && L.err !== "no-speech" && L.err !== "aborted" ? "Speech recognition failed. Tap the mic to try again." : "I didn't hear anything. Tap the mic and say it again."), "warn");
      return;
    }
    check(cands);
  }

  /* ---------- checking and the result bar ---------- */
  function check(cands){
    cancel("start"); hush();
    const it = item();
    const scored = cands.map(c => ({ said:c, R:scoreReadAloud({ text:it.text }, c, NO_TIMING) }));
    scored.sort((a, b) => a.R.errs.length - b.R.errs.length || a.R.weighted - b.R.weighted);
    const { said, R } = scored[0], pass = R.errs.length === 0;
    const res = st.results[st.queue[st.q]];
    res.tries++; if (pass) res.pass = true;

    // colour the sentence: what was right, missed, changed or added
    const CLS = { ok:"good", none:"good", note:"good", err:"bad", skip:"miss", unread:"miss", minor:"minor", tip:"tip" };
    const orig = it.text.split(/\s+/).filter(Boolean);
    const added = i => (R.inserts[i] || []).filter(x => x.cls === "err").map(x => `<span class="rp-add">+ ${esc(x.w)}</span> `).join("");
    textEl.innerHTML = orig.map((w, i) => added(i) + `<span class="rp-w ${CLS[R.words[i].cls] || "good"}">${esc(w)}</span>`).join(" ") + (added(orig.length) ? " " + added(orig.length) : "");
    note("You said: “" + said + "”");

    const q = s => "“" + esc(s) + "”";
    const line = x => x.ins ? `You added ${q(x.said)}.`
      : x.said === undefined ? `You missed ${q(x.expected)}.`
      : x.pattern === "order" ? `The word order changed: ${q(x.said)} for ${q(x.expected)}.`
      : `${esc(x.type)}: ${q(x.said)} for ${q(x.expected)}.`;
    let title, body = "", tip = "";
    if (pass){
      const soft = R.minors[0] || R.issues.find(x => x.cls === "tip");
      title = soft ? "Good. One small thing" : ["Well said!", "Spot on!", "Clear and correct!"][res.tries % 3];
      if (soft){ body = (soft.cls === "tip" ? `It sounded like ${q(soft.said)} for ${q(soft.expected)}. ` : line(soft) + " ") + esc(soft.why || ""); tip = soft.cls === "tip" ? it.tip : ""; }
      else body = res.tries === 1 ? "Every word was right, first time." : "Every word was right.";
    } else {
      const missed = R.errs.filter(x => x.said === undefined && !x.ins), rest = R.errs.filter(x => !missed.includes(x));
      const parts = rest.slice(0, 2).map(line);
      if (missed.length) parts.push(`You missed ${missed.slice(0, 4).map(x => q(x.expected)).join(", ")}${missed.length > 4 ? " and more" : ""}.`);
      title = res.tries >= MAX_TRIES ? "Keep this one for later" : "Almost. Try it once more";
      body = parts.slice(0, 2).join(" "); tip = it.tip;
    }
    const last = st.q === st.queue.length - 1, giveUp = !pass && res.tries >= MAX_TRIES;
    showResult({ pass, title, body, tip,
      main: pass ? (last ? "See results" : "Continue") : giveUp ? (last ? "See results" : "Move on") : "Try again",
      mainDo: pass || giveUp ? next : retry,
      alt: pass ? "" : giveUp ? "Try again" : (last ? "Finish" : "Skip for now"),
      altDo: giveUp ? retry : next });
    chime(pass);
  }
  function showResult(o){
    const box = $("rpResult");
    box.className = "rp-result " + (o.pass ? "good" : "bad");
    $("rpResTitle").textContent = o.title; $("rpResBody").innerHTML = o.body;
    $("rpResTip").hidden = !o.tip; $("rpResTip").textContent = o.tip ? "Tip: " + o.tip : "";
    const main = $("rpNext"), alt = $("rpRetry");
    main.textContent = o.main; main.onclick = o.mainDo;
    alt.hidden = !o.alt; alt.textContent = o.alt; alt.onclick = o.altDo;
    box.hidden = false; setPhase("result", o.pass ? "happy" : "oops");
    main.focus({ preventScroll:true });
  }
  let actx;
  function chime(good){   // two soft notes: up for right, down for not yet
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      (good ? [660, 880] : [330, 262]).forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.13;
        o.type = "sine"; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
        o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.3);
      });
    } catch(e){}
  }

  /* ---------- rounds ---------- */
  function resetWords(){ textEl.innerHTML = item().text.split(/\s+/).filter(Boolean).map(w => `<span class="rp-w">${esc(w)}</span>`).join(" "); }
  function renderProgress(){
    const n = st.queue.length;
    $("rpProg").innerHTML = st.queue.map((k, i) => `<i class="${i < st.q ? (st.results[k].pass ? "done" : "skip") : i === st.q ? "now" : ""}"></i>`).join("");
    $("rpProg").setAttribute("aria-valuenow", st.q); $("rpProg").setAttribute("aria-valuemax", n);
    $("rpCount").textContent = `${Math.min(st.q + 1, n)} / ${n}`;
  }
  function round(){
    const it = item();
    $("rpResult").hidden = true; note("");
    $("rpKind").textContent = it.kind; textEl.classList.toggle("is-word", it.kind !== "Sentence");
    resetWords(); renderProgress(); setPhase("idle");
    const scene = $("rpScene"); scene.classList.remove("pop"); void scene.offsetWidth; scene.classList.add("pop");
    later("start", () => speak(false), 550);
  }
  function retry(){ $("rpResult").hidden = true; note(""); resetWords(); speak(false); $("rpMic").focus({ preventScroll:true }); }
  function next(){
    cancel("start"); stopListening(true); hush();
    if (st.q < st.queue.length - 1){ st.q++; round(); $("rpMic").focus({ preventScroll:true }); }
    else finishRun();
  }
  function start(queue){
    st.queue = queue && queue.length ? queue : RP_ITEMS.map((_, i) => i);
    st.q = 0; st.results = {}; st.queue.forEach(k => st.results[k] = { pass:false, tries:0 });
    view.classList.remove("is-done"); $("rpDone").hidden = true; $("rpStage").hidden = false; $("rpDock").hidden = false;
    $("rpScene").prepend(bolo);
    round();
  }

  /* ---------- end of the run ---------- */
  function finishRun(){
    const keys = st.queue, right = keys.filter(k => st.results[k].pass), missed = keys.filter(k => !st.results[k].pass);
    if (keys.length === RP_ITEMS.length) st.best = Math.max(st.best || 0, right.length);
    st.q = keys.length; renderProgress();
    $("rpResult").hidden = true; $("rpStage").hidden = true; $("rpDock").hidden = true;
    const all = !missed.length;
    $("rpDoneArt").prepend(bolo);
    $("rpDoneTitle").textContent = all ? "You said them all right!" : right.length ? `${right.length} of ${keys.length} said right` : "A tough round. Have another go";
    $("rpDoneSub").textContent = all ? "Every word matched what Bolo said." : "Practise the ones marked below until they flow.";
    $("rpList").innerHTML = keys.map(k => { const r = st.results[k];
      return `<li class="${r.pass ? "ok" : "no"}"><span class="rp-mark">${r.pass ? "✓" : "↻"}</span><span class="rp-li-t">${esc(RP_ITEMS[k].text)}</span><small>${r.pass ? (r.tries === 1 ? "First try" : r.tries + " tries") : r.tries ? "Not yet" : "Skipped"}</small></li>`; }).join("");
    const again = $("rpAgain"), missedBtn = $("rpMissed");
    missedBtn.hidden = all; missedBtn.textContent = missed.length === 1 ? "Practise the one I missed" : `Practise the ${missed.length} I missed`;
    missedBtn.onclick = () => start(missed);
    again.textContent = all ? "Practise again" : "Start over";
    again.onclick = () => start();
    $("rpDone").hidden = false; view.classList.add("is-done");
    setPhase("done", all || right.length >= keys.length / 2 ? "happy" : "idle");
    (all ? $("rpHome") : missedBtn).focus({ preventScroll:true });
    if (all) chime(true);
    renderEntry();
  }

  /* ---------- open / close ---------- */
  // what sits behind this screen in this lesson: the black top bar and the panel
  const BEHIND = () => [$("topbar"), document.querySelector(".panel")].filter(Boolean);
  function open(){
    if (st.open || (typeof recState === "object" && recState.on)) return;
    st.open = true; view.hidden = false; document.body.classList.add("in-repeat");
    BEHIND().forEach(el => el.inert = true);
    view.classList.remove("enter"); void view.offsetWidth; view.classList.add("enter");
    if (TTS) speechSynthesis.getVoices();
    start(); $("rpMic").focus({ preventScroll:true });
  }
  function close(){
    if (!st.open) return;
    cancel("start", "say", "silence", "nospeech", "cap", "kill");
    stopListening(true); hush();
    st.open = false; view.hidden = true; document.body.classList.remove("in-repeat");
    BEHIND().forEach(el => el.inert = false);
    renderEntry(); $("rpEntry") && $("rpEntry").focus({ preventScroll:true });
  }
  function renderEntry(){
    const s = $("rpEntrySub"); if (!s) return;
    s.textContent = st.best === null ? `Bolo says it, you say it back · ${RP_ITEMS.length} rounds` : `Best ${st.best} of ${RP_ITEMS.length} · practise again`;
  }

  $("rpEntry") && ($("rpEntry").onclick = open);
  $("rpClose").onclick = close; $("rpHome").onclick = close;
  $("rpMic").onclick = () => st.phase === "listening" ? stopListening() : listen();
  $("rpSay").onclick = () => { if (st.phase !== "result") { resetWords(); note(""); } speak(false); };
  $("rpSlow").onclick = () => { if (st.phase !== "result") { resetWords(); note(""); } speak(true); };
  $("rpSkip").onclick = next;

  // Keys, while this screen is open: Space = mic (or the main button on a result), Esc = back.
  // Caught first so nothing underneath also fires.
  window.addEventListener("keydown", e => {
    if (!st.open) return;
    e.stopPropagation();
    if (e.key === "Escape"){ e.preventDefault(); st.phase === "listening" ? (stopListening(true), setPhase("ready")) : close(); return; }
    if (e.key !== " " && e.key !== "Enter") return;
    if (e.target.closest && e.target.closest("button") && (e.key === "Enter" || e.target.id !== "rpMic")) return;   // let the focused button act
    e.preventDefault(); if (e.repeat) return;
    if (st.phase === "result") $("rpNext").click();
    else if (st.phase !== "done" && st.phase !== "checking") $("rpMic").click();
  }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden && st.open){ stopListening(true); hush(); if (st.phase === "listening" || st.phase === "speaking") setPhase("ready"); } });

  renderEntry();
  // entry: the home screen is redrawn often, so it asks for the card's line to be refreshed
  window.RepeatAfter = { open, close, entry:renderEntry, items:RP_ITEMS, hear: text => { if (st.open && st.phase !== "done"){ stopListening(true); hush(); check([tidy(text)]); } } };
})();
