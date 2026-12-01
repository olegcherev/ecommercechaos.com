import { containsHTML, processContent, sanitizeHTMLContent } from '@/lib/content-utils';

interface ContentRendererProps {
  content: string | null | undefined;
  isBlogPost?: boolean;
}

export function ContentRenderer({ content, isBlogPost = false }: ContentRendererProps) {
  if (!content) return null;
  
  const processedContent = processContent(content);
  
  if (containsHTML(processedContent)) {
    // Sanitize HTML to handle invalid/malformed HTML from spreadsheets
    const sanitizedContent = sanitizeHTMLContent(processedContent);
    
    return (
      <div
        className={`${isBlogPost ? 'prose prose-lg prose-gray' : 'prose prose-lg'} max-w-none`}
        dangerouslySetInnerHTML={{ __html: sanitizedContent }}
      />
    );
  }
  
  const lines = processedContent.split('\n');
  return lines.map((line, index) => {
    if (line.startsWith('## ')) {
      return (
        <h2 key={index} className={isBlogPost ? 'mt-12' : 'mt-8'}>
          {line.replace('## ', '')}
        </h2>
      );
    }
    
    if (line.startsWith('### ')) {
      return (
        <h3 key={index} className={isBlogPost ? 'mt-10' : 'mt-6'}>
          {line.replace('### ', '')}
        </h3>
      );
    }
    
    const boldLine = line.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-gray-900">$1</strong>');
    const linkLine = boldLine.replace(/\[(.+?)\]\((.+?)\)/g, '<a href="$2" class="text-indigo-600 hover:text-indigo-700 transition-colors">$1</a>');
    
    if (line.trim() === '') {
      return <br key={index} />;
    }
    
    // Sanitize the generated HTML to ensure safety
    const sanitizedLine = sanitizeHTMLContent(linkLine);
    
    return (
      <p
        key={index}
        className={`${isBlogPost ? 'text-lg mb-6' : 'mb-4'} text-gray-700 leading-relaxed`}
        dangerouslySetInnerHTML={{ __html: sanitizedLine }}
      />
    );
  });
}

