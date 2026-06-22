import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getAuth,
  onAuthStateChanged,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  increment,
  query,
  where,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

const LEGACY_STORAGE_KEY_PREFIX = "studysprint-data";
const SELECTED_SPRINT_KEY_PREFIX = "studysprint-selected-sprint";
const VIEWED_REMINDERS_KEY_PREFIX = "studysprint-viewed-reminders";

const SPRINT_TYPE_PERSONAL = "personal";
const SPRINT_TYPE_GROUP = "group";
const SPRINT_STATUS_ACTIVE = "active";
const SPRINT_STATUS_COMPLETED = "completed";
const SPRINT_STATUS_ARCHIVED = "archived";
const ROLE_OWNER = "owner";
const ROLE_MEMBER = "member";

const TASK_STATUS_PLANNED = "planned";
const TASK_STATUS_IN_PROGRESS = "in_progress";
const TASK_STATUS_COMPLETED = "completed";
const TASK_STATUSES = [TASK_STATUS_PLANNED, TASK_STATUS_IN_PROGRESS, TASK_STATUS_COMPLETED];

const TASK_STATUS_LABELS = {
  [TASK_STATUS_PLANNED]: "Заплановано",
  [TASK_STATUS_IN_PROGRESS]: "У процесі",
  [TASK_STATUS_COMPLETED]: "Виконано"
};

const SPRINT_STATUS_LABELS = {
  [SPRINT_STATUS_ACTIVE]: "Активний спринт",
  [SPRINT_STATUS_COMPLETED]: "Завершений спринт",
  [SPRINT_STATUS_ARCHIVED]: "Архівний спринт"
};

const REMINDER_CATEGORIES = {
  overdue: "Прострочені",
  today: "Сьогодні",
  next24h: "Упродовж 24 годин",
  next3d: "Найближчі 3 дні"
};

const firebaseApp = initializeApp(firebaseConfig);
const auth = getAuth(firebaseApp);
const db = getFirestore(firebaseApp);

const state = {
  currentUser: null,
  userProfile: null,
  sprints: [],
  tasks: [],
  memberships: [],
  selectedMembers: [],
  reminders: [],
  viewedReminders: new Set(),
  selectedSprintId: null,
  activeTab: "active",
  editingSprintId: null,
  editingTaskId: null,
  loading: false,
  migrationAvailable: false
};

const elements = {
  authSection: document.getElementById("authSection"),
  appSection: document.getElementById("appSection"),
  userHeader: document.getElementById("userHeader"),
  headerUserName: document.getElementById("headerUserName"),
  remindersButton: document.getElementById("remindersButton"),
  remindersCount: document.getElementById("remindersCount"),
  logoutButton: document.getElementById("logoutButton"),
  loginForm: document.getElementById("loginForm"),
  loginEmailInput: document.getElementById("loginEmailInput"),
  loginPasswordInput: document.getElementById("loginPasswordInput"),
  loginError: document.getElementById("loginError"),
  registerForm: document.getElementById("registerForm"),
  registerNameInput: document.getElementById("registerNameInput"),
  registerEmailInput: document.getElementById("registerEmailInput"),
  registerPasswordInput: document.getElementById("registerPasswordInput"),
  registerConfirmInput: document.getElementById("registerConfirmInput"),
  registerError: document.getElementById("registerError"),
  showRegisterButton: document.getElementById("showRegisterButton"),
  showLoginButton: document.getElementById("showLoginButton"),
  profileForm: document.getElementById("profileForm"),
  profileNameInput: document.getElementById("profileNameInput"),
  profileEmailInput: document.getElementById("profileEmailInput"),
  profileCreatedAtInput: document.getElementById("profileCreatedAtInput"),
  profileMessage: document.getElementById("profileMessage"),
  migrationPanel: document.getElementById("migrationPanel"),
  migrateDataButton: document.getElementById("migrateDataButton"),
  skipMigrationButton: document.getElementById("skipMigrationButton"),
  migrationMessage: document.getElementById("migrationMessage"),
  appError: document.getElementById("appError"),
  loadingState: document.getElementById("loadingState"),
  emptyState: document.getElementById("emptyState"),
  sprintsWorkspace: document.getElementById("sprintsWorkspace"),
  sprintsList: document.getElementById("sprintsList"),
  activeTabButton: document.getElementById("activeTabButton"),
  archiveTabButton: document.getElementById("archiveTabButton"),
  createSprintButton: document.getElementById("createSprintButton"),
  joinSprintForm: document.getElementById("joinSprintForm"),
  inviteCodeInput: document.getElementById("inviteCodeInput"),
  joinSprintMessage: document.getElementById("joinSprintMessage"),
  sprintSection: document.getElementById("sprintSection"),
  noSelectedSprintState: document.getElementById("noSelectedSprintState"),
  sprintStatusLabel: document.getElementById("sprintStatusLabel"),
  sprintTitle: document.getElementById("sprintTitle"),
  sprintDescription: document.getElementById("sprintDescription"),
  inviteCodePanel: document.getElementById("inviteCodePanel"),
  inviteCodeValue: document.getElementById("inviteCodeValue"),
  groupSprintOwner: document.getElementById("groupSprintOwner"),
  copyInviteCodeButton: document.getElementById("copyInviteCodeButton"),
  sprintPeriod: document.getElementById("sprintPeriod"),
  taskCount: document.getElementById("taskCount"),
  doneTaskCount: document.getElementById("doneTaskCount"),
  progressPercent: document.getElementById("progressPercent"),
  progressBar: document.getElementById("progressBar"),
  membersPanel: document.getElementById("membersPanel"),
  membersList: document.getElementById("membersList"),
  leaveSprintButton: document.getElementById("leaveSprintButton"),
  tasksList: document.getElementById("tasksList"),
  loadDemoButton: document.getElementById("loadDemoButton"),
  openSprintFormButton: document.getElementById("openSprintFormButton"),
  editSprintButton: document.getElementById("editSprintButton"),
  completeSprintButton: document.getElementById("completeSprintButton"),
  archiveSprintButton: document.getElementById("archiveSprintButton"),
  restoreSprintButton: document.getElementById("restoreSprintButton"),
  deleteSprintButton: document.getElementById("deleteSprintButton"),
  openTaskFormButton: document.getElementById("openTaskFormButton"),
  sprintModal: document.getElementById("sprintModal"),
  sprintForm: document.getElementById("sprintForm"),
  sprintModalTitle: document.getElementById("sprintModalTitle"),
  sprintTypeField: document.getElementById("sprintTypeField"),
  sprintNameInput: document.getElementById("sprintNameInput"),
  sprintDescriptionInput: document.getElementById("sprintDescriptionInput"),
  sprintStartInput: document.getElementById("sprintStartInput"),
  sprintEndInput: document.getElementById("sprintEndInput"),
  sprintError: document.getElementById("sprintError"),
  taskModal: document.getElementById("taskModal"),
  taskForm: document.getElementById("taskForm"),
  taskModalTitle: document.getElementById("taskModalTitle"),
  taskNameInput: document.getElementById("taskNameInput"),
  taskDescriptionInput: document.getElementById("taskDescriptionInput"),
  taskDeadlineInput: document.getElementById("taskDeadlineInput"),
  taskAssigneeLabel: document.getElementById("taskAssigneeLabel"),
  taskAssigneeInput: document.getElementById("taskAssigneeInput"),
  taskError: document.getElementById("taskError"),
  remindersModal: document.getElementById("remindersModal"),
  remindersList: document.getElementById("remindersList"),
  markAllRemindersSeenButton: document.getElementById("markAllRemindersSeenButton")
};

function getSelectedSprintStorageKey() {
  return `${SELECTED_SPRINT_KEY_PREFIX}-${state.currentUser.uid}`;
}

function getLegacyStorageKey() {
  return `${LEGACY_STORAGE_KEY_PREFIX}-${state.currentUser.uid}`;
}

function getViewedRemindersStorageKey() {
  return `${VIEWED_REMINDERS_KEY_PREFIX}-${state.currentUser.uid}`;
}

function getMembershipId(sprintId, userId) {
  return `${sprintId}_${userId}`;
}

function resetSprintState() {
  state.sprints = [];
  state.tasks = [];
  state.memberships = [];
  state.selectedMembers = [];
  state.reminders = [];
  state.viewedReminders = new Set();
  state.selectedSprintId = null;
  state.activeTab = "active";
  state.editingSprintId = null;
  state.editingTaskId = null;
  state.loading = false;
  state.migrationAvailable = false;
}

