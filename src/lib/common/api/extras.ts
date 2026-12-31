import { apiDelete, apiGet, apiPost } from './base';

export type ServerVersionInfo = {
	version?: string;
	commit?: string;
	buildDate?: string;
	buildTime?: string;
	dirty?: boolean;
};

export type ServerMeInfo = {
	// Headscale 0.30 /api/headscale/v0/me shape
	principal?: {
		kind?: string;
		user?: { id?: string; name?: string; displayName?: string; email?: string } | null;
	};
	credential?: {
		id?: string;
		kind?: string;
		expiry?: string | null;
		client?: { id?: string; description?: string } | null;
	};
	authorization?: {
		resources?: string;
		scopes?: string[];
	};
	// Legacy / demo flat fallback
	id?: string;
	name?: string;
	type?: string;
	scopes?: string[];
	tags?: string[];
};

export type OAuthClient = {
	id: string;
	clientId?: string;
	description?: string;
	tags?: string[];
	scopes?: string[];
	created?: string;
	createdAt?: string;
	expiry?: string;
	secret?: string;
};

export async function getServerVersion(): Promise<ServerVersionInfo> {
	return await apiGet<ServerVersionInfo>('/api/v1/server/version');
}

export async function getServerMe(): Promise<ServerMeInfo> {
	return await apiGet<ServerMeInfo>('/api/v1/server/me');
}

export async function getServerConfig(): Promise<string | Record<string, unknown>> {
	return await apiGet<string | Record<string, unknown>>('/api/v1/server/config', {
		headers: { Accept: 'application/yaml, text/plain, application/json' },
	});
}

export async function reloadPolicy(): Promise<void> {
	await apiPost('/api/v1/policy/reload', {});
}

export async function triggerNodeClientUpdate(nodeId: string): Promise<void> {
	await apiPost(`/api/v1/node/${encodeURIComponent(nodeId)}/update-client`, {});
}

export async function getOAuthClients(): Promise<OAuthClient[]> {
	const res = await apiGet<{ oauthClients?: OAuthClient[] }>('/api/v1/oauth-clients');
	return res.oauthClients ?? [];
}

export async function createOAuthClient(payload: {
	description: string;
	tags: string[];
	scopes: string[];
}): Promise<OAuthClient> {
	return await apiPost<OAuthClient>('/api/v1/oauth-clients', payload);
}

export async function deleteOAuthClient(id: string): Promise<void> {
	await apiDelete(`/api/v1/oauth-clients/${encodeURIComponent(id)}`);
}
