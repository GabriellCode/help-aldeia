export type SocialProviderKey = 'GOOGLE' | 'APPLE';

export interface SocialAuthCredential {
  provider: SocialProviderKey;
  idToken: string;
  name?: string;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (config: {
            client_id: string;
            callback: (response: { credential?: string }) => void;
            cancel_on_tap_outside?: boolean;
          }) => void;
          prompt: (
            momentListener?: (notification: {
              isNotDisplayed?: () => boolean;
              isSkippedMoment?: () => boolean;
              isDismissedMoment?: () => boolean;
            }) => void
          ) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
              width?: number;
              locale?: string;
            }
          ) => void;
        };
      };
    };
    AppleID?: {
      auth: {
        init: (config: {
          clientId: string;
          scope: string;
          redirectURI: string;
          state?: string;
          usePopup: boolean;
        }) => void;
        signIn: () => Promise<{
          authorization?: { id_token?: string };
          user?: {
            email?: string;
            name?: { firstName?: string; lastName?: string };
          };
        }>;
      };
    };
  }
}

const scriptPromises = new Map<string, Promise<void>>();

function loadExternalScript(src: string): Promise<void> {
  const existing = scriptPromises.get(src);
  if (existing) return existing;

  const promise = new Promise<void>((resolve, reject) => {
    const alreadyInDom = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
    if (alreadyInDom) {
      if (alreadyInDom.dataset.loaded === 'true') {
        resolve();
        return;
      }
      alreadyInDom.addEventListener('load', () => resolve(), { once: true });
      alreadyInDom.addEventListener('error', () => reject(new Error(`Falha ao carregar script ${src}`)), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.defer = true;
    script.onload = () => {
      script.dataset.loaded = 'true';
      resolve();
    };
    script.onerror = () => {
      scriptPromises.delete(src);
      reject(new Error('Não foi possível carregar o SDK de autenticação externa. Verifique sua conexão.'));
    };
    document.head.appendChild(script);
  });

  scriptPromises.set(src, promise);
  return promise;
}

export async function loadGoogleIdentitySdk(): Promise<void> {
  await loadExternalScript('https://accounts.google.com/gsi/client');
  if (!window.google?.accounts?.id) {
    throw new Error('SDK do Google Identity Services indisponível no navegador.');
  }
}

export async function authenticateWithApple(clientId: string): Promise<SocialAuthCredential> {
  await loadExternalScript(
    'https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js'
  );

  if (!window.AppleID?.auth) {
    throw new Error('SDK de autenticação da Apple indisponível no navegador.');
  }

  window.AppleID.auth.init({
    clientId,
    scope: 'name email',
    redirectURI: window.location.origin,
    state: crypto.randomUUID(),
    usePopup: true,
  });

  try {
    const response = await window.AppleID.auth.signIn();
    const idToken = response.authorization?.id_token;
    if (!idToken) {
      throw new Error('A Apple não retornou um token de autenticação válido.');
    }

    const fullName = [response.user?.name?.firstName, response.user?.name?.lastName]
      .filter((part): part is string => Boolean(part && part.trim()))
      .join(' ')
      .trim();

    return {
      provider: 'APPLE',
      idToken,
      name: fullName || undefined,
    };
  } catch (err) {
    const appleErr = err as { error?: string } | undefined;
    if (appleErr?.error === 'popup_closed_by_user') {
      throw new Error('Autenticação com a Apple cancelada.');
    }
    if (err instanceof Error) throw err;
    throw new Error('Não foi possível concluir o login com a Apple.');
  }
}
