import test from 'node:test';
import assert from 'node:assert/strict';
import { matchesKey, requestV0 } from '../src/lib/common/api/v0.ts';

const root = '/api/headscale/v0';
const node = { id: '8', hostname: 'host', name: 'alias', owner: {user: null, tags:['tag:ops']},
	connectedToControl: true, enabledRoutes:['10.0.0.0/8'], advertisedRoutes:[], servingRoutes:[], addresses:[], registerMethod:'authKey' };

test('page tokens and tagged nodes', async () => {
	const paths = [];
	const result = await requestV0('/api/v1/node', {}, async path => {
		paths.push(path);
		return paths.length === 1 ? {nodes:[node], nextPageToken:'+/='} : {nodes:[node]};
	});
	assert.deepEqual(paths,[root+'/nodes',root+'/nodes?pageToken=%2B%2F%3D']);
	assert.equal(result.nodes.length,2);
	const n = result.nodes[0];
	assert.deepEqual([n.name,n.givenName,n.online,n.user.name,n.registerMethod],['host','alias',true,'tag:ops','REGISTER_METHOD_AUTH_KEY']);
	assert.deepEqual(n.approvedRoutes,node.enabledRoutes);
	await assert.rejects(requestV0('/api/v1/node',{},async()=>({nodes:[],nextPageToken:'x'})),/Repeated/);
});

test('write paths and bodies', async () => {
	for(const [path,body,verb,route,expected] of [
		['node/8/rename/new',undefined,'PATCH','nodes/8',{name:'new'}],
		['node/8/approve_routes',{routes:[]},'PUT','nodes/8/routes',{routes:[]}],
		['node/8/approval',{approved:true},'PUT','nodes/8/approval',{approved:true}],
		['preauthkey',{user:'1',aclTags:['tag:ops'],expiration:'date'},'POST','auth-keys',{tags:['tag:ops'],expiry:'date'}],
		['preauthkey/expire',{id:'7'},'DELETE','auth-keys/7',undefined],
	]) {
		let calls=0;
		await requestV0('/api/v1/'+path,{method:'POST',body:JSON.stringify(body)},async (url,init)=>{
			calls++;
			assert.equal(url,root+'/'+route);
			assert.equal(init.method,verb);
			assert.deepEqual(init.body && JSON.parse(init.body),expected);
			return verb==='DELETE'?undefined:node;
		});
		assert.equal(calls,1);
	}
});

test('key matching and revocation by ID',async()=>{
	assert.ok(matchesKey('hskey-api-abcdefghijkl-secret','abcdefghijkl'));
	assert.ok(matchesKey('hskey-api-abcdefghijkl-secret','hskey-api-abcdefghijkl-***'));
	assert.ok(matchesKey('abcdefg.secret','abcdefg'));
	assert.ok(!matchesKey('hskey-api-abcdefghijkl-secret','abc'));
	const calls=[];
	await requestV0('/api/v1/apikey/abc',{method:'DELETE'},async(path,init)=>{
		calls.push([path,init.method]);
		return {apiKeys:[{id:'15',prefix:'abc'}]};
	});
	assert.deepEqual(calls,[[root+'/api-keys','GET'],[root+'/api-keys/15','DELETE']]);
});
