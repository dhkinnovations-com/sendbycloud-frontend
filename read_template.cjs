const fs = require('fs');
const path = require('path');

const htmlPath = path.join(__dirname, 'SendByCloud Login (Left Card).standalone-v2.html');
const html = fs.readFileSync(htmlPath, 'utf8');

const match = html.match(/<script type="__bundler\/template">\s*"(.*?)"\s*<\/script>/s);
if (match) {
    const templateStr = JSON.parse('"' + match[1] + '"');
    fs.writeFileSync(path.join(__dirname, 'login_extracted_template.html'), templateStr);
    console.log("Saved template");
} else {
    console.log("Not found");
}
