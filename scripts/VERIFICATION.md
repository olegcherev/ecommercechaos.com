# Scripts Verification Checklist

This document verifies that all root-level scripts include all necessary changes for new sites.

## ✅ Verified Features in Template Site (cherevatyy.com)

### Core Files
- [x] `app/layout.tsx` - Root layout with dark theme, Header/Footer
- [x] `app/page.tsx` - Home page component
- [x] `app/[...slug]/page.tsx` - Dynamic pages with blog category handling
- [x] `app/globals.css` - Dark theme styles
- [x] `app/not-found.tsx` - 404 page with dark theme
- [x] `tailwind.config.js` - Dark mode enabled (`darkMode: 'class'`)

### Components
- [x] `components/Header.tsx` - No root page, no dropdowns
- [x] `components/Footer.tsx` - Dark theme styling
- [x] `components/ContentDisplay.tsx` - Blog category support, fixed links
- [x] `components/layouts/` - Auto-generated layout components

### Library Files
- [x] `lib/content.ts` - Blog functions, navigation filtering
- [x] `lib/content-processor.ts` - Slug normalization, hierarchy building
- [x] `lib/types.ts` - Type definitions
- [x] `lib/content-types.ts` - Content type to layout mapping

## ✅ Scripts Status

### create-site.ts
- [x] Copies all directories: `app`, `components`, `lib`
- [x] Copies config files: `package.json`, `tsconfig.json`, `tailwind.config.js`, etc.
- [x] Creates `site-config.json` with proper structure
- [x] Auto-generates layouts after creation
- [x] Creates `data/` directory

### sync.ts
- [x] Uses single `spreadsheetId` from config
- [x] Fetches multiple sheets by GID
- [x] Auto-generates layouts after sync
- [x] Handles errors gracefully

### generate-layouts.ts
- [x] Generates layout components from config
- [x] Creates layout registry (`index.ts`)
- [x] Creates content type mapping
- [x] Uses correct import paths (no .js extension)

### sheets-fetcher.ts
- [x] Uses `table.cols[].label` when `parsedNumHeaders > 0`
- [x] Handles date formatting (uses `cell.f` when available)
- [x] Parses Date strings correctly

### content-processor.ts
- [x] Slug normalization
- [x] Hierarchy building
- [x] Filters by `Status: Published`

### config-loader.ts
- [x] Finds sites in root directory
- [x] Skips common non-site directories
- [x] Loads config with single `spreadsheetId`

## ✅ All Changes Reflected

When creating a new site with `npm run create-site <name>`, the new site will have:

1. ✅ Dark theme by default
2. ✅ Header without root page and without dropdowns
3. ✅ Blog category handling (`getBlogCategories`, `getBlogPostsByCategory`)
4. ✅ Fixed link generation (proper leading slashes)
5. ✅ Content type-based layouts
6. ✅ Local content-processor and types (no external dependencies)
7. ✅ All latest component updates
8. ✅ Proper navigation filtering

## Testing

To verify a new site has all features:

```bash
# Create a test site
npm run create-site test-site.com

# Check that these files exist and have latest code:
# - app/layout.tsx (has dark class, Header/Footer)
# - components/Header.tsx (no dropdowns, filters root)
# - lib/content.ts (has blog functions)
# - tailwind.config.js (has darkMode: 'class')
```

All scripts are up to date and ready for use! 🎉

