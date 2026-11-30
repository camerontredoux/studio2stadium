const HAD_SESSION_KEY = "s2s:had-session";

export function rememberSession() {
  localStorage.setItem(HAD_SESSION_KEY, "1");
}

export function forgetSession() {
  localStorage.removeItem(HAD_SESSION_KEY);
}

export function consumeLostSessionReason(): "access_denied" | undefined {
  const hadSession = localStorage.getItem(HAD_SESSION_KEY) !== null;
  forgetSession();
  return hadSession ? "access_denied" : undefined;
}
