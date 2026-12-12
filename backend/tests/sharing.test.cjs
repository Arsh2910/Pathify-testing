// Run after building. No external database or Gemini requests.
const test = require('node:test');
const assert = require('node:assert/strict');
process.env.GEMINI_API_KEY = 'test-only';
process.env.JWT_SECRET = 'test-only';
const jwt = require('jsonwebtoken');
const app = require('../dist/app').default;
const model = name => require('../dist/models/' + name + '.model').default;

test('only the owner can publish and revoke a private outline', async t => {
  let token;
  const query = result => ({select: () => result, sort: () => query(result)});
  t.mock.method(model('User'), 'findById', id => ({_id:id}));
  t.mock.method(model('Roadmap'), 'findOneAndUpdate', (filter, update) => {
    if (filter.user !== 'owner') return null;
    token = update.$set?.shareToken;
    return {};
  });
  t.mock.method(model('Roadmap'), 'findOne', filter =>
    query(token && filter.shareToken === token ? {goal:'Study',user:'private',_id:'r'} : null));
  t.mock.method(model('Phase'), 'find', () => query([{_id:'p',title:'Basics'}]));
  t.mock.method(model('Milestone'), 'find', () => ({select: () => ({
    sort: () => [{phase:{equals:id=>id==='p'},title:'Read',notes:'secret',isCompleted:true}],
  })}));
  const server = app.listen(0,'127.0.0.1');
  await require('node:events').once(server, 'listening');
  t.after(() => server.close());
  const url = 'http://127.0.0.1:' + server.address().port + '/api/v1/roadmaps/';
  const publish = (id,enabled) => fetch(url+'r/share',{method:'PATCH',
    headers:{'Content-Type':'application/json',Authorization:'Bearer '+jwt.sign({id},process.env.JWT_SECRET)},
    body:JSON.stringify({enabled})});
  assert.equal((await publish('other',true)).status,404);
  const link = (await (await publish('owner',true)).json()).token;
  assert.match(link,/^[a-f0-9]{64}$/);
  const read = () => fetch(url+'shared/'+link);
  assert.deepEqual(await (await read()).json(),{data:{goal:'Study',phases:[{title:'Basics',titles:['Read']}]}});
  assert.equal((await publish('other',false)).status,404);
  assert.equal((await read()).status,200);
  await publish('owner',false);
  assert.equal((await read()).status,404);
});
