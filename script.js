let xp = Number(localStorage.getItem("studyquest-xp")) || 0;

let assignments = JSON.parse(
    localStorage.getItem("studyquest-assignments") || "[]"
);

let grades = JSON.parse(
    localStorage.getItem("studyquest-grades") || "[]"
);

let streak = Number(localStorage.getItem("studyquest-streak")) || 0;
let lastStudyDate = localStorage.getItem("studyquest-last-date") || "";

let exam = JSON.parse(
    localStorage.getItem("studyquest-exam") || "null"
);

let timerSeconds = 25 * 60;
let timerInterval = null;

let calendarDate = new Date();
calendarDate.setDate(1);

function todayKey() {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
}


// DAILY PROGRESS SYSTEM

function getDailyProgress() {
    const today = todayKey();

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

        localStorage.setItem(
            "studyquest-daily-progress",
            JSON.stringify(progress)
        );
    }

    return progress;
}

function addDailyProgress(minutes = 0, earnedXP = 0, assignmentsDone = 0) {
    const progress = getDailyProgress();

    progress.minutes += minutes;
    progress.xp += earnedXP;
    progress.assignments += assignmentsDone;

    localStorage.setItem(
        "studyquest-daily-progress",
        JSON.stringify(progress)
    );

    renderDailyProgress();
}

function renderDailyProgress() {
    const progress = getDailyProgress();
    const goal = 60;

    const assignmentsDisplay = document.getElementById("daily-assignments");
    const minutesDisplay = document.getElementById("daily-minutes");
    const xpDisplay = document.getElementById("daily-xp");
    const goalText = document.getElementById("daily-goal-text");
    const goalFill = document.getElementById("daily-goal-fill");

    if (assignmentsDisplay) {
        assignmentsDisplay.textContent = progress.assignments;
    }

    if (minutesDisplay) {
        minutesDisplay.textContent = progress.minutes + " min";
    }

    if (xpDisplay) {
        xpDisplay.textContent = progress.xp;
    }

    if (goalText) {
        goalText.textContent = `${progress.minutes} / ${goal} minutes`;
    }

    if (goalFill) {
        goalFill.style.width =
            Math.min(100, (progress.minutes / goal) * 100) + "%";
    }
}

async function saveData() {
    // Keep the local backup
    localStorage.setItem("studyquest-xp", xp);
    localStorage.setItem("studyquest-assignments", JSON.stringify(assignments));
    localStorage.setItem("studyquest-grades", JSON.stringify(grades));
    localStorage.setItem("studyquest-streak", streak);
    localStorage.setItem("studyquest-last-date", lastStudyDate);
    localStorage.setItem("studyquest-exam", JSON.stringify(exam));

    // Save to the logged-in student's Supabase account
    try {
        const { data: { user }, error: userError } =
            await supabaseClient.auth.getUser();

        if (userError || !user) return;

        const { error } = await supabaseClient
            .from("student_data")
            .upsert({
                id: user.id,
                xp: Number(xp) || 0,
                assignments: assignments,
                grades: grades,
                subjects: customSubjects,
                streak: Number(streak) || 0,
                updated_at: new Date().toISOString()
            });
        if (error) {
            console.error("Could not save student data:", error);
            alert("Save failed: " + error.message);
        } else {
            console.log("StudyQuest progress saved! XP:", xp);
        }

        if (error) {
            console.error("Could not save student data:", error);
        } else {
            console.log("StudyQuest progress saved!");
        }
    } catch (error) {
        console.error("Save error:", error);
    }
}

