
const form = document.getElementById("taskForm");
const taskList = document.getElementById("taskList");

let tasks = JSON.parse(localStorage.getItem("studyflowTasks")) || [];

const today = new Date();
const todayString = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0")
].join("-");

document.getElementById("todayDate").textContent =
    today.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        year: "numeric"
    });

const greetings = [
    "Hello, achiever! ☀️",
    "Hey, let's bloom today! 🌿",
    "You've got this! ✨",
    "Ready to make progress? 🌼"
];

document.getElementById("greeting").textContent =
    greetings[today.getDate() % greetings.length];

// SAVE TASKS

function saveTasks() {
    localStorage.setItem("studyflowTasks", JSON.stringify(tasks));
}

// FORMAT DATE

function formatDate(date) {
    if (!date) return "No date";
    return new Date(date + "T00:00:00").toLocaleDateString(
        "en-US",
        { day: "numeric", month: "short", year: "numeric" }
    );
}

// PREVENT HTML INJECTION

function escapeHTML(value) {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ADD OR EDIT TASK

form.addEventListener("submit", function(event) {
    event.preventDefault();

    const id = document.getElementById("editId").value;

    const task = {
        id: id ? Number(id) : Date.now(),
        title: document.getElementById("taskTitle").value.trim(),
        subject: document.getElementById("subject").value.trim(),
        type: document.getElementById("taskType").value,
        deadline: document.getElementById("deadline").value,
        priority: document.getElementById("priority").value,
        status: "Pending"
    };

    if (!task.title || !task.subject || !task.deadline) {
        alert("Please fill in all required fields.");
        return;
    }

    if (id) {
        const oldTask = tasks.find(t => t.id === Number(id));
        task.status = oldTask ? oldTask.status : "Pending";

        tasks = tasks.map(t =>
            t.id === Number(id) ? task : t
        );
    } else {
        tasks.push(task);
    }

    saveTasks();
    form.reset();
    resetEdit();
    renderTasks();

    alert(id ? "Your task has been updated! 🌿" : "Task added successfully! 🌼");
});

// RESET EDIT MODE

function resetEdit() {
    document.getElementById("editId").value = "";
    document.getElementById("formHeading").textContent =
        "Add a new task ✍️";
    document.getElementById("submitBtn").textContent = "+ Add Task";
    document.getElementById("cancelBtn").hidden = true;
}

document.getElementById("cancelBtn").addEventListener("click", () => {
    form.reset();
    resetEdit();
});

// EDIT TASK

function editTask(id) {
    const task = tasks.find(t => t.id === Number(id));
    if (!task) return;

    document.getElementById("editId").value = task.id;
    document.getElementById("taskTitle").value = task.title;
    document.getElementById("subject").value = task.subject;
    document.getElementById("taskType").value = task.type;
    document.getElementById("deadline").value = task.deadline;
    document.getElementById("priority").value = task.priority;

    document.getElementById("formHeading").textContent =
        "Edit your task ✍️";
    document.getElementById("submitBtn").textContent = "Save Changes";
    document.getElementById("cancelBtn").hidden = false;

    document.getElementById("add-task").scrollIntoView({
        behavior: "smooth"
    });
}

// DELETE TASK

function deleteTask(id) {
    if (!confirm("Are you sure you want to delete this task?")) return;

    tasks = tasks.filter(t => t.id !== Number(id));
    saveTasks();
    renderTasks();
}

// CHANGE TASK STATUS

function changeStatus(id, status) {
    tasks = tasks.map(t =>
        t.id === Number(id) ? { ...t, status } : t
    );

    saveTasks();
    renderTasks();
}

// FILTER AND SEARCH

document.getElementById("searchInput").addEventListener(
    "input", renderTasks
);

document.getElementById("statusFilter").addEventListener(
    "change", renderTasks
);

document.getElementById("subjectFilter").addEventListener(
    "change", renderTasks
);

// UPDATE SUBJECT FILTER

function updateSubjectFilter() {
    const filter = document.getElementById("subjectFilter");
    const selected = filter.value;

    const subjects = [...new Set(
        tasks.map(t => t.subject.trim()).filter(Boolean)
    )].sort();

    filter.innerHTML = '<option value="All">All subjects</option>';

    subjects.forEach(subject => {
        const option = document.createElement("option");
        option.value = subject;
        option.textContent = subject;
        filter.appendChild(option);
    });

    filter.value = subjects.includes(selected) ? selected : "All";
}

// MAIN RENDER FUNCTION

function renderTasks() {
    updateSubjectFilter();

    const search = document.getElementById("searchInput")
        .value.toLowerCase();

    const status = document.getElementById("statusFilter").value;
    const subject = document.getElementById("subjectFilter").value;

    let filtered = tasks.filter(task => {
        const matchesSearch =
            task.title.toLowerCase().includes(search) ||
            task.subject.toLowerCase().includes(search) ||
            task.type.toLowerCase().includes(search);

        const matchesStatus =
            status === "All" || task.status === status;

        const matchesSubject =
            subject === "All" || task.subject === subject;

        return matchesSearch && matchesStatus && matchesSubject;
    });

    // Sort by nearest deadline first
    filtered.sort((a, b) =>
        a.deadline.localeCompare(b.deadline)
    );

    taskList.innerHTML = "";

    if (filtered.length === 0) {
        taskList.innerHTML = `
            <div class="empty-state">
                <span>🌷</span>
                <h3>Nothing here just yet!</h3>
                <p>Add a task or change your filters. You've got this.</p>
            </div>
        `;
    }

    filtered.forEach(task => {
        const isOverdue =
            task.deadline < todayString &&
            task.status !== "Completed";

        const card = document.createElement("div");

        card.className =
            "task-card" +
            (task.status === "Completed" ? " completed" : "");

        const priorityClass =
            "priority-" + task.priority.toLowerCase();

        card.innerHTML = `
            <input
                type="checkbox"
                class="task-check"
                data-id="${task.id}"
                aria-label="Mark ${escapeHTML(task.title)} completed"
                ${task.status === "Completed" ? "checked" : ""}
            >

            <div class="task-details">
                <h3>${escapeHTML(task.title)}</h3>

                <p>
                    ${escapeHTML(task.subject)} ·
                    ${escapeHTML(task.type)} ·
                    <span class="${isOverdue ? "overdue" : ""}">
                        ${isOverdue ? "Overdue · " : "Due "}
                        ${formatDate(task.deadline)}
                    </span>
                </p>

                <div class="task-tags">
                    <span class="tag">${escapeHTML(task.subject)}</span>
                    <span class="tag ${priorityClass}">
                        ${escapeHTML(task.priority)} priority
                    </span>
                </div>
            </div>

            <div class="task-actions">
                <select class="status-select" data-id="${task.id}"
                    aria-label="Change task status"
                    style="max-width:115px;padding:7px;border-radius:8px;
                    border:1px solid var(--border);background:var(--bg);
                    color:var(--text);font-size:10px;">

                    <option ${task.status === "Pending" ? "selected" : ""}>
                        Pending
                    </option>
                    <option ${task.status === "In Progress" ? "selected" : ""}>
                        In Progress
                    </option>
                    <option ${task.status === "Completed" ? "selected" : ""}>
                        Completed
                    </option>
                </select>

                <button data-action="edit" data-id="${task.id}"
                    aria-label="Edit task">✏️</button>

                <button data-action="delete" data-id="${task.id}"
                    aria-label="Delete task">🗑️</button>
            </div>
        `;

        taskList.appendChild(card);
    });

    // Attach event listeners to task controls

    taskList.querySelectorAll(".task-check").forEach(input => {
        input.addEventListener("change", () => {
            changeStatus(
                input.dataset.id,
                input.checked ? "Completed" : "Pending"
            );
        });
    });

    taskList.querySelectorAll(".status-select").forEach(select => {
        select.addEventListener("change", () => {
            changeStatus(select.dataset.id, select.value);
        });
    });

    taskList.querySelectorAll("[data-action]").forEach(button => {
        button.addEventListener("click", () => {
            const id = button.dataset.id;

            if (button.dataset.action === "edit") editTask(id);
            if (button.dataset.action === "delete") deleteTask(id);
        });
    });

    updateDashboard();
}

// DASHBOARD AND PROGRESS

function updateDashboard() {
    const total = tasks.length;
    const completed = tasks.filter(
        t => t.status === "Completed"
    ).length;

    const pending = tasks.filter(
        t => t.status !== "Completed"
    ).length;

    const upcoming = tasks.filter(
        t => t.deadline > todayString &&
        t.status !== "Completed"
    ).length;

    const todayTasks = tasks.filter(
        t => t.deadline === todayString &&
        t.status !== "Completed"
    ).length;

    const percent = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalCount").textContent = total;
    document.getElementById("completedCount").textContent = completed;
    document.getElementById("pendingCount").textContent = pending;
    document.getElementById("upcomingCount").textContent = upcoming;

    document.getElementById("progressPercent").textContent =
        percent + "%";

    document.getElementById("progressBar").style.width =
        percent + "%";

    document.getElementById("progressText").textContent =
        total === 0
            ? "Let's get started!"
            : `${completed} of ${total} tasks completed · ${todayTasks} due today`;

    document.getElementById("listCount").textContent =
        `${tasks.length} task${tasks.length === 1 ? "" : "s"}`;
}

// DARK MODE

const themeBtn = document.getElementById("themeBtn");

if (localStorage.getItem("studyflowTheme") === "dark") {
    document.body.classList.add("dark");
    themeBtn.textContent = "☀";
}

themeBtn.addEventListener("click", () => {
    document.body.classList.toggle("dark");

    const isDark = document.body.classList.contains("dark");

    themeBtn.textContent = isDark ? "☀" : "☾";

    localStorage.setItem(
        "studyflowTheme",
        isDark ? "dark" : "light"
    );
});

// START THE WEBSITE

renderTasks();
