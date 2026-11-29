import sanitizeHtml from 'sanitize-html';
import { marked } from 'marked';

const MARKDOWN_TAGS = [
  ...sanitizeHtml.defaults.allowedTags,
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'img',
  'figure',
  'figcaption',
  'table',
  'thead',
  'tbody',
  'tfoot',
  'tr',
  'th',
  'td',
];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: Array.from(new Set(MARKDOWN_TAGS)),
  allowedAttributes: {
    ...sanitizeHtml.defaults.allowedAttributes,
    a: ['href', 'name', 'target', 'rel', 'title'],
    img: ['src', 'alt', 'title', 'width', 'height', 'loading'],
    th: ['colspan', 'rowspan', 'scope'],
    td: ['colspan', 'rowspan'],
  },
  allowedSchemes: ['https', 'mailto'],
  allowedSchemesByTag: {
    img: ['https'],
  },
  allowProtocolRelative: false,
  transformTags: {
    a: sanitizeHtml.simpleTransform('a', { rel: 'noopener noreferrer' }, true),
    img: sanitizeHtml.simpleTransform('img', { loading: 'lazy' }, true),
  },
};

/** Sanitize persisted/legacy HTML at the public boundary. Fail closed. */
export function sanitizeBlogHtml(
  html: string,
  sanitizer: (dirty: string, options: sanitizeHtml.IOptions) => string = sanitizeHtml
): string {
  try {
    if (typeof html !== 'string') return '';
    return sanitizer(html, SANITIZE_OPTIONS);
  } catch (error) {
    console.error('Failed to sanitize blog HTML:', error instanceof Error ? error.name : 'Error');
    return '';
  }
}

/** Convert Markdown on the server and sanitize the generated HTML. */
export function markdownToSafeHtml(markdown: string): string {
  try {
    const parsed = marked.parse(markdown);
    if (typeof parsed !== 'string') return '';
    return sanitizeBlogHtml(parsed);
  } catch (error) {
    console.error('Failed to render blog Markdown:', error instanceof Error ? error.name : 'Error');
    return '';
  }
}
