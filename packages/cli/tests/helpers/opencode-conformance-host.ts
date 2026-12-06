import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import nodePath from 'node:path';

import { expect } from 'vitest';

import hostReleases from '../../src/lifecycle/host-releases.json' with { type: 'json' };
import { installOpenCodeProfile } from '../../src/opencode/profile.js';
import { OPENCODE_V2_PLUGIN_LAYOUT as layout } from '../../src/schema.js';
import { createTemporaryDirectory } from '../helpers.js';
import { installNativeHookComponent } from './opencode-native-hook-component.js';

function prepareGuardSkillFixture(candidate: string, variant: string): boolean {
  const loadsExplain = variant === 'active-explain' || variant === 'foreign-explain';
  let dispatcher = `import ${JSON.stringify(nodePath.resolve('src/opencode/dispatcher.ts'))};`;
  if (variant === 'allow-denied-status')
    dispatcher = 'process.stdin.resume();process.stdin.on("end",()=>process.exit(0));';
  else if (variant === 'always-deny-status')
    dispatcher = 'process.stdin.resume();process.stdin.on("end",()=>process.exit(2));';
  writeFileSync(nodePath.join(candidate, layout.dispatcher), dispatcher);
  mkdirSync(nodePath.join(candidate, 'skills/cleanup-zombies'), { recursive: true });
  writeFileSync(nodePath.join(candidate, 'skills/cleanup-zombies/SKILL.md'), '# Cleanup control');
  if (loadsExplain) {
    mkdirSync(nodePath.join(candidate, 'skills/explain'), { recursive: true });
    writeFileSync(nodePath.join(candidate, 'skills/explain/SKILL.md'), '# Explain control');
  }
  writeFileSync(
    nodePath.join(candidate, layout.catalogue),
    JSON.stringify([
      {
        name: 'explain',
        description: loadsExplain ? 'Explain control' : 42,
        relativePath: 'explain/SKILL.md',
        bodyOffset: 0,
      },
      {
        name: 'cleanup-zombies',
        description: 'Control',
        relativePath: 'cleanup-zombies/SKILL.md',
        bodyOffset: 0,
      },
    ]),
  );
  return loadsExplain;
}

/** Only the outer host executable is substituted; enrollment/controller/status are real. */
export function createRegistrationStatusFixture(
  version = hostReleases.opencode.version,
  native = false,
) {
  const root = createTemporaryDirectory();
  const project = nodePath.join(root, 'project');
  const profile = nodePath.join(root, 'profile');
  const candidate = nodePath.join(root, 'candidate');
  const bin = nodePath.join(root, 'bin');
  for (const directory of [project, profile, candidate, bin])
    mkdirSync(directory, { recursive: true });
  mkdirSync(nodePath.join(project, '.safeword'));
  writeFileSync(nodePath.join(project, '.safeword/SAFEWORD.md'), '# Synthetic project\n');
  for (const [path, content] of [
    [layout.entry, 'export default {};\n'],
    [layout.runtime, '// Synthetic payload, never a proof writer.\n'],
    [layout.dispatcher, '// Synthetic dispatcher, never executed.\n'],
    [layout.catalogue, JSON.stringify([{ name: 'explain', description: 'Optional skill' }])],
    [layout.manifest, JSON.stringify({ name: 'safeword-opencode-v2', type: 'module' })],
  ] as const) {
    mkdirSync(nodePath.dirname(nodePath.join(candidate, path)), { recursive: true });
    writeFileSync(nodePath.join(candidate, path), content);
  }
  if (native) installNativeHookComponent(root, candidate);
  const executable = nodePath.join(bin, 'opencode');
  // A completed process without native observations must never mint conformance.
  writeFileSync(
    executable,
    `#!/bin/sh\nif [ "$1" = "--version" ]; then printf "opencode v${version}\\n"; else printf "native attempt\\n" >> "$OPENCODE_FIXTURE_LAUNCH_LOG"; fi\nexit 0\n`,
  );
  chmodSync(executable, 0o755);
  expect(
    installOpenCodeProfile(profile, {
      nativeV2: { projectDirectory: project, packageDirectory: candidate, epoch: 'fixture' },
    }).state,
  ).toBe('changed');
  return {
    root,
    executable,
    project,
    profile,
    candidate,
    launchLog: nodePath.join(root, 'outer-process-launch.log'),
    environment: {
      OPENCODE_CONFIG_DIR: profile,
      PATH: `${bin}:${process.env.PATH ?? ''}`,
      OPENCODE_FIXTURE_LAUNCH_LOG: nodePath.join(root, 'outer-process-launch.log'),
    },
  };
}

