// Every API call goes through request(), on Axios (F9). One Axios instance has
// the API's base URL (VITE_API_URL; /api/v1 on the page's own origin by
// default) and withCredentials, so the httpOnly rt cookie goes with the auth
// requests by itself.
// - A request interceptor adds the access token, which lives in memory here
//   and never in storage.
// - A response interceptor turns a failed answer into an ApiError, as before:
//   an error envelope { success: false, error } gives its status and code, a
//   network failure the code NETWORK. On a 401 for a call that needs a user
//   (an expired access token), it first runs one refresh, shared by every call
//   that got a 401 at the same time, and repeats each call once with the new
//   token (section 6, flow E).
// request() unwraps the { success, data } envelope. The exports are the same as
// before Axios, so the *.api.js files and the presenters don't change.

import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api/v1';
const NO_REFRESH = new Set(['/auth/login', '/auth/login/2fa', '/auth/register', '/auth/refresh', '/auth/logout']);
// The one route that answers with an image's bytes: an identity document, for an admin
const BINARY = /\/document$/;

export class ApiError extends Error {
  constructor(status, { code = 'INTERNAL', message = 'Something went wrong.', details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

let accessToken = null;
let refreshing = null;
const refreshListeners = new Set();

const client = axios.create({ baseURL: API_BASE, withCredentials: true });

client.interceptors.request.use((config) => {
  if (accessToken) config.headers.set('Authorization', `Bearer ${accessToken}`);
  return config;
});

/** An answer's envelope; a binary request's error comes as a Blob of JSON. */
async function envelopeOf(response) {
  const { data } = response;
  if (typeof Blob !== 'undefined' && data instanceof Blob) return JSON.parse(await data.text());
  return data;
}

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const { config, response } = error;
    if (!response) {
      throw new ApiError(0, { code: 'NETWORK', message: 'The connection failed. Check it and try again.', details: { cause: String(error.message ?? error) } });
    }
    // An expired access token: one shared refresh, then this call once more
    if (response.status === 401 && config && !config.repeated && !NO_REFRESH.has(config.url)) {
      config.repeated = true;
      if (await refreshToken()) return client(config);
    }
    let envelope = null;
    try {
      envelope = await envelopeOf(response);
    } catch {
      // An answer that isn't JSON: the defaults below say what kind of error it was
    }
    throw new ApiError(response.status, envelope?.error);
  },
);

/**
 * Calls fn(token) after a refresh inside request() replaces the access token,
 * so the socket can reconnect with it (section 4). Returns a function that stops it.
 */
export function onAccessTokenRefreshed(fn) {
  refreshListeners.add(fn);
  return () => refreshListeners.delete(fn);
}

export function setAccessToken(token) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

/**
 * Asks for a new access token with the rt cookie; calls made together share one
 * request. Null when the session has ended; a network failure still throws.
 */
export async function refreshToken() {
  refreshing ??= client.post('/auth/refresh')
    .then((res) => res.data?.data?.accessToken ?? null, (err) => {
      if (err instanceof ApiError && err.code === 'NETWORK') throw err;
      return null;
    })
    .then((token) => {
      accessToken = token;
      if (token) for (const fn of refreshListeners) fn(token);
      return token;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function send(method, path, { query, body, headers = {} }, onUploadProgress) {
  const binary = method === 'GET' && BINARY.test(path);
  const response = await client.request({
    method,
    url: path,
    params: query ? Object.fromEntries(Object.entries(query).filter(([, v]) => v != null && v !== '')) : undefined,
    data: body ?? undefined,
    headers,
    responseType: binary ? 'blob' : 'json',
    onUploadProgress,
  });
  if (response.status === 204) return null;
  if (binary && response.data?.type?.startsWith('image/')) return { image: response.data };
  const envelope = await envelopeOf(response);
  if (envelope?.success) return envelope.data;
  throw new ApiError(response.status, envelope?.error);
}

const announce = (name, detail) => window.dispatchEvent(new CustomEvent(name, { detail }));

/**
 * Sends one request and resolves with the envelope's `data`. Throws ApiError
 * for error envelopes and for network failures (code NETWORK). An upload (a
 * FormData body) tells the page how it goes with two events on window, which
 * the page can show without importing this file: app:upload-progress with
 * { path, loaded, total } from Axios's onUploadProgress, then app:upload-end
 * with { path, ok } once the answer is in.
 */
export async function request(method, path, options = {}) {
  const upload = typeof FormData !== 'undefined' && options.body instanceof FormData;
  if (!upload) return send(method, path, options);
  try {
    const data = await send(method, path, options, (e) => announce('app:upload-progress', { path, loaded: e.loaded, total: e.total ?? null }));
    announce('app:upload-end', { path, ok: true });
    return data;
  } catch (err) {
    announce('app:upload-end', { path, ok: false });
    throw err;
  }
}

export const get = (path, query) => request('GET', path, { query });
export const post = (path, body, headers) => request('POST', path, { body, headers });
export const patch = (path, body) => request('PATCH', path, { body });
export const put = (path, body) => request('PUT', path, { body });
export const del = (path, query) => request('DELETE', path, { query });

/** A fresh key for POST /orders, deposits and withdrawals (section 4). */
export const idempotencyKey = () => crypto.randomUUID();
