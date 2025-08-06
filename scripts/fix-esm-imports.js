#!/usr/bin/env node

import fs from 'fs';
import path from 'path';

function fixImportsInFile(filePath) {
  let content = fs.readFileSync(filePath, 'utf8');
  let modified = false;

  // Fix import/export statements to point to .js files
  content = content.replace(
    /(?:import|export)([^"']*from\s+["'](\.[^"']*))["']/g,
    (match, beforePath, importPath) => {
      // Skip if already has an extension or is not a relative import
      if (path.extname(importPath) || !importPath.startsWith('.')) {
        return match;
      }

      // Check if this is a directory import (should point to index.js)
      const fullImportPath = path.resolve(path.dirname(filePath), importPath);
      const potentialIndexPath = path.join(fullImportPath, 'index.js');

      if (fs.existsSync(potentialIndexPath)) {
        // It's a directory import, point to index.js
        modified = true;
        return match.replace(importPath, importPath + '/index.js');
      } else {
        // It's a file import, add .js extension
        modified = true;
        return match.replace(importPath, importPath + '.js');
      }
    }
  );

  if (modified) {
    fs.writeFileSync(filePath, content);
    console.log(`Fixed ESM imports in: ${filePath}`);
  }
}

function walkDirectory(dir) {
  const items = fs.readdirSync(dir);

  for (const item of items) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);

    if (stat.isDirectory()) {
      walkDirectory(fullPath);
    } else if (item.endsWith('.js') && !item.endsWith('.cjs')) {
      fixImportsInFile(fullPath);
    }
  }
}

// Start from dist directory
const distDir = path.join(process.cwd(), 'dist');
if (fs.existsSync(distDir)) {
  walkDirectory(distDir);
} else {
  console.error('dist directory not found');
  process.exit(1);
}