async function loadData() {
    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) return;

    const { data, error } = await supabaseClient
        .from("student_data")
        .select("*")
        .eq("id", user.id)
        .maybeSingle();

    if (error) {
        console.error("Could not load student data:", error);
        return;
    }

    if (!data) {
        console.log("No saved progress found yet.");
        return;
    }

    xp = data.xp ?? 0;
    assignments = data.assignments ?? [];
    grades = data.grades ?? [];
    customSubjects = data.subjects ?? [];
    updateSubjectDropdown();
    customSubjects = data.subjects ?? [];
    updateSubjectDropdown();
    streak = data.streak ?? 0;

    localStorage.setItem("studyquest-xp", xp);
    localStorage.setItem("studyquest-assignments", JSON.stringify(assignments));
    localStorage.setItem("studyquest-grades", JSON.stringify(grades));
    localStorage.setItem("studyquest-streak", streak);

    updateStats();
    renderAssignments();
    renderCalendar();

    console.log("Student progress loaded!");
}

function recordStudyActivity() {
    const today = todayKey();

    if (lastStudyDate !== today) {
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);

        const yesterdayKey =
            `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, "0")}-${String(yesterday.getDate()).padStart(2, "0")}`;

        streak = lastStudyDate === yesterdayKey ? streak + 1 : 1;
        lastStudyDate = today;
    }

    saveData();
}

function updateStats() {
    const level = Math.floor(xp / 100) + 1;
    const progress = xp % 100;
    const completed = assignments.filter(a => a.done).length;

    document.getElementById("xp").textContent = xp;
    document.getElementById("level").textContent = level;
    document.getElementById("completed").textContent = completed;
    document.getElementById("streak").textContent = `${streak} days`;

    document.getElementById("progress-bar").style.width = progress + "%";
    document.getElementById("progress-text").textContent =
        `${progress} / 100 XP to next level`;

    renderAchievements();
}

let assignmentFilter = "todo";

function renderAssignments() {
    renderTodaySchedule();
    renderUpcomingAssignments();
    const list = document.getElementById("assignment-list");
    list.innerHTML = "";

    if (assignments.length === 0) {
        list.textContent = "No assignments yet. Add one above!";
        return;
        if (filteredAssignments.length === 0) {
            list.textContent = assignmentFilter === "todo"
            ? "You're all caught up! No to-do assignments."
            : "No completed assignments yet.";
        return;
}
        }

    const filteredAssignments = assignments.filter(assignment =>
    assignmentFilter === "todo" ? !assignment.done : assignment.done
);

    filteredAssignments.forEach(assignment => {
        const item = document.createElement("div");
        item.className = "assignment" + (assignment.done ? " done" : "");

        const info = document.createElement("div");
        const name = document.createElement("strong");
        const details = document.createElement("small");

        name.textContent = assignment.name;
        details.textContent =
            `${assignment.className} • Due: ${assignment.date || "No due date"}`;

        if (assignment.studyDate) {
            details.textContent +=
                ` • Study date: ${assignment.studyDate}`;
        }

        if (assignment.studyTime) {
            details.textContent +=
                ` at ${assignment.studyTime}`;
        }

        if (assignment.duration) {
            details.textContent +=
                ` • ${assignment.duration} minutes`;
        }
        info.append(name, details);

        const button = document.createElement("button");

        if (assignment.done) {
            button.textContent = "Completed ✓";
            button.disabled = true;
        } else {
            button.textContent = "Complete (+20 XP)";

            button.addEventListener("click", () => {
                assignment.done = true;
                xp += 20;
                addDailyProgress(0, 20, 1);

                recordStudyActivity();
                saveData();
                renderAssignments();
                renderCalendar();
                updateStats();
            });
        }

        item.append(info, button);
        list.append(item);
    });
}

function renderTodaySchedule() {
    const list = document.getElementById("today-schedule-list");

    if (!list) return;

    list.innerHTML = "";

    const today = new Date();
    const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const todaysAssignments = assignments
        .filter(assignment =>
            assignment.studyDate === todayString && !assignment.done
        )
        .sort((a, b) =>
            (a.studyTime || "").localeCompare(b.studyTime || "")
        );

    if (todaysAssignments.length === 0) {
        list.textContent = "Nothing scheduled for today. Enjoy your free time!";
        return;
    }

    todaysAssignments.forEach(assignment => {
        const item = document.createElement("div");
        item.className = "assignment";

        const info = document.createElement("div");
        const name = document.createElement("strong");
        const details = document.createElement("small");

        name.textContent = assignment.name;
        details.textContent =
            `${assignment.studyTime || "Time not set"} • ${assignment.duration || 45} minutes`;

        info.append(name, details);
        item.append(info);
        list.append(item);
    });
}

