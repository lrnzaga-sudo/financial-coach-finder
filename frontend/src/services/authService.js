/* MOCK authentication, for development only.
   Accounts live in this browser's localStorage and the password hash is not
   a security measure. Replace signUp / logIn / logOut / updateProfile /
   deleteAccount with real API calls (and httpOnly session cookies) when the
   backend exists. Components only depend on the hook in hooks/useAuth.js. */

import { read, write, onExternalChange } from "../lib/storage.js";
import { validateName, validateEmail, validatePassword } from "../lib/validation.js";
import { getSessionUserId, setSessionUserId, subscribe as subscribeSession } from "./session.js";
import { mergeGuestFavoritesInto, deleteUserFavorites, syncFavorites } from "./favoritesService.js";
import { claimGuestInquiries, deleteUserInquiries, syncInquiries } from "./inquiriesService.js";
import { api, apiEnabled, getToken, setToken } from "./apiClient.js";
import { syncBookings, clearServerBookings } from "./bookingsService.js";

let users = read("users", []);
// With an API, the signed-in user comes from the server and a token is required.
let apiUser = apiEnabled && getToken() ? read("authUser", null) : null;

// A session that points at a missing user (e.g. cleared storage) is dropped.
const sessionIsValid = apiEnabled ? Boolean(apiUser) : users.some((u) => u.id === getSessionUserId());
if (getSessionUserId() && !sessionIsValid) {
  setSessionUserId(null);
}

const listeners = new Set();
const publicUser = ({ id, name, email, role = "user", createdAt, coachId = null, hasPassword = true, avatarUrl = null }) => ({ id, name, email, role: role === "admin" ? "admin" : "user", createdAt, coachId, hasPassword, avatarUrl });

function build() {
  const user = apiEnabled ? apiUser : users.find((u) => u.id === getSessionUserId());
  return { user: user ? publicUser(user) : null };
}

let snapshot = build();

function refresh() {
  snapshot = build();
  listeners.forEach((fn) => fn());
}

function saveUsers(next) {
  users = next;
  write("users", users);
  refresh();
}

subscribeSession(refresh);
onExternalChange((key) => {
  if (key === "users") {
    users = read("users", []);
    refresh();
  }
});

export const getSnapshot = () => snapshot;

export const subscribe = (listener) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const randomId = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
const fail = (message, field) => Object.assign(new Error(message), { field });

