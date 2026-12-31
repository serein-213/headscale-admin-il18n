import { requestV0 } from './v0';
import { App } from '$lib/States.svelte';
import { ApiAuthErrorUnauthorized } from '../errors';
import { debug } from '../debug';
import { isDemoMode } from '$lib/demo/mode';
import { demoFetch } from '$lib/demo/api';

// errors received from headscale
export type ApiError = {
	code: number;
	message: string;
	details: unknown[];
};

export type ApiResponse<T> = T | ApiError;

function isApiError<T>(response: ApiResponse<T>): response is ApiError {
	return (response as ApiError).code !== undefined;
}

async function toApiResponse<T>(response: Response): Promise<T> {
	if (!response.ok) {
		const text = await response.text();
		if (response.status === 401 || text === 'Unauthorized') {
			throw new ApiAuthErrorUnauthorized();
		}

		try{
			const data = JSON.parse(text)
			if (data?.detail) throw new Error(data.detail);
			if (isApiError(data)) {
				throw new Error(data.message);
			}
		} catch(e) {
			if (!(e instanceof SyntaxError)) {
				throw e
			}
		}


		// unspecified errors
		throw new Error('Unspecified Error: ' + text);
	}

	if (response.status === 204) return undefined as T;
	const contentType = response.headers.get('content-type')?.toLowerCase() ?? '';
	if (contentType.includes('yaml') || contentType.startsWith('text/')) {
		return (await response.text()) as T;
	}
	const data = await response.json();
	if (isApiError(data)) {
		throw new Error(data.message);
	}

	return data as T;
}

function headers(): { headers: HeadersInit } {
	if (typeof window === 'undefined') {
		return { headers: {} };
	}
	return {
		headers: {
			Authorization: 'Bearer ' + App.apiKey.value,
			Accept: 'application/json',
		},
	};
}

function mergeHeaders(initHeaders?: HeadersInit, includeJsonBody: boolean = false): Headers {
	const result = new Headers(headers().headers);

	if (initHeaders !== undefined) {
		const provided = new Headers(initHeaders);
		provided.forEach((value, key) => {
			result.set(key, value);
		});
	}

	if (includeJsonBody && !result.has('Content-Type')) {
		result.set('Content-Type', 'application/json');
	}

	return result;
}

export function toUrl(path: string): string {
	let base = App.apiUrl.value;
	if (!base && typeof window !== 'undefined') {
		base = window.location.origin;
	}
	if (!base.endsWith('/')) {
		base += '/';
	}
	if (path.startsWith('/')) {
		path = path.substring(1);
	}
	return new URL(path, base).href;
}

let detected: { url: string; result: Promise<boolean> } | undefined;

async function supportsV0() {
	const url = toUrl('/api/headscale/v0/version');
	if (detected?.url === url) return detected.result;
	const result = fetch(url, { headers: { Accept: 'application/json' }, cache: 'no-store' }).then(async response => {
		// Headscale 0.30+ exposes /api/headscale/v0/version publicly.
		// Older Headscale (e.g. v0.29.x) returns 401 for unknown /api/* paths.
		if (response.status === 401 || response.status === 403 || response.status === 404 || response.status === 405 || response.headers.get('content-type')?.includes('text/html')) return false;
		const info = await toApiResponse<{ version: string }>(response);
		return typeof info.version === 'string';
	});
	detected = { url, result };
	try { return await result; }
	catch (error) {
		if (detected?.result === result) detected = undefined;
		// Old cross-origin deployments may expose CORS only on /api/v1.
		// Confirm a legacy JSON response before choosing that transport.
		if (error instanceof TypeError) {
			const health = await fetch(toUrl('/api/v1/health'), { headers: mergeHeaders() });
			if (health.ok && typeof (await health.json()).databaseConnectivity === 'boolean') {
				if (!detected) detected = { url, result: Promise.resolve(false) };
				return false;
			}
		}
		throw error;
	}
}

async function apiFetch<T>(path: string, init: RequestInit = {}, verbose = false): Promise<T> {
	try {
		const demo = isDemoMode();
		const send = async (route: string, options: RequestInit) => {
			const request = { ...options, headers: mergeHeaders(options.headers, options.body !== undefined) };
			const response = demo ? await demoFetch(route, request) : await fetch(toUrl(route), request);
			if (verbose) debug(response);
			return toApiResponse<T>(response);
		};
		// Backfill has no v0 equivalent. Never replay a failed write on a different API.
		const useV0 = !demo && !path.startsWith('/api/v1/node/backfillips') && await supportsV0();
		const apiResponse = useV0 ? await requestV0(path, init, send) : await send(path, init);
		if (App.apiKeyInfo.value.authorized !== true) {
			App.apiKeyInfo.value = {
				...App.apiKeyInfo.value,
				authorized: true,
			};
		}
		return apiResponse;
	} catch (err) {
		if (err instanceof Error) {
			debug('Fetch Error:', err.message);
		}
		throw err;
	}
}

export async function apiGet<T>(
	path: string,
	init?: RequestInit,
	verbose: boolean = false,
): Promise<T> {
	return await apiFetch<T>(path, init, verbose);
}

export async function apiDelete<T>(path: string, init?: RequestInit): Promise<T> {
	return await apiFetch<T>(path, { method: 'DELETE', ...init });
}

export async function apiPost<T>(
	path: string,
	data?: unknown,
	init?: RequestInit,
	verbose: boolean = false,
): Promise<T> {
	const requestInit: RequestInit = { method: 'POST', ...init };
	if (data !== undefined) {
		requestInit.body = JSON.stringify(data);
	}
	return await apiFetch<T>(path, requestInit, verbose);
}

export async function apiPut<T>(
	path: string,
	data?: unknown,
	init?: RequestInit,
	verbose: boolean = false,
): Promise<T> {
	const requestInit: RequestInit = { method: 'PUT', ...init };
	if (data !== undefined) {
		requestInit.body = JSON.stringify(data);
	}
	return await apiFetch<T>(path, requestInit, verbose);
}

export async function apiTest(): Promise<boolean> {
	return true;
}
