import type { Node, User } from '$lib/common/types';
import { DEMO_API_KEY, DEMO_API_PREFIX, demoStore } from './store';

let demoOAuthClients = [
	{
		id: "oauth-demo-ci",
		clientId: "hs-oauth-ci-9f31a2",
		description: "GitHub Actions ephemeral runners",
		tags: ["tag:ci"],
		scopes: ["auth_keys", "devices:core"],
		created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 12).toISOString(),
	},
	{
		id: "oauth-demo-k8s",
		clientId: "hs-oauth-k8s-4b88e1",
		description: "Kubernetes operator",
		tags: ["tag:k8s"],
		scopes: ["all:read", "devices:core", "routes"],
		created: new Date(Date.now() - 1000 * 60 * 60 * 24 * 3).toISOString(),
	},
];

function jsonResponse(data: unknown, status = 200): Response {
	return new Response(JSON.stringify(data), {
		status,
		headers: { 'Content-Type': 'application/json' },
	});
}

function emptyResponse(): Response {
	return new Response('{}', {
		status: 200,
		headers: { 'Content-Type': 'application/json' },
	});
}

function parseBody(init?: RequestInit): Record<string, unknown> {
	if (!init?.body || typeof init.body !== 'string') {
		return {};
	}

	try {
		return JSON.parse(init.body) as Record<string, unknown>;
	} catch {
		return {};
	}
}

function methodOf(init?: RequestInit): string {
	return (init?.method ?? 'GET').toUpperCase();
}

function splitPath(path: string): { pathname: string; search: URLSearchParams } {
	const url = new URL(path, 'http://demo.local');
	return { pathname: url.pathname.replace(/\/+$/, '') || '/', search: url.searchParams };
}

function nextIpv4(): string {
	const used = new Set(demoStore.nodes.flatMap((node) => node.ipAddresses));
	for (let i = 40; i < 250; i += 1) {
		const candidate = `100.64.0.${i}`;
		if (!used.has(candidate)) {
			return candidate;
		}
	}
	return `100.64.1.${demoStore.nextNodeId}`;
}

function cloneNode(node: Node): Node {
	return JSON.parse(JSON.stringify(node)) as Node;
}

