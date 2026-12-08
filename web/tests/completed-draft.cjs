const fs=require('node:fs'),path=require('node:path'),Module=require('node:module'),ts=require('typescript'),assert=require('node:assert/strict');
const resolve=Module._resolveFilename;Module._resolveFilename=function(n,...args){return resolve.call(this,n.startsWith('@/')?path.join(process.cwd(),'src',n.slice(2)):n,...args)};
Module._extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const store=new Map();global.window={};global.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)};
let data=[],error=null,filters={};const query={select(){return this},eq(k,v){filters[k]=v;return this},not(){return this},then(ok){return Promise.resolve({data,error}).then(ok)}};
const load=Module._load;Module._load=function(n,...args){if(n==='@/lib/supabase/client')return {createClient:()=>({auth:{getUser:async()=>({data:{user:{id:'u1'}}})},from:()=>query})};return load.call(this,n,...args)};
const {saveDraft,loadDraft}=require('../src/lib/sessionDraft');const {verifiedDraft}=require('../src/lib/verifiedDraft');
const draft={dayId:'a',dayName:'NT Bro · Shoulders & Calves',startedAt:1700000000000,savedAt:0,setsByExercise:{ex:[{completed:true,weight:'20',reps:'12',setNumber:1}]},notes:{},nameOverrides:{}};
(async()=>{
saveDraft(draft);data=[];assert.ok(await verifiedDraft('a'));assert.ok(loadDraft('a'));
data=[{id:'done',set_logs:[]}];assert.ok(await verifiedDraft('a'));
data=[{id:'done',set_logs:[{is_completed:true}]}];error={message:'offline'};assert.ok(await verifiedDraft('a'));error=null;
assert.equal(await verifiedDraft('a'),null);assert.equal(loadDraft('a'),null);assert.equal(filters.started_at,new Date(draft.startedAt).toISOString());assert.equal(filters.user_id,'u1');
saveDraft(draft,'2026-12-07');assert.ok(await verifiedDraft('a','2026-12-07'));
const logger=fs.readFileSync('src/app/(app)/train/[dayId]/WorkoutLogger.tsx','utf8');
assert.match(logger,/!draftReady \|\| closedDraftRef\.current/);assert.doesNotMatch(logger,/s\.completed \|\| s\.reps !== ""/);
assert.match(logger,/closedDraftRef\.current = false;\s*if \(snap\)/);assert.ok((logger.match(/closedDraftRef\.current = true;\s*clearDraft/g)||[]).length>=5);
console.log('Completed draft regression: confirmed cleanup, unfinished/offline/backfill preservation, terminal autosave guards passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
