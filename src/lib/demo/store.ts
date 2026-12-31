import type { ApiKey, Node, PreAuthKey, User } from '$lib/common/types';

export const DEMO_API_KEY = 'hskey-api-DEMOKEY12345-demo-secret';
export const DEMO_API_PREFIX = 'hskey-api-DEMOKEY12345-***';

function iso(offsetMs: number): string {
	return new Date(Date.now() + offsetMs).toISOString();
}

function user(partial: Partial<User> & Pick<User, 'id' | 'name'>): User {
	return {
		createdAt: iso(-1000 * 60 * 60 * 24 * 40),
		displayName: '',
		email: '',
		providerId: '',
		provider: '',
		profilePicUrl: '',
		...partial,
	};
}

function node(partial: Partial<Node> & Pick<Node, 'id' | 'name' | 'givenName' | 'user'>): Node {
	return {
		machineKey: `mkey:${partial.id.padStart(8, '0')}demo`,
		nodeKey: `nodekey:${partial.id.padStart(8, '0')}demo`,
		discoKey: `discokey:${partial.id.padStart(8, '0')}demo`,
		ipAddresses: [],
		lastSeen: iso(0),
		expiry: iso(1000 * 60 * 60 * 24 * 160),
		preAuthKey: null,
		createdAt: iso(-1000 * 60 * 60 * 24 * 20),
		registerMethod: 'REGISTER_METHOD_AUTH_KEY',
		tags: [],
		online: true,
		approvedRoutes: [],
		availableRoutes: [],
		subnetRoutes: [],
		...partial,
	};
}

const usersSeed: User[] = [
	user({
		id: '1',
		name: 'serein',
		displayName: 'Serein',
		email: 'serein@example.local',
		provider: 'oidc',
		createdAt: iso(-1000 * 60 * 60 * 24 * 86),
	}),
	user({
		id: '2',
		name: 'ops',
		displayName: 'Ops',
		email: 'ops@example.local',
		createdAt: iso(-1000 * 60 * 60 * 24 * 54),
	}),
	user({
		id: '3',
		name: 'guest',
		displayName: 'Guest',
		email: 'guest@example.local',
		createdAt: iso(-1000 * 60 * 60 * 24 * 12),
	}),
];

const nodesSeed: Node[] = [
	node({
		id: '1',
		name: 'serein-pc',
		givenName: 'serein',
		user: usersSeed[0],
		ipAddresses: ['100.64.0.30', 'fd7a:115c:a1e0::1e'],
		online: true,
		lastSeen: iso(-1000 * 20),
		tags: [],
		registerMethod: 'REGISTER_METHOD_OIDC',
	}),
	node({
		id: '2',
		name: 'flowmon',
		givenName: 'flowmon',
		user: usersSeed[1],
		ipAddresses: ['100.64.0.16', 'fd7a:115c:a1e0::10'],
		online: true,
		lastSeen: iso(-1000 * 8),
		availableRoutes: ['172.16.15.0/24'],
		approvedRoutes: ['172.16.15.0/24'],
		subnetRoutes: ['172.16.15.0/24'],
		tags: ['tag:infra'],
		registerMethod: 'REGISTER_METHOD_CLI',
	}),
	node({
		id: '3',
		name: 'rain',
		givenName: 'rain',
		user: usersSeed[1],
		ipAddresses: ['100.64.0.17', 'fd7a:115c:a1e0::11'],
		online: true,
		lastSeen: iso(-1000 * 40),
		availableRoutes: ['10.8.0.0/24', '0.0.0.0/0', '::/0'],
		approvedRoutes: ['10.8.0.0/24'],
		subnetRoutes: ['10.8.0.0/24'],
		tags: ['tag:exit'],
	}),
	node({
		id: '4',
		name: 'openclaw',
		givenName: 'openclaw',
		user: usersSeed[1],
		ipAddresses: ['100.64.0.19', 'fd7a:115c:a1e0::13'],
		online: true,
		lastSeen: iso(-1000 * 90),
		tags: ['tag:infra'],
	}),
	node({
		id: '5',
		name: 'ssd-laptop',
		givenName: 'ssd-laptop',
		user: usersSeed[0],
		ipAddresses: ['100.64.0.26', 'fd7a:115c:a1e0::1a'],
		online: false,
		lastSeen: iso(-1000 * 60 * 60 * 18),
		registerMethod: 'REGISTER_METHOD_OIDC',
	}),
	node({
		id: '6',
		name: 'mac',
		givenName: 'mac',
		user: usersSeed[0],
		ipAddresses: ['100.64.0.24', 'fd7a:115c:a1e0::18'],
		online: false,
		lastSeen: iso(-1000 * 60 * 60 * 24 * 16),
		registerMethod: 'REGISTER_METHOD_OIDC',
	}),
	node({
		id: '7',
		name: 'istoreos',
		givenName: 'istoreos',
		user: usersSeed[1],
		ipAddresses: ['100.64.0.7', 'fd7a:115c:a1e0::7'],
		online: true,
		lastSeen: iso(-1000 * 55),
		availableRoutes: ['192.168.1.0/24'],
		approvedRoutes: [],
		subnetRoutes: [],
		tags: ['tag:infra'],
	}),
	node({
		id: '8',
		name: 'guest-phone',
		givenName: 'guest-phone',
		approved: false,
		os: 'Android',
		clientVersion: '1.86.0',
		user: usersSeed[2],
		ipAddresses: ['100.64.0.28', 'fd7a:115c:a1e0::1c'],
		online: false,
		lastSeen: iso(-1000 * 60 * 60 * 6),
		expiry: iso(1000 * 60 * 60 * 24 * 3),
		registerMethod: 'REGISTER_METHOD_AUTH_KEY',
	}),
];

