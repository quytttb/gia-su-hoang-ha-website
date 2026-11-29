import { describe, expect, it, vi } from 'vitest';
import { markdownToSafeHtml, sanitizeBlogHtml } from '@/lib/blog/sanitize';

describe('blog HTML sanitization', () => {
  it('keeps useful article formatting while removing active markup and unsafe URLs', () => {
    const html = sanitizeBlogHtml(`
      <h2>Tiêu đề</h2>
      <table><tbody><tr><td>Nội dung</td></tr></tbody></table>
      <a href="https://example.com">Link</a>
      <img src="https://example.com/image.jpg" alt="Ảnh">
      <script>console.log('removed')</script>
      <img src="javascript:alert('removed')">
    `);

    expect(html).toContain('<h2>Tiêu đề</h2>');
    expect(html).toContain('<table>');
    expect(html).toContain('href="https://example.com"');
    expect(html).toContain('rel="noopener noreferrer"');
    expect(html).toContain('src="https://example.com/image.jpg"');
    expect(html).not.toContain('<script');
    expect(html).not.toContain('javascript:');
  });

  it('sanitizes HTML embedded in Markdown', () => {
    const html = markdownToSafeHtml(
      '## Bảng\n\n| Cột | Giá trị |\n| --- | --- |\n| A | B |\n\n<img src="x" onerror="removed">'
    );

    expect(html).toContain('<table>');
    expect(html).not.toContain('onerror');
  });

  it('fails closed instead of returning raw HTML when the sanitizer throws', () => {
    const sanitizer = vi.fn(() => {
      throw new Error('sanitizer unavailable');
    });

    expect(sanitizeBlogHtml('<p>safe</p><script>removed</script>', sanitizer)).toBe('');
  });
});