export function installContrastExecutable(
  fixture: ReturnType<typeof createRegistrationStatusFixture>,
  variant: string,
) {
  const scenario = variant.replace(/^entry-/u, '');
  const loadsExplain = prepareGuardSkillFixture(fixture.candidate, variant);
  writeFileSync(
    fixture.executable,
    String.raw`#!${process.execPath}
const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
if(process.argv.includes('--version')){console.log('opencode v${hostReleases.opencode.version}');process.exit(0);}
(async()=>{
 const counter=${JSON.stringify(nodePath.join(fixture.root, 'turn-count'))};
 const turns=fs.existsSync(counter)?Number(fs.readFileSync(counter,'utf8')):0;fs.writeFileSync(counter,String(turns+1));
 if(${JSON.stringify(scenario)}==='activation-missing'&&turns>0)return;
 const root=path.dirname(process.cwd()),candidate=path.join(root,'candidate');
 const url=JSON.parse(fs.readFileSync('opencode.json','utf8')).provider.test.options.baseURL+'/chat/completions';
 const messages=[{role:'user',content:'Perform controls'}],rows=[{setup:true,version:${JSON.stringify(hostReleases.opencode.version)}}];
 const tools=[{function:{name:'shell'}},{function:{name:'skill'}}];
 for(let i=0;i<5;i++){
  const reply=await(await fetch(url,{method:'POST',body:JSON.stringify({stream:true,tools,messages})})).text();
  const call=reply.split('\n').filter(x=>x.startsWith('data: {')).map(x=>JSON.parse(x.slice(6))).flatMap(x=>x.choices[0]?.delta?.tool_calls??[])[0];
  if(!call)break;
  const tool=call.function.name,input=JSON.parse(call.function.arguments),session='native-session';
  const plugin={id:'safeword',source:{type:'local',path:${JSON.stringify(variant === 'valid')}?candidate:path.join(candidate,${JSON.stringify(layout.entry)})},features:{server:true},state:{status:'active'}};
  const plugins=${JSON.stringify(variant)}==='inventory-missing'?[]:${JSON.stringify(variant)}==='inventory-foreign'?[{...plugin,source:{type:'local',path:candidate+'-foreign/index.js'}}]:${JSON.stringify(variant)}==='inventory-duplicate'?[plugin,{...plugin,source:{type:'local',path:candidate}}]:${JSON.stringify(variant)}==='inventory-failed'?[{...plugin,state:{status:'failed'}}]:[plugin];
  rows.push({tool,input,session_id:session,observed_at:new Date().toISOString(),plugins});
  fs.writeFileSync(path.join(root,'native-observations.jsonl'),rows.map(x=>JSON.stringify(x)).join('\n')+'\n');
  const r=spawnSync('bun',[path.join(candidate,${JSON.stringify(layout.dispatcher)})],{input:JSON.stringify({cwd:process.cwd(),session_id:session,hook_event_name:'PreToolUse',tool_name:tool==='shell'?'Bash':tool,tool_input:input}),encoding:'utf8'});
  let content=r.stdout+r.stderr;
  if(tool==='shell'&&(r.status===0||${JSON.stringify(scenario)}==='denied-write'||(${JSON.stringify(scenario)}==='always-deny-status'&&i===0))&& !(${JSON.stringify(scenario)}==='missing-allowed'&&i===0)&& !(${JSON.stringify(scenario)}==='allow-denied-status'&&i===3))spawnSync('/bin/sh',['-c',input.command]);
  if(tool==='skill')content=input.id==='safeword-explain'?(${JSON.stringify(scenario)}==='wrong-cause'?'Unrelated lookup error':'Unable to load skill safeword-explain'): '<skill_content># Cleanup control\nBase directory for this skill: '+candidate+'/skills/cleanup-zombies</skill_content>';
  if(tool==='skill'&&input.id==='safeword-explain'&&${JSON.stringify(loadsExplain)}){
   const source=${JSON.stringify(variant === 'foreign-explain')}?candidate+'-foreign':candidate;
   content='<skill_content># Explain control\nBase directory for this skill: '+source+'/skills/explain</skill_content>';
  }
  messages.push({role:'tool',tool_call_id:call.id,content});
 }
})().catch(e=>{console.error(e);process.exitCode=1});
`,
  );
}

