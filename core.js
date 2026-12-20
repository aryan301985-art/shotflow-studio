/* ShotFlow Studio — deterministic script and timing utilities. */
(function(root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.ShotFlow = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function() {
  "use strict";
  const round = n => Math.round(n * 10) / 10;
  const t = n => round(n).toFixed(1);
  const clean = s => String(s ?? "").trim();
  const words = s => (String(s).match(/[\p{L}\p{M}\p{N}]+(?:['’.-][\p{L}\p{M}\p{N}]+)*/gu) || []).length;
  const defaults = {
    title: "The locked episode", duration: 20, rate: 160, aspect: "9:16 vertical",
    style: "Cinematic photorealism, warm natural light, 35mm lens look, realistic skin texture, shallow depth of field.",
    location: "A cozy living room in the late afternoon.", locationTag: "@LIVING_ROOM",
    characters: "MAYA — casual lavender kurta, holding her phone. @MAYA\nARJUN — navy polo, standing beside her. @ARJUN",
    rules: "Preserve faces, costumes, props, lighting and blocking across shots. No captions or random UI. Upright smartphone only when scripted. Maintain natural Hindi lip-sync.",
    shots: [
      {camera:"Medium close-up", action:"Maya looks up from her phone, surprised.", speaker:"MAYA", dialogue:"अरे, अगला एपिसोड कहाँ गया?", hold:0.4},
      {camera:"Close-up", action:"Arjun leans slightly toward her, curious.", speaker:"ARJUN", dialogue:"क्या हुआ? कहानी तो अभी शुरू ही हुई थी!", hold:0.3},
      {camera:"Medium close-up", action:"Maya turns the phone toward Arjun, keeping it upright.", speaker:"MAYA", dialogue:"देखो, यहाँ लिखा है कि अगला एपिसोड अभी उपलब्ध नहीं है।", hold:0.4},
      {camera:"Close-up", action:"Arjun gives a knowing smile; Maya reacts naturally.", speaker:"ARJUN", dialogue:"चलो फिर, कोई नई कहानी देखते हैं!", hold:0.4}
    ]
  };
  const cameras = ["Close-up","Medium close-up","Medium two-shot","Wide shot","Extreme close-up / insert","Over-the-shoulder","Custom"];
  function validate(p) {
    if (!p || typeof p !== "object") throw Error("Project must be an object.");
    if (!Number.isFinite(Number(p.duration)) || Number(p.duration) < 1 || Number(p.duration) > 3600)
      throw Error("Target duration must be between 1 and 3600 seconds.");
    if (!Number.isFinite(Number(p.rate)) || Number(p.rate) < 60 || Number(p.rate) > 300)
      throw Error("Speech rate must be between 60 and 300 words per minute.");
    if (!Array.isArray(p.shots) || !p.shots.length || p.shots.length > 100)
      throw Error("Add between 1 and 100 shots.");
    for (const s of p.shots) {
      if (!s || typeof s !== "object" || Array.isArray(s)) throw Error("Invalid shot.");
      if (!Number.isFinite(Number(s.hold)) || Number(s.hold) < 0 || Number(s.hold) > 60)
        throw Error("Action allowance must be between 0 and 60 seconds per shot.");
    }
    return p;
  }
  function plan(project) {
    const p = validate(project);
    const target = Math.round(Number(p.duration)*10);
    const rate = Number(p.rate);
    const details = p.shots.map((s, index) => {
      const count = words(s.dialogue);
      const speech = count * 60 / rate;
      const minimum = Math.ceil(Math.max(0.5, speech + Number(s.hold)) * 10 - 1e-8);
      return {index, count, speech, minimum};
    });
    const totalMinimum = details.reduce((sum, d) => sum + d.minimum, 0);
    const allocations = details.map(d => d.minimum);
    const budget = Math.max(target, totalMinimum);
    const extra = budget - totalMinimum;
    const shares = details.map(d => extra * d.minimum / totalMinimum);
    let left = extra;
    shares.forEach((share,i) => {const base = Math.floor(share); allocations[i] += base; left -= base});
    shares.map((share,i) => ({i,frac:share-Math.floor(share)})).sort((a,b)=>b.frac-a.frac||a.i-b.i)
      .slice(0,left).forEach(x=>allocations[x.i]++);
    let cursor = 0;
    const shots = details.map((d,i) => {
      const duration = allocations[i];
      const result = {...d, start:cursor/10, end:(cursor+duration)/10, duration:duration/10, estimatedSpeech:round(d.speech)};
      cursor += duration;
      return result;
    });
    return {target:target/10, total:cursor/10, minimum:totalMinimum/10, exceeds:totalMinimum>target,
      extraNeeded:Math.max(0,totalMinimum-target)/10, wordCount:details.reduce((sum,d)=>sum+d.count,0), shots};
  }
  function prompt(p) {
    const timing = plan(p);
    const lines = [
      "VIDEO PROMPT — "+(clean(p.title)||"Untitled project"),
      "FORMAT: "+(clean(p.aspect)||"9:16 vertical")+" | Planned runtime: "+t(timing.total)+" seconds",
      "TARGET: "+t(timing.target)+" seconds | Speech estimate: "+p.rate+" WPM",
    ];
    if (timing.exceeds) lines.push("TIMING WARNING: The dialogue and action allowance require about "+t(timing.extraNeeded)+" additional seconds at this speech rate. Do not omit or speed up lines unnaturally.");
    lines.push("", "CHARACTERS / REFERENCE TAGS", clean(p.characters)||"No character references supplied.",
      "", "LOCATION", [clean(p.locationTag),clean(p.location)].filter(Boolean).join(" — ")||"No location specified.",
      "", "VISUAL STYLE", clean(p.style)||"Natural cinematic visuals.", "", "CONTINUITY & PERFORMANCE",
      clean(p.rules)||"Maintain consistent identity, wardrobe, props and location. Deliver written dialogue exactly.",
      "Only the written dialogue is spoken. Maintain natural reactions and precise lip-sync. Do not translate, omit, paraphrase or add dialogue.",
      "", "SHOT LIST");
    p.shots.forEach((s,i) => {
      const d=timing.shots[i];
      lines.push("", "SHOT "+(i+1)+" | "+t(d.start)+"–"+t(d.end)+"s ("+t(d.duration)+"s)",
        "CAMERA: "+(clean(s.camera)||"Medium close-up"),
        "ACTION: "+(clean(s.action)||"Keep the established blocking."));
      if (clean(s.dialogue)) lines.push((clean(s.speaker)||"SPEAKER")+": "+String(s.dialogue));
      else lines.push("No dialogue.");
    });
    return lines.join("\n");
  }
  function normalize(input) {
    if (!input || typeof input !== "object" || Array.isArray(input)) throw Error("Invalid project file.");
    const p = {};
    for (const field of ["title","aspect","style","location","locationTag","characters","rules"])
      p[field] = String(input[field] ?? defaults[field]);
    p.duration=Number(input.duration); p.rate=Number(input.rate);
    p.shots=Array.isArray(input.shots)?input.shots.map(s=>{
      if (!s || typeof s!=="object" || Array.isArray(s)) throw Error("Invalid shot.");
      return {camera:String(s.camera??"Medium close-up"),action:String(s.action??""),speaker:String(s.speaker??""),dialogue:String(s.dialogue??""),hold:Number(s.hold??0)};
    }):[];
    return validate(p);
  }
  return {words, plan, prompt, normalize, defaults, cameras};
});