document.getElementById("assignment-form").addEventListener("submit", event => {
    event.preventDefault();

    const name = document.getElementById("assignment-name").value.trim();
    const className = document.getElementById("assignment-class").value;
    const date = document.getElementById("assignment-date").value;
    const studyDate = document.getElementById("assignment-study-date").value;
    const studyTime = document.getElementById("assignment-study-time").value;
    const duration = document.getElementById("assignment-duration").value;

    if (!name) return;

    assignments.push({
        name,
        className,
        date,
        studyDate,
        studyTime,
        duration: Number(duration) || 45,
        done: false
    });

    saveData();
    renderAssignments();
    renderCalendar();
    event.target.reset();
});
// CALENDAR

function renderCalendar() {
    const calendar = document.getElementById("calendar");
    const monthLabel = document.getElementById("month-label");

    calendar.innerHTML = "";

    const year = calendarDate.getFullYear();
    const month = calendarDate.getMonth();

    monthLabel.textContent = calendarDate.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric"
    });

    ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].forEach(day => {
        const heading = document.createElement("div");
        heading.className = "day-name";
        heading.textContent = day;
        calendar.append(heading);
    });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let i = 0; i < firstDay; i++) {
        calendar.append(document.createElement("div"));
    }

    for (let day = 1; day <= daysInMonth; day++) {
        const dateKey =
            `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

        const dueCount = assignments.filter(a => a.date === dateKey).length;

        const cell = document.createElement("div");
        cell.className = "calendar-day";

        if (dateKey === todayKey()) cell.classList.add("today");
        if (dueCount > 0) cell.classList.add("has-assignment");

        cell.textContent = day;

        if (dueCount > 0) {
            const small = document.createElement("small");
            small.textContent = `${dueCount} due`;
            cell.append(small);
        }

        calendar.append(cell);
    }
}

document.getElementById("prev-month").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() - 1);
    renderCalendar();
});

document.getElementById("next-month").addEventListener("click", () => {
    calendarDate.setMonth(calendarDate.getMonth() + 1);
    renderCalendar();
});

// GRADE TRACKER

function renderGrades() {
    const list = document.getElementById("grade-list");
    const averageDisplay = document.getElementById("grade-average");

    list.innerHTML = "";

    if (grades.length === 0) {
        list.textContent = "No grades added yet.";
        averageDisplay.textContent = "--";
        return;
    }

    grades.forEach((grade, index) => {
        const item = document.createElement("div");
        item.className = "grade-item";

        const info = document.createElement("div");
        const name = document.createElement("strong");
        const score = document.createElement("small");

        name.textContent = grade.className;
        score.textContent = `${grade.score}%`;
        info.append(name, score);

        const remove = document.createElement("button");
        remove.textContent = "Remove";

        remove.addEventListener("click", () => {
            grades.splice(index, 1);
            saveData();
            renderGrades();
            updateStats();
        });

        item.append(info, remove);
        list.append(item);
    });

    const average =
        grades.reduce((total, grade) => total + grade.score, 0) / grades.length;

    averageDisplay.textContent = average.toFixed(1) + "%";
}

document.getElementById("grade-form").addEventListener("submit", event => {
    event.preventDefault();

    const className = document.getElementById("grade-class").value.trim();
    const score = Number(document.getElementById("grade-score").value);

    if (!className || !Number.isFinite(score) || score < 0 || score > 100) {
        return;
    }

    grades.push({ className, score });

    saveData();
    renderGrades();
    updateStats();
    event.target.reset();
});

// ACHIEVEMENTS

function renderAchievements() {
    const achievements = [
        {
            name: "First Steps",
            description: "Complete your first assignment.",
            unlocked: assignments.some(a => a.done)
        },
        {
            name: "Assignment Master",
            description: "Complete 5 assignments.",
            unlocked: assignments.filter(a => a.done).length >= 5
        },
        {
            name: "XP Collector",
            description: "Earn 100 XP.",
            unlocked: xp >= 100
        },
        {
            name: "On a Roll",
            description: "Reach a 3-day study streak.",
            unlocked: streak >= 3
        },
        {
            name: "Grade Tracker",
            description: "Add your first grade.",
            unlocked: grades.length > 0
        },
        {
            name: "Level 5",
            description: "Reach level 5.",
            unlocked: Math.floor(xp / 100) + 1 >= 5
        }
    ];

    const container = document.getElementById("achievements");
    container.innerHTML = "";

    achievements.forEach(achievement => {
        const item = document.createElement("div");
        item.className =
            "achievement" + (achievement.unlocked ? " unlocked" : "");

        item.textContent =
            `${achievement.unlocked ? "🏆" : "🔒"} ${achievement.name} — ${achievement.description}`;

        container.append(item);
    });
}

// STUDY TIMER

function showTimer() {
    const minutes = Math.floor(timerSeconds / 60);
    const seconds = timerSeconds % 60;

    const timerDisplay = document.getElementById("timer");

    if (timerDisplay) {
        timerDisplay.textContent =
            `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
    }
}