function getSelectedSprint() {
  return state.sprints.find((sprint) => sprint.id === state.selectedSprintId) || null;
}

function isGroupSprint(sprint) {
  return sprint?.type === SPRINT_TYPE_GROUP;
}

function getCurrentMembership(sprint = getSelectedSprint()) {
  if (!sprint || !isGroupSprint(sprint)) {
    return null;
  }

  return state.memberships.find((membership) => membership.sprintId === sprint.id && membership.userId === state.currentUser?.uid) || null;
}

function isCurrentUserGroupOwner(sprint = getSelectedSprint()) {
  if (!sprint) {
    return false;
  }

  return sprint.ownerId === state.currentUser?.uid || getCurrentMembership(sprint)?.role === ROLE_OWNER;
}

function canManageSprint(sprint = getSelectedSprint()) {
  if (!sprint) {
    return false;
  }

  return !isGroupSprint(sprint) ? sprint.ownerId === state.currentUser?.uid : isCurrentUserGroupOwner(sprint);
}

function getActiveSprints() {
  return state.sprints.filter((sprint) => sprint.status === SPRINT_STATUS_ACTIVE);
}

function getArchivedSprints() {
  return state.sprints.filter((sprint) => sprint.status === SPRINT_STATUS_COMPLETED || sprint.status === SPRINT_STATUS_ARCHIVED);
}

function getTasksForSprint(sprintId) {
  return state.tasks.filter((task) => task.sprintId === sprintId);
}

function getSprintStats(sprintId) {
  const sprintTasks = getTasksForSprint(sprintId);
  const doneTasks = sprintTasks.filter((task) => task.status === TASK_STATUS_COMPLETED).length;
  const progress = sprintTasks.length === 0 ? 0 : Math.round((doneTasks / sprintTasks.length) * 100);
  return { totalTasks: sprintTasks.length, doneTasks, progress };
}

function getMemberStats(userId) {
  const memberTasks = getTasksForSprint(state.selectedSprintId).filter((task) => task.assignedTo === userId);
  const doneTasks = memberTasks.filter((task) => task.status === TASK_STATUS_COMPLETED).length;
  const progress = memberTasks.length === 0 ? 0 : Math.round((doneTasks / memberTasks.length) * 100);
  return { totalTasks: memberTasks.length, doneTasks, progress };
}

function recalculateReminders() {
  if (!state.currentUser) {
    state.reminders = [];
    return;
  }

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const tomorrowStart = todayStart + 24 * 60 * 60 * 1000;
  const next24h = now.getTime() + 24 * 60 * 60 * 1000;
  const next3d = now.getTime() + 3 * 24 * 60 * 60 * 1000;

  state.reminders = state.tasks
    .map((task) => {
      const sprint = state.sprints.find((item) => item.id === task.sprintId);

      if (!sprint || task.status === TASK_STATUS_COMPLETED || !task.deadline || !isTaskVisibleForReminder(sprint, task)) {
        return null;
      }

      const deadlineTime = new Date(task.deadline).getTime();
      if (Number.isNaN(deadlineTime)) {
        return null;
      }

      let category = null;
      if (deadlineTime < now.getTime()) {
        category = "overdue";
      } else if (deadlineTime >= todayStart && deadlineTime < tomorrowStart) {
        category = "today";
      } else if (deadlineTime <= next24h) {
        category = "next24h";
      } else if (deadlineTime <= next3d) {
        category = "next3d";
      }

      if (!category) {
        return null;
      }

      const reminderId = getReminderId(task);
      return {
        id: reminderId,
        taskId: task.id,
        sprintId: sprint.id,
        taskTitle: task.title,
        sprintTitle: sprint.title,
        deadline: task.deadline,
        category,
        sprintType: isGroupSprint(sprint) ? "Груповий" : "Особистий",
        viewed: state.viewedReminders.has(reminderId)
      };
    })
    .filter(Boolean)
    .sort(sortReminders);
}

function isTaskVisibleForReminder(sprint, task) {
  if (isGroupSprint(sprint)) {
    return task.assignedTo === state.currentUser.uid;
  }

  return sprint.ownerId === state.currentUser.uid;
}

function getReminderId(task) {
  return `${task.id}|${task.deadline || ""}|${task.updatedAt?.seconds || getTimestampValue(task.updatedAt) || ""}`;
}

function sortReminders(first, second) {
  const categoryRank = { overdue: 0, today: 1, next24h: 2, next3d: 3 };
  const rankDelta = categoryRank[first.category] - categoryRank[second.category];
  if (rankDelta !== 0) {
    return rankDelta;
  }
  return new Date(first.deadline).getTime() - new Date(second.deadline).getTime();
}

function renderRemindersButton() {
  const unseenCount = state.reminders.filter((reminder) => !reminder.viewed).length;
  elements.remindersCount.textContent = String(unseenCount);
  elements.remindersCount.classList.toggle("hidden", unseenCount === 0);
  elements.remindersButton.disabled = !state.currentUser;
}

function renderRemindersList() {
  elements.remindersList.innerHTML = "";

  if (state.reminders.length === 0) {
    elements.remindersList.innerHTML = '<div class="empty-list">Немає актуальних нагадувань.</div>';
    return;
  }

  state.reminders.forEach((reminder) => {
    const item = document.createElement("article");
    item.className = `reminder-card ${reminder.category === "overdue" ? "overdue" : ""} ${reminder.viewed ? "viewed" : ""}`;
    item.innerHTML = `
      <div>
        <div class="task-meta">
          <span class="badge ${reminder.category === "overdue" ? "overdue" : ""}">${REMINDER_CATEGORIES[reminder.category]}</span>
          <span class="badge">${reminder.sprintType}</span>
          ${reminder.viewed ? '<span class="badge viewed-badge">Переглянуто</span>' : ""}
        </div>
        <h3>${escapeHtml(reminder.taskTitle)}</h3>
        <p class="muted">${escapeHtml(reminder.sprintTitle)}</p>
        <p class="muted">Дедлайн: ${formatDateTime(reminder.deadline)}</p>
      </div>
      <div class="task-actions">
        ${reminder.viewed ? "" : `<button class="button button-secondary" type="button" data-reminder-action="seen" data-reminder-id="${escapeHtml(reminder.id)}">Позначити як переглянуте</button>`}
        <button class="button button-primary" type="button" data-reminder-action="open" data-task-id="${reminder.taskId}" data-sprint-id="${reminder.sprintId}">До задачі</button>
      </div>
    `;
    elements.remindersList.appendChild(item);
  });
}

function loadViewedReminders() {
  if (!state.currentUser) {
    state.viewedReminders = new Set();
    return;
  }

  try {
    const saved = JSON.parse(localStorage.getItem(getViewedRemindersStorageKey()) || "[]");
    state.viewedReminders = new Set(Array.isArray(saved) ? saved : []);
  } catch {
    state.viewedReminders = new Set();
  }
}

function saveViewedReminders() {
  if (!state.currentUser) {
    return;
  }
  localStorage.setItem(getViewedRemindersStorageKey(), JSON.stringify([...state.viewedReminders]));
}

function openRemindersModal() {
  renderRemindersList();
  elements.remindersModal.showModal();
}

function markReminderViewed(reminderId) {
  state.viewedReminders.add(reminderId);
  saveViewedReminders();
  renderApp();
}

function markAllRemindersViewed() {
  state.reminders.forEach((reminder) => state.viewedReminders.add(reminder.id));
  saveViewedReminders();
  renderApp();
}

async function openReminderTask(sprintId, taskId) {
  markReminderViewedByTask(taskId);
  elements.remindersModal.close();
  await selectSprint(sprintId);
  requestAnimationFrame(() => {
    const taskElement = elements.tasksList.querySelector(`[data-task-id="${CSS.escape(taskId)}"]`);
    if (!taskElement) {
      return;
    }
    taskElement.scrollIntoView({ behavior: "smooth", block: "center" });
    taskElement.classList.add("highlight-task");
    window.setTimeout(() => taskElement.classList.remove("highlight-task"), 3200);
  });
}

function markReminderViewedByTask(taskId) {
  state.reminders
    .filter((reminder) => reminder.taskId === taskId)
    .forEach((reminder) => state.viewedReminders.add(reminder.id));
  saveViewedReminders();
}