async function hashPassword(password, salt) {
  const input = `${salt}:${password}`;
  if (globalThis.crypto?.subtle) {
    const buf = await globalThis.crypto.subtle.digest("SHA-256", new TextEncoder().encode(input));
    return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  // Insecure contexts (plain http on a phone) have no SubtleCrypto.
  let h = 5381;
  for (const ch of input) h = ((h << 5) + h + ch.charCodeAt(0)) | 0;
  return `weak-${h}`;
}

/** Merge what the visitor did as a guest, then switch the session over. */
function startSession(user) {
  mergeGuestFavoritesInto(user.id);
  claimGuestInquiries(user.id, user.email);
  setSessionUserId(user.id);
}

/** Saved coaches, inquiries and bookings belong to the user side, so admins skip them. */
function syncUserData(user) {
  if (user.role === "admin") return Promise.resolve();
  return Promise.allSettled([syncFavorites(user.id), syncInquiries(user.id), syncBookings()]);
}

/* ---- API mode ---- */

async function startApiSession({ token, user }) {
  setToken(token);
  apiUser = publicUser(user);
  write("authUser", apiUser);
  setSessionUserId(apiUser.id);
  await syncUserData(apiUser);
  refresh();
  return apiUser;
}

function clearApiSession() {
  const id = apiUser?.id;
  setToken(null);
  write("authUser", null);
  apiUser = null;
  if (id) {
    // The server is the source of truth, so don't leave this account's data on a shared device.
    deleteUserFavorites(id);
    deleteUserInquiries(id);
  }
  clearServerBookings();
  setSessionUserId(null);
  refresh();
}

/** Turns a server validation error into the { field } error the forms already understand. */
function apiFail(err) {
  const [field, message] = Object.entries(err.fields ?? {})[0] ?? [];
  return field ? fail(message, field) : err;
}

async function bootstrapApiSession() {
  if (!apiEnabled || !getToken()) return;
  try {
    const { data } = await api("/me");
    apiUser = publicUser(data);
    write("authUser", apiUser);
    refresh();
    await syncUserData(apiUser);
  } catch (err) {
    if (err.status === 401) clearApiSession();
  }
}

export async function signUp({ name, email, password, confirm }) {
  const nameError = validateName(name);
  if (nameError) throw fail(nameError, "name");
  const emailError = validateEmail(email);
  if (emailError) throw fail(emailError, "email");
  const passwordError = validatePassword(password);
  if (passwordError) throw fail(passwordError, "password");

  if (!/(?=.*[A-Za-z])(?=.*\d)/.test(password)) throw fail("Use at least one letter and one number.", "password");
  if (password !== confirm) throw fail("Passwords don't match.", "confirm");
  if (apiEnabled) {
    try {
      const res = await api("/auth/register", { method: "POST", auth: false, body: { name, email: email.trim(), password, password_confirmation: confirm } });
      return { verify: true, token: res.token };
    } catch (err) {
      throw apiFail(err);
    }
  }

  await delay(400);
  const normalized = email.trim().toLowerCase();
  if (users.some((u) => u.email === normalized)) {
    throw fail("An account with this email already exists. Try logging in.", "email");
  }

  const salt = randomId();
  const user = {
    id: `user-${randomId()}`,
    name: name.trim(),
    email: normalized,
    role: "user",
    salt,
    passwordHash: await hashPassword(password, salt),
    createdAt: new Date().toISOString(),
  };
  saveUsers([...users, user]);
  startSession(user);
  return publicUser(user);
}

export async function logIn({ email, password }) {
  if (!email.trim() || !password) throw new Error("Enter your email and password.");

  if (apiEnabled) {
    try {
      const { data } = await api("/auth/login", { method: "POST", auth: false, body: { email: email.trim(), password } });
      return await startApiSession(data);
    } catch (err) {
      // New line: the password is right, but the email isn't verified yet
      if (err.status === 403) throw Object.assign(new Error(err.message), { unverified: true });

      if (err.status === 422) throw new Error("Incorrect email or password.");
      if (err.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
      throw err;
    }
  }

  await delay(400);
  const normalized = email.trim().toLowerCase();
  const user = users.find((u) => u.email === normalized);
  const hash = user ? await hashPassword(password, user.salt) : null;
  // Same message for both failures, so the form never reveals which emails exist.
  if (!user || hash !== user.passwordHash) throw new Error("Incorrect email or password.");

  startSession(user);
  return publicUser(user);
}

/** Sign up or log in with a Google ID token. The password is only needed to link some existing accounts. */
export async function googleSignIn(credential, password) {
  try {
    const { data } = await api("/auth/google", { method: "POST", auth: false, body: { credential, ...(password ? { password } : {}) } });
    return await startApiSession(data);
  } catch (err) {
    if (err.status === 409) throw Object.assign(new Error(err.message), { linkRequired: true });
    if (err.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
    throw apiFail(err);
  }
}

/** Checks the code and signs the person in. Without a token it's an existing account. */
export async function verifyEmail({ token, email, code }) {
  const { data } = await api(token ? "/auth/register/verify" : "/auth/email/verify-code", {
    method: "POST",
    auth: false,
    body: token ? { token, code } : { email, code },
  });
  return startApiSession(data);
}

export function logOut() {
  if (apiEnabled) {
    api("/auth/logout", { method: "POST" }).catch(() => {});
    clearApiSession();
    return;
  }
  setSessionUserId(null);
}

export async function updateProfile({ name, email, currentPassword, googleCredential }) {
  const id = getSessionUserId();
  if (!id) throw new Error("You need to be signed in.");
  const nameError = validateName(name);
  if (nameError) throw fail(nameError, "name");
  const emailError = validateEmail(email);
  if (emailError) throw fail(emailError, "email");

  if (apiEnabled) {
    const emailChanged = email.trim().toLowerCase() !== apiUser.email.toLowerCase();
    if (emailChanged && apiUser.hasPassword && !currentPassword) throw fail("Enter your current password to change your email.", "currentPassword");
    try {
      const { data } = await api("/me", {
        method: "PATCH",
        body: { name: name.trim(), ...(emailChanged ? { email: email.trim(), currentPassword, googleCredential } : {}) },
      });
      apiUser = publicUser(data);
      write("authUser", apiUser);
      refresh();
      return apiUser;
    } catch (err) {
      throw apiFail(err);
    }
  }

  await delay(300);
  const normalized = email.trim().toLowerCase();
  if (users.some((u) => u.id !== id && u.email === normalized)) {
    throw fail("Another account already uses this email.", "email");
  }
  saveUsers(users.map((u) => (u.id === id ? { ...u, name: name.trim(), email: normalized } : u)));
  return publicUser(users.find((u) => u.id === id));
}

/** Removes the account together with its saved coaches and inquiry history. */
export async function deleteAccount(password, googleCredential) {
  const id = getSessionUserId();
  if (!id) return;
  if (apiEnabled) {
    try {
      await api("/me", { method: "DELETE", body: { password, googleCredential } });
    } catch (err) {
      throw apiFail(err);
    }
    clearApiSession();
    return;
  }
  await delay(300);
  deleteUserFavorites(id);
  deleteUserInquiries(id);
  saveUsers(users.filter((u) => u.id !== id));
  setSessionUserId(null);
}

/* DEV ONLY: a seeded admin so /admin can be opened without a backend.
   Email: admin@coachfinder.test   Password: admin12345
   Not created in production builds. Real admin roles must come from the server. */
const DEV_ADMIN = { email: "admin@coachfinder.test", password: "admin12345" };

async function seedDevAdmin() {
  if (apiEnabled || !import.meta.env.DEV || users.some((u) => u.email === DEV_ADMIN.email)) return;
  const salt = randomId();
  const passwordHash = await hashPassword(DEV_ADMIN.password, salt);
  if (users.some((u) => u.email === DEV_ADMIN.email)) return;
  saveUsers([
    ...users,
    {
      id: "user-dev-admin",
      name: "Dev Admin",
      email: DEV_ADMIN.email,
      role: "admin",
      salt,
      passwordHash,
      createdAt: new Date().toISOString(),
    },
  ]);
}

/** Uploads a new picture, or removes it when file is null. */
export async function updateAvatar(file) {
  let body;
  if (file) {
    body = new FormData();
    body.append("avatar", file);
  }
  try {
    const { data } = await api("/me/avatar", { method: file ? "POST" : "DELETE", body });
    apiUser = publicUser(data);
    write("authUser", apiUser);
    refresh();
  } catch (err) {
    throw apiFail(err);
  }
}

export async function adminLogIn({ email, password }) {
  if (!email.trim() || !password) throw new Error("Enter your email and password.");

  if (!apiEnabled) {
    const user = await logIn({ email, password });
    if (user.role !== "admin") {
      logOut();
      throw new Error("Incorrect admin email or password.");
    }
    return user;
  }

  try {
    const { data } = await api("/auth/admin/login", { method: "POST", auth: false, body: { email: email.trim(), password } });
    return await startApiSession(data);
  } catch (err) {
    if (err.status === 429) throw new Error("Too many attempts. Please wait a minute and try again.");
    throw apiFail(err);
  }
}

seedDevAdmin();
bootstrapApiSession();