document.getElementById("start-timer")?.addEventListener("click", () => {
    if (timerInterval !== null || timerSeconds === 0) return;

    document.getElementById("timer-status").textContent = "Focus time!";

    timerInterval = setInterval(() => {
        timerSeconds--;
        showTimer();

        if (timerSeconds <= 0) {
            clearInterval(timerInterval);
            timerInterval = null;

            xp += 20;
            recordStudyActivity();
            updateStats();

            document.getElementById("timer-status").textContent =
                "Session complete! You earned 20 XP!";
        }
    }, 1000);
});

document.getElementById("pause-timer")?.addEventListener("click", () => {
    if (timerInterval !== null) {
        clearInterval(timerInterval);
        timerInterval = null;
        document.getElementById("timer-status").textContent = "Timer paused.";
    }
});

document.getElementById("reset-timer")?.addEventListener("click", () => {
    clearInterval(timerInterval);
    timerInterval = null;
    timerSeconds = 25 * 60;
    showTimer();
    document.getElementById("timer-status").textContent = "Ready to focus?";
});

// EXAM COUNTDOWN

function renderExam() {
    const countdown = document.getElementById("exam-countdown");

    if (!exam || !exam.date) {
        countdown.textContent = "No exam added yet.";
        return;
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const examDay = new Date(exam.date + "T00:00:00");
    const days = Math.round((examDay - today) / 86400000);

    if (days > 0) {
        countdown.textContent = `${exam.name}: ${days} days to go!`;
    } else if (days === 0) {
        countdown.textContent = `${exam.name}: Your exam is today!`;
    } else {
        countdown.textContent = `${exam.name}: This exam date has passed.`;
    }
}

document.getElementById("save-exam").addEventListener("click", () => {
    const name = document.getElementById("exam-name").value.trim();
    const date = document.getElementById("exam-date").value;

    if (!name || !date) {
        document.getElementById("exam-countdown").textContent =
            "Enter an exam name and date first.";
        return;
    }

    exam = { name, date };
    saveData();
    renderExam();
});

// LOAD SAVED DATA

if (exam) {
    document.getElementById("exam-name").value = exam.name;
    document.getElementById("exam-date").value = exam.date;
}

renderAssignments();
renderGrades();
renderCalendar();
renderExam();
updateStats();
showTimer();

// STUDYQUEST USER AUTHENTICATION

const loginScreen = document.getElementById("loginScreen");
const usernameInput = document.getElementById("usernameInput");
const passwordInput = document.getElementById("passwordInput");
const authMessage = document.getElementById("authMessage");

async function authenticateStudent(action) {
    const username = usernameInput.value.trim();
    const password = passwordInput.value;

    if (!username || !password) {
        authMessage.textContent = "Enter your username and password.";
        return;
    }

    authMessage.textContent = "Please wait...";

    const { data, error } = await supabaseClient.functions.invoke(
        "clever-processor",
        {
            body: {
                action,
                username,
                password
            }
        }
    );

    if (error || !data?.session) {
        authMessage.textContent =
            data?.error || "Something went wrong. Please try again.";
        return;
    }

    const { error: sessionError } =
        await supabaseClient.auth.setSession({
            access_token: data.session.access_token,
            refresh_token: data.session.refresh_token
        });

    if (sessionError) {
        authMessage.textContent = "Could not save your login. Try again.";
        return;
    }

    authMessage.textContent = "";
    await loadData();
    await updateUsernameBadge();
    loginScreen.style.display = "none";
    passwordInput.value = "";
}

document.getElementById("loginButton").addEventListener("click", () => {
    authenticateStudent("login");
});

document.getElementById("signupButton").addEventListener("click", () => {
    authenticateStudent("signup");
});

// Restore an existing login when the page opens

async function checkExistingLogin() {
    const { data } = await supabaseClient.auth.getSession();

    if (data.session) {
        await loadData();
        await updateUsernameBadge();
        loginScreen.style.display = "none";
    }
}

checkExistingLogin();
// STUDYQUEST LOGOUT

const logoutButton = document.getElementById("logoutButton");

if (logoutButton) {
    logoutButton.addEventListener("click", async () => {
        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Could not log out. Please try again.");
            console.error(error);
            return;
        }

        // Clear this browser's saved student data
        localStorage.removeItem("studyquest-xp");
        localStorage.removeItem("studyquest-assignments");
        localStorage.removeItem("studyquest-grades");
        localStorage.removeItem("studyquest-streak");
        localStorage.removeItem("studyquest-last-date");
        localStorage.removeItem("studyquest-exam");

        location.reload();
    });
}

