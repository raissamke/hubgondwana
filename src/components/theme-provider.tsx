import { ThemeProvider as NextThemesProvider } from "next-themes";

import type { ReactNode } from "react";

/**
 * Envolve o app inteiro para habilitar a versão noite. Usa `attribute="class"`
 * porque o Tailwind deste projeto está configurado com `darkMode: ["class"]`
 * (ver tailwind.config.ts): a biblioteca só adiciona/remove a classe `dark`
 * na tag <html>, e todo o resto (as variáveis de cor em index.css) já reage
 * sozinho a essa classe.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="light"
      enableSystem={false}
      storageKey="gondwana-hub-theme"
    >
      {children}
    </NextThemesProvider>
  );
}
