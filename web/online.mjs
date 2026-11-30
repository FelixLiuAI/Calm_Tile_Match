const AUTH_KEY = "calm-tile-match.account.v1";
let identity;
async function request(path, options = {}) {
  const controller = new AbortController(),
    timer = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(path, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(identity ? { Authorization: `Bearer ${identity.token}` } : {}),
        ...options.headers,
      },
    });
    if (!response.ok)
      throw Object.assign(Error("Online service unavailable"), {
        status: response.status,
      });
    return response.json();
  } finally {
    clearTimeout(timer);
  }
}
export async function connect() {
  if (identity) return identity;
  try {
    identity = JSON.parse(localStorage.getItem(AUTH_KEY));
  } catch {}
  if (!identity?.token) {
    identity = await request("/api/players", { method: "POST" });
    localStorage.setItem(AUTH_KEY, JSON.stringify(identity));
  }
  return identity;
}
let connection;
async function ready() {
  connection ||= connect().catch((error) => {
    connection = null;
    throw error;
  });
  return connection;
}
export async function leaderboard() {
  await ready();
  return request("/api/leaderboard");
}
export async function rename(name) {
  await ready();
  const result = await request("/api/profile", {
    method: "PATCH",
    body: JSON.stringify({ name }),
  });
  Object.assign(identity, result);
  localStorage.setItem(AUTH_KEY, JSON.stringify(identity));
  return result;
}
// 不把访客令牌放进可分享的游戏存档；离线成绩保留在游戏 outbox，网络恢复后幂等提交。
export async function submit(run) {
  await ready();
  return request("/api/runs", { method: "POST", body: JSON.stringify(run) });
}

export async function getProfile() {
  await ready();
  return request("/api/profile");
}
export async function updateProfile(values) {
  await ready();
  const result = await request("/api/profile", {
    method: "PATCH",
    body: JSON.stringify(values),
  });
  Object.assign(identity, result);
  localStorage.setItem(AUTH_KEY, JSON.stringify(identity));
  return result;
}

export async function getCloudSave() {
  await ready();
  return request("/api/save");
}
export async function backupCloud(save, revision) {
  await ready();
  return request("/api/save", {
    method: "PUT",
    body: JSON.stringify({ save, revision }),
  });
}
export async function createRecoveryCode() {
  await ready();
  return request("/api/recovery-code", { method: "POST" });
}
export async function recoverIdentity(code) {
  const recovered = await request("/api/recover", {
    method: "POST",
    body: JSON.stringify({ code }),
  });
  identity = recovered;
  connection = Promise.resolve(identity);
  localStorage.setItem(AUTH_KEY, JSON.stringify(identity));
  return { name: identity.name };
}
