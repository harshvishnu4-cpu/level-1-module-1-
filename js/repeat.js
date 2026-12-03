/* =========================================================
   LISTEN AND REPEAT
   A separate screen with Bolo, the character. Two kinds of round:
   Bolo says a phrase and the learner says it back, or Bolo gives a
   situation and loose words and the learner says the full sentence.
   Bolo reacts to each word as it is heard, then says the learner's
   words back in a funny voice before the result is shown.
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
  const tidy = s => s.replace(/\bgood[\s-]+bye\b/gi, "goodbye").replace(/\bevery[\s-]+one\b/gi, "everyone");   // the recogniser often writes "good bye"
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;

  /* Segment 1 rounds. Two kinds:
     - say it back:     { kind, text, tip }                    Bolo says it, the learner repeats it
     - make a sentence: { cue, text, words, tip, also }        Bolo gives a situation and loose words;
       the learner says the full sentence. "words" is the order the chips are shown in and may hold
       one wrong word. "also" lists other sentences that are accepted. */
  const RP_ITEMS = [
    { kind:"Greeting", text:"Good morning",     tip:"Say both words. “Morning” has two parts: “MOR-ning”." },
    { kind:"Farewell", text:"See you tomorrow", tip:"“Tomorrow” has three parts: “to-MOR-row”." },
    { cue:"It is 9 in the morning. You walk into the office and greet your whole team.",
      text:"Good morning, everyone.", words:["everyone", "morning", "good"],
      tip:"The greeting comes first, then the people you are greeting." },
    { cue:"It is 3 in the afternoon. You meet your teacher, Mr Rao. Greet him and call him “sir”.",
      text:"Good afternoon, sir.", words:["sir", "evening", "good", "afternoon"],
      tip:"From 12 noon until about 5 pm, the greeting is “Good afternoon”." },
    { cue:"The class is over. You will meet your friend again tomorrow. Say goodbye.",
      text:"Goodbye. See you tomorrow.", words:["tomorrow", "you", "goodbye", "see"], also:["Goodbye. I will see you tomorrow."],
      tip:"Say “Goodbye” first, then when you will meet again." },
    { cue:"You will meet your friend again tomorrow, in the morning. Tell them.",
      text:"See you tomorrow morning.", words:["morning", "you", "tomorrow", "see"],
      tip:"Say the day first, then the part of the day: “tomorrow morning”." },
    { cue:"You are leaving now. You will meet your friend again this evening. Tell them.",
      text:"See you in the evening.", words:["evening", "in", "see", "on", "the", "you"], also:["See you this evening."],
      tip:"Use “in the” before morning, afternoon and evening." },
    { cue:"Make a full sentence. Tell your friend that you will meet tomorrow.",
      text:"I will see you tomorrow.", words:["see", "tomorrow", "I", "you", "will"], also:["I'll see you tomorrow."],
      tip:"“Will” comes before the action word: “I will see”." },
  ];
  const MAX_TRIES = 3;                 // after this many misses, "Move on" becomes the main button
  const TTS = "speechSynthesis" in window && "SpeechSynthesisUtterance" in window;
  const NO_TIMING = { speakSecs:0, measured:false, pauses:[], longPauses:0 };

  const view = $("repeatView"); if (!view) return;
  const bolo = $("bolo"), textEl = $("rpText"), heardEl = $("rpHeard"), cueEl = $("rpCue"), chipsEl = $("rpChips"), fixEl = $("rpFix");
  const st = { open:false, queue:[], q:0, results:{}, phase:"idle", L:null, utt:null, timers:{}, best:null, reveal:false, pa:null, free:true, freeItem:null, said:0 };
  // the learner's own voice is recorded for Bolo to play back. Phones can't record and recognise at once, so there Bolo uses the browser voice.
  const CAN_REC = !!(navigator.mediaDevices && window.MediaRecorder) && !/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const clean = w => w.toLowerCase().replace(/[^a-z']/g, "");
  const words = t => t.split(/\s+/).filter(Boolean);

  // free talk has one item at a time, made as it goes; the practice rounds take theirs from RP_ITEMS
  const item = () => st.free ? st.freeItem : RP_ITEMS[st.queue[st.q]];
  const result = () => st.free ? st.freeItem.res : st.results[st.queue[st.q]];
  const lang = () => ($("srLang") && $("srLang").value) || "en-IN";
  const later = (name, fn, ms) => { clearTimeout(st.timers[name]); st.timers[name] = setTimeout(fn, ms); };
  const cancel = (...names) => names.forEach(n => clearTimeout(st.timers[n]));

  /* ---------- phase: drives the mic, the label and Bolo's mood ---------- */
  const MIC_LABEL = { idle:"Get ready…", speaking:"Listen…", ready:"Tap to speak", listening:"Listening… tap when you finish", checking:"Checking…", parrot:"Bolo is saying it back…" };
  const MOOD = { idle:"idle", speaking:"talk", ready:"idle", listening:"listen", checking:"listen", parrot:"parrot" };
  function setPhase(p, mood){
    st.phase = p; view.dataset.phase = p;
    bolo.dataset.mood = mood || MOOD[p] || "idle";
    const mic = $("rpMic");
    mic.classList.toggle("on", p === "listening");
    mic.disabled = !SR || p === "checking" || p === "parrot";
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
  // Says any text. One voice at a time. o: slow, rate, pitch, word(k) as each word starts, done()
  function sayText(text, o = {}){
    cancel("say"); speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang(); const v = pickVoice(); if (v){ u.voice = v; u.lang = v.lang.replace("_", "-"); }
    u.rate = o.rate || (o.slow ? 0.6 : 0.92); u.pitch = o.pitch || 1.08;
    const starts = []; text.replace(/\S+/g, (m, at) => starts.push(at));
    const done = () => { if (st.utt !== u) return; st.utt = null; cancel("say"); o.word && o.word(-1); o.done && o.done(); };
    u.onboundary = e => { if (st.utt !== u || !o.word || (e.name && e.name !== "word")) return; let k = 0; starts.forEach((s, i) => { if (s <= e.charIndex) k = i; }); o.word(k); };
    u.onend = u.onerror = done;
    st.utt = u;
    speechSynthesis.speak(u);
    later("say", done, 2500 + text.length * (o.slow ? 190 : 120));   // safety net: some voices never report the end
  }
  // Bolo says the phrase. In a make-a-sentence round Bolo says the situation, until the answer is on screen.
  function speak(slow){
    stopListening(true);
    const it = item(); if (!it) return;
    const shown = !it.cue || st.reveal, inResult = st.phase === "result";
    if (!TTS){ if (!inResult){ setPhase("ready"); note(it.cue ? "Read the situation, then tap the mic and say your sentence." : "This browser can't read it out. Read the words in the bubble, then tap the mic."); } return; }
    const mood = bolo.dataset.mood;
    if (inResult) bolo.dataset.mood = "talk"; else { note(""); setPhase("speaking"); }
    sayText(shown ? it.text : it.cue, { slow, word: shown && !it.free ? spokenWord : null,
      done: () => { if (st.phase === "speaking") setPhase("ready"); else if (st.phase === "result" && bolo.dataset.mood === "talk") bolo.dataset.mood = mood; } });
  }
  function spokenWord(k){ textEl.querySelectorAll(".rp-w").forEach((w, i) => w.classList.toggle("now", i === k)); }
  function hush(){
    cancel("say", "parrot", "model"); st.utt = null; if (TTS) speechSynthesis.cancel(); spokenWord(-1);
    if (st.pa){ try { st.pa.audio && st.pa.audio.pause(); } catch(e){} st.pa = null; }
  }

  /* ---------- Bolo reacts, and says the learner's words back ---------- */
  function react(kind){   // "nod" for a right word, "hmm" for a word that doesn't fit
    bolo.classList.remove("nod", "hmm"); void bolo.offsetWidth; bolo.classList.add(kind);
    later("react", () => bolo.classList.remove("nod", "hmm"), 520);
  }
  async function recStart(L){
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio:true });
      if (st.L !== L){ stream.getTracks().forEach(t => t.stop()); return; }
      const mr = L.mr = new MediaRecorder(stream), chunks = [];
      mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
      L.clip = new Promise(res => { mr.onstop = () => { stream.getTracks().forEach(t => t.stop()); res(chunks.length ? new Blob(chunks, { type:mr.mimeType }) : null); }; });
      mr.start();
    } catch(e){}
  }
  function recStop(L){ try { if (L.mr && L.mr.state !== "inactive") L.mr.stop(); } catch(e){} }
  // Plays the learner's own recording faster and higher. With no recording, the browser voice says their words in a high voice.
  function parrot(said, clip, then){
    const P = st.pa = { audio:null };
    const end = () => { if (st.pa !== P) return; st.pa = null; cancel("parrot", "say"); st.utt = null; then(); };
    const byVoice = () => { if (st.pa !== P) return; if (!TTS) return end(); sayText(said, { pitch:1.9, rate:1.12, done:end }); };
    setPhase("parrot");
    later("parrot", end, 8000);
    Promise.race([Promise.resolve(clip), new Promise(r => setTimeout(r, 700))]).then(blob => {
      if (st.pa !== P) return;
      if (!blob || blob.size < 1500) return byVoice();
      const a = P.audio = new Audio(URL.createObjectURL(blob));
      a.preservesPitch = a.mozPreservesPitch = a.webkitPreservesPitch = false; a.playbackRate = 1.4;
      a.onended = end; a.onerror = byVoice;
      a.play().catch(byVoice);
    });
  }

  /* ---------- listening ---------- */
  function listen(){
    if (!SR || st.L) return;
    hush();
    const ref = tokenize(item().text);
    const L = st.L = { segs:[], interim:"", err:"", stopping:false, okN:0, hypN:0 };
    const rec = L.rec = new SR();
    rec.lang = lang(); rec.continuous = true; rec.interimResults = true; rec.maxAlternatives = 3;
    rec.onresult = e => {
      if (st.L !== L) return;
      L.segs = []; L.interim = "";
      for (let i = 0; i < e.results.length; i++){ const r = e.results[i]; if (r.isFinal) L.segs.push(Array.from(r, a => a.transcript)); else L.interim += r[0].transcript + " "; }
      const said = topText(L); if (!said) return;
      cancel("nospeech");
      if (item().free){ paintFree(L, said); later("silence", () => stopListening(), 1800); return; }
      // light up the words as they are heard; stop soon after the last one, or after a short silence
      // (this app's align() takes plain words for what was said and calls a right word "match")
      const hyp = tokenize(said).map(t => t.w), ops = align(ref, hyp), ok = new Set(), okTok = ops.filter(o => o.op === "match");
      okTok.forEach(o => ok.add(ref[o.r].wi));
      paintHeard(ok);
      if (okTok.length > L.okN) react("nod"); else if (hyp.length > L.hypN) react("hmm");
      L.okN = okTok.length; L.hypN = hyp.length;
      note("“" + said + "”");
      later("silence", () => stopListening(), okTok.length >= ref.length ? 600 : 1800);
    };
    rec.onerror = e => { L.err = e.error; };
    rec.onend = () => { if (st.L === L) finish(L); };
    try { rec.start(); } catch(e){ L.err = "start-failed"; finish(L); return; }
    resetWords(); note("");
    setPhase("listening");
    if (CAN_REC) recStart(L);
    later("nospeech", () => stopListening(), 8000);
    later("cap", () => stopListening(), 20000);
  }
  const topText = L => tidy(L.segs.map(s => s[0]).join(" ") + " " + L.interim).replace(/\s+/g, " ").trim();
  function stopListening(silent){
    const L = st.L; if (!L) return;
    cancel("silence", "nospeech", "cap");
    if (silent){ st.L = null; cancel("kill"); recStop(L); try { L.rec.abort(); } catch(e){} return; }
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
    st.L = null; cancel("silence", "nospeech", "cap", "kill"); recStop(L);
    // The recogniser gives up to three guesses for what it heard. Use the one closest to the text,
    // so the learner is not marked down for the recogniser's own mishearing.
    const cands = [...new Set([0, 1, 2].map(k => tidy(L.segs.map(s => s[k] || s[0]).join(" ") + " " + L.interim).replace(/\s+/g, " ").trim()))].filter(Boolean);
    if (!cands.length){
      resetWords(); setPhase("ready", "oops");
      note(SR_ERR[L.err] || (L.err && L.err !== "no-speech" && L.err !== "aborted" ? "Speech recognition failed. Tap the mic to try again." : "I didn't hear anything. Tap the mic and say it again."), "warn");
      return;
    }
    if (item().free) checkFree(cands[0], L.clip); else check(cands, L.clip);
  }

  /* ---------- checking and the result bar ---------- */
  function check(cands, clip){
    cancel("start"); hush();
    const it = item(), make = !!it.cue;
    // a make-a-sentence round can accept more than one sentence: use the closest
    const scored = [];
    cands.forEach(c => [it.text, ...(it.also || [])].forEach(ans => scored.push({ said:c, ans, R:scoreReadAloud({ text:ans }, c, NO_TIMING) })));
    scored.sort((a, b) => a.R.errs.length - b.R.errs.length || a.R.weighted - b.R.weighted);
    const { said, ans, R } = scored[0], pass = R.errs.length === 0;
    const res = result(), free = st.free;
    res.tries++; if (pass) res.pass = true;
    const last = !free && st.q === st.queue.length - 1, giveUp = !pass && res.tries >= MAX_TRIES;
    st.reveal = !make || pass || giveUp;

    // colour the sentence: what was right, missed, changed or added.
    // In a make-a-sentence round the words that are not right yet stay blank, until it is right or the tries run out.
    const CLS = { ok:"good", none:"good", note:"good", err:"bad", skip:"miss", unread:"miss", minor:"minor", tip:"tip" };
    const orig = words(ans), right = new Set();
    const added = i => (R.inserts[i] || []).filter(x => x.cls === "err").map(x => `<span class="rp-add">+ ${esc(x.w)}</span> `).join("");
    const paint = () => { textEl.innerHTML = orig.map((w, i) => {
      const c = CLS[R.words[i].cls] || "good", isRight = c !== "bad" && c !== "miss";
      if (isRight) right.add(i);
      return added(i) + (st.reveal || isRight ? `<span class="rp-w ${c}">${esc(w)}</span>` : `<span class="rp-w rp-slot bad" style="--n:${w.length}">&nbsp;</span>`);
    }).join(" ") + (added(orig.length) ? " " + added(orig.length) : "");
    if (make) markChips(st.reveal || ans !== it.text ? null : right); };
    note("You said: “" + said + "”");

    const q = s => "“" + esc(s) + "”";
    const line = x => x.ins ? `You added ${q(x.said)}.`
      : x.said === undefined ? `You missed ${q(x.expected)}.`
      : x.pattern === "order" ? `The word order changed: ${q(x.said)} for ${q(x.expected)}.`
      : `${esc(x.type)}: ${q(x.said)} for ${q(x.expected)}.`;
    // a make-a-sentence round says what is wrong without giving the missing words away
    const hint = x => x.ins ? `${q(x.said)} does not belong in this sentence.`
      : x.pattern === "order" ? "The words are not in the right order."
      : `${q(x.said)} does not fit there.`;
    let title, body = "", tip = "";
    if (pass){
      const soft = R.minors[0] || R.issues.find(x => x.cls === "tip");
      title = soft ? "Good. One small thing" : (make ? ["Well made!", "That's the sentence!", "Right words, right order!"] : ["Well said!", "Spot on!", "Clear and correct!"])[res.tries % 3];
      if (soft){ body = (soft.cls === "tip" ? `It sounded like ${q(soft.said)} for ${q(soft.expected)}. ` : line(soft) + " ") + esc(soft.why || ""); tip = soft.cls === "tip" ? it.tip : ""; }
      else if (make){ body = res.tries === 1 ? "You made the right sentence, first time." : "You made the right sentence."; tip = it.tip; }
      else body = res.tries === 1 ? "Every word was right, first time." : "Every word was right.";
    } else {
      const missed = R.errs.filter(x => x.said === undefined && !x.ins), rest = R.errs.filter(x => !missed.includes(x));
      const parts = rest.slice(0, 2).map(make ? hint : line);
      if (missed.length && make && !giveUp) parts.push(missed.length === 1 ? "One word is missing." : missed.length + " words are missing.");
      else if (missed.length) parts.push(`You missed ${missed.slice(0, 4).map(x => q(x.expected)).join(", ")}${missed.length > 4 ? " and more" : ""}.`);
      title = giveUp ? (make ? "Here is the sentence" : "Keep this one for later") : make ? "Not yet. Try once more" : "Almost. Try it once more";
      body = parts.slice(0, 2).join(" "); tip = it.tip;
    }
    // Bolo says the learner's words back first, then the result comes up
    parrot(said, clip, () => {
      paint();
      showResult({ pass, title, body, tip,
        main: pass || giveUp ? (free ? "Say something new" : last ? "See results" : pass ? "Continue" : "Move on") : "Try again",
        mainDo: pass || giveUp ? next : retry,
        alt: pass ? "" : giveUp ? "Try again" : free ? "Say something new" : (last ? "Finish" : "Skip for now"),
        altDo: giveUp ? retry : next });
      chime(pass);
      if (make && giveUp) later("model", () => speak(false), 800);   // Bolo says the right sentence
    });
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

  /* ---------- free talk: say anything, Bolo says it back and checks the grammar ---------- */
  // The grammar check has two parts. The rules below and js/answer-scoring.js run on the device.
  // When GRAMMAR_ONLINE is true the sentence (text only) is also sent to the free LanguageTool service,
  // which finds many more mistakes. It needs no key. Set it to false to keep everything on the device.
  const GRAMMAR_ONLINE = true;
  const TOPICS = ["Say any sentence. I will say it back and check the grammar.", "Tell me what you did yesterday.", "Tell me about your family.",
    "What do you do every morning?", "Tell me about your work or your studies.", "What will you do tomorrow?"];
  const S3 = { go:"goes", have:"has", do:"does", study:"studies", teach:"teaches", watch:"watches" };
  const BASE = { went:"go", came:"come", saw:"see", ate:"eat", did:"do", took:"take", made:"make", bought:"buy", met:"meet", gave:"give", got:"get", told:"tell", said:"say" };
  const ING = w => (/e$/.test(w) ? w.slice(0, -1) : w) + "ing";
  const LOCAL = [
    { re:/(?<!\b(?:do|does|did|will|can|could|should|would|may|might|must|let|lets|make|made|help|saw|see|and)\s)\b(he|she|it)\s+(go|have|do|like|want|need|work|live|play|come|eat|know|say|make|take|get|study|teach|watch|love|speak)\b/gi,
      fix:m => `${m[1]} ${S3[m[2].toLowerCase()] || m[2] + "s"}`, msg:"With he, she or it, the action word takes “s” or “es”." },
    { re:/(?<!\band\s)\b(I)\s+(is|are)\b/g, fix:() => "I am", msg:"With “I”, use “am”." },
    { re:/(?<!\band\s)\b(you|we|they)\s+(is|am)\b/gi, fix:m => `${m[1]} are`, msg:"With you, we and they, use “are”." },
    { re:/(?<!\band\s)\b(he|she|it)\s+(are|am)\b/gi, fix:m => `${m[1]} is`, msg:"With he, she and it, use “is”." },
    { re:/\b(did(?:n't| not)?)\s+(went|came|saw|ate|did|took|made|bought|met|gave|got|told|said)\b/gi, fix:m => `${m[1]} ${BASE[m[2].toLowerCase()]}`, msg:"After “did” or “didn’t”, use the simple form of the action word." },
    { re:/\b(am|is|are|was|were)\s+(go|come|work|live|eat|play|study|learn|read|write|speak|watch)\b/gi, fix:m => `${m[1]} ${ING(m[2])}`, msg:"After am, is, are, was or were, the action word ends in “-ing”." },
  ];
  // what was heard, written as a sentence: a capital at the start, "I", and a full stop or question mark
  const asSentence = s => {
    s = s.trim().replace(/\bi\b/g, "I"); s = s.charAt(0).toUpperCase() + s.slice(1);
    return /[.!?]$/.test(s) ? s : s + (/^(what|where|when|why|who|how|do|does|did|is|are|am|can|could|will|would|should)\b/i.test(s) ? "?" : ".");
  };
  function deviceHits(text){
    const hits = [];
    LOCAL.forEach(r => { r.re.lastIndex = 0; let m; while ((m = r.re.exec(text))) hits.push({ index:m.index, length:m[0].length, repl:r.fix(m), msg:r.msg }); });
    if (window.AnswerScore) try {
      window.AnswerScore.grammarHits(text, { written:false }).filter(h => h.kind === "grammar").forEach(h => {
        if (h.index !== undefined) hits.push({ index:h.index, length:h.length, repl:h.repl, msg:h.msg });
        else { const at = text.indexOf(h.quote); if (at >= 0) hits.push({ index:at, length:h.quote.length, repl:h.fix, msg:h.msg }); }
      });
    } catch(e){}
    return hits;
  }
  async function onlineHits(text){
    if (!GRAMMAR_ONLINE || !navigator.onLine) return null;
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 4500);
    try {
      const r = await fetch("https://api.languagetool.org/v2/check", { method:"POST", signal:ac.signal, headers:{ "Content-Type":"application/x-www-form-urlencoded" },
        body:new URLSearchParams({ text, language:"en-GB", disabledCategories:"CASING,PUNCTUATION,TYPOGRAPHY,TYPOS,STYLE,REDUNDANCY" }) });
      if (!r.ok) return null;
      return (await r.json()).matches.filter(m => m.replacements && m.replacements.length)
        .map(m => ({ index:m.offset, length:m.length, repl:(m.replacements.find(x => !/^brethren$/i.test(x.value)) || m.replacements[0]).value, msg:m.message }));
    } catch(e){ return null; } finally { clearTimeout(t); }
  }
  // -> { text, edits:[{ index, length, repl, msg }], corrected, online }
  async function grammar(said){
    const text = asSentence(said), online = await onlineHits(text), edits = [];
    [...deviceHits(text), ...(online || [])].sort((a, b) => a.index - b.index || b.length - a.length)
      .forEach(h => { const p = edits[edits.length - 1]; if (!p || h.index >= p.index + p.length) edits.push(h); });
    let corrected = text; edits.slice().reverse().forEach(e => { corrected = corrected.slice(0, e.index) + e.repl + corrected.slice(e.index + e.length); });
    return { text, edits, corrected, online:!!online };
  }
  const marked = (text, edits, old) => { let out = "", at = 0;
    edits.forEach(e => { out += esc(text.slice(at, e.index)) + (old ? `<span class="rp-w bad">${esc(text.slice(e.index, e.index + e.length))}</span>` : `<b>${esc(e.repl)}</b>`); at = e.index + e.length; });
    return out + esc(text.slice(at)); };

  function freeRound(){
    st.freeItem = { free:true, cue:TOPICS[st.said % TOPICS.length], text:"", res:{ pass:false, tries:0 } }; st.reveal = false;
    $("rpResult").hidden = true; note(""); fixEl.hidden = true;
    $("rpTitle").textContent = "Talk to Bolo"; $("rpKind").textContent = "Say any sentence";
    cueEl.hidden = false; cueEl.textContent = st.freeItem.cue;
    chipsEl.hidden = true; chipsEl.innerHTML = "";
    textEl.classList.remove("is-word", "is-make"); textEl.classList.add("is-free"); textEl.innerHTML = "";
    renderProgress(); setPhase("idle");
    const scene = $("rpScene"); scene.classList.remove("pop"); void scene.offsetWidth; scene.classList.add("pop");
    later("start", () => speak(false), 550);
  }
  // the words in the bubble while the learner is speaking: each new word pops in and Bolo nods
  function paintFree(L, said){
    const ws = words(said);
    textEl.innerHTML = ws.map((w, i) => `<span class="rp-w${i >= L.hypN ? " pop" : ""}">${esc(w)}</span>`).join(" ");
    if (ws.length > L.hypN) react("nod");
    L.hypN = ws.length;
  }
  function checkFree(said, clip){
    cancel("start"); hush();
    const it = item(), found = grammar(said);   // the check runs while Bolo says it back
    st.said++; renderProgress();
    textEl.innerHTML = words(said).map(w => `<span class="rp-w">${esc(w)}</span>`).join(" ");
    note("");
    parrot(said, clip, async () => {
      setPhase("checking");
      const g = await found;
      if (!st.open || item() !== it) return;
      const n = g.edits.length, q = s => "“" + esc(s) + "”";
      it.text = g.corrected; st.reveal = true;   // "Hear it again" now says the correct sentence
      if (!n){
        textEl.innerHTML = `<span class="rp-w good">${esc(g.text)}</span>`;
        showResult({ pass:true, title:["No mistake found", "That sounds right!", "Good sentence!"][st.said % 3], body:"Bolo did not find a grammar mistake in this sentence.", tip:"", main:"Say something new", mainDo:next, alt:"" });
        chime(true); return;
      }
      textEl.innerHTML = marked(g.text, g.edits, true);
      fixEl.innerHTML = marked(g.text, g.edits, false); fixEl.hidden = false;
      const why = g.edits.slice(0, 1).map(e => `${q(g.text.slice(e.index, e.index + e.length))} should be ${q(e.repl)}. ${esc(e.msg)}`).join(" ") + (n > 1 ? " The other fixes are underlined above." : "");
      showResult({ pass:false, title:n === 1 ? "One thing to fix" : n + " things to fix", body:why, tip:"",
        main:"Say it the right way", mainDo:() => fixRound(g.corrected, g.edits[0].msg), alt:"Say something new", altDo:next });
      chime(false);
      later("model", () => { const mood = bolo.dataset.mood; bolo.dataset.mood = "talk"; sayText(g.corrected, { done:() => { if (st.phase === "result") bolo.dataset.mood = mood; } }); }, 800);
    });
  }
  // after a mistake: the learner says the corrected sentence, checked like any say-it-back round
  function fixRound(text, tip){
    hush();
    st.freeItem = { fix:true, kind:"Sentence", text, tip, res:{ pass:false, tries:0 } }; st.reveal = false;
    $("rpResult").hidden = true; note(""); fixEl.hidden = true; cueEl.hidden = true;
    $("rpTitle").textContent = "Now say it the right way"; $("rpKind").textContent = "The correct sentence";
    textEl.classList.remove("is-free"); resetWords(); setPhase("idle");
    later("start", () => speak(false), 300); $("rpMic").focus({ preventScroll:true });
  }
  function startFree(){
    st.free = true; st.said = 0;
    view.classList.remove("is-done"); $("rpDone").hidden = true; $("rpStage").hidden = false; $("rpDock").hidden = false;
    $("rpScene").prepend(bolo); modeUI();
    freeRound();
  }
  function modeUI(){ $("rpSkip").hidden = st.free; $("rpMode").textContent = st.free ? "Or try the practice rounds" : "Or talk freely with Bolo"; }

  /* ---------- rounds ---------- */
  // the phrase in the bubble. In a make-a-sentence round each word is a blank until it is heard.
  function resetWords(){
    const it = item();
    textEl.innerHTML = words(it.text).map(w => it.cue ? `<span class="rp-w rp-slot" style="--n:${w.length}" data-w="${esc(w)}">&nbsp;</span>` : `<span class="rp-w">${esc(w)}</span>`).join(" ");
    if (it.cue) markChips(new Set());
  }
  function paintHeard(ok){
    const make = !!item().cue;
    textEl.querySelectorAll(".rp-w").forEach((w, i) => {
      const on = ok.has(i); if (on === w.classList.contains("heard")) return;
      w.classList.toggle("heard", on);
      if (make){ w.classList.toggle("rp-slot", !on); w.textContent = on ? w.dataset.w : " "; }
      if (on){ w.classList.remove("pop"); void w.offsetWidth; w.classList.add("pop"); }
    });
    if (make) markChips(ok);
  }
  // the loose words. Each chip knows which blank it fills (-1 for a word that doesn't belong).
  function buildChips(it){
    const slots = words(it.text).map(clean), taken = new Set();
    chipsEl.innerHTML = it.words.map(w => { const k = slots.findIndex((s, i) => s === clean(w) && !taken.has(i)); taken.add(k);
      return `<button class="rp-word" type="button" data-slot="${k}" title="Hear this word">${esc(w)}</button>`; }).join("");
  }
  function markChips(ok){   // ok: the blanks that are filled; null = the answer is on screen, so every right word is used
    chipsEl.querySelectorAll(".rp-word").forEach(c => { const k = +c.dataset.slot; c.classList.toggle("used", k >= 0 && (!ok || ok.has(k))); });
  }
  function renderProgress(){
    if (st.free){ $("rpProg").innerHTML = ""; $("rpCount").textContent = st.said + " said"; return; }
    const n = st.queue.length;
    $("rpProg").innerHTML = st.queue.map((k, i) => `<i class="${i < st.q ? (st.results[k].pass ? "done" : "skip") : i === st.q ? "now" : ""}"></i>`).join("");
    $("rpProg").setAttribute("aria-valuenow", st.q); $("rpProg").setAttribute("aria-valuemax", n);
    $("rpCount").textContent = `${Math.min(st.q + 1, n)} / ${n}`;
  }
  function round(){
    const it = item();
    const make = !!it.cue; st.reveal = false;
    $("rpResult").hidden = true; note("");
    $("rpTitle").textContent = make ? "Make the sentence, then say it" : "Listen, then say it back";
    $("rpKind").textContent = make ? "Make a sentence" : it.kind;
    cueEl.hidden = !make; cueEl.textContent = it.cue || "";
    chipsEl.hidden = !make; if (make) buildChips(it); else chipsEl.innerHTML = "";
    textEl.classList.toggle("is-word", !make && it.kind !== "Sentence"); textEl.classList.toggle("is-make", make);
    resetWords(); renderProgress(); setPhase("idle");
    const scene = $("rpScene"); scene.classList.remove("pop"); void scene.offsetWidth; scene.classList.add("pop");
    later("start", () => speak(false), 550);
  }
  function retry(){ hush(); st.reveal = false; $("rpResult").hidden = true; note(""); resetWords(); speak(false); $("rpMic").focus({ preventScroll:true }); }
  function next(){
    cancel("start"); stopListening(true); hush();
    if (st.free){ freeRound(); $("rpMic").focus({ preventScroll:true }); return; }
    if (st.q < st.queue.length - 1){ st.q++; round(); $("rpMic").focus({ preventScroll:true }); }
    else finishRun();
  }
  function start(queue){
    st.free = false; fixEl.hidden = true; textEl.classList.remove("is-free"); modeUI();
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
    startFree(); $("rpMic").focus({ preventScroll:true });
  }
  function close(){
    if (!st.open) return;
    cancel("start", "say", "silence", "nospeech", "cap", "kill", "react");
    stopListening(true); hush();
    st.open = false; view.hidden = true; document.body.classList.remove("in-repeat");
    BEHIND().forEach(el => el.inert = false);
    renderEntry(); $("rpEntry") && $("rpEntry").focus({ preventScroll:true });
  }
  function renderEntry(){
    const s = $("rpEntrySub"); if (!s) return;
    s.textContent = st.best === null ? "Say anything. Bolo says it back and checks your grammar" : `Best ${st.best} of ${RP_ITEMS.length} · practise again`;
  }

  $("rpEntry") && ($("rpEntry").onclick = open);
  $("rpClose").onclick = close; $("rpHome").onclick = close;
  $("rpMic").onclick = () => st.phase === "listening" ? stopListening() : listen();
  const busy = () => st.phase === "checking" || st.phase === "parrot";
  const again = slow => { if (busy()) return; if (st.phase !== "result") { resetWords(); note(""); } speak(slow); };
  $("rpSay").onclick = () => again(false);
  $("rpSlow").onclick = () => again(true);
  // tap a loose word to hear it
  chipsEl.onclick = e => {
    const c = e.target.closest(".rp-word"); if (!c || !TTS || busy() || st.phase === "listening") return;
    cancel("start"); if (st.phase === "speaking" || st.phase === "idle") setPhase("ready");
    sayText(c.textContent);
  };
  $("rpSkip").onclick = next;
  $("rpMode").onclick = () => { cancel("start"); stopListening(true); hush(); st.free ? start() : startFree(); $("rpMic").focus({ preventScroll:true }); };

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
    else if (st.phase !== "done" && !busy()) $("rpMic").click();
  }, true);
  document.addEventListener("visibilitychange", () => { if (document.hidden && st.open && st.phase !== "parrot"){ stopListening(true); hush(); if (st.phase === "listening" || st.phase === "speaking") setPhase("ready"); } });

  renderEntry();
  // entry: the home screen is redrawn often, so it asks for the card's line to be refreshed
  window.RepeatAfter = { open, close, entry:renderEntry, items:RP_ITEMS, hear: text => { if (st.open && st.phase !== "done"){ stopListening(true); hush(); item().free ? checkFree(tidy(text)) : check([tidy(text)]); } } };
})();
