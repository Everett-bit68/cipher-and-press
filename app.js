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
let stampTimer = null;
function caesar(text,shift){
    const s = ((shift % 26) + 26) % 26;
    return text.replace(/[A-Z]/g, (ch)=>
        String.fromCharCode(((ch.charCodeAt(0)-65+s)% 26)+65)
    );
}
let currentStage = STAGES[0];
let encoded = "";
function loadStage(stage){
    currentStage = stage;
    encoded = caesar(stage.plaintext, stage.shift);
    shiftSlider.value = 0;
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
shiftSlider.addEventListener("input",render);
submitBtn.addEventListener("click",()=>{
    const attempt = caesar(encoded, -Number(shiftSlider.value));
    if (attempt === currentStage.plaintext){
        statusEl.textContent = "Approved";
        showStamp("APPROVED", false);
    } else {
        statusEl.textContent = "Try again";
        showStamp("REJECTED", true);
    }
});
loadStage(STAGES[0]);