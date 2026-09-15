/**
 * Renovação automática e silenciosa do token de acesso do Google Calendar,
 * usando a biblioteca "Google Identity Services" (GIS) do próprio Google.
 *
 * Como funciona: o Firebase Auth (login) e este renovador de token são dois
 * mecanismos separados que compartilham o mesmo consentimento do usuário. O
 * Firebase cuida de "quem é essa pessoa"; este arquivo cuida só de manter
 * um token de acesso à API do Google Calendar sempre válido, sem precisar abrir
 * popup de login de novo. Ele pede um token novo com `prompt: ""` (silencioso):
 * se a pessoa já autorizou o acesso ao calendário antes nesse navegador, o
 * Google devolve um token novo sem nenhuma interação visível. Isso só falha
 * em casos raros (navegador com bloqueio agressivo de terceiros, ou consent
 * revogado), e nesses casos o app simplesmente volta a pedir login manual,
 * exatamente como já fazia antes — não piora nada, só resolve o caso comum.
 */

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID ?? "";
const CALENDAR_SCOPE = "https://www.googleapis.com/auth/calendar.readonly";
const GIS_SCRIPT_SRC = "https://accounts.google.com/gsi/client";

type TokenResponse = {
  access_token?: string;
  error?: string;
};

type TokenClient = {
  requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
};

declare global {
  interface Window {
    google?: {
      accounts: {
        oauth2: {
          initTokenClient: (config: {
            client_id: string;
            scope: string;
            callback: (response: TokenResponse) => void;
          }) => TokenClient;
        };
      };
    };
  }
}

let scriptLoadPromise: Promise<void> | null = null;

function ensureGisScriptLoaded(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.google?.accounts?.oauth2) return Promise.resolve();

  if (!scriptLoadPromise) {
    scriptLoadPromise = new Promise((resolve, reject) => {
      const existing = document.querySelector<HTMLScriptElement>(
        `script[src="${GIS_SCRIPT_SRC}"]`,
      );
      if (existing) {
        existing.addEventListener("load", () => resolve());
        existing.addEventListener("error", () => reject(new Error("Falha ao carregar Google Identity Services")));
        return;
      }

      const script = document.createElement("script");
      script.src = GIS_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error("Falha ao carregar Google Identity Services"));
      document.head.appendChild(script);
    });
  }

  return scriptLoadPromise;
}

let tokenClient: TokenClient | null = null;
let latestCallback: ((token: string | null) => void) | null = null;

function getTokenClient(): TokenClient {
  if (!tokenClient) {
    if (!window.google?.accounts?.oauth2) {
      throw new Error("Google Identity Services ainda não carregou");
    }
    tokenClient = window.google.accounts.oauth2.initTokenClient({
      client_id: GOOGLE_CLIENT_ID,
      scope: CALENDAR_SCOPE,
      callback: (response) => {
        latestCallback?.(response.access_token ?? null);
      },
    });
  }
  return tokenClient;
}

/**
 * Pede um token de acesso novo de forma silenciosa (sem popup visível, na
 * grande maioria dos casos). Resolve com o token novo, ou com null se a
 * renovação silenciosa não foi possível (nesse caso, a tela de calendário
 * continua caindo no aviso normal de "faça login novamente").
 */
export async function requestFreshAccessToken(timeoutMs = 8000): Promise<string | null> {
  try {
    if (!GOOGLE_CLIENT_ID) return null;
    await ensureGisScriptLoaded();
    const client = getTokenClient();

    return await new Promise<string | null>((resolve) => {
      let settled = false;
      const timer = setTimeout(() => {
        if (!settled) {
          settled = true;
          resolve(null);
        }
      }, timeoutMs);

      latestCallback = (token) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        resolve(token);
      };

      client.requestAccessToken({ prompt: "" });
    });
  } catch {
    return null;
  }
}
