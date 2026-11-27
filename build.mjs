import { mkdir, cp } from 'node:fs/promises';
await mkdir('dist',{recursive:true});
for (const path of ['index.html','app.js','ta.js','style.css','assets','data']) {
  await cp(path,'dist/'+path,{recursive:true});
}