async function updateUsernameBadge() {
    const badge = document.getElementById("userBadge");

    const { data: { user }, error: userError } =
        await supabaseClient.auth.getUser();

    if (userError || !user) return;

    const { data, error } = await supabaseClient
        .from("profiles")
        .select("username")
        .eq("id", user.id)
        .single();

    if (error) {
        console.error("Could not load username:", error);
        return;
    }

    badge.textContent = data.username;
}

// CUSTOM SUBJECTS

let customSubjects = JSON.parse(
    localStorage.getItem("studyquest-custom-subjects") || "[]"
);

function updateSubjectDropdown() {
    const dropdown = document.getElementById("assignment-class");

    if (!dropdown) return;

    dropdown.querySelectorAll(".custom-subject").forEach(option => option.remove());

    customSubjects.forEach(subject => {
        const option = document.createElement("option");
        option.value = subject;
        option.textContent = subject;
        option.classList.add("custom-subject");
        dropdown.appendChild(option);
    });
}
function manageSubjects() {
    if (customSubjects.length === 0) {
        alert("You haven't added any custom subjects yet.");
        return;
    }

    const choice = prompt(
        "Manage Subjects:\n" +
        customSubjects.map((s, i) => `${i + 1}. ${s}`).join("\n") +
        "\n\nEnter the number of the subject to manage:"
    );

    const index = Number(choice) - 1;

    if (!Number.isInteger(index) || index < 0 || index >= customSubjects.length) {
        return;
    }

    const subject = customSubjects[index];

    const action = prompt(
        `What would you like to do with ${subject}?\n\nType R to rename or D to delete.`
    );

    if (action?.toLowerCase() === "r") {
        const newName = prompt("Enter the new subject name:");

        if (!newName?.trim()) return;

        customSubjects[index] = newName.trim();
    } else if (action?.toLowerCase() === "d") {
        if (!confirm(`Delete ${subject}?`)) return;

        customSubjects.splice(index, 1);
    } else {
        return;
    }

    localStorage.setItem(
        "studyquest-custom-subjects",
        JSON.stringify(customSubjects)
    );

    updateSubjectDropdown();
    saveData();
}

