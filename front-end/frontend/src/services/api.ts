import { clearSession, getToken } from './auth';
import { setApiOnline, toast } from '@/components/feedback';
import { API_BASE_URL } from './api-base';

export { API_BASE_URL };

export interface FetchOptions extends RequestInit {
  token?: string;
  /** Não redireciona para /login em caso de 401 (ex.: a própria tela de login). */
  skipAuthRedirect?: boolean;
  /**
   * Aviso (toast) de sucesso das operações de escrita (POST/PUT/PATCH/DELETE).
   * Padrão: mensagem genérica. Passe um texto para personalizar ou false para não mostrar.
   */
  successToast?: string | false;
  /** Aviso de erro das operações de escrita (padrão: mostra a mensagem da API). */
  errorToast?: boolean;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
  ) {
    super(message);
  }
}

// ==========================================
// Cache curto de leituras (GET)
// ==========================================
// Ao voltar para uma tela aberta há pouco (ex.: Dashboard → O.S. → Dashboard), a resposta é
// reaproveitada em vez de ir de novo à API: a tela aparece na hora e a API recebe menos chamadas.
// - Vale por poucos segundos (TTL), só para respostas de sucesso.
// - Qualquer gravação (POST/PUT/PATCH/DELETE) limpa tudo: depois de salvar, as telas sempre buscam de novo.
// - A chave inclui o token: login/logout ou troca de usuário nunca reaproveitam dados de outra sessão.
// - Quem precisa do dado mais recente (ex.: "Já pagou? Atualizar status") passa `cache: 'no-store'`.
const GET_CACHE_TTL_MS = 15_000;
const GET_CACHE_MAX = 100;
const getCache = new Map<string, { at: number; data: unknown }>();
/** Muda a cada limpeza: uma leitura iniciada antes de uma gravação não guarda o resultado antigo. */
let cacheGeneration = 0;

/** Esquece todas as leituras guardadas (gravações e troca de sessão). */
export function clearApiCache() {
  cacheGeneration += 1;
  getCache.clear();
  // Leituras em andamento podem trazer o dado de antes da gravação: as próximas vão à API
  inflight.clear();
}

function readCache<T>(key: string): T | undefined {
  const hit = getCache.get(key);
  if (!hit) return undefined;
  if (Date.now() - hit.at > GET_CACHE_TTL_MS) {
    getCache.delete(key);
    return undefined;
  }
  // Cópia: a tela pode ordenar/alterar o que recebeu sem estragar o cache
  return structuredClone(hit.data) as T;
}

function writeCache(key: string, data: unknown) {
  if (getCache.size >= GET_CACHE_MAX) {
    const oldest = getCache.keys().next().value;
    if (oldest !== undefined) getCache.delete(oldest);
  }
  getCache.set(key, { at: Date.now(), data: structuredClone(data) });
}

/** Leituras iguais em andamento (sem AbortSignal): quem pedir o mesmo dado junto espera a mesma resposta. */
const inflight = new Map<string, Promise<unknown>>();

const isCacheable = (options: FetchOptions) =>
  (options.method ?? 'GET').toUpperCase() === 'GET' &&
  options.cache !== 'no-store' &&
  options.cache !== 'reload' &&
  !options.headers;

const cacheKeyFor = (endpoint: string, options: FetchOptions) =>
  `${options.token ?? getToken() ?? ''} ${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- telas antigas ainda consomem o retorno sem tipo
export async function fetchApi<T = any>(endpoint: string, options: FetchOptions = {}): Promise<T> {
  if (!isCacheable(options)) return request<T>(endpoint, options);
  const key = cacheKeyFor(endpoint, options);
  const cached = readCache<T>(key);
  if (cached !== undefined) return cached;
  // Com AbortSignal a tela controla o cancelamento: não divide a requisição com outra
  if (options.signal) return request<T>(endpoint, options);
  let pending = inflight.get(key);
  if (!pending) {
    pending = request<T>(endpoint, options).finally(() => {
      if (inflight.get(key) === pending) inflight.delete(key);
    });
    inflight.set(key, pending);
  }
  return structuredClone(await pending) as T;
}

async function request<T>(endpoint: string, options: FetchOptions): Promise<T> {
  const { token: explicitToken, skipAuthRedirect, successToast, errorToast = true, headers, ...rest } = options;
  // Envia automaticamente o token da sessão da equipe, se houver
  const token = explicitToken ?? getToken();
  const method = (rest.method ?? 'GET').toUpperCase();
  const isMutation = method !== 'GET' && method !== 'HEAD';

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const cacheable = isCacheable(options);
  const cacheKey = `${token ?? ''} ${url}`;
  if (isMutation) clearApiCache();
  const generation = cacheGeneration;

  let response: Response;
  try {
    response = await fetch(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...headers,
      },
      ...rest,
    });
  } catch (err) {
    // Requisição cancelada de propósito (troca de filtro): não é queda da API
    if (err instanceof DOMException && err.name === 'AbortError') throw err;
    setApiOnline(false);
    const message = 'Sem conexão com o servidor. Verifique a internet e tente novamente.';
    if (isMutation && errorToast) toast.error(message);
    throw new ApiError(message, 0);
  }

  // 502/503/504: API ou banco fora do ar (banner); demais respostas confirmam que está no ar
  setApiOnline(![502, 503, 504].includes(response.status));

  // Sessão ausente/expirada em rota protegida: volta para o login
  if (response.status === 401 && !skipAuthRedirect && typeof window !== 'undefined') {
    clearSession();
    const here = window.location.pathname + window.location.search;
    if (!window.location.pathname.startsWith('/login')) {
      window.location.assign(`/login?next=${encodeURIComponent(here)}`);
    }
  }

  if (!response.ok) {
    let errorMessage = `Erro HTTP: ${response.status} ${response.statusText}`;
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      // Ignora erro de parse caso a resposta não seja JSON
    }
    const message = Array.isArray(errorMessage) ? errorMessage.join(', ') : errorMessage;
    if (isMutation && errorToast && response.status !== 401) toast.error(message);
    throw new ApiError(message, response.status);
  }

  if (isMutation && successToast !== false) {
    toast.success(successToast || 'Operação realizada com sucesso.');
  }

  if (response.status === 204) {
    return {} as T;
  }

  const data = (await response.json()) as T;
  if (cacheable && generation === cacheGeneration) writeCache(cacheKey, data);
  return data;
}
