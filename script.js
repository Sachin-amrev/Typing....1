const typingText = document.querySelector(".typing-text");
const inputField = document.querySelector(".input-field");
const timeLeftTag = document.querySelector("#time-left");
const wpmTag = document.querySelector("#wpm");
const cpmTag = document.querySelector("#cpm");
const accuracyTag = document.querySelector("#accuracy");
const mistakesTag = document.querySelector("#mistakes");
const tryAgainBtn = document.querySelector(".retry-btn");
const resultModal = document.querySelector(".result-modal");
const timerBtns = document.querySelectorAll(".timer-btn");
const soundBtn = document.querySelector("#sound-toggle");

const finalWpm = document.querySelector("#final-wpm");
const finalAccuracy = document.querySelector("#final-accuracy");
const finalMistakes = document.querySelector("#final-mistakes");
const resultTier = document.querySelector("#result-tier");

let timer,
    maxTime = 60,
    timeLeft = maxTime,
    charIndex = 0,
    mistakes = 0,
    isTyping = false,
    inactivityTimer,
    soundEnabled = true;

const textData = [
    "The sun diped below the horizon, painting the sky in hues of orange and pink. It was a sight to behold, a momentary pause in the chaos of the day. Birds flew back to their nests, their silhouettes small against the vast canvas of the evening sky. The air turned cooler, a gentle breeze rustling the leaves of the ancient oak tree that stood as a silent witness to the passage of time.",
    "Technology has transformed the way we live and work. From the invention of the wheel to the rise of artificial intelligence, human ingenuity has known no bounds. We are now connected in ways our ancestors could never have imagined, sharing information and ideas at the speed of light. Yet, amidst this progress, we must not lose sight of our humanity and the connections that truly matter.",
    "Music is a universal language that transcends borders and cultures. It has the power to evoke emotions, to heal, and to inspire. Whether it is the rhythmic beating of a drum or the soaring melody of a violin, music speaks to the soul. It connects us to our past, grounds us in the present, and gives us hope for the future.",
    "The ocean is a world of mystery and wonder. Beneath its surface lies a vibrant ecosystem teeming with life. From the microscopic plankton to the majestic blue whale, every creature plays a vital role in maintaining the balance of this underwater realm. Exploring the depths of the ocean reveals beauty and secrets that have been hidden for centuries.",
    "Reading is a journey into the unknown. It allows us to travel to distant lands, meet fascinating characters, and experience lives different from our own. Through books, we gain knowledge, empathy, and a deeper understanding of the world around us. In the pages of a story, we find comfort, adventure, and the endless possibilities of the human imagination."
];

// Audio Context
const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
function playSound(type) {
    if (!soundEnabled) return;
    if (audioCtx.state === 'suspended') audioCtx.resume();

    const osc = audioCtx.createOscillator();
    const gainNode = audioCtx.createGain();

    osc.connect(gainNode);
    gainNode.connect(audioCtx.destination);

    if (type === 'click') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
    } else if (type === 'error') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(150, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.5, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.1);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.1);
    }
}

function loadParagraph() {
    // Generate a long text by concatenating random paragraphs
    // 300 WPM * 5 min = 1500 words. Average paragraph is ~60 words.
    // So we need ~25-30 paragraphs. Let's start with 30.
    const numberOfParagraphs = 30;

    let combinedText = "";
    for (let i = 0; i < numberOfParagraphs; i++) {
        const randIndex = Math.floor(Math.random() * textData.length);
        combinedText += textData[randIndex] + " ";
    }

    typingText.innerHTML = "";
    combinedText.trim().split("").forEach(char => {
        let span = `<span>${char}</span>`;
        typingText.innerHTML += span;
    });
    typingText.querySelectorAll("span")[0].classList.add("active");
    // Ensure focus remains when clicking text
    typingText.addEventListener("click", () => inputField.focus());
}