document.getElementById("todoTab")?.addEventListener("click", () => {
    assignmentFilter = "todo";

    document.getElementById("todoTab").classList.add("active");
    document.getElementById("completedTab").classList.remove("active");

    renderAssignments();
});

document.getElementById("completedTab")?.addEventListener("click", () => {
    assignmentFilter = "completed";

    document.getElementById("completedTab").classList.add("active");
    document.getElementById("todoTab").classList.remove("active");

    renderAssignments();
});

document.getElementById("addSubjectButton")?.addEventListener("click", () => {
    const subject = prompt("Enter your new subject:");

    if (!subject || !subject.trim()) return;

    const cleanedSubject = subject.trim();

    if (customSubjects.includes(cleanedSubject)) {
        alert("That subject already exists!");
        return;
    }

    customSubjects.push(cleanedSubject);

    localStorage.setItem(
        "studyquest-custom-subjects",
        JSON.stringify(customSubjects)
    );

    saveData();

    updateSubjectDropdown();
    document.getElementById("assignment-class").value = cleanedSubject;
});

updateSubjectDropdown();


// STUDYQUEST PAGE NAVIGATION

const navLinks = document.querySelectorAll(".nav-link[href^='#']");

const pages = ["dashboard", "assignments", "calendar", "grades", "achievements", "settings"];

function showPage(pageName) {
    pages.forEach(page => {
        const pageElement = document.getElementById(`page-${page}`);

        if (pageElement) {
            pageElement.style.display =
                page === pageName ? "block" : "none";
        }
    });

    navLinks.forEach(link => {
        link.classList.toggle(
            "active",
            link.getAttribute("href") === `#${pageName}`
        );
    });

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

navLinks.forEach(link => {
    link.addEventListener("click", event => {
        event.preventDefault();

        const pageName = link.getAttribute("href").substring(1);
        showPage(pageName);
    });
});

showPage("dashboard");


// DASHBOARD UPCOMING ASSIGNMENTS

function renderUpcomingAssignments() {
    const list = document.getElementById("upcoming-assignment-list");
    if (!list) return;

    list.innerHTML = "";

    const today = new Date();
    const todayString =
        `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

    const upcoming = assignments
        .filter(assignment =>
            !assignment.done &&
            assignment.date &&
            assignment.date >= todayString
        )
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5);

    if (upcoming.length === 0) {
        list.textContent = "You're all caught up! No upcoming deadlines. 🎉";
        return;
    }

    upcoming.forEach(assignment => {
        const item = document.createElement("div");
        item.className = "upcoming-item";

        const info = document.createElement("div");

        const name = document.createElement("strong");
        name.textContent = assignment.name;

        const subject = document.createElement("small");
        subject.textContent = assignment.className || "Other";

        const due = document.createElement("span");
        due.textContent = "Due: " + assignment.date;

        info.append(name, subject);
        item.append(info, due);
        list.append(item);
    });
}

renderDailyProgress();

// STUDYQUEST THEME SWITCHER
const themeButtons = document.querySelectorAll(".theme-option");
const themeStatus = document.getElementById("theme-status");

function applyTheme(theme) {
    document.body.setAttribute("data-theme", theme);
    localStorage.setItem("studyquest-theme", theme);

    themeButtons.forEach(button => {
        button.classList.toggle(
            "active",
            button.dataset.theme === theme
        );
    });

    if (themeStatus) {
        themeStatus.textContent = `✨ ${theme.charAt(0).toUpperCase() + theme.slice(1)} theme activated!`;
    }
}

themeButtons.forEach(button => {
    button.addEventListener("click", () => {
        applyTheme(button.dataset.theme);
    });
});

const savedTheme = localStorage.getItem("studyquest-theme") || "blue";
applyTheme(savedTheme);