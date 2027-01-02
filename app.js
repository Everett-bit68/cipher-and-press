const STAGES = [
    {
        id: 1,
        code: "DISPATCH 01",
        briefing: "Lets cipher. Just slide the slider until the text becomes English. So simple.",
        plaintext: "HOLD THE PRESS",
        shift: 7
    },
    {
        id: 2,
        code: "DISPATCH 02",
        briefing: 'Longer text, double check ur decoded line before u stamp',
        plaintext: "DAWN AT DOCK NINE",
        shift: 16
    },
    {
        id: 3,
        code: "DISPATCH 03",
        briefing: 'Final stage (for now). Watch the edges and use ur ink wisely',
        plaintext: "KEEP THE MESSAGE SECRET",
        shift: 21
    }
];
const stageLabelEl = document.getElementById("stageLabel");
const briefingEl = document.getElementById("briefing");
const cipherTextEl = document.getElementById("cipherText");
const decodedTextEl = document.getElementById("decodedText");
const shiftSlider = document.getElementById("shiftSlider");
const shiftValEl = document.getElementById("shiftVal");
const submitBtn = document.getElementById("submitBtn");
const statusEl = document.getElementById("status");
const deskEl = document.querySelector(".desk");
const stampOverlayEl = document.getElementById("stampOverlay");
const MAX_STRIKES = 3;
const strikesDisplayEl = document.getElementById("strikesDisplay");
const stepDownBtn = document.getElementById("stepDownBtn");
const stepUpBtn = document.getElementById("stepUpBtn");
const MAX_INK = 3;
const inkDisplayEl = document.getElementById("inkDisplay");
const hintBtn = document.getElementById("hintBtn");
const sfxToggleBtn = document.getElementById("sfxToggleBtn");
const SoundFX = {
    tick(){
        playTone({freq: 520, endFreq: 260, duration: 0.035, type: "square", gainPeak: 0.03});
    },
    ink(){
        playTone({freq: 680, endFreq: 920, duration: 0.07, type: "sine", gainPeak: 0.05});
    },
    reject(){
        playTone({freq: 150, endFreq: 55, duration: 0.22, type: "sawtooth", gainPeak: 0.09});
        playTone({freq: 110, endFreq: 75, duration: 0.16, type: "triangle", gainPeak: 0.08, delay: 0.05});
    },
    approve(){
        playTone({freq: 523.25, duration: 0.12, type: "triangle", gainPeak: 0.07, delay: 0});
        playTone({freq: 659.25, duration: 0.14, type: "triangle", gainPeak: 0.07, delay: 0.08});
        playTone({freq: 783.99, duration: 0.24, type: "sine", gainPeak: 0.08, delay: 0.16});
    }
};
const fxToggleBtn = document.getElementById("fxToggleBtn");
const nextStageBtn = document.getElementById("nextStageBtn");
const STORAGE_KEY = "cipher_press_progress_v1";
const stageSelectorEl = document.getElementById("stageSelector");
const runSummaryEl = document.getElementById("runSummary");
const summaryClearedEl = document.getElementById("summaryCleared");
const summaryStrikesEl = document.getElementById("summaryStrikes");
const summaryInkEl = document.getElementById("summaryInk");
const replayRunBtn = document.getElementById("replayRunBtn");
let fxEnabled = true;
let stampTimer = null;
let strikes = 0;
let ink = MAX_INK;
let hintsUsed = 0;
let sfxEnabled = true;
let audioCtx = null;
function caesar(text,shift){
    const s = ((shift % 26) + 26) % 26;
    return text.replace(/[A-Z]/g, (ch)=>
        String.fromCharCode(((ch.charCodeAt(0)-65+s)% 26)+65)
    );
}
let currentStage = STAGES[0];
let encoded = "";
let resetTimer = null;
let runStrikes = 0;
let runInkUsed = 0;
let runCompleted = false;
function loadStage(stage){
    clearTimeout(resetTimer);
    if (runCompleted){
        runStrikes = 0;
        runInkUsed = 0;
        runCompleted = false;
    }
    currentStage = stage;
    encoded = caesar(stage.plaintext, stage.shift);
    strikes = 0;
    shiftSlider.value = 0;
    ink = MAX_INK;
    hintsUsed = 0;
    inkDisplayEl.textContent = `Ink: ${ink}`;
    setControlsDisabled(false);
    strikesDisplayEl.textContent = `Strikes: ${strikes} / ${MAX_STRIKES}`;
    stageLabelEl.textContent = `STAGE ${stage.id} · ${stage.code}`;
    statusEl.textContent = "";
    briefingEl.textContent = stage.briefing;
    cipherTextEl.textContent = encoded;
    stampOverlayEl.classList.remove("visible", "rejected");
    nextStageBtn.hidden = true;
    runSummaryEl.hidden = true;
    render();
    renderStageSelector();
}
function render(){
    const shift = Number(shiftSlider.value);
    shiftValEl.textContent = shift;
    decodedTextEl.textContent = caesar(encoded,-shift);
}
function showStamp(text, isRejected = false){
    clearTimeout(stampTimer);
    stampOverlayEl.textContent = text;
    stampOverlayEl.classList.toggle("rejected", isRejected);
    stampOverlayEl.classList.add("visible");
    isRejected ? SoundFX.reject() : SoundFX.approve();
    if (isRejected){
        if (fxEnabled){
            deskEl.classList.remove("shake");
            void deskEl.offsetWidth;
            deskEl.classList.add("shake");
        }
        stampTimer = setTimeout(()=>{
            stampOverlayEl.classList.remove("visible");
        },550);
    }
}
function stepShift(delta){
    const current = Number(shiftSlider.value);
    const next = (current + delta + 26) % 26;
    shiftSlider.value = next;
    SoundFX.tick();
    render();
}
function setControlsDisabled(disabled){
    shiftSlider.disabled = disabled;
    stepDownBtn.disabled = disabled;
    stepUpBtn.disabled = disabled;
    submitBtn.disabled = disabled;
    hintBtn.disabled = disabled || ink <= 0;
}
function getAudioCtx(){
    if (!sfxEnabled) return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx){
        audioCtx = new AudioContextClass();
    }
    if (audioCtx.state === "suspended"){
        audioCtx.resume();
    }
    return audioCtx;
}
function playTone({freq, endFreq = freq, duration = 0.08, type="triangle", gainPeak = 0.08, delay = 0}){
    const ctx = getAudioCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq,now);
    if (endFreq !== freq){
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(gainPeak, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
}
function loadProgress(){
    try{
        const raw = localStorage.getItem(STORAGE_KEY);
        if (!raw) return { unlocked: [1], cleared: []};
        const parsed = JSON.parse(raw);
        const unlocked = Array.isArray(parsed.unlocked) && parsed.unlocked.length ? parsed.unlocked : [1];
        const cleared = Array.isArray(parsed.cleared) ? parsed.cleared : [];
        return {unlocked, cleared};
    } catch{
        return {unlocked: [1], cleared: []};
    }
}
function saveProgress(){
    try{
        localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
    } catch{

    }
}
let progress = loadProgress();
function renderStageSelector(){
    if (!stageSelectorEl) return;
    stageSelectorEl.innerHTML = "";
    STAGES.forEach((stage, index)=>{
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "stage-pill";
        btn.textContent = String(stage.id).padStart(2,"0");
        btn.title = `${stage.code} | Shift ${stage.shift}`;
        const isUnlocked = progress.unlocked.includes(stage.id);
        const isCleared = progress.cleared.includes(stage.id);
        const isActive = currentStage && currentStage.id === stage.id;
        btn.disabled = !isUnlocked;
        btn.setAttribute("aria-pressed", String(isActive));
        if (isActive) btn.classList.add("active");
        if (isCleared) btn.classList.add("cleared");
        btn.addEventListener("click",()=>{
            if (!progress.unlocked.includes(stage.id)) return;
            SoundFX.tick();
            loadStage(stage);
        });
        stageSelectorEl.appendChild(btn);
    });
}
stepDownBtn.addEventListener("click", ()=> stepShift(-1));
stepUpBtn.addEventListener("click",()=> stepShift(1));
shiftSlider.addEventListener("input",()=>{
    render();
    SoundFX.tick();
});
submitBtn.addEventListener("click",()=>{
    const attempt = caesar(encoded, -Number(shiftSlider.value));
    if (attempt === currentStage.plaintext){
        statusEl.textContent = "Approved";
        showStamp("APPROVED", false);
        setControlsDisabled(true);
        if (!progress.cleared.includes(currentStage.id)){
            progress.cleared.push(currentStage.id);
        }
        const currentIndex = STAGES.findIndex((s)=> s.id === currentStage.id);
        const nextStage = STAGES[currentIndex + 1];
        if (nextStage && !progress.unlocked.includes(nextStage.id)){
            progress.unlocked.push(nextStage.id);
        }
        saveProgress();
        renderStageSelector();
        if (currentIndex >= 0 && currentIndex < STAGES.length - 1){
            nextStageBtn.hidden = false;
        } else {
            statusEl.textContent = "Approved | All dispatches cleared";
            summaryClearedEl.textContent = `${progress.cleared.length} / ${STAGES.length}`;
            summaryStrikesEl.textContent = String(runStrikes);
            summaryInkEl.textContent = String(runInkUsed);
            runSummaryEl.hidden = false;
            runCompleted = true;
        }
    } else {
        strikes += 1;
        runStrikes += 1;
        strikesDisplayEl.textContent = `Strikes: ${strikes} / ${MAX_STRIKES}`;
        showStamp("REJECTED", true);
        if (strikes >= MAX_STRIKES){
            statusEl.textContent = "Too many strikes. Dispatch reset";
            setControlsDisabled(true);
            resetTimer = setTimeout(()=> loadStage(currentStage), 700);
        } else {
            statusEl.textContent = "Try again";
        }
    }
});
hintBtn.addEventListener("click", ()=>{
    if (submitBtn.disabled || ink <=0) return;
    ink -=1;
    hintsUsed +=1;
    runInkUsed += 1;
    inkDisplayEl.textContent = `Ink: ${ink}`;
    SoundFX.ink();
    const radius = hintsUsed === 1?5: hintsUsed === 2?2:1;
    const minShift = Math.max(0, currentStage.shift - radius);
    const maxShift = Math.min(25, currentStage.shift + radius);
    statusEl.textContent = `Hint: Shift is between ${minShift} and ${maxShift} (inclusive)`;
    if (ink <=0){
        hintBtn.disabled = true;
    }
});
document.addEventListener("keydown", (e)=>{
    if (submitBtn.disabled) return;
    if (e.key === "ArrowLeft"){
        e.preventDefault();
        stepShift(-1);
    } else if (e.key === "ArrowRight"){
        e.preventDefault();
        stepShift(1);
    } else if (e.key === "Enter"){
        e.preventDefault();
        submitBtn.click();
    }
});
sfxToggleBtn.addEventListener("click",()=>{
    sfxEnabled = !sfxEnabled;
    sfxToggleBtn.textContent = sfxEnabled ? "SFX: ON" : "SFX: OFF";
    sfxToggleBtn.setAttribute("aria-pressed", String(sfxEnabled));
    sfxToggleBtn.classList.toggle("muted", !sfxEnabled);
    if (sfxEnabled) SoundFX.tick();
});
fxToggleBtn.addEventListener("click",()=>{
    fxEnabled = !fxEnabled;
    fxToggleBtn.textContent = fxEnabled ? "FX: ON" : "FX: OFF";
    fxToggleBtn.setAttribute("aria-pressed", String(fxEnabled));
    fxToggleBtn.classList.toggle("muted", !fxEnabled);
    deskEl.classList.toggle("no-fx", !fxEnabled);
    if (fxEnabled) SoundFX.tick();
});
nextStageBtn.addEventListener("click",()=>{
    const currentIndex = STAGES.findIndex((s)=> s.id === currentStage.id);
    const nextStage = STAGES[currentIndex + 1];
    if (!nextStage) return;
    SoundFX.ink();
    loadStage(nextStage);
});
replayRunBtn.addEventListener("click",()=>{
    runStrikes = 0;
    runInkUsed = 0;
    runCompleted = false;
    SoundFX.ink();
    loadStage(STAGES[0]);
});
loadStage(STAGES[0]);