function handleReminderAction(event) {
  const button = event.target.closest("[data-reminder-action]");
  if (!button) {
    return;
  }

  if (button.dataset.reminderAction === "seen") {
    markReminderViewed(button.dataset.reminderId);
  }

  if (button.dataset.reminderAction === "open") {
    openReminderTask(button.dataset.sprintId, button.dataset.taskId);
  }
}

function setLoading(isLoading) {
  state.loading = isLoading;
  renderApp();
}

function setAppError(message = "") {
  elements.appError.textContent = message;
}

function renderAuthState() {
  const isAuthorized = Boolean(state.currentUser);
  elements.authSection.classList.toggle("hidden", isAuthorized);
  elements.appSection.classList.toggle("hidden", !isAuthorized);
  elements.userHeader.classList.toggle("hidden", !isAuthorized);

  if (isAuthorized) {
    elements.headerUserName.textContent = state.userProfile?.name || state.currentUser.email;
    renderProfile();
    renderApp();
  } else {
    elements.headerUserName.textContent = "";
    resetSprintState();
    renderApp();
  }
}

function renderProfile() {
  const profile = state.userProfile;
  elements.profileNameInput.value = profile?.name || "";
  elements.profileEmailInput.value = profile?.email || state.currentUser?.email || "";
  elements.profileCreatedAtInput.value = formatProfileDate(profile?.createdAt);
}

function renderApp() {
  const isAuthorized = Boolean(state.currentUser);
  const hasSprints = state.sprints.length > 0;
  const selectedSprint = getSelectedSprint();

  recalculateReminders();

  elements.loadingState.classList.toggle("hidden", !state.loading);
  elements.migrationPanel.classList.toggle("hidden", !isAuthorized || !state.migrationAvailable);
  elements.emptyState.classList.toggle("hidden", !isAuthorized || state.loading || hasSprints);
  elements.sprintsWorkspace.classList.toggle("hidden", !isAuthorized || state.loading || !hasSprints);
  elements.sprintSection.classList.toggle("hidden", !selectedSprint || state.loading || !hasSprints);
  elements.noSelectedSprintState.classList.toggle("hidden", Boolean(selectedSprint) || state.loading || !hasSprints);

  renderTabs();
  renderSprintsList();

  if (selectedSprint) {
    renderSprint(selectedSprint);
    renderMembers(selectedSprint);
    renderTasks(selectedSprint);
  } else {
    elements.tasksList.innerHTML = "";
    elements.membersList.innerHTML = "";
  }

  renderRemindersButton();
  renderRemindersList();
}

function renderTabs() {
  elements.activeTabButton.classList.toggle("active", state.activeTab === "active");
  elements.archiveTabButton.classList.toggle("active", state.activeTab === "archive");
}

function renderSprintsList() {
  elements.sprintsList.innerHTML = "";
  const sprints = state.activeTab === "active" ? getActiveSprints() : getArchivedSprints();

  if (sprints.length === 0) {
    elements.sprintsList.innerHTML = `<div class="empty-list">${state.activeTab === "active" ? "Активних спринтів поки немає." : "Архів порожній."}</div>`;
    return;
  }

  sprints.slice().sort(sortByUpdatedAt).forEach((sprint) => {
    const stats = getSprintStats(sprint.id);
    const isGroup = isGroupSprint(sprint);
    const item = document.createElement("button");
    item.className = `sprint-list-item${sprint.id === state.selectedSprintId ? " selected" : ""}`;
    item.type = "button";
    item.dataset.id = sprint.id;
    item.innerHTML = `
      <span class="sprint-list-title">${escapeHtml(sprint.title)}</span>
      <span><span class="badge ${isGroup ? "progress" : ""}">${isGroup ? "Груповий" : "Особистий"}</span></span>
      <span class="sprint-list-description">${escapeHtml(sprint.description || "Опис не додано.")}</span>
      <span class="sprint-list-period">${formatPeriod(sprint.startDate, sprint.endDate)}</span>
      ${isGroup ? `<span class="sprint-list-progress">Власник: ${escapeHtml(sprint.ownerName || "не вказано")} · Учасників: ${sprint.membersCount || 0} · Код: ${escapeHtml(sprint.inviteCode || "")}</span>` : ""}
      <span class="sprint-list-progress">${stats.doneTasks}/${stats.totalTasks} задач - ${stats.progress}%</span>
      <span class="progress-track small"><span class="progress-bar" style="width: ${stats.progress}%"></span></span>
    `;
    elements.sprintsList.appendChild(item);
  });
}

function renderSprint(sprint) {
  const stats = getSprintStats(sprint.id);
  const isActive = sprint.status === SPRINT_STATUS_ACTIVE;
  const isGroup = isGroupSprint(sprint);
  const canManage = canManageSprint(sprint);
  const isArchivedView = state.activeTab === "archive";

  elements.sprintStatusLabel.textContent = SPRINT_STATUS_LABELS[sprint.status] || "Спринт";
  elements.sprintTitle.textContent = sprint.title;
  elements.sprintDescription.textContent = sprint.description || "Опис не додано.";
  elements.sprintPeriod.textContent = formatPeriod(sprint.startDate, sprint.endDate);
  elements.taskCount.textContent = String(stats.totalTasks);
  elements.doneTaskCount.textContent = String(stats.doneTasks);
  elements.progressPercent.textContent = `${stats.progress}%`;
  elements.progressBar.style.width = `${stats.progress}%`;

  elements.inviteCodePanel.classList.toggle("hidden", !isGroup);
  elements.membersPanel.classList.toggle("hidden", !isGroup);
  elements.leaveSprintButton.classList.toggle("hidden", !isGroup || isCurrentUserGroupOwner(sprint) || sprint.status === SPRINT_STATUS_ARCHIVED);

  if (isGroup) {
    elements.inviteCodeValue.textContent = sprint.inviteCode || "не створено";
    elements.groupSprintOwner.textContent = `Власник: ${sprint.ownerName || "не вказано"} · Учасників: ${sprint.membersCount || state.selectedMembers.length}`;
  }

  elements.openTaskFormButton.classList.toggle("hidden", !isActive);
  elements.editSprintButton.classList.toggle("hidden", !isActive || !canManage);
  elements.completeSprintButton.classList.toggle("hidden", !isActive || !canManage);
  elements.archiveSprintButton.classList.toggle("hidden", !canManage || sprint.status === SPRINT_STATUS_ARCHIVED);
  elements.restoreSprintButton.classList.toggle("hidden", isActive || !canManage);
  elements.deleteSprintButton.classList.toggle("hidden", !canManage);
  elements.deleteSprintButton.textContent = isArchivedView ? "Видалити остаточно" : "Видалити";
}

function renderMembers(sprint) {
  elements.membersList.innerHTML = "";

  if (!isGroupSprint(sprint)) {
    return;
  }

  if (state.selectedMembers.length === 0) {
    elements.membersList.innerHTML = '<div class="empty-list">Список учасників ще завантажується.</div>';
    return;
  }

  const ownerCanManage = isCurrentUserGroupOwner(sprint);
  state.selectedMembers.slice().sort((first, second) => roleRank(first.role) - roleRank(second.role)).forEach((member) => {
    const stats = getMemberStats(member.userId);
    const row = document.createElement("article");
    row.className = "member-card";
    row.innerHTML = `
      <div>
        <h3>${escapeHtml(member.userName || "Користувач")}</h3>
        <p class="muted">${escapeHtml(member.userEmail || "email не вказано")}</p>
        <div class="task-meta">
          <span class="badge ${member.role === ROLE_OWNER ? "done" : ""}">${member.role === ROLE_OWNER ? "Власник" : "Учасник"}</span>
          <span>Приєднався: ${formatProfileDate(member.joinedAt)}</span>
          <span>${stats.doneTasks}/${stats.totalTasks} задач - ${stats.progress}%</span>
        </div>
        <span class="progress-track small"><span class="progress-bar" style="width: ${stats.progress}%"></span></span>
      </div>
      <div class="task-actions">
        ${ownerCanManage && member.role !== ROLE_OWNER ? `<button class="button button-danger" type="button" data-member-action="remove" data-user-id="${member.userId}">Видалити</button>` : ""}
      </div>
    `;
    elements.membersList.appendChild(row);
  });
}