function initTyping() {
    let characters = typingText.querySelectorAll("span");
    let typedChar = inputField.value.split("")[charIndex];

    if (charIndex < characters.length && timeLeft > 0) {
        if (!isTyping) {
            timer = setInterval(initTimer, 1000);
            isTyping = true;
        }

        // Auto-pause
        clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(() => {
            clearInterval(timer);
            isTyping = false;
        }, 3000);

        if (typedChar == null) { // Backspace
            if (charIndex > 0) {
                charIndex--;
                if (characters[charIndex].classList.contains("incorrect")) {
                    mistakes--;
                }
                characters[charIndex].classList.remove("correct", "incorrect");
            }
        } else {
            if (characters[charIndex].innerText === typedChar) {
                // Correct
                characters[charIndex].classList.add("correct");
                charIndex++;
                playSound('click');
            } else {
                // Incorrect
                mistakes++;
                characters[charIndex].classList.add("incorrect");
                inputField.value = inputField.value.substring(0, charIndex); // Block
                playSound('error');
            }
        }

        characters.forEach(span => span.classList.remove("active"));
        if (charIndex < characters.length) {
            characters[charIndex].classList.add("active");

            // Scroll Logic
            // Keep active character in view. Ideally in the middle line if possible, or just ensure visibility.
            let activeSpan = characters[charIndex];
            // Height of one line is approx 48px (3rem is 48px if 1rem=16px). Actually 3rem = 48px.
            // .typing-area-wrapper height is 160px.

            // We want to scroll the .typing-text element
            let container = typingText;
            let spanTop = activeSpan.offsetTop;
            let containerScroll = container.scrollTop;

            // If the char is near the bottom of the visible area, scroll down
            // But 'offsetTop' is relative to the *top* of the scrollable area (0), not viewport.
            // So if spanTop is 200, and scrollTop is 0, it's hidden.

            // Center logic:
            // We want spanTop - scrollTop to be around 50px (roughly 2nd line).
            // So scrollTop = spanTop - 50.

            // Let's try to keep the active line as the *second* visible line (if possible), or just scroll to keep it in view.
            // Simple approach: scrollTop = spanTop - containerHeight / 2 + lineHeight / 2

            // let lineHeight = 48; // 3rem
            // let targetScroll = spanTop - (container.clientHeight / 2) + (lineHeight / 2);
            // container.scrollTop = targetScroll;

            // More "Focus Mode" feel:
            // Scroll so the active line is always the *second* line, unless it's the very first line.

            // Let's use scrollIntoView with block: 'center'
            activeSpan.scrollIntoView({ behavior: "smooth", block: "center" });
        }

        let wpm = Math.round(((charIndex - mistakes) / 5) / (maxTime - timeLeft) * 60);
        wpm = wpm < 0 || !wpm || wpm === Infinity ? 0 : wpm;

        mistakesTag.innerText = mistakes;
        cpmTag.innerText = charIndex;
        let totalAttempts = charIndex + mistakes;
        let acc = totalAttempts > 0 ? Math.round((charIndex / totalAttempts) * 100) : 100;
        accuracyTag.innerText = acc + "%";
        wpmTag.innerText = wpm;
    } else {
        finishGame();
    }
}

function initTimer() {
    if (timeLeft > 0) {
        timeLeft--;
        timeLeftTag.innerText = timeLeft + "s";
        let wpm = Math.round(((charIndex - mistakes) / 5) / (maxTime - timeLeft) * 60);
        wpmTag.innerText = wpm;
    } else {
        finishGame();
    }
}

function finishGame() {
    clearInterval(timer);
    clearTimeout(inactivityTimer);
    inputField.value = "";
    showResult();
}

function resetGame() {
    loadParagraph();
    clearInterval(timer);
    clearTimeout(inactivityTimer);
    timeLeft = maxTime;
    charIndex = mistakes = 0;
    isTyping = false;
    inputField.value = "";
    timeLeftTag.innerText = timeLeft + "s";
    wpmTag.innerText = 0;
    cpmTag.innerText = 0;
    mistakesTag.innerText = 0;
    accuracyTag.innerText = "100%";
    resultModal.classList.add("hidden");
    inputField.disabled = false;
    inputField.focus();
}

function showResult() {
    resultModal.classList.remove("hidden");
    inputField.disabled = true;

    let wpm = Math.round(((charIndex - mistakes) / 5) / (maxTime - timeLeft) * 60);
    if (timeLeft === 0) { // If time ran out, use maxTime
        wpm = Math.round(((charIndex - mistakes) / 5) / maxTime * 60);
    }
    if (charIndex === 0) wpm = 0;

    finalWpm.innerText = wpm;
    finalMistakes.innerText = mistakes;
    let acc = charIndex > 0 ? Math.round(((charIndex - mistakes) / charIndex) * 100) : 0;
    finalAccuracy.innerText = acc + "%";
}

// Timer selection
timerBtns.forEach(btn => {
    btn.addEventListener("click", () => {
        timerBtns.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        maxTime = parseInt(btn.dataset.time);
        resetGame();
    });
});

loadParagraph();
inputField.addEventListener("input", initTyping);
tryAgainBtn.addEventListener("click", resetGame);
