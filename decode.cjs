const fs = require('fs');
const zlib = require('zlib');

const html = fs.readFileSync('./SendByCloud Audio Player.html', 'utf8');
const match = html.match(/<script type="__bundler\/manifest">\s*(\{.*?\})\s*<\/script>/s);

if (match) {
    const manifest = JSON.parse(match[1]);
    let index = 0;
    for (const key in manifest) {
        const item = manifest[key];
        if (item.data) {
            const buf = Buffer.from(item.data, 'base64');
            const unzipped = item.compressed ? zlib.gunzipSync(buf) : buf;
            const ext = item.mime === 'text/javascript' ? 'js' : item.mime === 'text/css' ? 'css' : 'txt';
            fs.writeFileSync(`./extracted_${index}.${ext}`, unzipped);
            console.log(`Saved extracted_${index}.${ext}`);
            index++;
        }
    }
} else {
    console.log('No manifest found');
}
