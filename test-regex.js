import fs from 'fs';

const componentSrc = fs.readFileSync('./src/features/info/pages/SendLargeFiles.jsx', 'utf-8');
const helmetMatch = componentSrc.match(/<Helmet>([\s\S]*?)<\/Helmet>/);
if (helmetMatch) {
  const headInject = helmetMatch[1].replace(/\{JSON\.stringify\(([\s\S]*?)\)\}/g, (match, p1) => {
     try {
        return JSON.stringify(eval('(' + p1 + ')'));
     } catch(e) {
        return '';
     }
  });
  console.log(headInject);
}
