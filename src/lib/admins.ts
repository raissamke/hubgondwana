export const ADMIN_EMAILS = [
  "marketing@gondwanabrasil.com.br",
  "camila@gondwanabrasil.com.br",
  "marina@gondwanabrasil.com.br",
] as const;

export const isAdminEmail = (email?: string | null): boolean =>
  !!email && ADMIN_EMAILS.includes(email as (typeof ADMIN_EMAILS)[number]);
