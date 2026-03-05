export const ADMIN_EMAIL = "[SEU_EMAIL_AQUI]";

export const isAdminEmail = (email: string | null | undefined) =>
  email === ADMIN_EMAIL;
