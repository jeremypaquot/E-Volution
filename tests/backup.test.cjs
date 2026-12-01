const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const {webcrypto}=require('node:crypto');
const source=fs.readFileSync(require('node:path').join(__dirname,'../static/app.js'),'utf8');
const backupSource=source.slice(source.indexOf('const BACKUP_REPOSITORY='),source.indexOf('function renderProfile()'));

function setup({status=201,isPrivate=true,rpcError=null}={}){
  const elements=new Map();
  const element=id=>{if(!elements.has(id))elements.set(id,{hidden:false,disabled:false,value:'',textContent:'',focus(){this.focused=true}});return elements.get(id)};
  const panel=element('#adminBackup');
  Object.defineProperty(panel,'innerHTML',{set(html){this.html=html},get(){return this.html}});
  const calls=[],notices=[],downloads=[];
  let rpcCount=0;
  const payload={created_at:'2026-12-01T14:00:00.000Z',profiles:[{display_name:'Jérémy 🏃',id:'example'}],measurements:[{weight:80}]};
  const context=vm.createContext({
    user:{id:'admin'},ADMIN_USER_ID:'admin',
    $:element,document:{querySelectorAll:()=>[element('#manualBackup'),element('#githubBackup')],createElement:()=>({click(){downloads.push(this.download)}})},
    db:{rpc:async name=>{assert.equal(name,'create_manual_backup');rpcCount++;return {data:payload,error:rpcError}}},
    message:(id,text,kind)=>notices.push({text,kind}),
    fetch:async(url,options)=>{calls.push({url,options});return options.method==='PUT'?{ok:status<300,status,json:async()=>({})}:{ok:true,json:async()=>({private:isPrivate})}},
    Blob,TextEncoder,AbortSignal,crypto:webcrypto,btoa:value=>Buffer.from(value,'binary').toString('base64'),
    URL:{createObjectURL:()=> 'blob:test',revokeObjectURL(){}},setTimeout:fn=>fn(),
  });
  vm.runInContext(backupSource,context);
  vm.runInContext('githubBackupToken="test-token"',context);
  return {context,calls,notices,downloads,elements,payload,rpcCount:()=>rpcCount,run:code=>vm.runInContext(code,context)};
}

test('admin button appears immediately below download and token form submits',async()=>{
  const s=setup();s.run('githubBackupToken="";renderBackup()');
  const html=s.elements.get('#adminBackup').html;
  assert.ok(html.indexOf('id="manualBackup"')<html.indexOf('id="githubBackup"'));
  await s.elements.get('#githubBackup').onclick();
  assert.equal(s.elements.get('#githubBackupToken').focused,true);
  s.elements.get('#githubBackupToken').value=' test-token ';
  await s.elements.get('#githubBackupForm').onsubmit({preventDefault(){}});
  assert.equal(s.elements.get('#githubBackupToken').value,'');
  assert.equal(s.calls.length,2);
});

test('uploads complete UTF-8 JSON to private repository without overwriting prior files',async()=>{
  const s=setup();await s.run('createGithubBackup()');await s.run('createGithubBackup()');
  const writes=s.calls.filter(call=>call.options.method==='PUT');
  assert.equal(writes.length,2);assert.notEqual(writes[0].url,writes[1].url);
  assert.match(writes[0].url,/Porgression-svg\/contents\/sauvegardes\/e-volution-sauvegarde-/);
  const body=JSON.parse(writes[0].options.body);
  assert.deepEqual(JSON.parse(Buffer.from(body.content,'base64').toString('utf8')),{version:1,...s.payload});
  assert.equal(body.sha,undefined);assert.equal(body.branch,undefined);
  assert.equal(writes[0].options.headers.Authorization,'Bearer test-token');
  assert.ok(!JSON.stringify(body).includes('test-token'));
  assert.equal(s.downloads.length,0);assert.match(s.notices.at(-1).text,/JSON sauvegardé/);
  assert.equal(s.run('backupBusy'),false);
});

test('public destination refuses backup before reading any user data',async()=>{
  const s=setup({isPrivate:false});await s.run('createGithubBackup()');
  assert.equal(s.rpcCount(),0);assert.equal(s.calls.length,1);
  assert.match(s.notices.at(-1).text,/doit être privé/);
});

test('expired token is cleared and failure restores buttons',async()=>{
  const s=setup({status:401});await s.run('createGithubBackup()');
  assert.equal(s.run('githubBackupToken'),'');assert.equal(s.run('backupBusy'),false);
  assert.match(s.notices.at(-1).text,/invalide ou expiré/);
  assert.equal(s.elements.get('#githubBackup').disabled,false);
});

test('RPC error prevents upload and manual download recovers from thrown error',async()=>{
  const s=setup({rpcError:{message:'Refus serveur'}});await s.run('createGithubBackup()');
  assert.equal(s.calls.length,1);assert.match(s.notices.at(-1).text,/Refus serveur/);
  s.context.db.rpc=async()=>{throw new Error('Connexion coupée')};
  await s.run('createManualBackup()');assert.equal(s.run('backupBusy'),false);
  assert.equal(s.downloads.length,0);assert.match(s.notices.at(-1).text,/Connexion coupée/);
});

test('non-admin and repeated clicks cannot trigger uploads',async()=>{
  const s=setup();s.run('user={id:"other"};renderBackup()');
  await s.run('createGithubBackup()');await s.run('createManualBackup()');
  assert.equal(s.calls.length,0);assert.equal(s.rpcCount(),0);
  assert.equal(s.elements.get('#adminBackup').hidden,true);
  const admin=setup();await Promise.all([admin.run('createGithubBackup()'),admin.run('createGithubBackup()')]);
  assert.equal(admin.rpcCount(),1);
});

test('logout during repository check prevents reading or uploading backup',async()=>{
  const s=setup();s.context.fetch=async()=>{s.run('user=null;githubBackupToken=""');return {ok:true,json:async()=>({private:true})}};
  await s.run('createGithubBackup()');assert.equal(s.rpcCount(),0);assert.equal(s.run('backupBusy'),false);
});

test('manual download retains the original JSON format and dated filename',async()=>{
  const s=setup();await s.run('createManualBackup()');
  assert.deepEqual(s.downloads,['e-volution-sauvegarde-2026-12-01T14-00-00-000Z.json']);
  assert.equal(s.rpcCount(),1);assert.equal(s.calls.length,0);
});
