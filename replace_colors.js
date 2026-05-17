const fs = require('fs');
const path = require('path');

const directory = './src';

const replacements = [
    { regex: /bg-\[#2b3a8c\]/g, replacement: 'bg-[#2e3d8e]' },
    { regex: /bg-\[#2e3e8e\]/g, replacement: 'bg-[#2e3d8e]' },
    { regex: /bg-\[#3b82f6\]/g, replacement: 'bg-[#2e3d8e]' },
    { regex: /bg-blue-600/g, replacement: 'bg-[#2e3d8e]' },
    
    { regex: /hover:bg-\[#1e2a6a\]/g, replacement: 'hover:bg-[#1f295e]' },
    { regex: /hover:bg-blue-700/g, replacement: 'hover:bg-[#1f295e]' },
    { regex: /hover:bg-blue-600/g, replacement: 'hover:bg-[#1f295e]' },

    { regex: /text-\[#2b3a8c\]/g, replacement: 'text-[#2e3d8e]' },
    { regex: /text-\[#2e3e8e\]/g, replacement: 'text-[#2e3d8e]' },
    { regex: /text-\[#3b82f6\]/g, replacement: 'text-[#2e3d8e]' },
    { regex: /text-blue-600/g, replacement: 'text-[#2e3d8e]' },

    { regex: /border-\[#2b3a8c\]/g, replacement: 'border-[#2e3d8e]' },
    { regex: /border-\[#3b82f6\]/g, replacement: 'border-[#2e3d8e]' },
    { regex: /border-blue-600/g, replacement: 'border-[#2e3d8e]' },

    { regex: /ring-\[#2b3a8c\]/g, replacement: 'ring-[#2e3d8e]' },
    { regex: /shadow-\[#2b3a8c\]/g, replacement: 'shadow-[#2e3d8e]' },
    { regex: /decoration-\[#2b3a8c\]/g, replacement: 'decoration-[#2e3d8e]' },
    
    { regex: /from-blue-500/g, replacement: 'from-[#2e3d8e]' },
    { regex: /to-indigo-500/g, replacement: 'to-[#1f295e]' },
];

function walkDir(dir) {
    let files = fs.readdirSync(dir);
    for (let file of files) {
        let fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            walkDir(fullPath);
        } else if (fullPath.endsWith('.jsx') || fullPath.endsWith('.js')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            let modified = content;
            
            for (let { regex, replacement } of replacements) {
                modified = modified.replace(regex, replacement);
            }

            if (modified !== content) {
                fs.writeFileSync(fullPath, modified, 'utf8');
                console.log(`Updated: ${fullPath}`);
            }
        }
    }
}

walkDir(directory);
console.log("Done updating colors.");
