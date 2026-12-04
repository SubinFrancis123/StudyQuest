let selectedMinutes = 25;
let seconds = selectedMinutes * 60;
let interval = null;

function calculateXP(minutes) {
    return Math.min(50, Math.floor(minutes));
}


function saveDailyProgress(minutes, earnedXP) {
    const today = new Date().toLocaleDateString("en-CA");

    let progress = JSON.parse(
        localStorage.getItem("studyquest-daily-progress")
    ) || {};

    if (progress.date !== today) {
        progress = {
            date: today,
            minutes: 0,
            xp: 0,
            assignments: 0
        };
    }

    progress.minutes += minutes;
    progress.xp += earnedXP;

    localStorage.setItem(
        "studyquest-daily-progress",
        JSON.stringify(progress)
    );
}

function showTimer() {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const remainingSeconds = seconds % 60;

    document.getElementById("timer").textContent =
        `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function selectDuration(minutes) {
    if (interval !== null) return;

    selectedMinutes = minutes;
    seconds = minutes * 60;

    document.querySelectorAll(".duration").forEach(button => {
        button.classList.toggle(
            "selected",
            Number(button.dataset.minutes) === minutes
        );
    });

    document.getElementById("xp-preview").textContent =
        `Complete this session to earn ${calculateXP(minutes)} XP.`;

    document.getElementById("timer-status").textContent =
        "Ready to focus?";

    showTimer();
}

document.querySelectorAll(".duration").forEach(button => {
    button.addEventListener("click", () => {
        selectDuration(Number(button.dataset.minutes));
    });
});

document.getElementById("custom-button").addEventListener("click", () => {
    const hours = Number(document.getElementById("custom-hours").value) || 0;
    const minutes = Number(document.getElementById("custom-minutes").value) || 0;

    const totalMinutes = hours * 60 + minutes;

    if (
        !Number.isInteger(hours) ||
        !Number.isInteger(minutes) ||
        hours < 0 ||
        hours > 3 ||
        minutes < 0 ||
        minutes > 59 ||
        totalMinutes < 1 ||
        totalMinutes > 180
    ) {
        document.getElementById("timer-status").textContent =
            "Choose a duration between 1 minute and 3 hours.";
        return;
    }

    selectDuration(totalMinutes);

    document.querySelectorAll(".duration").forEach(button => {
        button.classList.remove("selected");
    });
});

document.getElementById("start-timer").addEventListener("click", () => {
    if (interval !== null || seconds <= 0) return;

    document.getElementById("timer-status").textContent = "Focus time!";

    interval = setInterval(() => {
        seconds--;
        showTimer();

        if (seconds <= 0) {
            clearInterval(interval);
            interval = null;

            const earnedXP = calculateXP(selectedMinutes);
            addDailyProgress(selectedMinutes, earnedXP, 0);

            let xp = Number(localStorage.getItem("studyquest-xp")) || 0;

            xp += earnedXP;
            localStorage.setItem("studyquest-xp", xp);

            document.getElementById("timer-status").textContent =
                `Session complete! You earned ${earnedXP} XP!`;

            document.getElementById("xp-preview").textContent =
                "Great work! Return to your dashboard to see your XP.";
        }
    }, 1000);
});

document.getElementById("pause-timer").addEventListener("click", () => {
    if (interval !== null) {
        clearInterval(interval);
        interval = null;
        document.getElementById("timer-status").textContent = "Timer paused.";
    }
});

document.getElementById("reset-timer").addEventListener("click", () => {
    clearInterval(interval);
    interval = null;
    seconds = selectedMinutes * 60;

    showTimer();

    document.getElementById("timer-status").textContent =
        "Ready to focus?";
});

showTimer();


// DAILY PROGRESS DASHBOARD

function renderDailyProgress() {
    const today = new Date().toLocaleDateString("en-CA");

    let progress = JSON.parse(
        localStorage.getItem("studyquest-daily-progress")
    ) || {};

    if (progress.date !== today) {
        progress = {
            date: today,
            minutes: 0,
            xp: 0,
            assignments: 0
        };
    }

    document.getElementById("daily-assignments").textContent =
        progress.assignments;

    document.getElementById("daily-minutes").textContent =
        progress.minutes + " min";

    document.getElementById("daily-xp").textContent =
        progress.xp;

    const goal = 60;
    const percentage = Math.min(
        100,
        (progress.minutes / goal) * 100
    );

    document.getElementById("daily-goal-text").textContent =
        `${progress.minutes} / ${goal} minutes`;

    document.getElementById("daily-goal-fill").style.width =
        percentage + "%";
}

renderDailyProgress();
