import {readdirSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
for(const dir of ['server','public','scripts'])for(const name of readdirSync(dir)){
 if(/\.(mjs|js)$/.test(name)&&name!=='check.mjs')execFileSync(process.execPath,['--check',`${dir}/${name}`],{stdio:'inherit'});
}
console.log('JavaScript-Syntax geprüft.');
