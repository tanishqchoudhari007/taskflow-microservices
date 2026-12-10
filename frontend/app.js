
const API_BASE_URL = "";

const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");
const authContainer = document.querySelector(".auth-container");
const dashboard = document.getElementById("dashboard");
// Project modal elements
const projectModal = document.getElementById("project-modal");
const projectForm = document.getElementById("project-form");
// Task modal elements
const taskModal = document.getElementById("task-modal");
const taskForm = document.getElementById("task-form");
const taskFormMessage = document.getElementById("task-form-message");
const newTaskButton = document.getElementById("new-task-button");
const closeTaskModal = document.getElementById("close-task-modal");
const cancelTaskButton = document.getElementById("cancel-task");
const saveTaskButton = document.getElementById("save-task");
const taskProjectSelect = document.getElementById("task-project");
const projectFormMessage = document.getElementById("project-form-message");
const newProjectButton = document.getElementById("new-project-button");
const closeProjectModal = document.getElementById("close-project-modal");
const cancelProjectButton = document.getElementById("cancel-project");
const saveProjectButton = document.getElementById("save-project");

const formTitle = document.getElementById("form-title");
const formSubtitle = document.getElementById("form-subtitle");
const switchText = document.getElementById("switch-text");
const switchButton = document.getElementById("switch-button");
const messageBox = document.getElementById("message");

let currentUser = null;
let projects = [];
function populateTaskProjectOptions() {
    taskProjectSelect.innerHTML = '<option value="">Select a project</option>';

    projects.forEach((project) => {
        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.name;
        taskProjectSelect.appendChild(option);
    });
}
let tasks = [];

function showMessage(message, type = "error") {
    messageBox.textContent = message;
    messageBox.className = `message ${type}`;
    messageBox.hidden = false;
}

function clearMessage() {
    messageBox.textContent = "";
    messageBox.hidden = true;
}

function setLoading(button, loading, defaultText) {
    button.disabled = loading;
    button.textContent = loading ? "Please wait..." : defaultText;
}

// API helper with authentication and safe response parsing
async function apiRequest(endpoint, options = {}) {
    const token = localStorage.getItem("taskflow_token");

    const headers = {
        "Content-Type": "application/json",
        ...options.headers
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...options,
        headers
    });

    const responseText = await response.text();

    let data = {};

    if (responseText) {
        try {
            data = JSON.parse(responseText);
        } catch {
            throw new Error(
                `Server returned an unexpected response (HTTP ${response.status}).`
            );
        }
    }

    if (!response.ok) {
        throw new Error(
            data.detail || `Request failed with status ${response.status}.`
        );
    }

    return data;
}

// Switch between login and registration
switchButton.addEventListener("click", () => {
    clearMessage();

    const showingLogin = !loginForm.hidden;

    loginForm.hidden = showingLogin;
    registerForm.hidden = !showingLogin;

    if (showingLogin) {
        formTitle.textContent = "Create your account";
        formSubtitle.textContent = "Get started with your TaskFlow workspace.";
        switchText.textContent = "Already have an account?";
        switchButton.textContent = "Sign in";
    } else {
        formTitle.textContent = "Welcome back";
        formSubtitle.textContent = "Sign in to continue to your workspace.";
        switchText.textContent = "Don't have an account?";
        switchButton.textContent = "Create account";
    }
});

// Login
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage();

    const button = document.getElementById("login-button");

    const email = document.getElementById("login-email").value.trim();
    const password = document.getElementById("login-password").value;

    setLoading(button, true, "Sign in");

    try {
        const data = await apiRequest("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password })
        });

        localStorage.setItem("taskflow_token", data.access_token);

        await loadDashboard();

    } catch (error) {
        localStorage.removeItem("taskflow_token");
        showMessage(error.message || "Unable to connect to the server.");
    } finally {
        setLoading(button, false, "Sign in");
    }
});

// Registration
registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessage();

    const button = document.getElementById("register-button");

    const name = document.getElementById("register-name").value.trim();
    const email = document.getElementById("register-email").value.trim();
    const password = document.getElementById("register-password").value;

    setLoading(button, true, "Create account");

    try {
        await apiRequest("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({ name, email, password })
        });

        showMessage(
            "Account created successfully. You can now sign in.",
            "success"
        );

        registerForm.reset();

    } catch (error) {
        showMessage(error.message || "Unable to connect to the server.");
    } finally {
        setLoading(button, false, "Create account");
    }
});

