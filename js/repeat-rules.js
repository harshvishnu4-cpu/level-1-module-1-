/* Listen and repeat: the scoring rules. Kept inside one function so its helper names
   (esc, align, lev, stem, bare, tokenize ...) cannot clash with the lesson code.
   repeat.js reads what it needs from window.RepeatRules. */
(function(){
/* What repeat.js needs from its host page: esc(), the read-aloud thresholds (RD), and the
   read-aloud scoring rules (tokenize, align, scoreReadAloud and what they use).
   In the Speak Up app these live in app.js, settings.js and score-reading.js. */
const esc = (s)=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* Read-aloud thresholds: starting values, to agree with the language expert */
const RD = { minorWeight:0.5, paceLo:110, paceHi:160, wordByWordWpc:1.8, punctPauseS:0.25, midPauseS:0.4, hesitationS:3,
  accBands:[[0.98,4],[0.95,3],[0.90,2],[0.80,1]] }; // starting values, to agree with the language expert

/* --- text normalisation --- */
const CONTR={"don't":"do not","can't":"can not","cannot":"can not","won't":"will not","i'm":"i am","it's":"it is","you're":"you are","we're":"we are","they're":"they are","isn't":"is not","aren't":"are not","didn't":"did not","doesn't":"does not","let's":"let us","that's":"that is","there's":"there is","i'll":"i will","we'll":"we will","you'll":"you will","i've":"i have","we've":"we have","wasn't":"was not","haven't":"have not","shouldn't":"should not","couldn't":"could not","wouldn't":"would not"};
const ONES=["zero","one","two","three","four","five","six","seven","eight","nine","ten","eleven","twelve","thirteen","fourteen","fifteen","sixteen","seventeen","eighteen","nineteen"];
const TENS=["","","twenty","thirty","forty","fifty","sixty","seventy","eighty","ninety"];
function numWords(n){ n=+n; if(n<20) return ONES[n]; if(n<100) return TENS[Math.floor(n/10)]+(n%10?" "+ONES[n%10]:""); if(n<1000) return ONES[Math.floor(n/100)]+" hundred"+(n%100?" "+numWords(n%100):""); return String(n); }
function normPiece(s){
  s=s.toLowerCase().replace(/[’‘]/g,"'");
  s=s.replace(/\b(\d+)\s*([ap])\.?\s?m\.?/g,(m,d,a)=>d+" "+a+"m");
  s=s.replace(/\bdr\.?(?=\s|$)/g,"doctor").replace(/\bmr\.?(?=\s|$)/g,"mister").replace(/\bmrs\.?(?=\s|$)/g,"missus");
  s=s.replace(/\b\d+\b/g,d=>numWords(d));
  Object.entries(CONTR).forEach(([k,v])=>{ s=s.replace(new RegExp("\\b"+k.replace("'","'")+"\\b","g"),v); });
  return s.replace(/[^a-z0-9' \-]/g," ").replace(/-/g," ").split(/\s+/).filter(Boolean).map(w=>w.replace(/^'+|'+$/g,""));
}
function refTokens(text){
  const out=[];
  text.split(/\s+/).filter(Boolean).forEach(raw=>{
    const punct=(raw.match(/[,.;:?!]+$/)||[""])[0];
    const pieces=normPiece(raw.replace(/[,.;:?!"“”]+/g,""));
    pieces.forEach((w,i)=>out.push({w, raw, punct: i===pieces.length-1?punct:"", first:i===0}));
  });
  return out;
}

/* --- alignment --- */
function align(ref, hyp){
  const n=ref.length, m=hyp.length, D=[];
  for(let i=0;i<=n;i++){ D[i]=new Array(m+1).fill(0); D[i][0]=i; }
  for(let j=0;j<=m;j++) D[0][j]=j;
  for(let i=1;i<=n;i++) for(let j=1;j<=m;j++){
    const same=bare(ref[i-1].w)===bare(hyp[j-1]);
    D[i][j]=Math.min(D[i-1][j-1]+(same?0:1), D[i-1][j]+1, D[i][j-1]+1);
  }
  const ops=[]; let i=n,j=m;
  while(i>0||j>0){
    const same = i>0&&j>0 && bare(ref[i-1].w)===bare(hyp[j-1]);
    if(same && D[i][j]===D[i-1][j-1]){ ops.push({op:"match", r:i-1, h:j-1}); i--; j--; continue; }
    if(i>0&&D[i][j]===D[i-1][j]+1){ ops.push({op:"del", r:i-1}); i--; continue; }
    if(i>0&&j>0&&!same&&D[i][j]===D[i-1][j-1]+1){ ops.push({op:"sub", r:i-1, h:j-1}); i--; j--; continue; }
    ops.push({op:"ins", h:j-1, r:i}); j--;
  }
  return ops.reverse();
}
const bare=(w)=>w.replace(/'s$/,"s").replace(/'/g,"");

/* --- classifying substitutions --- */
const SHORTF=/^(\d|dr\.?$|mr\.?$|mrs\.?$|am[.,]?$|pm[.,]?$)/i;
const SMALL=new Set(["a","an","the","in","on","at","of","for","to","my","your","this","that","and","but","with","from","by","our","their","his","her"]);
const SYN=[["kids","children"],["kid","child"],["big","large"],["start","begin"],["shop","store"],["quick","fast"],["buy","purchase"],["talk","speak"],["near","close"],["sheet","page"],["note","message"],["visit","come"],["return","give back"]];
const TENSE=[["go","goes","went","gone","going"],["come","comes","came"],["see","sees","saw","seen"],["take","takes","took","taken"],["is","was","are","were","be","been"],["has","have","had"],["do","does","did","done"],["make","makes","made"],["meet","meets","met"],["send","sends","sent"],["will","would"],["can","could"],["look","looks","looked"]];
function lev(a,b){ const d=Array.from({length:a.length+1},(_,i)=>[i]); for(let j=1;j<=b.length;j++) d[0][j]=j; for(let i=1;i<=a.length;i++) for(let j=1;j<=b.length;j++) d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1)); return d[a.length][b.length]; }
function stem(w){ return w.replace(/(ies|es|s|ed|d|ing|est|er|ly)$/,""); }
function isSubseq(s,t){ let i=0; for(const c of t) if(c===s[i]) i++; return i===s.length; }
function classifySub(ref, hyp, names){
  const r=bare(ref), h=bare(hyp);
  if(names.includes(r)) return {level:"none", type:"Name said differently"};
  if(SYN.some(p=>p.includes(r)&&p.includes(h))) return {level:"minor", type:"Swapped for a word that means the same"};
  if(SMALL.has(r)&&SMALL.has(h)) return {level:"minor", type:"Swapped a small word"};
  if(TENSE.some(g=>g.includes(r)&&g.includes(h))) return {level:"error", type:"Changed the tense"};
  { const [s,l]= h.length<r.length?[h,r]:[r,h]; const suf=l.slice(s.length);
    if(h!==r && (l.startsWith(s) && ["s","es","ed","d","ing","er","est","ly"].includes(suf) || (s.endsWith("y") && l===s.slice(0,-1)+"ies") || (s.endsWith("e") && l===s.slice(0,-1)+"ing")))
      return {level:"error", type: h.length<r.length?"Dropped a word ending":"Added a word ending"}; }
  if(h.length>=3 && r.length-h.length>=2 && isSubseq(h,r)) return {level:"error", type:"Dropped a syllable"};
  if(lev(r,h)<=2 && r.length>=3) return {level:"error", type:"Swapped for a similar word"};
  if(r[0]===h[0]) return {level:"error", type:"Guessed from the first letter"};
  return {level:"error", type:"Read a different word"};
}

/* --- scoring --- */
function readScore(L, rawText, A){
  const ref=refTokens(L.passage);
  const notes=[], ignored=[];
  let hyp=normPiece(rawText);
  // title read first: not an error
  const tt=normPiece(L.passageTitle);
  if(tt.length && hyp.slice(0,tt.length).join(" ")===tt.join(" ") && ref.slice(0,tt.length).map(t=>t.w).join(" ")!==tt.join(" ")){ hyp=hyp.slice(tt.length); ignored.push("Read the title first"); }
  // self-corrections: "X no Y", "X sorry Y", "X I mean Y"
  const refSet=new Set(ref.map(t=>bare(t.w)));
  const fixed=[];
  for(let i=0;i<hyp.length;i++){
    const two=hyp[i+1]==="i"&&hyp[i+2]==="mean";
    const mark=(hyp[i+1]==="no"&&!refSet.has("no"))||(hyp[i+1]==="sorry"&&!refSet.has("sorry"))||two;
    const nextW=two?hyp[i+3]:hyp[i+2];
    if(mark && nextW && refSet.has(bare(nextW)) && hyp[i]!==nextW){ ignored.push(`Corrected “${hyp[i]}” to “${nextW}”`); i+= two?2:1; continue; }
    fixed.push(hyp[i]);
  }
  hyp=fixed;
  const ops=align(ref, hyp);
  const marks=ref.map(()=>({level:"ok"}));
  const added=[]; // {beforeRef, word, level, type}
  const FILL=new Set(["um","umm","uh","uhh","erm","hmm","ah"]);
  const PUNCT_WORDS=new Set(["comma","period","stop","full","question","mark"]);
  // word order swaps
  for(let k=0;k<ops.length-1;k++){
    const a=ops[k], b=ops[k+1];
    if(a.op==="sub"&&b.op==="sub"&&b.r===a.r+1&&bare(hyp[a.h])===bare(ref[b.r].w)&&bare(hyp[b.h])===bare(ref[a.r].w)){
      marks[a.r]={level:"error", type:"Changed the word order", said:hyp[a.h]+" "+hyp[b.h]}; marks[b.r]={level:"none", type:"Part of the same order change"};
      a.done=b.done=true;
    }
  }
  for(let k=0;k<ops.length-2;k++){
    const a=ops[k], b=ops[k+1], c=ops[k+2];
    if(a.op==="ins"&&b.op==="match"&&c.op==="del"&&!c.done&&c.r===b.r+1&&bare(hyp[a.h])===bare(ref[c.r].w)){ marks[b.r]={level:"error", type:"Changed the word order", said:hyp[a.h]+" "+hyp[b.h]}; a.done=c.done=true; continue; }
    if(a.op==="del"&&b.op==="match"&&c.op==="ins"&&!a.done&&bare(hyp[c.h])===bare(ref[a.r].w)&&b.r===a.r+1){ marks[a.r]={level:"error", type:"Changed the word order", said:hyp[b.h]+" "+hyp[c.h]}; a.done=c.done=true; }
  }
  const lastReadOp = (()=>{ for(let k=ops.length-1;k>=0;k--) if(ops[k].op!=="del") return k; return -1; })();
  let repeatRun=0;
  ops.forEach((o,k)=>{
    if(o.done) return;
    if(o.op==="del"){ marks[o.r]={level:"skip", type: k>lastReadOp ? "Stopped before the end" : "Skipped a word"}; return; }
    if(o.op==="sub"){ const c=classifySub(ref[o.r].w, hyp[o.h], L.names); if(SHORTF.test(ref[o.r].raw) && c.level==="error") c.type="Read a number or short form wrongly"; marks[o.r]={...c, said:hyp[o.h]}; return; }
    if(o.op==="ins"){
      const w=hyp[o.h];
      if(FILL.has(w)){ notes.push("filler"); return; }
      const prevRefs=ref.slice(Math.max(0,o.r-4), o.r+1).map(t=>bare(t.w));
      if(prevRefs.includes(bare(w))){ repeatRun++; notes.push("repeat"); return; }
      if(PUNCT_WORDS.has(w)){ if(w!=="full") added.push({beforeRef:o.r, word:w==="stop"?"full stop":w, level:"minor", type:"Said the punctuation aloud"}); return; }
      const nb=[ref[o.r],ref[o.r-1]].filter(Boolean);
      if(nb.some(t=>SHORTF.test(t.raw)) && (/^[a-z]$/.test(w)&&w!=="a"&&w!=="i" || ONES.includes(w)||TENS.includes(w))){ const t=nb.find(t=>SHORTF.test(t.raw)); const ri=ref.indexOf(t); if(marks[ri].level==="ok") marks[ri]={level:"error", type:"Read a number or short form wrongly", said:w}; return; }
      added.push({beforeRef:o.r, word:w, level:"error", type:"Added a word"});
    }
  });
  // counts
  let errors=0, minors=0;
  marks.forEach(m=>{ if(m.level==="error"||m.level==="skip") errors++; else if(m.level==="minor") minors++; });
  added.forEach(a=>{ if(a.level==="error") errors++; else minors++; });
  const weighted=errors+RD.minorWeight*minors;
  const acc=Math.max(0,1-weighted/ref.length);
  let accMark=0; for(const [th,mk] of RD.accBands){ if(acc>=th){ accMark=mk; break; } }

  const R={L, ref, hyp, marks, added, errors, minors, acc, accMark, notes:[], ignored, A, measures:[], work:[], did:[]};
  // pace + phrasing (need audio)
  if(A && A.chunks.length){
    const wordsRead=hyp.length;
    const wpm=wordsRead/A.speakTime*60;
    const wpc=wordsRead/A.chunks.length;
    const wordByWord = wpc<RD.wordByWordWpc && A.chunks.length>4;
    let pace = wpm>=RD.paceLo&&wpm<=RD.paceHi ? 3 : (wpm>=RD.paceLo-20&&wpm<=RD.paceHi+20) ? 2 : (wpm>=RD.paceLo-40&&wpm<=RD.paceHi+40) ? 1 : 0;
    if(wordByWord) pace=Math.max(0,pace-1);
    // phrasing
    const punctCount=ref.filter(t=>t.punct).length - (ref[ref.length-1].punct?1:0);
    const breaks=A.pauses.filter(p=>p.d>=RD.punctPauseS).length;
    const longBreaks=A.pauses.filter(p=>p.d>=RD.midPauseS).length;
    const midPhrase=Math.max(0, longBreaks-punctCount);
    const runThrough = punctCount>0 && breaks < punctCount*0.5;
    const midFail = midPhrase/(ref.length/10) > 1;
    let flat = A.range!==null && A.range<3;
    let qFail=false, qInfo=null;
    const qi=ref.findIndex(t=>t.punct.includes("?"));
    if(qi>=0){
      const wt=wordTimes(A, ref.length); const t=wt[qi]?wt[qi].e:A.speechEnd;
      const ch=chunkAt(A,t); const c=ch?contourAt(A,ch):{reliable:false};
      if(c.reliable){ qInfo=c; qFail = c.shape!=="rise"; }
    }
    let phrasing=3 - (midFail?1:0) - (runThrough?1:0) - ((flat||qFail)?1:0);
    phrasing=Math.max(0,phrasing);
    Object.assign(R,{wpm, wordByWord, pace, phrasing, midPhrase, runThrough, midFail, flat, qFail, qInfo, breaks, punctCount});
    R.score=Math.floor(accMark+pace+phrasing+1e-9);
    R.measures.push(`Pace ${Math.round(wpm)} wpm (target ${RD.paceLo}–${RD.paceHi}) · ${wpc.toFixed(1)} words per breath group`);
    R.measures.push(`Pauses ≥${RD.punctPauseS}s: ${breaks} for ${punctCount} commas/full stops inside the passage · extra pauses ≥${RD.midPauseS}s: ${midPhrase}`);
    R.measures.push(`Pitch range ${A.range==null?"n/a":A.range.toFixed(1)} st${qInfo?` · question end ${qInfo.change>0?"+":""}${qInfo.change.toFixed(1)} st (${qInfo.shape})`:qi>=0?" · question end not tracked":""} · signal-to-noise ${A.snr.toFixed(0)} dB`);
    // notes only
    const longH=A.pauses.find(p=>p.d>=RD.hesitationS); if(longH) R.notes.push(`You stopped for ${longH.d.toFixed(0)} seconds at ${longH.s.toFixed(0)} s. That’s fine, but try to keep going.`);
    const tail=A.frames.filter(q=>q.active&&q.t>=A.speechEnd-0.8); if(tail.length){ const td=tail.reduce((a,q)=>a+q.db,0)/tail.length; if(A.avgDb-td>=10) R.notes.push("Your voice faded on the last words. Keep them as clear as the first."); }
    // work on (pace/phrasing)
    if(wordByWord) R.work.push({lost:1, text:"You read word by word. Group words into short phrases."});
    if(wpm>RD.paceHi) R.work.push({lost:3-pace, text:"You read too fast, so words may blur. Slow down a little."});
    else if(wpm<RD.paceLo) R.work.push({lost:3-pace, text:"You read slowly, which can lose the meaning. Try a steadier flow."});
    if(runThrough) R.work.push({lost:1, text:"You ran through commas and full stops. Take a short pause at each one."});
    if(midFail) R.work.push({lost:1, text:"You paused in the middle of phrases. Keep phrases like “a short note” together."});
    if(qFail) R.work.push({lost:1, time:qInfo.time, text:"Your voice didn’t go up on the question. Let it rise at the end."});
    else if(flat) R.work.push({lost:1, text:"Your voice was flat. Let it rise and fall, and stress the key words."});
    if(!wordByWord && pace===3) R.did.push("Good, steady pace.");
    if(!runThrough && !midFail) R.did.push("You paused in the right places.");
    if(qInfo && !qFail) R.did.push("Your voice went up on the question.");
  } else { R.score=null; }
  // notes from text
  const nf=R_notesCount(notes,"filler"), nr=R_notesCount(notes,"repeat");
  if(nf) R.notes.push(`You used ${nf} filler${nf>1?"s":""} like “umm”. A silent pause works better.`);
  if(nr) R.notes.push(repeatRun>=4 ? "You lost your place and re-read part of a line. Try following with your finger." : `You repeated ${nr} word${nr>1?"s":""}. That’s normal, and it doesn’t lower your score.`);
  // word errors grouped
  const groups={};
  marks.forEach((m,i)=>{ if(["error","skip","minor"].includes(m.level)){ (groups[m.type]=groups[m.type]||[]).push(ref[i].raw.replace(/[,.;:?!]+$/,"")); } });
  added.forEach(a=>{ (groups[a.type]=groups[a.type]||[]).push(a.word); });
  const gl=Object.entries(groups).sort((a,b)=>b[1].length-a[1].length);
  gl.forEach(([type,ws])=>R.work.unshift({lost:ws.length, word:true, text:`${type}: ${[...new Set(ws)].map(w=>"“"+w+"”").join(", ")}`}));
  if(!errors&&!minors) R.did.unshift("Every word read correctly.");
  else if(acc>=0.95) R.did.unshift("Almost every word read correctly.");
  R.work=R.work.slice(0,4);
  if(R.score!=null) R.band= R.score>=8?"Secure":R.score>=5?"Developing":"Beginning";
  const lost={accuracy:4-accMark, pace:R.pace!=null?3-R.pace:0, phrasing:R.phrasing!=null?3-R.phrasing:0};
  const worst=Object.entries(lost).sort((a,b)=>b[1]-a[1])[0];
  R.next = worst[1]===0 ? "Try reading it once more with a bit more expression." :
    worst[0]==="accuracy" ? (gl.length? `Practise the words you missed: tap each one below to hear it, then read the passage again.` : "Read slowly once, then at normal pace.") :
    worst[0]==="pace" ? (R.wpm>RD.paceHi ? "Read it again a little slower." : "Read it again in phrases, not single words.") :
    "Read it again and pause only at commas and full stops.";
  return R;
}
function R_notesCount(arr,k){ return arr.filter(x=>x===k).length; }

/* --- for repeat.js (Listen and repeat): the same rules, reported per original word --- */
function tokenize(text){ let wi=-1; return refTokens(text).map(t=>{ if(t.first) wi++; return {...t, wi}; }); }
function scoreReadAloud(item, said){
  const R=readScore({passage:item.text, passageTitle:"", names:item.names||[]}, said, null);
  const clean=(raw)=>raw.replace(/[,.;:?!"“”]+$/,"");
  const rank={ok:0,none:1,minor:2,err:3,skip:4};
  const words=[], inserts={}, errs=[], minors=[], wiOf=[]; let wi=-1, lastSkip=-1;
  R.ref.forEach((t,i)=>{
    if(t.first){ wi++; words[wi]={cls:"ok"}; }
    wiOf[i]=wi;
    const m=R.marks[i], cls={ok:"ok",none:"none",minor:"minor",error:"err",skip:"skip"}[m.level];
    if(rank[cls]>rank[words[wi].cls]) words[wi].cls=cls;
    const x={type:m.type, said:m.said, expected:clean(t.raw), cls};
    if(m.level==="error"){ if(m.type==="Changed the word order") x.pattern="order"; errs.push(x); }
    else if(m.level==="skip"){ x.said=undefined; if(lastSkip!==wi) errs.push(x); lastSkip=wi; }
    else if(m.level==="minor"){ x.why="The meaning mostly survives."; minors.push(x); }
  });
  R.added.forEach(a=>{
    const k = a.beforeRef<R.ref.length ? wiOf[a.beforeRef] : words.length;
    const x={ins:true, said:a.word, type:a.type, cls:a.level==="error"?"err":"minor"};
    (inserts[k]=inserts[k]||[]).push({cls:x.cls, w:a.word});
    if(a.level==="error") errs.push(x); else { x.why="It doesn’t change the meaning."; minors.push(x); }
  });
  return {words, inserts, errs, minors, issues:[], weighted:R.errors+RD.minorWeight*R.minors};
}
window.RepeatRules = { esc, tokenize, align, scoreReadAloud };
})();
