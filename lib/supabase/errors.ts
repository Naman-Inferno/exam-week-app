/** Maps raw auth errors into calm, non-enumerating copy. */
export function friendlyAuthError(message: string | undefined): string {
  if (!message) return "Something went wrong. Please try again in a moment.";
  const m = message.toLowerCase();
  if (m.includes("invalid login credentials")) {
    return "That email or password doesn't match. Want to try again?";
  }
  if (m.includes("email not confirmed")) {
    return "Please check your inbox and confirm your email before signing in.";
  }
  if (m.includes("rate limit") || m.includes("too many requests")) {
    return "Too many attempts right now. Take a breath and try again in a minute.";
  }
  if (m.includes("password") && (m.includes("short") || m.includes("least"))) {
    return "Please choose a password with at least 8 characters.";
  }
  if (m.includes("already registered") || m.includes("user already exists")) {
    return "Check your inbox for a confirmation or sign-in link.";
  }
  if (m.includes("invalid") && m.includes("email")) {
    return "Please enter a valid email address.";
  }
  return "We couldn't complete that request right now. Please try again.";
}

/** Prevents open redirects in auth callbacks by allowing only same-origin relative paths. */
export function sanitizeNextPath(next: string | null | undefined): string {
  if (!next) return "/";
  const trimmed = next.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.includes("\\")) {
    return "/";
  }
  try {
    const parsed = new URL(trimmed, "http://localhost");
    if (parsed.origin !== "http://localhost") return "/";
    return `${parsed.pathname}${parsed.search}${parsed.hash}`;
  } catch {
    return "/";
  }
}
