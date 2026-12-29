// Offline launch wrapper. Pass the audited CLI entry path, then draft or delivery.
const fs = require('node:fs');
const path = require('node:path');
const {spawnSync} = require('node:child_process');
const [bin, mode] = process.argv.slice(2);
if (!bin || !['draft', 'delivery', 'lint'].includes(mode)) {
  throw Error('Expected path to hyperframes.mjs and draft, delivery or lint');
}
const cli = path.resolve(bin);
const meta = JSON.parse(fs.readFileSync(path.join(path.dirname(cli), '../package.json'),'utf8'));
if (meta.name !== 'hyperframes' || meta.version !== '0.10.46') throw Error('Use audited HyperFrames 0.10.46');
const cwd = path.resolve(__dirname,'../../data/killtest/finale');
const safe = /^(path|pathext|programfiles(?:\(x86\))?|commonprogramfiles|appdata|localappdata|windir|systemdrive|systemroot|temp|tmp|userprofile|username|homedrive|homepath|programdata|comspec|number_of_processors|processor_architecture|public|allusersprofile|home|lang|tmpdir)$/i;
const env = Object.fromEntries(Object.entries(process.env).filter(([key])=>safe.test(key)));
Object.assign(env, {
  NO_UPDATE_NOTIFIER:'1', DO_NOT_TRACK:'1',
  HYPERFRAMES_NO_TELEMETRY:'1', HYPERFRAMES_NO_UPDATE_CHECK:'1',
  HYPERFRAMES_NO_AUTO_INSTALL:'1', HYPERFRAMES_SKIP_SKILLS:'1',
  npm_config_offline:'true', npm_config_ignore_scripts:'true'
});
const draft = mode === 'draft';
const output = path.join(cwd,draft?'rough.mp4':'picture.mp4');
const result=spawnSync(process.execPath,mode==='lint'?[cli,'lint','film']:[
  cli,'render','film','--fps',draft?'6':'30','--quality',mode,
  ...(draft?[]:['--max-bitrate','16M']),
  '--keyframe-interval','2','--workers','2','--output',output
],{env,cwd,stdio:'inherit'});
process.exitCode = result.status ?? 1;
