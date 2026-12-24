// Content type to layout mapping
// Auto-generated from site-config.json

export const contentTypeToLayout: Record<string, string> = {
  'pages': 'default',
  'episodes': 'episodes',
  'videocategories': 'videocategories',
  'characters': 'default',
};

export function getLayoutForContentType(contentType: string): string {
  return contentTypeToLayout[contentType] || 'default';
}
