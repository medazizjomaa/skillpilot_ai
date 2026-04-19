// ─── SkillPilot API Service ─────────────────────
// Central module for all backend communication.
// Vite proxy routes:
//   /api/ask, /api/rate, /api/linkedin → Flask port 5000
//   /api/*                             → Node.js port 3000
//
// During development, all calls go to localhost:5173 (Vite)
// which proxies to the correct backend automatically.
// For production builds, set VITE_API_URL and VITE_AI_URL env vars.

const API_BASE = import.meta.env.VITE_API_URL ?? ''
const AI_BASE  = import.meta.env.VITE_AI_URL  ?? ''

// Direct Node.js URL for OAuth redirect (must be backend URL, not proxied)
const NODE_URL = 'http://localhost:3000'


// ─── Token helpers ──────────────────────────────

export function getToken(): string | null {
  return localStorage.getItem('authToken');
}

export function setToken(token: string) {
  localStorage.setItem('authToken', token);
}

export function removeToken() {
  localStorage.removeItem('authToken');
  localStorage.removeItem('userId');
  localStorage.removeItem('userName');
  localStorage.removeItem('userEmail');
}

export function isLoggedIn(): boolean {
  return !!getToken();
}

// ─── Generic fetch wrappers ─────────────────────

async function apiRequest(method: string, path: string, body?: unknown) {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  const token = getToken();
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || data.errors?.[0]?.msg || 'Request failed');
  }
  return data;
}

async function aiRequest(path: string, body: unknown) {
  const res = await fetch(`${AI_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.message || 'AI request failed');
  }
  return data;
}

// ─── Auth ───────────────────────────────────────

export async function login(email: string, password: string) {
  const data = await apiRequest('POST', '/api/auth/login', { email, password });
  // data = { user: { id, full_name, email, created_at }, token }
  setToken(data.token);
  localStorage.setItem('userId', String(data.user.id));
  localStorage.setItem('userName', data.user.full_name);
  localStorage.setItem('userEmail', data.user.email);
  return data;
}

export async function register(full_name: string, email: string, password: string) {
  const data = await apiRequest('POST', '/api/auth/register', { full_name, email, password });
  // data = { user, token }
  setToken(data.token);
  localStorage.setItem('userId', String(data.user.id));
  localStorage.setItem('userName', data.user.full_name);
  localStorage.setItem('userEmail', data.user.email);
  return data;
}

export async function getMe() {
  return apiRequest('GET', '/api/auth/me');
}

export async function logout() {
  try {
    await apiRequest('POST', '/api/auth/logout');
  } catch {
    // ignore errors — we clear locally anyway
  }
  removeToken();
}

export async function forgotPassword(email: string) {
  return apiRequest('POST', '/api/auth/forgot-password', { email });
}

export async function resetPassword(token: string, password: string) {
  return apiRequest('POST', '/api/auth/reset-password', { token, password });
}

export function getGoogleAuthUrl() {
  // Must be the actual Node.js URL since this is a browser redirect, not a fetch
  return `${NODE_URL}/api/auth/google`;
}

// ─── Projects ───────────────────────────────────

export async function getProjects(page = 1, limit = 10) {
  return apiRequest('GET', `/api/projects?page=${page}&limit=${limit}`);
}

export async function getProject(id: number) {
  return apiRequest('GET', `/api/projects/${id}`);
}

export async function createProject(data: {
  career_goal: string;
  project_title: string;
  project_description?: string;
  steps: { step_title: string; step_description?: string }[];
}) {
  return apiRequest('POST', '/api/projects', data);
}

// ─── Steps ──────────────────────────────────────

export async function toggleStep(stepId: number) {
  return apiRequest('PATCH', `/api/steps/${stepId}/toggle`);
}

// ─── Evaluate ───────────────────────────────────

export async function evaluateProject(projectId: number, data: {
  score: number;
  feedback: string;
  linkedin_post?: string;
}) {
  return apiRequest('POST', `/api/projects/${projectId}/evaluate`, data);
}

export async function getEvaluation(projectId: number) {
  return apiRequest('GET', `/api/projects/${projectId}/evaluation`);
}

// ─── AI (Flask) ─────────────────────────────────

export async function askAI(project_title: string, step_title: string, message: string) {
  return aiRequest('/api/ask', { project_title, step_title, message });
}

export async function rateProjectAI(project_title: string, github_url: string) {
  return aiRequest('/api/rate', { project_title, github_url });
}

export async function generateLinkedIn(
  project_title: string,
  github_url: string,
  score: number,
  skills: string
) {
  return aiRequest('/api/linkedin', { project_title, github_url, score, skills });
}

export async function generateQuiz(project_title: string, tasks_completed: string[]) {
  return aiRequest('/api/quiz', { project_title, tasks_completed });
}

// ─── Chats ──────────────────────────────────────

export async function getChats() {
  return apiRequest('GET', '/api/chats');
}

export async function saveChat(chatData: any) {
  return apiRequest('POST', '/api/chats', chatData);
}

export async function deleteChat(chatId: string) {
  return apiRequest('DELETE', `/api/chats/${chatId}`);
}
