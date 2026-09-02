const fs = require('fs');
const path = '/Users/zeeshan/Desktop/Desktop/Clients/sendbycloud/untitled folder/sbc-backend-error/controllers/auth/googleDrive.js';
let content = fs.readFileSync(path, 'utf8');

content = content.replace("fields: 'user(emailAddress)'", "fields: 'user(emailAddress, displayName)'");
content = content.replace("let email = null;", "let email = null;\n        let displayName = null;");
content = content.replace("email = about.data?.user?.emailAddress || null;", "email = about.data?.user?.emailAddress || null;\n                displayName = about.data?.user?.displayName || null;");
content = content.replace("email\n        });", "email,\n            displayName\n        });");

fs.writeFileSync(path, content);
console.log('Patched googleDrive.js');
