/**
 * SEC-25: Defensive API success detection — only boolean true counts.
 */

export function isStrictApiSuccess(data) {
  return (
    data !== null &&
    data !== undefined &&
    typeof data === "object" &&
    data.status === true
  );
}

export function apiFailureMessage(data, fallback = "Request failed. Please try again.") {
  if (data && typeof data === "object" && typeof data.msg === "string" && data.msg.trim()) {
    return data.msg;
  }
  if (data && typeof data === "object" && typeof data.message === "string" && data.message.trim()) {
    return data.message;
  }
  return fallback;
}