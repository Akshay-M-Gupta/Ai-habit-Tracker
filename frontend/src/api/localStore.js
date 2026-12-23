import { subDays, eachDayOfInterval } from "date-fns";
import { toKey, todayKey, last90Days, streakFromKeys } from "../utils/dateHelpers.js";

const KEYS = {
  USERS: "ai_habit_users_v1",
  HABITS: "ai_habit_habits_v1",
  LOGS: "ai_habit_logs_v1",
};

const readJson = (key, fallback) => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

const writeJson = (key, value) => {
  localStorage.setItem(key, JSON.stringify(value));
};

const uid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;

const hashPassword = async (password) => {
  const input = String(password || "");
  if (typeof crypto !== "undefined" && crypto.subtle && typeof TextEncoder !== "undefined") {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return Array.from(new Uint8Array(buf))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}`;
};

const httpError = (status, message) => {
  const err = new Error(message);
  err.response = { status, data: { message } };
  return err;
};

const publicUser = (u) => {
  const { passwordHash, ...safe } = u;
  return safe;
};

const requireUser = () => {
  const token = localStorage.getItem("token");
  if (!token) throw httpError(401, "Not authorized");
  const users = readJson(KEYS.USERS, []);
  const user = users.find((u) => u.token === token || `local-${u._id}` === token);
  if (!user) throw httpError(401, "Not authorized");
  return user;
};

const lastNDaysKeys = (n) => {
  const end = new Date();
  const start = subDays(end, n - 1);
  return eachDayOfInterval({ start, end }).map((d) => toKey(d));
};

const matchRoute = (path, pattern) => {
  const clean = path.split("?")[0].replace(/\/+$/, "") || "/";
  const pParts = clean.split("/").filter(Boolean);
  const tParts = pattern.split("/").filter(Boolean);
  if (pParts.length !== tParts.length) return null;
  const params = {};
  for (let i = 0; i < tParts.length; i += 1) {
    if (tParts[i].startsWith(":")) {
      params[tParts[i].slice(1)] = decodeURIComponent(pParts[i]);
    } else if (tParts[i] !== pParts[i]) {
      return null;
    }
  }
  return params;
};

async function dispatch(method, url, body = {}, config = {}) {
  const cleanPath = (url || "").startsWith("/api/") ? url.slice(4) : url;
  const m = method.toUpperCase();
  const params = config.params || {};

  // Auth routes
  if (m === "POST" && matchRoute(cleanPath, "/auth/register")) {
    const { name, email, password } = body || {};
    if (!name || !email || !password) {
      throw httpError(400, "Name, email and password are required");
    }
    const normEmail = email.toLowerCase().trim();
    const users = readJson(KEYS.USERS, []);
    if (users.some((u) => u.email === normEmail)) {
      throw httpError(400, "Email already registered");
    }
    const _id = uid();
    const token = `local-${_id}-${uid()}`;
    const user = {
      _id,
      name: name.trim(),
      email: normEmail,
      avatar: name.trim().charAt(0).toUpperCase(),
      morningMotivation: true,
      passwordHash: await hashPassword(password),
      token,
      createdAt: new Date().toISOString(),
    };
    users.push(user);
    writeJson(KEYS.USERS, users);
    return { status: 201, data: { user: publicUser(user), token } };
  }

  if (m === "POST" && matchRoute(cleanPath, "/auth/login")) {
    const { email, password } = body || {};
    if (!email || !password) {
      throw httpError(400, "Email and password are required");
    }
    const normEmail = email.toLowerCase().trim();
    const users = readJson(KEYS.USERS, []);
    const user = users.find((u) => u.email === normEmail);
    const pwHash = await hashPassword(password);
    if (!user || user.passwordHash !== pwHash) {
      throw httpError(401, "Invalid email or password");
    }
    const token = user.token || `local-${user._id}`;
    return { status: 200, data: { user: publicUser(user), token } };
  }

  if (m === "GET" && matchRoute(cleanPath, "/auth/me")) {
    const user = requireUser();
    return { status: 200, data: { user: publicUser(user) } };
  }

  if (m === "PUT" && matchRoute(cleanPath, "/auth/profile")) {
    const current = requireUser();
    const users = readJson(KEYS.USERS, []);
    const idx = users.findIndex((u) => u._id === current._id);
    if (idx === -1) throw httpError(404, "User not found");
    const { name, morningMotivation } = body || {};
    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        throw httpError(400, "Name must be at least 2 characters");
      }
      users[idx].name = name.trim().slice(0, 50);
      users[idx].avatar = users[idx].name.charAt(0).toUpperCase();
    }
    if (morningMotivation !== undefined) {
      users[idx].morningMotivation = Boolean(morningMotivation);
    }
    writeJson(KEYS.USERS, users);
    return { status: 200, data: { user: publicUser(users[idx]) } };
  }

  // Authenticated routes below
  const user = requireUser();

  // Habits routes
  if (m === "GET" && matchRoute(cleanPath, "/habits")) {
    const includeArchived = params.includeArchived === "true";
    const habits = readJson(KEYS.HABITS, [])
      .filter((h) => h.userId === user._id && (includeArchived || !h.isArchived))
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.createdAt.localeCompare(b.createdAt));
    return { status: 200, data: habits };
  }

  if (m === "POST" && matchRoute(cleanPath, "/habits")) {
    const { name, description = "", category = "Other", frequency = "daily", targetDays = 7, color = "#6366f1", icon = "🎯" } = body || {};
    if (!name || !String(name).trim()) {
      throw httpError(400, "Habit Name is required");
    }
    const habits = readJson(KEYS.HABITS, []);
    const count = habits.filter((h) => h.userId === user._id).length;
    const habit = {
      _id: uid(),
      userId: user._id,
      name: String(name).trim(),
      description: String(description || "").trim(),
      category,
      frequency,
      targetDays: Number(targetDays) || 7,
      color,
      icon,
      isArchived: false,
      order: count,
      createdAt: new Date().toISOString(),
    };
    habits.push(habit);
    writeJson(KEYS.HABITS, habits);
    return { status: 201, data: habit };
  }

  if (m === "PUT" && matchRoute(cleanPath, "/habits/reorder")) {
    const { order } = body || {};
    if (!Array.isArray(order)) throw httpError(400, "Order must be an array");
    const habits = readJson(KEYS.HABITS, []);
    const orderMap = new Map(order.map((id, idx) => [String(id), idx]));
    for (const h of habits) {
      if (h.userId === user._id && orderMap.has(String(h._id))) {
        h.order = orderMap.get(String(h._id));
      }
    }
    writeJson(KEYS.HABITS, habits);
    return { status: 200, data: { message: "Reordered" } };
  }

  let routeParams = matchRoute(cleanPath, "/habits/:id/archive");
  if (m === "PUT" && routeParams) {
    const habits = readJson(KEYS.HABITS, []);
    const habit = habits.find((h) => h._id === routeParams.id && h.userId === user._id);
    if (!habit) throw httpError(404, "Habit not found");
    habit.isArchived = !habit.isArchived;
    writeJson(KEYS.HABITS, habits);
    return { status: 200, data: habit };
  }

  routeParams = matchRoute(cleanPath, "/habits/:id");
  if (m === "PUT" && routeParams) {
    const habits = readJson(KEYS.HABITS, []);
    const habit = habits.find((h) => h._id === routeParams.id && h.userId === user._id);
    if (!habit) throw httpError(404, "Habit not found");
    const fields = ["name", "description", "category", "frequency", "targetDays", "color", "icon", "order"];
    for (const f of fields) {
      if (body?.[f] !== undefined) habit[f] = body[f];
    }
    writeJson(KEYS.HABITS, habits);
    return { status: 200, data: habit };
  }

  if (m === "DELETE" && routeParams) {
    const habits = readJson(KEYS.HABITS, []);
    const exists = habits.some((h) => h._id === routeParams.id && h.userId === user._id);
    if (!exists) throw httpError(404, "Habit not found");
    writeJson(
      KEYS.HABITS,
      habits.filter((h) => !(h._id === routeParams.id && h.userId === user._id))
    );
    const logs = readJson(KEYS.LOGS, []);
    writeJson(
      KEYS.LOGS,
      logs.filter((l) => !(l.habitId === routeParams.id && l.userId === user._id))
    );
    return { status: 200, data: { message: "Habit deleted" } };
  }

  // Logs routes
  if (m === "GET" && matchRoute(cleanPath, "/logs/history")) {
    const activeIds = new Set(
      readJson(KEYS.HABITS, [])
        .filter((h) => h.userId === user._id && !h.isArchived)
        .map((h) => h._id)
    );
    const rows = readJson(KEYS.LOGS, [])
      .filter((l) => l.userId === user._id && activeIds.has(l.habitId))
      .map((l) => ({ habitId: l.habitId, completedDate: l.completedDate }));
    return { status: 200, data: rows };
  }

  if (m === "GET" && matchRoute(cleanPath, "/logs/today")) {
    const today = todayKey();
    const rows = readJson(KEYS.LOGS, []).filter(
      (l) => l.userId === user._id && l.completedDate === today
    );
    return { status: 200, data: rows };
  }

  if (m === "GET" && matchRoute(cleanPath, "/logs/range")) {
    const { start, end } = params;
    const rows = readJson(KEYS.LOGS, []).filter(
      (l) =>
        l.userId === user._id &&
        (!start || l.completedDate >= start) &&
        (!end || l.completedDate <= end)
    );
    return { status: 200, data: rows };
  }

  if (m === "GET" && matchRoute(cleanPath, "/logs/heatmap")) {
    const days = last90Days();
    const count = Object.fromEntries(days.map((d) => [d, 0]));
    for (const l of readJson(KEYS.LOGS, [])) {
      if (l.userId === user._id && count[l.completedDate] !== undefined) {
        count[l.completedDate] += 1;
      }
    }
    return { status: 200, data: days.map((d) => ({ date: d, count: count[d] || 0 })) };
  }

  if (m === "GET" && matchRoute(cleanPath, "/logs/stats")) {
    const habits = readJson(KEYS.HABITS, []).filter((h) => h.userId === user._id && !h.isArchived);
    const days = lastNDaysKeys(30);
    const today = todayKey();
    const logs = readJson(KEYS.LOGS, []).filter(
      (l) => l.userId === user._id && l.completedDate <= today
    );
    const perHabit = habits.map((h) => {
      const keys = logs
        .filter((l) => l.habitId === h._id)
        .map((l) => l.completedDate)
        .sort()
        .reverse();
      const { current, longest } = streakFromKeys(keys);
      return {
        habitId: h._id,
        name: h.name,
        icon: h.icon,
        color: h.color,
        category: h.category,
        completions30d: keys.filter((k) => k >= days[0]).length,
        currentStreak: current,
        longestStreak: longest,
      };
    });
    return { status: 200, data: { perHabit, days } };
  }

  routeParams = matchRoute(cleanPath, "/logs/stats/:habitId");
  if (m === "GET" && routeParams) {
    const habit = readJson(KEYS.HABITS, []).find(
      (h) => h._id === routeParams.habitId && h.userId === user._id
    );
    if (!habit) throw httpError(404, "Habit not found");
    const hLogs = readJson(KEYS.LOGS, [])
      .filter((l) => l.userId === user._id && l.habitId === habit._id)
      .sort((a, b) => b.completedDate.localeCompare(a.completedDate));
    const dateKeys = hLogs.map((l) => l.completedDate);
    const { current, longest } = streakFromKeys(dateKeys);
    const createdKey = (habit.createdAt || new Date().toISOString()).slice(0, 10);
    const totalDays = Math.max(
      1,
      Math.round((new Date(todayKey()) - new Date(createdKey)) / (1000 * 60 * 60 * 24)) + 1
    );
    const monthly = {};
    for (const l of hLogs) {
      const month = l.completedDate.slice(0, 7);
      monthly[month] = (monthly[month] || 0) + 1;
    }
    return {
      status: 200,
      data: {
        habit,
        totalCompletions: hLogs.length,
        currentStreak: current,
        longestStreak: longest,
        completionRate: Math.round((hLogs.length / totalDays) * 100),
        monthly,
      },
    };
  }

  if (m === "POST" && matchRoute(cleanPath, "/logs")) {
    const { habitId, date } = body || {};
    const completedDate = date || todayKey();
    const habit = readJson(KEYS.HABITS, []).find(
      (h) => h._id === habitId && h.userId === user._id
    );
    if (!habit) throw httpError(404, "Habit not found");
    const logs = readJson(KEYS.LOGS, []);
    let log = logs.find(
      (l) => l.userId === user._id && l.habitId === habitId && l.completedDate === completedDate
    );
    if (!log) {
      log = { _id: uid(), userId: user._id, habitId, completedDate };
      logs.push(log);
      writeJson(KEYS.LOGS, logs);
    }
    return { status: 200, data: log };
  }

  if (m === "DELETE" && matchRoute(cleanPath, "/logs")) {
    const { habitId, date } = body || config.data || {};
    const completedDate = date || todayKey();
    const logs = readJson(KEYS.LOGS, []);
    writeJson(
      KEYS.LOGS,
      logs.filter(
        (l) => !(l.userId === user._id && l.habitId === habitId && l.completedDate === completedDate)
      )
    );
    return { status: 200, data: { message: "Unmarked" } };
  }

  // Local data-driven AI coaching helpers (zero external API keys required)
  if (m === "POST" && matchRoute(cleanPath, "/ai/weekly-report")) {
    const habits = readJson(KEYS.HABITS, []).filter((h) => h.userId === user._id && !h.isArchived);
    if (!habits.length) {
      throw httpError(
        400,
        "You don't have any active habits yet. Create your first habit to start tracking - I'll generate a weekly report once you have some data."
      );
    }
    const days = lastNDaysKeys(7);
    const logs = readJson(KEYS.LOGS, []).filter(
      (l) => l.userId === user._id && l.completedDate >= days[0] && l.completedDate <= days[days.length - 1]
    );
    const perHabit = habits.map((h) => ({
      name: h.name,
      completedDays: logs.filter((l) => l.habitId === h._id).length,
      targetDays: h.targetDays || 7,
    }));
    const summary = perHabit.map((h) => `${h.name}: ${h.completedDays}/${h.targetDays} check-ins`).join(" · ");
    const next = perHabit.find((h) => h.completedDays < h.targetDays);
    return {
      status: 200,
      data: {
        source: "local",
        content:
          `Last 7 days — ${summary}` +
          (next
            ? `. Next step: set aside a few minutes for ${next.name} today.`
            : ". All weekly targets reached! Keep the momentum going."),
      },
    };
  }

  if (m === "POST" && matchRoute(cleanPath, "/ai/suggest-habits")) {
    const suggestions = [
      {
        name: "10-minute morning walk",
        description: "Start the day with light movement and fresh air.",
        frequency: "daily",
        category: "Fitness",
        icon: "🚶‍♂️",
        reason: "Low-friction way to build consistency early in the day.",
      },
      {
        name: "Read 5 pages",
        description: "Short daily reading to build a learning routine.",
        frequency: "daily",
        category: "Learning",
        icon: "📚",
        reason: "Compounds into significant knowledge over weeks.",
      },
      {
        name: "2 minutes of mindful breathing",
        description: "Pause and breathe to reset focus and reduce stress.",
        frequency: "daily",
        category: "Mindfulness",
        icon: "🧘‍♂️",
        reason: "Tiny anchor habit that fits any schedule.",
      },
    ];
    return { status: 200, data: { suggestions, source: "local" } };
  }

  if (m === "POST" && matchRoute(cleanPath, "/ai/recovery-plan")) {
    const { habitId } = body || {};
    const habit = readJson(KEYS.HABITS, []).find(
      (h) => h._id === habitId && h.userId === user._id
    );
    if (!habit) throw httpError(404, "Habit not found");
    return {
      status: 200,
      data: {
        source: "local",
        content: `Starter recovery plan for **${habit.name}**\n\n- **Day 1:** Try the smallest version for two minutes.\n- **Day 2:** Repeat right after a familiar daily routine.\n- **Day 3:** Return to your usual goal when ready.`,
      },
    };
  }

  if (m === "POST" && matchRoute(cleanPath, "/ai/chat")) {
    const { question } = body || {};
    if (!question) throw httpError(400, "Question is required");
    const habits = readJson(KEYS.HABITS, []).filter((h) => h.userId === user._id && !h.isArchived);
    const days = lastNDaysKeys(30);
    const logs = readJson(KEYS.LOGS, []).filter(
      (l) => l.userId === user._id && l.completedDate >= days[0] && l.completedDate <= days[days.length - 1]
    );
    const summary =
      habits
        .map((h) => `${h.name} — ${logs.filter((l) => l.habitId === h._id).length} check-ins`)
        .join(" · ") || "No active habits yet.";
    return {
      status: 200,
      data: {
        source: "local",
        content: `Based on your browser storage (last 30 days): ${summary}`,
      },
    };
  }

  throw httpError(404, `Route not found: ${m} ${cleanPath}`);
}

export const localApi = {
  get: (url, config = {}) => dispatch("GET", url, undefined, config),
  post: (url, data = {}, config = {}) => dispatch("POST", url, data, config),
  put: (url, data = {}, config = {}) => dispatch("PUT", url, data, config),
  patch: (url, data = {}, config = {}) => dispatch("PATCH", url, data, config),
  delete: (url, config = {}) => dispatch("DELETE", url, config?.data, config),
};
