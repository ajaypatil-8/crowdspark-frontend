// Run with: node --test tests/phase02.test.cjs tests/phase1.test.cjs (after npm ci).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
function load(file){const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const module={exports:{}};new Function('module','exports','require',js)(module,module.exports,require);return module.exports;}
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
function setNavigator(value){Object.defineProperty(globalThis,'navigator',{value,configurable:true});}
// Minimal Web Locks stand-in: one holder at a time, like the browser across tabs.
function lockManager(){let tail=Promise.resolve();return {request:(_name,run)=>{const result=tail.then(()=>run());tail=result.catch(()=>{});return result;}};}
function fakeRefresh(counter){return async()=>{counter.n++;await new Promise(r=>setTimeout(r,10));return Response.json({success:true,data:{accessToken:'a'+counter.n,refreshToken:'r'+counter.n}});};}

test('two tabs refreshing together send the old refresh token only once',async()=>{
 global.window={};global.localStorage=storage();setNavigator({locks:lockManager()});
 const tabA=load('src/lib/api.ts'),tabB=load('src/lib/api.ts');tabA.tokenStorage.set('a0','r0');const calls={n:0};global.fetch=fakeRefresh(calls);
 assert.deepEqual(await Promise.all([tabA.refreshSession(),tabB.refreshSession()]),[true,true]);
 assert.equal(calls.n,1);assert.equal(tabB.tokenStorage.getRefresh(),'r1');
});
test('a tab waiting for the lock does not restore a logged-out session',async()=>{
 global.window={};global.localStorage=storage();const locks=lockManager();setNavigator({locks});
 const api=load('src/lib/api.ts');api.tokenStorage.set('a0','r0');const calls={n:0};global.fetch=fakeRefresh(calls);
 locks.request('other-tab',async()=>{api.tokenStorage.clear();});
 assert.equal(await api.refreshSession(),false);assert.equal(calls.n,0);
});
test('refresh still works where Web Locks are unavailable',async()=>{
 global.window={};global.localStorage=storage();setNavigator({});
 const api=load('src/lib/api.ts');api.tokenStorage.set('a0','r0');const calls={n:0};global.fetch=fakeRefresh(calls);
 assert.equal(await api.refreshSession(),true);assert.equal(calls.n,1);
});
