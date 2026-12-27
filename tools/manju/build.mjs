import {build} from 'esbuild';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
const args={entryPoints:['reference/manju/viewer.mjs'],tsconfigRaw:{compilerOptions:{}},bundle:true,format:'iife',minify:true,write:false};
const js=(await build(args)).outputFiles[0].text.replaceAll('</script','<\\/script');
await mkdir('dist/manju',{recursive:true});
const tpl=await readFile('reference/manju/viewer.html','utf8');
await writeFile('dist/manju/index.html',tpl.replace('/*BOOT*/',()=>js));
