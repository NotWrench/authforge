const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:5000";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    ...init,
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const message =
      data?.error || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return data as T;
}

export interface User {
  created_at: string;
  email: string;
  id: number;
  username: string;
}

export function register(payload: {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
}) {
  return request<{ message: string }>("/api/v1/auth/register", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function login(payload: {
  email: string;
  password: string;
  remember: boolean;
}) {
  return request<{ message: string; user: User }>("/api/v1/auth/login", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function logout() {
  return request<{ message: string }>("/api/v1/auth/logout", {
    method: "POST",
  });
}

export function me() {
  return request<{ user: User }>("/api/v1/auth/me");
}

export function dashboard() {
  return request<{ message: string; user: User }>("/api/v1/dashboard");
}

export function changePassword(payload: {
  currentPassword: string;
  newPassword: string;
  confirmNewPassword: string;
}) {
  return request<{ message: string }>("/api/v1/auth/change-password", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
