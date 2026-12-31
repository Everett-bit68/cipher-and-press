const STAGES = [
    {
        id: 1,
        code: "DISPATCH 01",
        briefing: "Lets cipher. Just slide the slider until the text becomes English. So simple.",
        plaintext: "HOLD THE PRESS",
        shift: 7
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
let stampTimer = null;
let strikes = 0;
let ink = MAX_INK;
let hintsUsed = 0;
function caesar(text,shift){
    const s = ((shift % 26) + 26) % 26;
    return text.replace(/[A-Z]/g, (ch)=>
        String.fromCharCode(((ch.charCodeAt(0)-65+s)% 26)+65)
    );
}
let currentStage = STAGES[0];
let encoded = "";
let resetTimer = null;
function loadStage(stage){
    clearTimeout(resetTimer);
    currentStage = stage;
    encoded = caesar(stage.plaintext, stage.shift);
    strikes = 0;
    shiftSlider.value = 0;
    ink = MAX_INK;
    hintsUsed = 0;
    inkDisplayEl.textContent = `Ink: ${ink}`;
    setControlsDisabled(false);
    shiftSlider.disabled = false;
    submitBtn.disabled = false;
    strikesDisplayEl.textContent = `Strikes: ${strikes} / ${MAX_STRIKES}`;
    stageLabelEl.textContent = `STAGE ${stage.id} · ${stage.code}`;
    statusEl.textContent = "";
    briefingEl.textContent = stage.briefing;
    cipherTextEl.textContent = encoded;
    stampOverlayEl.classList.remove("visible", "rejected");
    render();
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
    if (isRejected){
        deskEl.classList.remove("shake");
        void deskEl.offsetWidth;
        deskEl.classList.add("shake");
        stampTimer = setTimeout(()=>{
            stampOverlayEl.classList.remove("visible");
        },550);
    }
}
function stepShift(delta){
    const current = Number(shiftSlider.value);
    const next = (current + delta + 26) % 26;
    shiftSlider.value = next;
    render();
}
function setControlsDisabled(disabled){
    shiftSlider.disabled = disabled;
    stepDownBtn.disabled = disabled;
    stepUpBtn.disabled = disabled;
    submitBtn.disabled = disabled;
    hintBtn.disabled = disabled || ink <= 0;
}
stepDownBtn.addEventListener("click", ()=> stepShift(-1));
stepUpBtn.addEventListener("click",()=> stepShift(1));
shiftSlider.addEventListener("input",render);
submitBtn.addEventListener("click",()=>{
    const attempt = caesar(encoded, -Number(shiftSlider.value));
    if (attempt === currentStage.plaintext){
        statusEl.textContent = "Approved";
        showStamp("APPROVED", false);
        setControlsDisabled(true);
    } else {
        strikes += 1;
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
    inkDisplayEl.textContent = `Ink: ${ink}`;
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
loadStage(STAGES[0]);