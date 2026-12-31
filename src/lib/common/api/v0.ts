const root = '/api/headscale/v0';
type Row = Record<string, any>;
type Send = (path: string, init: RequestInit) => Promise<any>;

export function matchesKey(key: string, prefix: string) {
	const raw = prefix.replace(/^hskey-api-/, '').replace(/-?\*+$/, '');
	return !!raw && (key.startsWith('hskey-api-' + raw + '-') || key.startsWith(raw + '.'));
}

function user(u: Row) {
	return { displayName: '', email: '', providerId: '', provider: '', profilePicUrl: '',
		...u, createdAt: u.created ?? '', name: u.name || u.loginName || u.email || u.id };
}

function owner(o: Row | null) {
	if (!o) return user({ id: 'tags', name: '—' });
	return o.user ? user(o.user) : user({ id: 'tags', name: o.tags.join(', ') || '—' });
}

function node(n: Row) {
	return { ...n, givenName: n.name, name: n.hostname, createdAt: n.created,
		user: owner(n.owner), tags: n.owner?.tags ?? [], online: n.connectedToControl,
		ipAddresses: n.addresses, approvedRoutes: n.enabledRoutes, availableRoutes: n.advertisedRoutes,
		subnetRoutes: n.servingRoutes, preAuthKey: null,
		registerMethod: 'REGISTER_METHOD_' + (n.registerMethod === 'authKey' ? 'AUTH_KEY' : n.registerMethod?.toUpperCase() || 'UNSPECIFIED') };
}

function authKey(k: Row) {
	return { ...k, key: k.key || 'hskey-auth-' + k.prefix + '-***', user: owner(k.owner),
		aclTags: k.owner?.tags ?? [], expiration: k.expiry, createdAt: k.created };
}

// Preserve the existing view models while v0 returns unwrapped resources.
export async function requestV0(path: string, init: RequestInit, send: Send) {
	const url = new URL(path, 'https://local.invalid');
	const [resource, id, action, value] = url.pathname.slice('/api/v1/'.length).split('/');
	const query = url.searchParams;
	const data = init.body ? JSON.parse(String(init.body)) : {};
	const method = init.method || 'GET';
	const call = (route: string, verb = 'GET', body?: unknown) =>
		send(root + route, { ...init, method: verb, body: body === undefined ? undefined : JSON.stringify(body) });

	async function list(route: string, field: string) {
		const result: Row[] = [];
		const seen = new Set<string>();
		let token = '';
		do {
			if (seen.has(token)) throw new Error('Repeated Headscale page token');
			seen.add(token);
			const page = await call(route + (token ? '?' + new URLSearchParams({ pageToken: token }) : ''));
			result.push(...page[field]);
			token = page.nextPageToken;
		} while (token);
		return result;
	}

	switch (resource) {
		case 'health':
			return call('/health', method, init.body ? data : undefined);
		case 'policy':
			if (id === 'reload') return call('/policy/reload', 'POST');
			return call('/policy', method, init.body ? data : undefined);
		case 'server':
			if (id === 'version') return call('/version', 'GET');
			if (id === 'me') return call('/me', 'GET');
			if (id === 'config') return call('/config?docs=false', 'GET', undefined);
			break;
		case 'oauth-clients':
			if (method === 'GET') return { oauthClients: await list('/oauth-clients', 'oauthClients') };
			if (method === 'POST') return call('/oauth-clients', 'POST', data);
			if (method === 'DELETE' && id) return call('/oauth-clients/' + encodeURIComponent(id), 'DELETE');
			break;
		case 'user':
			if (method === 'GET') {
				const users = (await list('/users', 'users')).map(user);
				return { users: users.filter(u => Array.from(query).every(([k,v]) => String((u as Row)[k]) === v)) };
			}
			if (method === 'DELETE') return call('/users/' + id, 'DELETE');
			return { user: user(action === 'rename'
				? await call('/users/' + id, 'PATCH', { name: decodeURIComponent(value) })
				: await call('/users', 'POST', data)) };
		case 'node': {
			if (!id) return { nodes: (await list('/nodes', 'nodes')).map(node) };
			if (id === 'register') {
				const users = (await list('/users', 'users')).filter(u => user(u).name === query.get('user'));
				const key = query.get('key');
				if (users.length !== 1 || !key || /^\.{1,2}$/.test(key)) throw new Error('Invalid user or registration ID');
				return { node: node(await call('/auth-requests/' + encodeURIComponent(key) + '/register', 'POST', { userId: users[0].id })) };
			}
			const route = '/nodes/' + id;
			if (method === 'DELETE') return call(route, 'DELETE');
			if (!action) return { node: node(await call(route)) };
			if (action === 'rename') return { node: node(await call(route, 'PATCH', { name: decodeURIComponent(value) })) };
			if (action === 'expire') return { node: node(query.has('expiry')
				? await call(route, 'PATCH', { expiry: query.get('expiry') })
				: await call(route + '/expire', 'POST')) };
			if (action === 'update-client') return call(route + '/update-client', 'POST', data);
			if (['approve_routes', 'tags', 'approval'].includes(action))
				return { node: node(await call(route + '/' + (action === 'approve_routes' ? 'routes' : action), 'PUT', data)) };
			break;
		}
		case 'preauthkey':
			if (method === 'GET') return { preAuthKeys: (await list('/auth-keys', 'authKeys')).filter(k => k.state !== 'revoked').map(authKey) };
			if (id === 'expire') return call('/auth-keys/' + encodeURIComponent(data.id), 'DELETE');
			return { preAuthKey: authKey(await call('/auth-keys', 'POST', {
				...(data.aclTags.length ? { tags: data.aclTags } : { userId: String(data.user) }),
				ephemeral: data.ephemeral, reusable: data.reusable, expiry: data.expiration
			})) };
		case 'apikey': {
			if (method === 'POST' && !id) return { apiKey: (await call('/api-keys', 'POST', { expiry: data.expiration })).key };
			const keys = (await list('/api-keys', 'apiKeys')).filter(k => k.state !== 'revoked');
			if (method === 'GET') return { apiKeys: keys.map(k => ({ ...k, expiration: k.expiry, createdAt: k.created })) };
			const matches = keys.filter(k => query.has('id') ? k.id === query.get('id') : k.prefix === (data.prefix ?? id));
			if (matches.length !== 1) throw new Error('Cannot identify API key');
			return call('/api-keys/' + matches[0].id, 'DELETE');
		}
	}
	throw new Error('Unsupported Headscale operation');
}
