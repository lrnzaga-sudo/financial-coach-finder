/* Shared by the forms (inline errors) and the services (last line of defense).
   Each validator returns an error message, or "" when the value is fine. */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PASSWORD_MIN = 8;

export const validateName = (v) => (v.trim() ? "" : "Please enter your name.");
export const validateEmail = (v) => (EMAIL_PATTERN.test(v.trim()) ? "" : "Enter a valid email address.");
export const validatePassword = (v) =>
  v.length >= PASSWORD_MIN ? "" : `Use at least ${PASSWORD_MIN} characters.`;