function renderTasks(sprint) {
  elements.tasksList.innerHTML = "";
  const sprintTasks = getTasksForSprint(sprint.id);

  if (sprintTasks.length === 0) {
    elements.tasksList.innerHTML = '<div class="empty-list">Поки немає задач для цього спринту.</div>';
    return;
  }

  sprintTasks.slice().sort((firstTask, secondTask) => new Date(firstTask.deadline || 0) - new Date(secondTask.deadline || 0)).forEach((task) => {
    const taskCard = document.createElement("article");
    const overdue = isTaskOverdue(task);
    const canEdit = canEditTask(sprint, task);

    taskCard.className = `task-card${overdue ? " overdue" : ""}`;
    taskCard.dataset.taskId = task.id;
    taskCard.innerHTML = `
      <div class="task-top">
        <div>
          <h3 class="task-title">${escapeHtml(task.title)}</h3>
          <p class="muted">${escapeHtml(task.description || "Опис не додано.")}</p>
          <div class="task-meta">
            <span>Дедлайн: ${formatDateTime(task.deadline)}</span>
            ${isGroupSprint(sprint) ? `<span>Виконавець: ${escapeHtml(task.assignedToName || "Без виконавця")}</span>` : ""}
            ${overdue ? '<span class="badge overdue">Прострочено</span>' : getStatusBadge(task.status)}
          </div>
        </div>
        <div class="task-actions">
          <select aria-label="Статус задачі" data-action="status" data-id="${task.id}" ${canEdit ? "" : "disabled"}>
            ${TASK_STATUSES.map((status) => `<option value="${status}" ${status === task.status ? "selected" : ""}>${TASK_STATUS_LABELS[status]}</option>`).join("")}
          </select>
          <button class="button button-secondary" type="button" data-action="edit" data-id="${task.id}" ${canEdit ? "" : "disabled"}>Редагувати</button>
          <button class="button button-danger" type="button" data-action="delete" data-id="${task.id}" ${canEdit ? "" : "disabled"}>Видалити</button>
        </div>
      </div>
    `;
    elements.tasksList.appendChild(taskCard);
  });
}

function getStatusBadge(status) {
  const className = status === TASK_STATUS_COMPLETED ? "done" : status === TASK_STATUS_IN_PROGRESS ? "progress" : "";
  return `<span class="badge ${className}">${TASK_STATUS_LABELS[status] || status}</span>`;
}

function canEditTask(sprint, task) {
  if (sprint.status !== SPRINT_STATUS_ACTIVE) {
    return false;
  }

  if (!isGroupSprint(sprint)) {
    return sprint.ownerId === state.currentUser?.uid;
  }

  return isCurrentUserGroupOwner(sprint) || task.assignedTo === state.currentUser?.uid;
}

async function handleRegisterSubmit(event) {
  event.preventDefault();
  elements.registerError.textContent = "";
  const name = elements.registerNameInput.value.trim();
  const email = elements.registerEmailInput.value.trim();
  const password = elements.registerPasswordInput.value;
  const confirmPassword = elements.registerConfirmInput.value;

  if (!name) {
    elements.registerError.textContent = "Вкажіть ім'я.";
    return;
  }

  if (!isValidEmail(email)) {
    elements.registerError.textContent = "Вкажіть коректний email.";
    return;
  }

  if (password.length < 8) {
    elements.registerError.textContent = "Пароль має містити щонайменше 8 символів.";
    return;
  }

  if (password !== confirmPassword) {
    elements.registerError.textContent = "Паролі не збігаються.";
    return;
  }

  try {
    const credential = await createUserWithEmailAndPassword(auth, email, password);
    await createUserProfile(credential.user, name);
    elements.registerForm.reset();
  } catch (error) {
    console.error("Firebase registration error:", error);
    elements.registerError.textContent = getFirebaseErrorMessage(error);
  }
}

async function handleLoginSubmit(event) {
  event.preventDefault();
  elements.loginError.textContent = "";
  const submitButton = elements.loginForm.querySelector("button[type='submit']");
  submitButton.disabled = true;
  submitButton.textContent = "Вхід...";
  const email = elements.loginEmailInput.value.trim();
  const password = elements.loginPasswordInput.value;

  if (!isValidEmail(email)) {
    elements.loginError.textContent = "Вкажіть коректний email.";
    submitButton.disabled = false;
    submitButton.textContent = "Увійти";
    return;
  }

  if (!password) {
    elements.loginError.textContent = "Вкажіть пароль.";
    submitButton.disabled = false;
    submitButton.textContent = "Увійти";
    return;
  }

  try {
    await signInWithEmailAndPassword(auth, email, password);
    elements.loginForm.reset();
  } catch (error) {
    console.error("Firebase login error:", error);
    elements.loginError.textContent = getFirebaseErrorMessage(error);
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = "Увійти";
  }
}

async function createUserProfile(user, name) {
  await setDoc(doc(db, "users", user.uid), {
    id: user.uid,
    name,
    email: user.email,
    createdAt: serverTimestamp()
  });
}

async function loadUserProfile(user) {
  const userRef = doc(db, "users", user.uid);
  const fallbackProfile = {
    id: user.uid,
    name: user.email?.split("@")[0] || "Користувач",
    email: user.email,
    createdAt: null
  };

  try {
    const snapshot = await getDoc(userRef);

    if (snapshot.exists()) {
      return normalizeProfile(snapshot.data());
    }

    await setDoc(userRef, {
      ...fallbackProfile,
      createdAt: serverTimestamp()
    });
    return { ...fallbackProfile, createdAt: new Date() };
  } catch (error) {
    console.error("Firestore profile loading error:", error);
    setAppError("Не вдалося завантажити профіль. Показуємо дані акаунта, але перевірте правила Firestore для users.");
    return fallbackProfile;
  }
}

async function handleProfileSubmit(event) {
  event.preventDefault();
  elements.profileMessage.textContent = "";
  elements.profileMessage.classList.remove("error-message");
  const name = elements.profileNameInput.value.trim();

  if (!name) {
    elements.profileMessage.textContent = "Вкажіть ім'я.";
    elements.profileMessage.classList.add("error-message");
    return;
  }

  try {
    await updateDoc(doc(db, "users", state.currentUser.uid), { name });
    state.userProfile = { ...state.userProfile, name };
    elements.headerUserName.textContent = name;
    elements.profileMessage.textContent = "Ім'я оновлено.";
  } catch (error) {
    elements.profileMessage.textContent = getFirebaseErrorMessage(error);
    elements.profileMessage.classList.add("error-message");
  }
}

async function handleLogout() {
  await signOut(auth);
}

async function loadSprints() {
  const sprintMap = new Map();
  const membershipsSnapshot = await getDocs(query(collection(db, "sprintMembers"), where("userId", "==", state.currentUser.uid)));
  state.memberships = membershipsSnapshot.docs.map((item) => normalizeMembership(item.id, item.data()));

  const ownedSnapshot = await getDocs(query(collection(db, "sprints"), where("ownerId", "==", state.currentUser.uid)));
  ownedSnapshot.docs.forEach((item) => sprintMap.set(item.id, normalizeSprint(item.id, item.data())));

  const memberSprintIds = [...new Set(state.memberships.map((membership) => membership.sprintId))];
  await Promise.all(memberSprintIds.map(async (sprintId) => {
    const snapshot = await getDoc(doc(db, "sprints", sprintId));
    if (snapshot.exists()) {
      sprintMap.set(snapshot.id, normalizeSprint(snapshot.id, snapshot.data()));
    }
  }));

  state.sprints = [...sprintMap.values()];
  selectInitialSprint();
}

async function loadAllTasksForAccessibleSprints() {
  const allTasks = [];
  await Promise.all(state.sprints.map(async (sprint) => {
    const snapshot = await getDocs(query(collection(db, "tasks"), where("sprintId", "==", sprint.id)));
    snapshot.docs.forEach((item) => allTasks.push(normalizeTask(item.id, item.data())));
  }));
  state.tasks = allTasks;
}

async function loadMembersForSelectedSprint() {
  const sprint = getSelectedSprint();

  if (!isGroupSprint(sprint)) {
    state.selectedMembers = [];
    return;
  }

  const snapshot = await getDocs(query(collection(db, "sprintMembers"), where("sprintId", "==", sprint.id)));
  state.selectedMembers = snapshot.docs.map((item) => normalizeMembership(item.id, item.data()));
}

async function refreshAllData() {
  setLoading(true);
  setAppError("");

  try {
    await loadSprints().catch((error) => {
      error.context = "sprints";
      throw error;
    });
    await loadAllTasksForAccessibleSprints().catch((error) => {
      error.context = "tasks";
      throw error;
    });
    await loadMembersForSelectedSprint().catch((error) => {
      error.context = "members";
      throw error;
    });
    state.migrationAvailable = hasLegacyData();
  } catch (error) {
    console.error("Firestore loading error:", error);
    setAppError(getFirebaseErrorMessage(error));
  } finally {
    setLoading(false);
  }
}

