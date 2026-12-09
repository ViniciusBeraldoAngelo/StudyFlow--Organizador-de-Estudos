// Client-side checks mirror the API's rules, so most mistakes are caught before a request (Nielsen 5).
// The API stays the source of truth: its field errors are shown too.

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function checkName(name: string): string | undefined {
  if (!name.trim()) return 'Informe seu nome.'
  if (name.trim().length > 100) return 'O nome pode ter no máximo 100 caracteres.'
}

export function checkEmail(email: string): string | undefined {
  if (!email.trim()) return 'Informe seu e-mail.'
  if (!EMAIL_PATTERN.test(email.trim())) return 'Informe um e-mail válido, como nome@exemplo.com.'
}

export function checkNewPassword(password: string): string | undefined {
  if (!password) return 'Crie uma senha.'
  if (password.length < 8) return 'A senha precisa ter pelo menos 8 caracteres.'
  if (password.length > 72) return 'A senha pode ter no máximo 72 caracteres.'
}

export function checkPassword(password: string): string | undefined {
  if (!password) return 'Informe sua senha.'
}

/** Moves keyboard focus to the first field marked invalid, after React has rendered the errors. */
export function focusFirstInvalid(form: HTMLFormElement | null): void {
  requestAnimationFrame(() => form?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
}
