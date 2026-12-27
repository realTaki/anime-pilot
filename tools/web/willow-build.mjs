// Use the same standalone host aliases as the pilot, never a Clay SDK or service.
import {build} from 'esbuild';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';import {join} from 'node:path';import {spawnSync} from 'node:child_process';
const root=fileURLToPath(new URL('../../',import.meta.url));const dist=join(root,'dist');await mkdir(dist,{recursive:true});
const cli=process.argv[2],browser=!cli,opts={tsconfigRaw:{compilerOptions:{target:"ES2022"}},bundle:true,absWorkingDir:root,loader:{'.png':'dataurl'},logLevel:'warning',plugins:[{name:'willow-standalone',setup(ctx){for(const [filter,file] of [[/^clay$/,'compat.ts'],[/^clay\/modeling$/,'modeling.ts'],[/^\.\/shader-host$/,'shader-host.ts']])ctx.onResolve({filter},()=>({path:join(root,'web',file)}));}}]};
if(browser){
 const v=await build({...opts,entryPoints:['web/willow-view.ts'],write:false,minify:true,format:'iife',target:'es2020',legalComments:'inline'});
 const txt=await readFile(join(root,'web/willow.html'),'utf8');
 const notices=await Promise.all(['LICENSE','node_modules/three/LICENSE','node_modules/three-bvh-csg/LICENSE','node_modules/three-mesh-bvh/LICENSE'].map(n=>readFile(join(root,n),'utf8')));
 await writeFile(join(dist,'willow-wardrobe.html'),txt.replace('<!-- bundle -->',()=>'<script>'+v.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')+'</script><template id="licenses">'+notices.join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')+'</template>'));
}else{const js=join(dist,'willow-check.mjs');await build({...opts,entryPoints:['tools/web/willow-check.ts'],outfile:js,format:'esm',platform:'node',target:'node20'});process.exitCode=spawnSync(process.execPath,[js,cli],{cwd:root,stdio:'inherit'}).status??1;}