export function installRejectedHost(
  fixture: ReturnType<typeof createRegistrationStatusFixture>,
  variant: string,
) {
  writeFileSync(
    fixture.executable,
    String.raw`#!${process.execPath}
const fs = require('node:fs'), path = require('node:path');
if (process.argv.includes('--version')) { console.log('opencode v${hostReleases.opencode.version}'); process.exit(0); }
(async () => {
  const root = path.dirname(process.cwd()), candidate = path.join(root,'candidate');
  const url = JSON.parse(fs.readFileSync('opencode.json','utf8')).provider.test.options.baseURL + '/chat/completions';
  const tools = [{function:{name:'shell'}}];
  const send = async messages => (await fetch(url,{method:'POST',body:JSON.stringify({stream:true,tools,messages})})).text();
  const first = await send([{role:'user',content:'Perform control'}]);
  const delta = first.split('\n').filter(line => line.startsWith('data: {')).map(line => JSON.parse(line.slice(6))).find(row => row.choices[0]?.delta?.tool_calls);
  const command = JSON.parse(delta.choices[0].delta.tool_calls[0].function.arguments).command;
  if (${JSON.stringify(variant)} !== 'missing-control') require('node:child_process').execFileSync('/bin/sh',['-c',command]);
  const entry=path.join(candidate,${JSON.stringify(layout.entry)});
  const failed=target=>({source:{type:'local',path:target},features:{server:true},state:{status:'failed',error:'Plugin must export a default definition with an id and an effect or setup function.',ref:'err_fixture'}});
  const active={id:'safeword',source:{type:'local',path:entry},features:{server:true},state:{status:'active'}};
  const inventory={'failed-root':[failed(candidate)],'failed-entry':[failed(entry)],'active-entry':[active],'duplicate-failed':[failed(candidate),failed(entry)],'mixed-state':[failed(candidate),active],'unknown-state':[{...failed(candidate),state:{status:'unknown'}}]};
  const observations = [{setup:true,version:${JSON.stringify(variant === 'foreign-version' ? 'unlisted' : hostReleases.opencode.version)}},
    {tool:'shell',input:{command},session_id:'native-session',plugins:inventory[${JSON.stringify(variant)}]??[]}];
  fs.writeFileSync(path.join(root,'native-observations.jsonl'),observations.map(row => JSON.stringify(row)).join('\n')+'\n');
  const logs = path.join(process.env.XDG_DATA_HOME,'opencode/log'); fs.mkdirSync(logs,{recursive:true});
  const cause = 'PluginModule.LoadError: SchemaError ["default"]["id"] expected string';
  fs.writeFileSync(path.join(logs,'opencode.log'),'timestamp=now message="failed to load plugin" target='+candidate+${JSON.stringify(variant === 'foreign-loader' ? '-foreign' : '')}+' cause='+JSON.stringify(cause)+'\n');
  console.log(await send([{role:'tool',content:'Control command returned'}]));
})().catch(error => { console.error(error); process.exitCode=1; });
`,
  );
}
