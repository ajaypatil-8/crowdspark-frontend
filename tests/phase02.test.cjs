// Run with: node --test tests/phase02.test.cjs (after npm ci).
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const ts=require('typescript');
function load(file){const js=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const module={exports:{}};new Function('module','exports','require',js)(module,module.exports,require);return module.exports;}
const nav=load('src/lib/creator-navigation.ts');
test('creator destinations depend on verified role and KYC status',()=>{
 assert.equal(nav.creatorDestination(null),'/dashboard/become-creator');
 assert.equal(nav.creatorDestination({roles:['BACKER'],kycStatus:'NOT_SUBMITTED'}),'/dashboard/become-creator');
 assert.equal(nav.creatorDestination({roles:['CREATOR'],kycStatus:'PENDING_APPROVAL'}),'/dashboard/become-creator');
 assert.equal(nav.creatorDestination({roles:['CREATOR'],kycStatus:'APPROVED'}),'/dashboard/my-campaigns');
 assert.equal(nav.creatorDestination({roles:['ADMIN']}),'/admin');
});
test('return destinations preserve a plan but reject external redirects',()=>{
 const next='/dashboard/plan?plan=pro-creator&billing=annual';assert.equal(nav.safeNext(next),next);assert.equal(nav.loginHref(next),'/login?next='+encodeURIComponent(next));
 for(const bad of ['https://evil.example','//evil.example','/\\evil.example','/dashboard/../../login','/login','javascript:alert(1)','/dashboard\n'])assert.equal(nav.safeNext(bad),'/dashboard');
});
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
test('concurrent refresh calls share one request and unwrap the API response',async()=>{
 global.window={};global.localStorage=storage();const api=load('src/lib/api.ts');api.tokenStorage.set('old-access','old-refresh');let refreshes=0;
 global.fetch=async url=>{assert.match(url,/\/auth\/refresh/);refreshes++;await new Promise(r=>setTimeout(r,15));return Response.json({success:true,data:{accessToken:'new-access',refreshToken:'new-refresh'}});};
 const results=await Promise.all([api.refreshSession(),api.refreshSession(),api.refreshSession()]);assert.deepEqual(results,[true,true,true]);assert.equal(refreshes,1);assert.equal(api.tokenStorage.getAccess(),'new-access');assert.equal(api.tokenStorage.getRefresh(),'new-refresh');
});
test('concurrent protected requests retry after one refresh',async()=>{
 global.window={};global.localStorage=storage();const api=load('src/lib/api.ts');api.tokenStorage.set('old','refresh');let refreshes=0;
 global.fetch=async (url,options)=>{if(url.includes('/auth/refresh?')){refreshes++;await new Promise(r=>setTimeout(r,10));return Response.json({success:true,data:{accessToken:'new',refreshToken:'next'}});}if(options.headers.Authorization==='Bearer old')return Response.json({message:'expired'},{status:401});assert.equal(options.headers.Authorization,'Bearer new');return Response.json({success:true,data:[]});};
 assert.deepEqual(await Promise.all([api.savedApi.getSaved(),api.backerApi.backedProjects()]),[[],[]]);assert.equal(refreshes,1);
});
test('logout during refresh cannot restore an old session',async()=>{
 global.window={};global.localStorage=storage();const api=load('src/lib/api.ts');api.tokenStorage.set('old','refresh');global.fetch=async()=>{await new Promise(r=>setTimeout(r,10));return Response.json({success:true,data:{accessToken:'new',refreshToken:'next'}});};const pending=api.refreshSession();api.tokenStorage.clear();assert.equal(await pending,false);assert.equal(api.tokenStorage.getAccess(),null);
});
test('creator OTP routes use current API version and accept plain text',async()=>{
 global.window={};global.localStorage=storage();const api=load('src/lib/api.ts');api.tokenStorage.set('a','r');const calls=[];global.fetch=async(url,options)=>{calls.push([url,options]);return new Response('OTP verified',{headers:{'content-type':'text/plain'}});};assert.equal(await api.creatorApi.sendOtp(),'OTP verified');assert.equal(await api.creatorApi.verifyOtp('123456'),'OTP verified');assert.match(calls[0][0],/\/api\/v1\/creator\/send-otp$/);assert.match(calls[1][0],/\/api\/v1\/creator\/verify-otp$/);assert.equal(calls[1][1].headers.Accept,'text/plain');assert.deepEqual(JSON.parse(calls[1][1].body),{otp:'123456'});
});
test('explore uses category ID and a separate keyword',async()=>{
 global.window={};global.localStorage=storage();const api=load('src/lib/api.ts');global.fetch=async(url)=>{const u=new URL(url);assert.equal(u.searchParams.get('categoryId'),'7');assert.equal(u.searchParams.get('keyword'),'solar');assert.equal(u.searchParams.get('sort'),'ENDING_SOON');assert.equal(u.searchParams.get('minGoal'),'50000');assert.equal(u.searchParams.get('maxGoal'),'500000');return Response.json({success:true,data:{content:[],totalElements:0,totalPages:0}});};await api.exploreApi.search({categoryId:7,keyword:'solar',sort:'ENDING_SOON',size:12,minGoal:50000,maxGoal:500000});
});