function selectInitialSprint() {
  const savedSprintId = localStorage.getItem(getSelectedSprintStorageKey());
  const savedSprint = state.sprints.find((sprint) => sprint.id === savedSprintId);

  if (savedSprint) {
    state.selectedSprintId = savedSprint.id;
    state.activeTab = savedSprint.status === SPRINT_STATUS_ACTIVE ? "active" : "archive";
    return;
  }

  const defaultSprint = getActiveSprints()[0] || getArchivedSprints()[0] || null;
  state.selectedSprintId = defaultSprint?.id || null;
  state.activeTab = defaultSprint?.status === SPRINT_STATUS_ACTIVE ? "active" : state.activeTab;
}

async function selectSprint(sprintId) {
  const sprint = state.sprints.find((item) => item.id === sprintId);

  if (!sprint) {
    return;
  }

  state.selectedSprintId = sprintId;
  state.activeTab = sprint.status === SPRINT_STATUS_ACTIVE ? "active" : "archive";
  localStorage.setItem(getSelectedSprintStorageKey(), sprintId);
  setLoading(true);
  setAppError("");

  try {
    await loadMembersForSelectedSprint();
  } catch (error) {
    console.error("Firestore selected sprint loading error:", error);
    setAppError(getFirebaseErrorMessage(error));
  } finally {
    setLoading(false);
  }
}

function openSprintModal(sprintId = state.selectedSprintId) {
  const sprint = state.sprints.find((item) => item.id === sprintId) || null;
  state.editingSprintId = sprint?.id || null;
  elements.sprintModalTitle.textContent = sprint ? "Редагувати спринт" : "Створити спринт";
  elements.sprintError.textContent = "";
  elements.sprintNameInput.value = sprint?.title || "";
  elements.sprintDescriptionInput.value = sprint?.description || "";
  elements.sprintStartInput.value = sprint?.startDate || "";
  elements.sprintEndInput.value = sprint?.endDate || "";
  setSprintTypeInput(sprint?.type || SPRINT_TYPE_PERSONAL);
  elements.sprintTypeField.disabled = Boolean(sprint);
  elements.sprintModal.showModal();
  elements.sprintNameInput.focus();
}

function openTaskModal(taskId = null) {
  const sprint = getSelectedSprint();
  const task = state.tasks.find((item) => item.id === taskId);
  state.editingTaskId = taskId;
  elements.taskModalTitle.textContent = task ? "Редагувати задачу" : "Додати задачу";
  elements.taskError.textContent = "";
  elements.taskNameInput.value = task?.title || "";
  elements.taskDescriptionInput.value = task?.description || "";
  elements.taskDeadlineInput.value = task?.deadline || "";
  renderAssigneeOptions(sprint, task);
  elements.taskModal.showModal();
  elements.taskNameInput.focus();
}

function renderAssigneeOptions(sprint, task = null) {
  elements.taskAssigneeInput.innerHTML = "";
  elements.taskAssigneeLabel.classList.toggle("hidden", !isGroupSprint(sprint));

  if (!isGroupSprint(sprint)) {
    return;
  }

  const ownerCanManage = isCurrentUserGroupOwner(sprint);
  const members = ownerCanManage
    ? state.selectedMembers
    : state.selectedMembers.filter((member) => member.userId === state.currentUser.uid);

  if (ownerCanManage && task?.assignedTo === "") {
    elements.taskAssigneeInput.append(new Option("Без виконавця", ""));
  }

  members.forEach((member) => {
    elements.taskAssigneeInput.append(new Option(member.userName || member.userEmail || "Користувач", member.userId));
  });

  elements.taskAssigneeInput.value = task?.assignedTo ?? state.currentUser.uid;
  elements.taskAssigneeInput.disabled = !ownerCanManage;
}

async function handleSprintSubmit(event) {
  event.preventDefault();
  const title = elements.sprintNameInput.value.trim();
  const description = elements.sprintDescriptionInput.value.trim();
  const startDate = elements.sprintStartInput.value;
  const endDate = elements.sprintEndInput.value;
  const type = getSprintTypeInput();

  if (!title) {
    elements.sprintError.textContent = "Вкажіть назву спринту.";
    return;
  }

  if (startDate && endDate && endDate < startDate) {
    elements.sprintError.textContent = "Дата завершення не може бути раніше дати початку.";
    return;
  }

  try {
    if (state.editingSprintId) {
      const sprint = state.sprints.find((item) => item.id === state.editingSprintId);
      if (!canManageSprint(sprint)) {
        throw new Error("permission-denied");
      }
      await updateDoc(doc(db, "sprints", state.editingSprintId), { title, description, startDate, endDate, updatedAt: serverTimestamp() });
      state.sprints = state.sprints.map((item) => item.id === state.editingSprintId ? { ...item, title, description, startDate, endDate } : item);
    } else {
      await createSprint({ title, description, startDate, endDate, type });
    }

    elements.sprintModal.close();
    renderApp();
  } catch (error) {
    console.error("Firestore sprint save error:", error);
    elements.sprintError.textContent = getFirebaseErrorMessage(error);
  }
}

async function createSprint({ title, description, startDate, endDate, type }) {
  const sprintRef = doc(collection(db, "sprints"));
  const isGroup = type === SPRINT_TYPE_GROUP;
  const inviteCode = isGroup ? await generateUniqueInviteCode() : "";
  const ownerName = state.userProfile?.name || state.currentUser.email || "Користувач";
  const sprint = {
    id: sprintRef.id,
    ownerId: state.currentUser.uid,
    title,
    description,
    startDate,
    endDate,
    status: SPRINT_STATUS_ACTIVE,
    type,
    ownerName: isGroup ? ownerName : "",
    inviteCode,
    membersCount: isGroup ? 1 : 0,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };
  const batch = writeBatch(db);
  batch.set(sprintRef, sprint);

  if (isGroup) {
    const membershipId = getMembershipId(sprintRef.id, state.currentUser.uid);
    batch.set(doc(db, "sprintMembers", membershipId), {
      id: membershipId,
      sprintId: sprintRef.id,
      userId: state.currentUser.uid,
      userName: ownerName,
      userEmail: state.currentUser.email || "",
      role: ROLE_OWNER,
      joinedAt: serverTimestamp()
    });
    batch.set(doc(db, "inviteCodes", inviteCode), {
      id: inviteCode,
      sprintId: sprintRef.id,
      status: SPRINT_STATUS_ACTIVE,
      ownerId: state.currentUser.uid,
      createdAt: serverTimestamp()
    });
  }

  await batch.commit();
  state.selectedSprintId = sprintRef.id;
  localStorage.setItem(getSelectedSprintStorageKey(), sprintRef.id);
  await refreshAllData();
}