export async function demoFetch(path: string, init?: RequestInit): Promise<Response> {
	await new Promise((resolve) => setTimeout(resolve, 60));
	demoStore.attachUsers();

	const method = methodOf(init);
	const { pathname, search } = splitPath(path);
	const body = parseBody(init);

	if (pathname === '/api/v1/health' && method === 'GET') {
		return jsonResponse({ databaseConnectivity: true });
	}

	if (pathname === "/api/v1/server/version" && method === "GET") {
		return jsonResponse({ version: "v0.30.1-demo", commit: "a1b2c3d", buildDate: new Date().toISOString().slice(0, 10) });
	}
	if (pathname === "/api/v1/server/me" && method === "GET") {
		return jsonResponse({ id: "demo-admin-key", name: "admin@demo.local", type: "api_key", scopes: ["all"] });
	}
	if (pathname === "/api/v1/server/config" && method === "GET") {
		return jsonResponse({
			server_url: "https://headscale.demo.local",
			listen_addr: "0.0.0.0:8080",
			prefixes: { v4: "100.64.0.0/10", v6: "fd7a:115c:a1e0::/48" },
			dns: { magic_dns: true, base_domain: "tail.demo.local" },
			policy: { mode: "database" },
			min_client_version: "1.86.0",
		});
	}
	if (pathname === "/api/v1/policy/reload" && method === "POST") {
		return jsonResponse({ reloaded: true });
	}
	if (pathname === "/api/v1/oauth-clients" && method === "GET") {
		return jsonResponse({ oauthClients: demoOAuthClients });
	}
	if (pathname === "/api/v1/oauth-clients" && method === "POST") {
		const created = {
			id: "oauth-demo-" + Math.random().toString(36).slice(2, 8),
			clientId: "hs-oauth-" + Math.random().toString(36).slice(2, 10),
			description: String(body.description ?? "").trim() || "OAuth client",
			tags: Array.isArray(body.tags) ? body.tags : [],
			scopes: Array.isArray(body.scopes) ? body.scopes : ["devices:core"],
			created: new Date().toISOString(),
			secret: "hskey-client-" + Math.random().toString(36).slice(2, 14) + Math.random().toString(36).slice(2, 10),
		};
		demoOAuthClients = [created, ...demoOAuthClients];
		return jsonResponse(created);
	}
	const deleteOAuth = pathname.match(/^\/api\/v1\/oauth-clients\/([^/]+)$/);
	if (deleteOAuth && method === "DELETE") {
		const id = decodeURIComponent(deleteOAuth[1]);
		demoOAuthClients = demoOAuthClients.filter((item) => item.id !== id);
		return emptyResponse();
	}


	if (pathname === '/api/v1/user' && method === 'GET') {
		const id = search.get('id');
		const name = search.get('name');
		const email = search.get('email');
		let users = demoStore.users;
		if (id) users = users.filter((item) => item.id === id);
		if (name) users = users.filter((item) => item.name === name);
		if (email) users = users.filter((item) => item.email === email);
		return jsonResponse({ users });
	}

	if (pathname === '/api/v1/user' && method === 'POST') {
		const name = String(body.name ?? '').trim();
		if (!name) {
			return jsonResponse({ code: 3, message: 'Username cannot be empty', details: [] }, 400);
		}
		const created: User = {
			id: String(demoStore.nextUserId++),
			name,
			createdAt: new Date().toISOString(),
			displayName: '',
			email: '',
			providerId: '',
			provider: '',
			profilePicUrl: '',
		};
		demoStore.users = [...demoStore.users, created];
		return jsonResponse({ user: created });
	}

	const renameUser = pathname.match(/^\/api\/v1\/user\/([^/]+)\/rename\/([^/]+)$/);
	if (renameUser && method === 'POST') {
		const user = demoStore.findUser(decodeURIComponent(renameUser[1]));
		if (!user) {
			return jsonResponse({ code: 5, message: 'user not found', details: [] }, 404);
		}
		user.name = decodeURIComponent(renameUser[2]);
		demoStore.attachUsers();
		return jsonResponse({ user });
	}

	const deleteUser = pathname.match(/^\/api\/v1\/user\/([^/]+)$/);
	if (deleteUser && method === 'DELETE') {
		const id = decodeURIComponent(deleteUser[1]);
		demoStore.users = demoStore.users.filter((item) => item.id !== id);
		demoStore.nodes = demoStore.nodes.filter((item) => item.user.id !== id);
		demoStore.preAuthKeys = demoStore.preAuthKeys.filter((item) => item.user.id !== id);
		return emptyResponse();
	}

	if (pathname === '/api/v1/node' && method === 'GET') {
		return jsonResponse({ nodes: demoStore.nodes });
	}

	if (pathname === '/api/v1/node/register' && method === 'POST') {
		const username = search.get('user') ?? '';
		const owner = demoStore.findUserByName(username) ?? demoStore.users[0];
		const id = String(demoStore.nextNodeId++);
		const ipv4 = nextIpv4();
		const created: Node = {
			id,
			machineKey: `mkey:${id}demo`,
			nodeKey: `nodekey:${id}demo`,
			discoKey: `discokey:${id}demo`,
			ipAddresses: [ipv4, `fd7a:115c:a1e0::${id}`],
			name: `node-${id}`,
			user: owner,
			lastSeen: new Date().toISOString(),
			expiry: new Date(Date.now() + 1000 * 60 * 60 * 24 * 180).toISOString(),
			preAuthKey: null,
			createdAt: new Date().toISOString(),
			registerMethod: 'REGISTER_METHOD_CLI',
			tags: [],
			givenName: `node-${id}`,
			online: true,
			approvedRoutes: [],
			availableRoutes: [],
			subnetRoutes: [],
		};
		demoStore.nodes = [...demoStore.nodes, created];
		return jsonResponse({ node: created });
	}

	if (pathname === '/api/v1/node/backfillips' && method === 'POST') {
		const confirmed = search.get('confirmed') === 'true';
		const changes = demoStore.nodes
			.filter((item) => item.ipAddresses.length === 0)
			.map((item) => `${item.givenName} (#${item.id}) assigned ${nextIpv4()}`);
		if (confirmed) {
			for (const item of demoStore.nodes) {
				if (item.ipAddresses.length === 0) {
					item.ipAddresses = [nextIpv4()];
				}
			}
		}
		return jsonResponse({ changes });
	}

	const nodeMatch = pathname.match(/^\/api\/v1\/node\/([^/]+)(?:\/([^/]+))?$/);
	if (nodeMatch) {
		const node = demoStore.findNode(decodeURIComponent(nodeMatch[1]));
		const action = nodeMatch[2];

		if (!node) {
			return jsonResponse({ code: 5, message: 'node not found', details: [] }, 404);
		}

		if (action === 'approval' && method === 'PUT') {
			node.approved = body.approved === true;
			return jsonResponse({ node: cloneNode(node) });
		}
		if (action === 'update-client' && method === 'POST') {
			return jsonResponse({ queued: true, nodeId: node.id });
		}
		if (!action && method === 'GET') {
			return jsonResponse({ node: cloneNode(node) });
		}

		if (!action && method === 'DELETE') {
			demoStore.nodes = demoStore.nodes.filter((item) => item.id !== node.id);
			return emptyResponse();
		}

		if (action === 'rename' && method === 'POST') {
			return jsonResponse({ code: 3, message: 'missing name', details: [] }, 400);
		}

		if (action?.startsWith('rename') === false && action === 'expire' && method === 'POST') {
			const expiry = search.get('expiry');
			node.expiry = expiry ?? new Date().toISOString();
			node.online = false;
			return jsonResponse({ node: cloneNode(node) });
		}

		if (action === 'tags' && method === 'POST') {
			const tags = Array.isArray(body.tags) ? (body.tags as string[]) : [];
			node.tags = tags;
			return jsonResponse({ node: cloneNode(node) });
		}

		if (action === 'approve_routes' && method === 'POST') {
			const routes = Array.isArray(body.routes) ? (body.routes as string[]) : [];
			node.approvedRoutes = routes;
			node.subnetRoutes = routes.filter((route) => route !== '0.0.0.0/0' && route !== '::/0');
			return jsonResponse({ node: cloneNode(node) });
		}
	}

	const renameNode = pathname.match(/^\/api\/v1\/node\/([^/]+)\/rename\/([^/]+)$/);
	if (renameNode && method === 'POST') {
		const node = demoStore.findNode(decodeURIComponent(renameNode[1]));
		if (!node) {
			return jsonResponse({ code: 5, message: 'node not found', details: [] }, 404);
		}
		node.givenName = decodeURIComponent(renameNode[2]);
		return jsonResponse({ node: cloneNode(node) });
	}

	if (pathname === '/api/v1/preauthkey' && method === 'GET') {
		return jsonResponse({ preAuthKeys: demoStore.preAuthKeys });
	}

	if (pathname === '/api/v1/preauthkey' && method === 'POST') {
		const owner = demoStore.findUser(String(body.user ?? '')) ?? demoStore.users[0];
		const created = {
			user: owner,
			id: String(demoStore.nextPreAuthId++),
			key: `hskey-auth-demo-${Math.random().toString(36).slice(2, 10)}`,
			reusable: Boolean(body.reusable),
			ephemeral: Boolean(body.ephemeral),
			used: false,
			expiration: String(body.expiration ?? new Date(Date.now() + 86400000).toISOString()),
			createdAt: new Date().toISOString(),
			aclTags: Array.isArray(body.aclTags) ? (body.aclTags as string[]) : [],
		};
		demoStore.preAuthKeys = [...demoStore.preAuthKeys, created];
		return jsonResponse({ preAuthKey: created });
	}

	if (pathname === '/api/v1/preauthkey/expire' && method === 'POST') {
		const id = String(body.id ?? '');
		const key = demoStore.preAuthKeys.find((item) => item.id === id);
		if (key) {
			key.expiration = new Date().toISOString();
		}
		return emptyResponse();
	}

	if (pathname === '/api/v1/apikey' && method === 'GET') {
		return jsonResponse({ apiKeys: demoStore.apiKeys });
	}

	if (pathname === '/api/v1/apikey' && method === 'POST') {
		const id = String(demoStore.nextApiKeyId++);
		const prefix = `hskey-api-NEWKEY${id.padStart(6, '0')}-***`;
		demoStore.apiKeys = [
			...demoStore.apiKeys,
			{
				id,
				prefix,
				createdAt: new Date().toISOString(),
				expiration: String(body.expiration ?? ''),
				lastSeen: null,
			},
		];
		return jsonResponse({ apiKey: `hskey-api-NEWKEY${id.padStart(6, '0')}.demo-secret` });
	}

	if (pathname === '/api/v1/apikey/expire' && method === 'POST') {
		const prefix = String(body.prefix ?? '');
		demoStore.apiKeys = demoStore.apiKeys.filter((item) => !item.prefix.includes(prefix));
		return emptyResponse();
	}

	const deleteApiKey = pathname.match(/^\/api\/v1\/apikey\/([^/]+)$/);
	if (deleteApiKey && method === 'DELETE') {
		const prefix = decodeURIComponent(deleteApiKey[1]);
		demoStore.apiKeys = demoStore.apiKeys.filter((item) => !item.prefix.includes(prefix));
		return emptyResponse();
	}

	if (pathname === '/api/v1/policy' && method === 'GET') {
		return jsonResponse({ policy: demoStore.policy, updatedAt: new Date().toISOString() });
	}

	if (pathname === '/api/v1/policy' && method === 'PUT') {
		demoStore.policy = String(body.policy ?? demoStore.policy);
		return jsonResponse({ policy: demoStore.policy, updatedAt: new Date().toISOString() });
	}

	if (pathname === '/api/v1/apikey' && method === 'DELETE') {
		const id = search.get('id');
		if (id) {
			demoStore.apiKeys = demoStore.apiKeys.filter((item) => item.id !== id);
		}
		return emptyResponse();
	}

	return jsonResponse({ code: 12, message: `Demo API has no handler for ${method} ${pathname}`, details: [] }, 404);
}

export function ensureDemoCredentials(): void {
	demoStore.attachUsers();
	void DEMO_API_KEY;
	void DEMO_API_PREFIX;
}
