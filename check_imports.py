import os
import re

directory = 'src/features/info/pages'

for root, _, files in os.walk(directory):
    for file in files:
        if file.endswith('.jsx'):
            path = os.path.join(root, file)
            with open(path, 'r', encoding='utf-8') as f:
                content = f.read()
                
            # Find all JSX tags
            tags = set(re.findall(r'<([A-Z][a-zA-Z0-9]*)[/\s>]', content))
            
            # Find all imports
            # This is a simple regex that captures imports like:
            # import Component from '...'
            # import { Component } from '...'
            # Also support multi-line imports
            imports = set(re.findall(r'import\s+(?:{[^}]+}|[a-zA-Z0-9_]+)\s+from\s+[\'"][^\'"]+[\'"]', content, flags=re.MULTILINE | re.DOTALL))
            
            # Extract individual components from imports
            imported_components = set()
            for imp in imports:
                match = re.search(r'import\s+({[^}]+}|[a-zA-Z0-9_]+)\s+from', imp)
                if match:
                    group = match.group(1)
                    if group.startswith('{'):
                        components = group.strip('{}').split(',')
                        for c in components:
                            # Handle aliases e.g. Link as LinkIcon
                            c = c.split(' as ')[-1]
                            imported_components.add(c.strip())
                    else:
                        imported_components.add(group.strip())
                        
            # Check for missing imports
            missing = []
            for tag in tags:
                if tag not in imported_components and tag not in ['React', 'Fragment']:
                    missing.append(tag)
                    
            if missing:
                print(f"{path}: Missing imports for: {', '.join(missing)}")