async function handleTaskSubmit(event) {
  event.preventDefault();
  const sprint = getSelectedSprint();
  const title = elements.taskNameInput.value.trim();
  const description = elements.taskDescriptionInput.value.trim();
  const deadline = elements.taskDeadlineInput.value;

  if (!sprint || sprint.status !== SPRINT_STATUS_ACTIVE) {
    elements.taskError.textContent = "Задачі можна змінювати лише в активному спринті.";
    return;
  }

  if (!title) {
    elements.taskError.textContent = "Вкажіть назву задачі.";
    return;
  }

  const assignedTo = getTaskAssigneeValue(sprint);
  const assignedToName = getAssigneeName(assignedTo);

  try {
    if (state.editingTaskId) {
      const task = state.tasks.find((item) => item.id === state.editingTaskId);
      if (!canEditTask(sprint, task)) {
        throw new Error("permission-denied-task");
      }
      const payload = { title, description, deadline, updatedAt: serverTimestamp() };
      if (isGroupSprint(sprint) && isCurrentUserGroupOwner(sprint)) {
        payload.assignedTo = assignedTo;
        payload.assignedToName = assignedToName;
      }
      await updateDoc(doc(db, "tasks", state.editingTaskId), payload);
      state.tasks = state.tasks.map((item) => item.id === state.editingTaskId ? { ...item, ...payload, updatedAt: new Date() } : item);
    } else {
      const taskRef = doc(collection(db, "tasks"));
      const task = {
        id: taskRef.id,
        sprintId: sprint.id,
        ownerId: sprint.ownerId,
        title,
        description,
        deadline,
        status: TASK_STATUS_PLANNED,
        assignedTo,
        assignedToName,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      await setDoc(taskRef, task);
      state.tasks.push({ ...task, createdAt: new Date(), updatedAt: new Date() });
    }

    elements.taskModal.close();
    renderApp();
  } catch (error) {
    console.error("Firestore task save error:", error);
    elements.taskError.textContent = getFirebaseErrorMessage(error);
  }
}

function getTaskAssigneeValue(sprint) {
  if (!isGroupSprint(sprint)) {
    return sprint.ownerId;
  }

  if (isCurrentUserGroupOwner(sprint)) {
    return elements.taskAssigneeInput.value;
  }

  return state.currentUser.uid;
}

function getAssigneeName(userId) {
  if (!userId) {
    return "Без виконавця";
  }

  const member = state.selectedMembers.find((item) => item.userId === userId);
  return member?.userName || state.userProfile?.name || state.currentUser.email || "Користувач";
}

function handleTaskAction(event) {
  const actionElement = event.target.closest("[data-action]");
  if (!actionElement) {
    return;
  }

  const taskId = actionElement.dataset.id;
  const action = actionElement.dataset.action;

  if (action === "status" && event.type === "change") {
    updateTaskStatus(taskId, actionElement.value);
  }

  if (action === "edit" && event.type === "click") {
    openTaskModal(taskId);
  }

  if (action === "delete" && event.type === "click") {
    deleteTask(taskId);
  }
}

async function updateTaskStatus(taskId, status) {
  const sprint = getSelectedSprint();
  const task = state.tasks.find((item) => item.id === taskId);

  if (!task || !TASK_STATUSES.includes(status)) {
    return;
  }

  if (!canEditTask(sprint, task)) {
    setAppError("Ви можете змінювати лише свої задачі.");
    renderApp();
    return;
  }

  try {
    await updateDoc(doc(db, "tasks", taskId), { status, updatedAt: serverTimestamp() });
    task.status = status;
    renderApp();
  } catch (error) {
    console.error("Firestore task status error:", error);
    setAppError(getFirebaseErrorMessage(error));
    renderApp();
  }
}

async function deleteTask(taskId) {
  const sprint = getSelectedSprint();
  const task = state.tasks.find((item) => item.id === taskId);

  if (!canEditTask(sprint, task)) {
    setAppError("Ви можете видаляти лише свої задачі.");
    return;
  }

  if (!confirm("Видалити цю задачу?")) {
    return;
  }

  try {
    await deleteDoc(doc(db, "tasks", taskId));
    state.tasks = state.tasks.filter((item) => item.id !== taskId);
    renderApp();
  } catch (error) {
    console.error("Firestore task delete error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

async function updateSelectedSprintStatus(status) {
  const sprint = getSelectedSprint();
  if (!sprint || !canManageSprint(sprint)) {
    setAppError("У вас немає прав змінювати статус цього спринту.");
    return;
  }

  try {
    const batch = writeBatch(db);
    batch.update(doc(db, "sprints", sprint.id), { status, updatedAt: serverTimestamp() });
    if (isGroupSprint(sprint) && sprint.inviteCode) {
      batch.update(doc(db, "inviteCodes", sprint.inviteCode), { status });
    }
    await batch.commit();
    sprint.status = status;
    sprint.updatedAt = new Date();
    state.activeTab = status === SPRINT_STATUS_ACTIVE ? "active" : "archive";
    renderApp();
  } catch (error) {
    console.error("Firestore sprint status error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

async function deleteSelectedSprint() {
  const sprint = getSelectedSprint();
  if (!sprint || !canManageSprint(sprint)) {
    setAppError("У вас немає прав видаляти цей спринт.");
    return;
  }

  const message = sprint.status === SPRINT_STATUS_ACTIVE
    ? "Видалити спринт і всі його задачі?"
    : "Видалити спринт остаточно разом з усіма задачами?";

  if (!confirm(message)) {
    return;
  }

  try {
    await deleteSprintWithRelatedData(sprint);
    state.sprints = state.sprints.filter((item) => item.id !== sprint.id);
    state.tasks = state.tasks.filter((task) => task.sprintId !== sprint.id);
    state.memberships = state.memberships.filter((membership) => membership.sprintId !== sprint.id);
    const nextSprint = getActiveSprints()[0] || getArchivedSprints()[0] || null;
    state.selectedSprintId = nextSprint?.id || null;
    if (nextSprint) {
      localStorage.setItem(getSelectedSprintStorageKey(), nextSprint.id);
      await loadMembersForSelectedSprint();
    } else {
      localStorage.removeItem(getSelectedSprintStorageKey());
    }
    renderApp();
  } catch (error) {
    console.error("Firestore sprint delete error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

async function deleteSprintWithRelatedData(sprint) {
  const tasksSnapshot = await getDocs(query(collection(db, "tasks"), where("sprintId", "==", sprint.id)));
  const membersSnapshot = isGroupSprint(sprint)
    ? await getDocs(query(collection(db, "sprintMembers"), where("sprintId", "==", sprint.id)))
    : { docs: [] };
  const batch = writeBatch(db);
  tasksSnapshot.docs.forEach((taskDoc) => batch.delete(taskDoc.ref));
  membersSnapshot.docs.forEach((memberDoc) => batch.delete(memberDoc.ref));
  if (isGroupSprint(sprint) && sprint.inviteCode) {
    batch.delete(doc(db, "inviteCodes", sprint.inviteCode));
  }
  batch.delete(doc(db, "sprints", sprint.id));
  await batch.commit();
}

async function handleJoinSprint(event) {
  event.preventDefault();
  elements.joinSprintMessage.textContent = "";
  elements.joinSprintMessage.classList.remove("error-message");
  const code = elements.inviteCodeInput.value.trim().toUpperCase();
  elements.inviteCodeInput.value = code;

  if (!/^[A-Z0-9]{6,8}$/.test(code)) {
    showJoinError("Вкажіть коректний код із 6-8 символів.");
    return;
  }

  try {
    const inviteSnapshot = await getDoc(doc(db, "inviteCodes", code));
    if (!inviteSnapshot.exists()) {
      showJoinError("Спринт із таким кодом не знайдено.");
      return;
    }

    const invite = inviteSnapshot.data();
    if (invite.status === SPRINT_STATUS_ARCHIVED) {
      showJoinError("Цей спринт уже в архіві. Приєднатися неможливо.");
      return;
    }

    if (state.memberships.some((membership) => membership.sprintId === invite.sprintId)) {
      showJoinError("Ви вже є учасником цього спринту.");
      return;
    }

    const membershipId = getMembershipId(invite.sprintId, state.currentUser.uid);
    const batch = writeBatch(db);
    batch.set(doc(db, "sprintMembers", membershipId), {
      id: membershipId,
      sprintId: invite.sprintId,
      userId: state.currentUser.uid,
      userName: state.userProfile?.name || state.currentUser.email || "Користувач",
      userEmail: state.currentUser.email || "",
      role: ROLE_MEMBER,
      joinedAt: serverTimestamp()
    });
    batch.update(doc(db, "sprints", invite.sprintId), {
      membersCount: increment(1),
      updatedAt: serverTimestamp()
    });
    await batch.commit();

    elements.joinSprintMessage.textContent = "Ви приєдналися до спринту.";
    elements.inviteCodeInput.value = "";
    await refreshAllData();
  } catch (error) {
    console.error("Join sprint error:", error);
    showJoinError(getFirebaseErrorMessage(error));
  }
}

function showJoinError(message) {
  elements.joinSprintMessage.textContent = message;
  elements.joinSprintMessage.classList.add("error-message");
}

async function copyInviteCode() {
  const sprint = getSelectedSprint();
  if (!sprint?.inviteCode) {
    return;
  }

  try {
    await navigator.clipboard.writeText(sprint.inviteCode);
    setAppError("");
    elements.groupSprintOwner.textContent = `Код скопійовано. Власник: ${sprint.ownerName || "не вказано"} · Учасників: ${sprint.membersCount || state.selectedMembers.length}`;
  } catch {
    setAppError("Не вдалося скопіювати код. Скопіюйте його вручну.");
  }
}

async function leaveSelectedSprint() {
  const sprint = getSelectedSprint();

  if (!isGroupSprint(sprint) || isCurrentUserGroupOwner(sprint)) {
    setAppError("Власник не може покинути власний груповий спринт.");
    return;
  }

  if (!confirm("Покинути цей спринт? Ваші задачі залишаться без виконавця.")) {
    return;
  }

  try {
    await removeMemberFromSprint(sprint, state.currentUser.uid);
    await refreshAllData();
  } catch (error) {
    console.error("Leave sprint error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

async function removeMemberFromSprint(sprint, userId) {
  if (userId === sprint.ownerId) {
    throw new Error("remove-owner");
  }

  const membershipId = getMembershipId(sprint.id, userId);
  const tasksSnapshot = await getDocs(query(collection(db, "tasks"), where("sprintId", "==", sprint.id), where("assignedTo", "==", userId)));
  const batch = writeBatch(db);
  batch.delete(doc(db, "sprintMembers", membershipId));
  tasksSnapshot.docs.forEach((taskDoc) => {
    batch.update(taskDoc.ref, {
      assignedTo: "",
      assignedToName: "Без виконавця",
      updatedAt: serverTimestamp()
    });
  });
  batch.update(doc(db, "sprints", sprint.id), {
    membersCount: increment(-1),
    updatedAt: serverTimestamp()
  });
  await batch.commit();
}

async function handleMemberAction(event) {
  const button = event.target.closest("[data-member-action]");
  if (!button) {
    return;
  }

  const sprint = getSelectedSprint();
  const userId = button.dataset.userId;

  if (!isCurrentUserGroupOwner(sprint)) {
    setAppError("Лише власник може видаляти учасників.");
    return;
  }

  if (userId === sprint.ownerId) {
    setAppError("Власника спринту не можна видалити.");
    return;
  }

  if (!confirm("Видалити цього учасника зі спринту? Його задачі залишаться без виконавця.")) {
    return;
  }

  try {
    await removeMemberFromSprint(sprint, userId);
    await refreshAllData();
  } catch (error) {
    console.error("Remove member error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

async function loadDemoData() {
  const now = new Date();
  const tomorrow = new Date(now);
  const nextWeek = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  nextWeek.setDate(now.getDate() + 7);

  try {
    await createSprint({
      title: "Підготовка до сесії",
      description: "Навчальний спринт для підготовки до іспитів",
      startDate: toDateInputValue(now),
      endDate: toDateInputValue(nextWeek),
      type: SPRINT_TYPE_PERSONAL
    });
    const sprint = getSelectedSprint();
    const taskRef = doc(collection(db, "tasks"));
    await setDoc(taskRef, {
      id: taskRef.id,
      sprintId: sprint.id,
      ownerId: sprint.ownerId,
      title: "Повторити конспекти з математики",
      description: "Переглянути основні формули та приклади задач.",
      deadline: toDateTimeInputValue(tomorrow),
      status: TASK_STATUS_PLANNED,
      assignedTo: sprint.ownerId,
      assignedToName: state.userProfile?.name || state.currentUser.email || "Користувач",
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    await refreshAllData();
  } catch (error) {
    console.error("Firestore demo data error:", error);
    setAppError(getFirebaseErrorMessage(error));
  }
}

function hasLegacyData() {
  const data = readLegacyData();
  return Boolean(data?.sprint) || (Array.isArray(data?.tasks) && data.tasks.length > 0);
}

function readLegacyData() {
  if (!state.currentUser) {
    return null;
  }

  const savedData = localStorage.getItem(getLegacyStorageKey());
  if (!savedData) {
    return null;
  }

  try {
    return JSON.parse(savedData);
  } catch {
    localStorage.removeItem(getLegacyStorageKey());
    return null;
  }
}

async function migrateLegacyData() {
  const legacyData = readLegacyData();
  if (!legacyData?.sprint && !Array.isArray(legacyData?.tasks)) {
    state.migrationAvailable = false;
    renderApp();
    return;
  }

  if (!confirm("Перенести локальні дані у Firestore? Після успішного перенесення локальна копія буде видалена.")) {
    return;
  }

  elements.migrationMessage.textContent = "Перенесення...";

  try {
    const migrationSprintId = `legacy-${safeDocId(state.currentUser.uid)}`;
    const sprintRef = doc(db, "sprints", migrationSprintId);
    const existingSprint = await getDoc(sprintRef);
    const legacySprint = legacyData.sprint || {};
    const batch = writeBatch(db);

    if (!existingSprint.exists()) {
      batch.set(sprintRef, {
        id: migrationSprintId,
        ownerId: state.currentUser.uid,
        title: legacySprint.title || legacySprint.name || "Імпортований спринт",
        description: legacySprint.description || "",
        startDate: legacySprint.startDate || "",
        endDate: legacySprint.endDate || "",
        status: SPRINT_STATUS_ACTIVE,
        type: SPRINT_TYPE_PERSONAL,
        ownerName: "",
        inviteCode: "",
        membersCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });
    }

    (legacyData.tasks || []).forEach((task, index) => {
      const taskId = `legacy-${safeDocId(state.currentUser.uid)}-${safeDocId(task.id || String(index))}`;
      batch.set(doc(db, "tasks", taskId), {
        id: taskId,
        sprintId: migrationSprintId,
        ownerId: state.currentUser.uid,
        title: task.title || task.name || "Імпортована задача",
        description: task.description || "",
        deadline: task.deadline || "",
        status: normalizeTaskStatus(task.status),
        assignedTo: state.currentUser.uid,
        assignedToName: state.userProfile?.name || state.currentUser.email || "Користувач",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: false });
    });

    await batch.commit();
    localStorage.removeItem(getLegacyStorageKey());
    state.migrationAvailable = false;
    state.selectedSprintId = migrationSprintId;
    localStorage.setItem(getSelectedSprintStorageKey(), migrationSprintId);
    elements.migrationMessage.textContent = "";
    await refreshAllData();
  } catch (error) {
    console.error("Legacy migration error:", error);
    elements.migrationMessage.textContent = getFirebaseErrorMessage(error);
    elements.migrationMessage.classList.add("error-message");
  }
}

function skipMigration() {
  state.migrationAvailable = false;
  renderApp();
}

async function generateUniqueInviteCode() {
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = createInviteCode();
    const snapshot = await getDoc(doc(db, "inviteCodes", code));
    if (!snapshot.exists()) {
      return code;
    }
  }

  throw new Error("invite-code-failed");
}

function createInviteCode() {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const length = 6 + Math.floor(Math.random() * 3);
  let code = "";
  for (let index = 0; index < length; index += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function normalizeTaskStatus(status) {
  if (TASK_STATUSES.includes(status)) {
    return status;
  }

  const value = String(status || "").toLowerCase();
  if (value.includes("вик") || value.includes("done") || value.includes("completed")) {
    return TASK_STATUS_COMPLETED;
  }
  if (value.includes("проц") || value.includes("progress")) {
    return TASK_STATUS_IN_PROGRESS;
  }
  return TASK_STATUS_PLANNED;
}

function isTaskOverdue(task) {
  if (!task.deadline || task.status === TASK_STATUS_COMPLETED) {
    return false;
  }
  return new Date(task.deadline).getTime() < Date.now();
}

function formatPeriod(startDate, endDate) {
  if (!startDate && !endDate) {
    return "дати не вказано";
  }
  return `${formatDate(startDate)} - ${formatDate(endDate)}`;
}

function formatDate(dateValue) {
  if (!dateValue) {
    return "не вказано";
  }
  return new Date(`${dateValue}T00:00:00`).toLocaleDateString("uk-UA");
}

function formatDateTime(dateTimeValue) {
  if (!dateTimeValue) {
    return "не вказано";
  }
  return new Date(dateTimeValue).toLocaleString("uk-UA", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  });
}

function formatProfileDate(value) {
  if (!value) {
    return "очікується синхронізація";
  }
  if (value.toDate) {
    return value.toDate().toLocaleDateString("uk-UA");
  }
  return new Date(value).toLocaleDateString("uk-UA");
}

function normalizeProfile(profile) {
  return {
    id: profile.id,
    name: profile.name,
    email: profile.email,
    createdAt: profile.createdAt
  };
}

function normalizeSprint(id, sprint) {
  return {
    id: sprint.id || id,
    ownerId: sprint.ownerId,
    title: sprint.title || "",
    description: sprint.description || "",
    startDate: sprint.startDate || "",
    endDate: sprint.endDate || "",
    status: sprint.status || SPRINT_STATUS_ACTIVE,
    type: sprint.type || SPRINT_TYPE_PERSONAL,
    ownerName: sprint.ownerName || "",
    inviteCode: sprint.inviteCode || "",
    membersCount: Number(sprint.membersCount || 0),
    createdAt: sprint.createdAt || null,
    updatedAt: sprint.updatedAt || null
  };
}

function normalizeTask(id, task) {
  return {
    id: task.id || id,
    sprintId: task.sprintId,
    ownerId: task.ownerId,
    title: task.title || "",
    description: task.description || "",
    deadline: task.deadline || "",
    status: normalizeTaskStatus(task.status),
    assignedTo: task.assignedTo ?? task.ownerId,
    assignedToName: task.assignedToName || "",
    createdAt: task.createdAt || null,
    updatedAt: task.updatedAt || null
  };
}

function normalizeMembership(id, membership) {
  return {
    id: membership.id || id,
    sprintId: membership.sprintId,
    userId: membership.userId,
    userName: membership.userName || "",
    userEmail: membership.userEmail || "",
    role: membership.role || ROLE_MEMBER,
    joinedAt: membership.joinedAt || null
  };
}

function sortByUpdatedAt(first, second) {
  return getTimestampValue(second.updatedAt || second.createdAt) - getTimestampValue(first.updatedAt || first.createdAt);
}

function getTimestampValue(value) {
  if (!value) {
    return 0;
  }
  if (value.toDate) {
    return value.toDate().getTime();
  }
  return new Date(value).getTime();
}

function roleRank(role) {
  return role === ROLE_OWNER ? 0 : 1;
}

function toDateInputValue(date) {
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 10);
}

function toDateTimeInputValue(date) {
  const timezoneOffset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - timezoneOffset).toISOString().slice(0, 16);
}

function safeDocId(value) {
  return String(value).replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80) || "item";
}

function escapeHtml(value) {
  const element = document.createElement("div");
  element.textContent = value;
  return element.innerHTML;
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function getSprintTypeInput() {
  return elements.sprintForm.querySelector("input[name='sprintType']:checked")?.value || SPRINT_TYPE_PERSONAL;
}

function setSprintTypeInput(type) {
  const input = elements.sprintForm.querySelector(`input[name='sprintType'][value='${type}']`);
  if (input) {
    input.checked = true;
  }
}

function getFirebaseErrorMessage(error) {
  const code = error?.code || error?.message || "";
  const contextMessages = {
    sprints: "Немає доступу до списку спринтів. Найчастіше це стається, якщо правила Firestore ще не задеплоєні або старі спринти не мають поля type.",
    tasks: "Немає доступу до задач спринту. Перевірте правила Firestore для tasks.",
    members: "Немає доступу до учасників групового спринту. Перевірте правила Firestore для sprintMembers."
  };

  if ((code === "permission-denied" || code.includes("permission")) && contextMessages[error?.context]) {
    return contextMessages[error.context];
  }

  const messages = {
    "auth/email-already-in-use": "Користувач із таким email вже існує.",
    "auth/invalid-email": "Вкажіть коректний email.",
    "auth/missing-password": "Вкажіть пароль.",
    "auth/weak-password": "Пароль занадто слабкий. Використайте щонайменше 8 символів.",
    "auth/wrong-password": "Невірний email або пароль.",
    "auth/invalid-credential": "Невірний email або пароль.",
    "auth/user-not-found": "Користувача з таким email не знайдено.",
    "auth/network-request-failed": "Немає з'єднання з Firebase. Перевірте інтернет.",
    "permission-denied": "У вас немає прав для цієї дії.",
    "permission-denied-task": "Ви можете змінювати лише свої задачі.",
    "failed-precondition": "Firestore потребує індекс або додаткове налаштування для цього запиту.",
    "unavailable": "Сервіс тимчасово недоступний. Спробуйте пізніше.",
    "invite-code-failed": "Не вдалося створити унікальний код. Спробуйте ще раз.",
    "join-not-found": "Спринт із таким кодом не знайдено.",
    "join-archived": "Цей спринт уже в архіві. Приєднатися неможливо.",
    "join-duplicate": "Ви вже є учасником цього спринту.",
    "remove-owner": "Власника спринту не можна видалити."
  };

  if (messages[code]) {
    return messages[code];
  }
  if (code.startsWith("auth/")) {
    return "Помилка Firebase Authentication. Перевірте Email/Password та налаштування Firebase.";
  }
  return "Сталася помилка. Спробуйте ще раз.";
}

function closeModal(modalId) {
  document.getElementById(modalId)?.close();
}

function showLogin() {
  elements.loginForm.classList.remove("hidden");
  elements.registerForm.classList.add("hidden");
  elements.loginError.textContent = "";
}

function showRegister() {
  elements.registerForm.classList.remove("hidden");
  elements.loginForm.classList.add("hidden");
  elements.registerError.textContent = "";
}

function bindEvents() {
  on(elements.showRegisterButton, "click", showRegister);
  on(elements.showLoginButton, "click", showLogin);
  on(elements.remindersButton, "click", openRemindersModal);
  on(elements.markAllRemindersSeenButton, "click", markAllRemindersViewed);
  on(elements.remindersList, "click", handleReminderAction);
  on(elements.loginForm, "submit", handleLoginSubmit);
  on(elements.registerForm, "submit", handleRegisterSubmit);
  on(elements.logoutButton, "click", handleLogout);
  on(elements.profileForm, "submit", handleProfileSubmit);
  on(elements.openSprintFormButton, "click", () => openSprintModal(null));
  on(elements.createSprintButton, "click", () => openSprintModal(null));
  on(elements.editSprintButton, "click", () => openSprintModal(state.selectedSprintId));
  on(elements.openTaskFormButton, "click", () => openTaskModal());
  on(elements.completeSprintButton, "click", () => updateSelectedSprintStatus(SPRINT_STATUS_COMPLETED));
  on(elements.archiveSprintButton, "click", () => updateSelectedSprintStatus(SPRINT_STATUS_ARCHIVED));
  on(elements.restoreSprintButton, "click", () => updateSelectedSprintStatus(SPRINT_STATUS_ACTIVE));
  on(elements.deleteSprintButton, "click", deleteSelectedSprint);
  on(elements.loadDemoButton, "click", loadDemoData);
  on(elements.migrateDataButton, "click", migrateLegacyData);
  on(elements.skipMigrationButton, "click", skipMigration);
  on(elements.joinSprintForm, "submit", handleJoinSprint);
  on(elements.copyInviteCodeButton, "click", copyInviteCode);
  on(elements.leaveSprintButton, "click", leaveSelectedSprint);
  on(elements.sprintForm, "submit", handleSprintSubmit);
  on(elements.taskForm, "submit", handleTaskSubmit);
  on(elements.tasksList, "change", handleTaskAction);
  on(elements.tasksList, "click", handleTaskAction);
  on(elements.membersList, "click", handleMemberAction);
  on(elements.sprintsList, "click", (event) => {
    const sprintItem = event.target.closest("[data-id]");
    if (sprintItem) {
      selectSprint(sprintItem.dataset.id);
    }
  });
  on(elements.activeTabButton, "click", () => {
    state.activeTab = "active";
    renderApp();
  });
  on(elements.archiveTabButton, "click", () => {
    state.activeTab = "archive";
    renderApp();
  });

  document.querySelectorAll("[data-close-modal]").forEach((button) => {
    button.addEventListener("click", () => closeModal(button.dataset.closeModal));
  });
}

function on(element, eventName, handler) {
  if (!element) {
    console.warn(`StudySprint: не знайдено елемент для події ${eventName}. Перевірте, що index.html і script.js оновлені разом.`);
    return;
  }
  element.addEventListener(eventName, handler);
}

bindEvents();
renderAuthState();

onAuthStateChanged(auth, async (user) => {
  state.currentUser = user;
  state.userProfile = null;
  elements.profileMessage.textContent = "";
  setAppError("");

  if (!user) {
    state.loading = false;
    renderAuthState();
    return;
  }

  loadViewedReminders();
  state.loading = true;
  renderAuthState();

  try {
    state.userProfile = await loadUserProfile(user);
    await loadSprints().catch((error) => {
      error.context = "sprints";
      throw error;
    });
    await loadAllTasksForAccessibleSprints().catch((error) => {
      error.context = "tasks";
      throw error;
    });
    await loadMembersForSelectedSprint().catch((error) => {
      error.context = "members";
      throw error;
    });
    state.migrationAvailable = hasLegacyData();
  } catch (error) {
    console.error("Firebase initialization error:", error);
    state.userProfile = {
      id: user.uid,
      name: user.email,
      email: user.email,
      createdAt: null
    };
    setAppError(getFirebaseErrorMessage(error));
  } finally {
    setLoading(false);
    renderAuthState();
  }
});
