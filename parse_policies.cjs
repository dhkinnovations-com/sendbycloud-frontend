const fs = require('fs');

function parseText(filename, exportName, outFilename) {
    const text = fs.readFileSync(filename, 'utf-8');
    const lines = text.split('\n').map(line => line.trim()).filter(line => line.length > 0);
    
    let sections = [];
    let currentSection = {
        id: "intro",
        title: "Introduction",
        content: []
    };
    
    // Regex for matching numbers at start, e.g. "1.  INTRODUCTION AND SCOPE"
    const sectionRegex = /^(\d+)\.\s+(.*)$/;
    
    // For AUP file which has "PART TWO — FREE TIER FAIR USE POLICY" as a section as well
    const partRegex = /^PART \w+ — (.*)$/;
    
    for (let i = 0; i < lines.length; i++) {
        const line = lines[i];
        
        let match = line.match(sectionRegex);
        if (!match && line.match(partRegex)) {
             match = [line, "part", line];
        }

        if (match) {
            // New section
            sections.push(currentSection);
            currentSection = {
                id: match[1] === "part" ? "part" : `section-${match[1]}`,
                title: match[1] === "part" ? match[2] : match[2],
                content: []
            };
        } else {
            currentSection.content.push(line);
        }
    }
    
    if (currentSection.content.length > 0 || currentSection.title) {
        sections.push(currentSection);
    }
    
    // Filter out completely empty sections if any
    sections = sections.filter(s => s.content.length > 0 || s.title !== "Introduction");

    const fileContent = `export const ${exportName} = ${JSON.stringify(sections, null, 4)};\n`;
    fs.writeFileSync(outFilename, fileContent, 'utf-8');
    console.log(`Successfully parsed ${filename} into ${outFilename}`);
}

parseText("Privacy policy.txt", "privacyData", "src/features/info/pages/privacyData.js");
parseText("Terms Of Use or Services.txt", "termsData", "src/features/info/pages/termsData.js");
parseText("Acceptable Use policy + Free Tier policy .txt", "aupData", "src/features/info/pages/aupData.js");