// Load the logged-in user's dashboard
async function loadDashboard() {
    try {
        currentUser = await apiRequest("/api/auth/me");

        const results = await Promise.all([
            apiRequest("/api/projects/"),
            apiRequest("/api/tasks/")
        ]);

        projects = results[0];
        tasks = results[1];

        authContainer.hidden = true;
        dashboard.hidden = false;

        renderUser();
        renderStatistics();
        renderProjects();
        renderTasks();

    } catch (error) {
        localStorage.removeItem("taskflow_token");
        dashboard.hidden = true;
        authContainer.hidden = false;

        throw error;
    }
}

// Display user information
function renderUser() {
    document.getElementById("user-name").textContent = currentUser.name;
    document.getElementById("user-email").textContent = currentUser.email;

    document.getElementById("user-avatar").textContent =
        currentUser.name.charAt(0).toUpperCase();
}

// Calculate dashboard statistics
function renderStatistics() {
    const completed = tasks.filter(
        task => task.status.toUpperCase() === "COMPLETED"
    ).length;

    document.getElementById("project-count").textContent = projects.length;
    document.getElementById("task-count").textContent = tasks.length;
    document.getElementById("completed-count").textContent = completed;
    document.getElementById("pending-count").textContent =
        tasks.length - completed;
}

// Display projects
function renderProjects() {
    const container = document.getElementById("projects-list");
    container.replaceChildren();

    if (projects.length === 0) {
        container.textContent = "No projects yet. Create your first project!";
        container.className = "projects-grid empty-state";
        return;
    }

    container.className = "projects-grid";

    projects.forEach(project => {
        const card = document.createElement("article");
        card.className = "project-card";

        const title = document.createElement("h3");
        title.textContent = project.name;

        const description = document.createElement("p");
        description.textContent =
            project.description || "No description provided.";

        card.append(title, description);
        container.appendChild(card);
    });
}


// Display tasks
function renderTasks() {
    const container = document.getElementById("tasks-list");
    container.replaceChildren();

    if (tasks.length === 0) {
        container.textContent = "No tasks yet. Your tasks will appear here.";
        container.className = "empty-state";
        return;
    }

    container.className = "";

    tasks.forEach(task => {
        const row = document.createElement("article");
        row.className = "task-row";

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = task.title;

        const description = document.createElement("p");
        description.textContent =
            task.description || "No description provided.";

        details.append(title, description);

        // Task status dropdown
        const statusSelect = document.createElement("select");
        statusSelect.className = "task-status-select";
        statusSelect.setAttribute(
            "aria-label",
            `Change status for ${task.title}`
        );

        const statusOptions = [
            { value: "TODO", label: "To Do" },
            { value: "IN_PROGRESS", label: "In Progress" },
            { value: "COMPLETED", label: "Completed" }
        ];

        statusOptions.forEach(optionData => {
            const option = document.createElement("option");
            option.value = optionData.value;
            option.textContent = optionData.label;
            statusSelect.appendChild(option);
        });

        statusSelect.value = task.status || "TODO";

        const statusMessage = document.createElement("p");
        statusMessage.className = "task-status-message";

        statusSelect.addEventListener("change", async () => {
            const previousStatus = task.status;

            statusSelect.disabled = true;
            statusMessage.textContent = "Updating...";

            try {
                const updatedTask = await apiRequest(
                    `/api/tasks/${task.id}`,
                    {
                        method: "PUT",
                        body: JSON.stringify({
                            title: task.title,
                            description: task.description,
                            status: statusSelect.value,
                            assigned_to: task.assigned_to ?? null
                        })
                    }
                );

                const index = tasks.findIndex(
                    item => item.id === task.id
                );

                if (index !== -1) {
                    tasks[index] = updatedTask;
                }

                renderTasks();
                renderStatistics();

            } catch (error) {
                statusSelect.value = previousStatus;
                statusMessage.textContent =
                    error.message || "Unable to update status.";
                statusSelect.disabled = false;
            }
        });

        const statusContainer = document.createElement("div");
        statusContainer.className = "task-status-container";
        statusContainer.append(statusSelect, statusMessage);

        row.append(details, statusContainer);
        container.appendChild(row);
    });
}


// Dashboard navigation
document.querySelectorAll(".nav-item").forEach(button => {
    button.addEventListener("click", () => {
        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.remove("active");
        });

        button.classList.add("active");

        const section = button.dataset.section;

        const projectsSection = document.getElementById("projects-section");
        const tasksSection = document.getElementById("tasks-section");

        projectsSection.hidden = section === "tasks";
        tasksSection.hidden = section === "projects";

        const titles = {
            overview: ["Overview", "Here's what's happening with your work."],
            projects: ["Projects", "Manage your workspace projects."],
            tasks: ["My Tasks", "Track your tasks and progress."]
        };

        document.getElementById("dashboard-title").textContent =
            titles[section][0];

        document.getElementById("dashboard-subtitle").textContent =
            titles[section][1];
    });
});

