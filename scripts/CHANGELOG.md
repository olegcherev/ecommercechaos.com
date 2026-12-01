# Scripts Changelog

This document tracks all changes made to the root-level scripts and utilities to ensure new sites get all updates.

## Recent Updates

### Google Sheets Parser (sheets-fetcher.ts)
- ✅ Fixed to use `table.cols[].label` as headers when `parsedNumHeaders > 0`
- ✅ Improved date handling (uses formatted value `f` when available)
- ✅ Better validation of headers vs data values
- ✅ Handles Date strings like "Date(2025,0,15)"

### Content Processor (content-processor.ts)
- ✅ Slug normalization (ensures consistent format with leading slashes)
- ✅ Hierarchy building with parent-child relationships
- ✅ Filters by `Status: Published`

### Content Utilities (lib/content.ts)
- ✅ Content type tracking (maps page slugs to content types)
- ✅ Blog category functions (`getBlogCategories`, `getBlogPostsByCategory`)
- ✅ Navigation items exclude root page
- ✅ Navigation items don't include children (no dropdowns)

### Layout Generation (generate-layouts.ts)
- ✅ Auto-generates layout components from config
- ✅ Creates layout registry and content type mapping
- ✅ Uses correct import paths (no .js extension)

### Site Creation (create-site.ts)
- ✅ Copies all necessary directories (app, components, lib)
- ✅ Includes local content-processor.ts and types.ts
- ✅ Auto-generates layouts after creation
- ✅ Creates proper site-config.json structure

### Sync Script (sync.ts)
- ✅ Uses single spreadsheetId from config
- ✅ Fetches multiple sheets by GID
- ✅ Auto-generates layouts after sync
- ✅ Handles errors gracefully

## Template Site Features

The `cherevatyy.com` template includes:
- ✅ Dark theme styling (Tailwind with `darkMode: 'class'`)
- ✅ Fixed Header (no root page, no dropdowns)
- ✅ Blog category handling
- ✅ Fixed link generation
- ✅ Content type-based layouts
- ✅ All latest component updates

## When Creating New Sites

All these features are automatically included when running:
```bash
npm run create-site <site-name>
```

The script copies the entire template structure, ensuring new sites get all updates.

