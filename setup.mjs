import {randomBytes} from 'node:crypto';
import {readFileSync,writeFileSync,existsSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('.',import.meta.url)));
if (!existsSync('backend/.env')) {
  const config = readFileSync('backend/.env.example','utf8')
    .replace('JWT_SECRET=', 'JWT_SECRET=' + randomBytes(48).toString('hex'));
  writeFileSync('backend/.env',config,{flag:'wx',mode:0o600});
}
for (const cwd of ['backend','frontend']) {
  execFileSync('npm',['ci','--include=dev'],{cwd,stdio:'inherit',shell:process.platform==='win32'});
}
console.log('Start MongoDB, then run npm start --prefix backend and npm run dev --prefix frontend in separate terminals.');