type DemoPreAuthKey = {
	user: User;
	id: string;
	key: string;
	reusable: boolean;
	ephemeral: boolean;
	used: boolean;
	expiration: string;
	createdAt: string;
	aclTags: string[];
};

const preAuthSeed: DemoPreAuthKey[] = [
	{
		user: usersSeed[0],
		id: '11',
		key: 'hskey-auth-serein-laptop-demo-aaaa',
		reusable: true,
		ephemeral: false,
		used: false,
		expiration: iso(1000 * 60 * 60 * 24 * 21),
		createdAt: iso(-1000 * 60 * 60 * 24 * 2),
		aclTags: [],
	},
	{
		user: usersSeed[1],
		id: '12',
		key: 'hskey-auth-ops-router-demo-bbbb',
		reusable: false,
		ephemeral: false,
		used: true,
		expiration: iso(1000 * 60 * 60 * 24 * 4),
		createdAt: iso(-1000 * 60 * 60 * 24 * 9),
		aclTags: ['tag:infra'],
	},
	{
		user: usersSeed[2],
		id: '13',
		key: 'hskey-auth-guest-once-demo-cccc',
		reusable: false,
		ephemeral: true,
		used: false,
		expiration: iso(1000 * 60 * 60 * 30),
		createdAt: iso(-1000 * 60 * 40),
		aclTags: [],
	},
];

const apiKeySeed: ApiKey[] = [
	{
		id: '1',
		prefix: DEMO_API_PREFIX,
		createdAt: iso(-1000 * 60 * 60 * 24 * 14),
		expiration: iso(1000 * 60 * 60 * 24 * 76),
		lastSeen: iso(-1000 * 30),
	},
	{
		id: '2',
		prefix: 'hskey-api-OLDKEY000001-***',
		createdAt: iso(-1000 * 60 * 60 * 24 * 120),
		expiration: iso(-1000 * 60 * 60 * 24 * 10),
		lastSeen: iso(-1000 * 60 * 60 * 24 * 40),
	},
];

const policySeed = `{
  "groups": {
    "group:admins": ["serein", "ops"],
    "group:guests": ["guest"]
  },
  "tagOwners": {
    "tag:infra": ["group:admins"],
    "tag:exit": ["ops"]
  },
  "hosts": {
    "flowmon": "100.64.0.16",
    "rain": "100.64.0.17"
  },
  "acls": [
    {
      "action": "accept",
      "src": ["group:admins"],
      "dst": ["*:*"]
    },
    {
      "action": "accept",
      "src": ["group:guests"],
      "dst": ["tag:infra:443"]
    }
  ],
  "ssh": [
    {
      "action": "accept",
      "src": ["group:admins"],
      "dst": ["tag:infra"],
      "users": ["root", "autogroup:nonroot"]
    }
  ]
}`;

function clone<T>(value: T): T {
	return JSON.parse(JSON.stringify(value)) as T;
}

export class DemoStore {
	users = clone(usersSeed);
	nodes = clone(nodesSeed);
	preAuthKeys = clone(preAuthSeed);
	apiKeys = clone(apiKeySeed);
	policy = policySeed;
	nextUserId = 4;
	nextNodeId = 9;
	nextPreAuthId = 14;
	nextApiKeyId = 3;

	findUser(id: string): User | undefined {
		return this.users.find((item) => item.id === id);
	}

	findUserByName(name: string): User | undefined {
		return this.users.find((item) => item.name === name);
	}

	findNode(id: string): Node | undefined {
		return this.nodes.find((item) => item.id === id);
	}

	attachUsers(): void {
		for (const item of this.nodes) {
			const owner = this.findUser(item.user.id);
			if (owner) {
				item.user = owner;
			}
		}
		for (const key of this.preAuthKeys) {
			const owner = this.findUser(key.user.id);
			if (owner) {
				key.user = owner;
			}
		}
	}
}

export const demoStore = new DemoStore();

export function toMappedPreAuthKey(key: DemoPreAuthKey): PreAuthKey {
	return key as unknown as PreAuthKey;
}