// Logout
document.getElementById("logout-button").addEventListener("click", () => {
    localStorage.removeItem("taskflow_token");

    currentUser = null;
    projects = [];
    tasks = [];

    dashboard.hidden = true;
    authContainer.hidden = false;

    loginForm.reset();
    registerForm.reset();
    clearMessage();
});


// Open project modal
newProjectButton.addEventListener("click", () => {
    projectForm.reset();
    projectFormMessage.textContent = "";
    projectModal.hidden = false;
    document.getElementById("project-name").focus();
});

// Close project modal
function hideProjectModal() {
    projectModal.hidden = true;
    projectForm.reset();
    projectFormMessage.textContent = "";
}

closeProjectModal.addEventListener("click", hideProjectModal);
cancelProjectButton.addEventListener("click", hideProjectModal);

// Close modal when clicking outside the form
projectModal.addEventListener("click", (event) => {
    if (event.target === projectModal) {
        hideProjectModal();
    }
});

// Task modal open and close handlers
newTaskButton.addEventListener("click", () => {
    taskForm.reset();
    taskFormMessage.textContent = "";
    populateTaskProjectOptions();

    if (projects.length === 0) {
        taskFormMessage.textContent = "Create a project first before adding a task.";
        return;
    }

    taskModal.hidden = false;
    document.getElementById("task-title").focus();
});

function hideTaskModal() {
    taskModal.hidden = true;
}

closeTaskModal.addEventListener("click", hideTaskModal);
cancelTaskButton.addEventListener("click", hideTaskModal);

taskModal.addEventListener("click", (event) => {
    if (event.target === taskModal) {
        hideTaskModal();
    }
});

// Create project
projectForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    projectFormMessage.textContent = "";

    const name = document.getElementById("project-name").value.trim();
    const description = document
        .getElementById("project-description")
        .value.trim();

    if (!name) {
        projectFormMessage.textContent = "Project name is required.";
        return;
    }

    setLoading(saveProjectButton, true, "Create project");

    try {
        const newProject = await apiRequest("/api/projects/", {
            method: "POST",
            body: JSON.stringify({
                name,
                description: description || null
            })
        });

        projects.push(newProject);

        renderProjects();
        renderStatistics();

        hideProjectModal();

        // Show projects section after successful creation
        document.getElementById("projects-section").hidden = false;
        document.getElementById("tasks-section").hidden = true;

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.section === "projects"
            );
        });

        document.getElementById("dashboard-title").textContent = "Projects";
        document.getElementById("dashboard-subtitle").textContent =
            "Manage your workspace projects.";

    } catch (error) {
        projectFormMessage.textContent =
            error.message || "Unable to create project.";
    } finally {
        setLoading(saveProjectButton, false, "Create project");
    }
});

// Create task
taskForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    taskFormMessage.textContent = "";

    const title = document.getElementById("task-title").value.trim();
    const description = document
        .getElementById("task-description")
        .value.trim();
    const projectId = Number(taskProjectSelect.value);
    const status = document.getElementById("task-status").value;

    if (!title) {
        taskFormMessage.textContent = "Task title is required.";
        return;
    }

    if (!projectId) {
        taskFormMessage.textContent = "Please select a project.";
        return;
    }

    setLoading(saveTaskButton, true, "Create task");

    try {
        const newTask = await apiRequest("/api/tasks/", {
            method: "POST",
            body: JSON.stringify({
                title,
                description: description || null,
                project_id: projectId,
                status
            })
        });

        tasks.push(newTask);

        renderTasks();
        renderStatistics();

        hideTaskModal();

        // Show tasks section after successful creation
        document.getElementById("tasks-section").hidden = false;
        document.getElementById("projects-section").hidden = true;

        document.querySelectorAll(".nav-item").forEach(item => {
            item.classList.toggle(
                "active",
                item.dataset.section === "tasks"
            );
        });

        document.getElementById("dashboard-title").textContent = "Tasks";
        document.getElementById("dashboard-subtitle").textContent =
            "Track and manage your workspace tasks.";

    } catch (error) {
        taskFormMessage.textContent =
            error.message || "Unable to create task.";
    } finally {
        setLoading(saveTaskButton, false, "Create task");
    }
});

// Restore session after refreshing the page
async function restoreSession() {
    if (!localStorage.getItem("taskflow_token")) {
        return;
    }

    try {
        await loadDashboard();
    } catch (error) {
        showMessage("Your session expired. Please sign in again.");
    }
}

restoreSession();
