#!/usr/bin/env node

import { readFile, writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { loadSiteConfig } from './utils/config-loader.js';

/**
 * Generates layout components for each content type defined in site config
 */
export async function generateLayouts(sitePath: string) {
  const configPath = join(sitePath, 'site-config.json');
  
  // Check if config exists
  try {
    const { stat } = await import('fs/promises');
    await stat(configPath);
  } catch {
    throw new Error(`site-config.json not found at ${configPath}. Please create it first.`);
  }
  
  const config = await loadSiteConfig(configPath);
  
  const layoutsDir = join(sitePath, 'components', 'layouts');
  await mkdir(layoutsDir, { recursive: true });
  
  // Get unique layout names from config (always include default)
  const layoutNames = new Set<string>(['default']);
  config.sheets.forEach((sheet) => {
    const layoutName = sheet.layout || 'default';
    layoutNames.add(layoutName);
  });
  
  // Generate layout components
  for (const layoutName of layoutNames) {
    const layoutPath = join(layoutsDir, `${layoutName}.tsx`);
    
    // Check if layout already exists
    try {
      await readFile(layoutPath, 'utf-8');
      console.log(`  ⏭  Layout ${layoutName} already exists, skipping...`);
      continue;
    } catch {
      // File doesn't exist, create it
    }
    
    const layoutComponent = generateLayoutComponent(layoutName);
    await writeFile(layoutPath, layoutComponent, 'utf-8');
    console.log(`  ✓ Created layout: ${layoutName}.tsx`);
  }
  
  // Generate layout index/registry
  const indexPath = join(layoutsDir, 'index.ts');
  const indexContent = generateLayoutIndex(Array.from(layoutNames));
  await writeFile(indexPath, indexContent, 'utf-8');
  console.log(`  ✓ Created layout index`);
  
  // Generate content type to layout mapping
  const mappingPath = join(sitePath, 'lib', 'content-types.ts');
  const mappingContent = generateContentTypeMapping(config);
  await writeFile(mappingPath, mappingContent, 'utf-8');
  console.log(`  ✓ Created content type mapping`);
}

function generateLayoutComponent(layoutName: string): string {
  const componentName = layoutName.charAt(0).toUpperCase() + layoutName.slice(1) + 'Layout';
  
  return `import { ReactNode } from 'react';

interface ${componentName}Props {
  children: ReactNode;
  page?: any;
}

export function ${componentName}({ children, page }: ${componentName}Props) {
  return (
    <div className="${layoutName}-layout">
      {/* Customize this layout for ${layoutName} content type */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </div>
    </div>
  );
}
`;
}

function generateLayoutIndex(layoutNames: string[]): string {
  const imports = layoutNames.map(name => {
    const componentName = name.charAt(0).toUpperCase() + name.slice(1) + 'Layout';
    return `import { ${componentName} } from './${name}';`;
  }).join('\n');
  
  const exports = layoutNames.map(name => {
    const componentName = name.charAt(0).toUpperCase() + name.slice(1) + 'Layout';
    return `  ${name}: ${componentName},`;
  }).join('\n');
  
  return `${imports}

export const layouts = {
${exports}
};

export type LayoutName = ${layoutNames.map(n => `'${n}'`).join(' | ')};
`;
}

function generateContentTypeMapping(config: any): string {
  const mapping: Record<string, string> = {};
  config.sheets.forEach((sheet: any) => {
    mapping[sheet.name] = sheet.layout || 'default';
  });
  
  const mappingEntries = Object.entries(mapping)
    .map(([name, layout]) => `  '${name}': '${layout}',`)
    .join('\n');
  
  return `// Content type to layout mapping
// Auto-generated from site-config.json

export const contentTypeToLayout: Record<string, string> = {
${mappingEntries}
};

export function getLayoutForContentType(contentType: string): string {
  return contentTypeToLayout[contentType] || 'default';
}
`;
}

async function main() {
  const args = process.argv.slice(2);
  const siteName = args[0];
  const rootDir = process.cwd();
  
  if (siteName) {
    const sitePath = join(rootDir, siteName);
    console.log(`\n🎨 Generating layouts for: ${siteName}\n`);
    await generateLayouts(sitePath);
    console.log(`\n✅ Layouts generated successfully!\n`);
  } else {
    console.error('Usage: tsx scripts/generate-layouts.ts <site-name>');
    console.error('Example: tsx scripts/generate-layouts.ts cherevatyy.com');
    process.exit(1);
  }
}

// Only run main if this file is executed directly (not when imported)
// In ES modules, we check if the script name matches
const scriptName = process.argv[1] || '';
const isRunDirectly = scriptName.includes('generate-layouts.ts') || 
                      scriptName.endsWith('generate-layouts.js');

if (isRunDirectly) {
  main().catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
}

