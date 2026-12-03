'use client';

import { useEffect, useRef } from 'react';

interface ArticleContentProps {
  htmlContent: string;
}

const COPIED_RESET_MS = 2000;

// Both icons live in the button; CSS swaps them via `data-copied`.
const COPY_BUTTON_HTML = `<svg class="copy_icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg><svg class="check_icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;

/** Floats a copy button in the top-right corner of a code or math block. */
function addCopyButton(block: HTMLElement, label: string) {
  if (block.querySelector(':scope > .copy_btn')) return;

  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'copy_btn';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.innerHTML = COPY_BUTTON_HTML;
  block.append(button);
}

/** Code blocks copy their source; display math copies its LaTeX wrapped in `$$` so it pastes back as markdown. */
function getCopyText(block: HTMLElement): string {
  if (block.tagName === 'PRE') {
    return block.querySelector('code')?.textContent ?? block.textContent ?? '';
  }
  const latex = block.dataset.latex;
  return latex ? `$$\n${latex}\n$$` : '';
}

export default function ArticleContent({ htmlContent }: ArticleContentProps) {
  const contentRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: re-run DOM enhancement when rendered markdown changes (client-side navigation between articles)
  useEffect(() => {
    const root = contentRef.current;
    if (!root) return;

    for (const pre of root.querySelectorAll<HTMLElement>('pre')) {
      addCopyButton(pre, 'Copy code');
    }
    for (const math of root.querySelectorAll<HTMLElement>('.md-math-display')) {
      addCopyButton(math, 'Copy LaTeX');
    }

    // Hover anchors on section headings
    for (const heading of root.querySelectorAll<HTMLElement>('h2[id], h3[id], h4[id]')) {
      if (heading.querySelector('.heading_anchor_link')) continue;

      const anchor = document.createElement('a');
      anchor.className = 'heading_anchor_link';
      anchor.href = `#${heading.id}`;
      anchor.setAttribute('aria-label', `Link to section ${heading.textContent}`);
      anchor.textContent = '#';
      heading.prepend(anchor);
    }

    // One delegated listener serves every copy button.
    const resetTimers = new Map<HTMLElement, number>();

    const onClick = async (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;

      const button = event.target.closest<HTMLElement>('.copy_btn');
      const block = button?.parentElement;
      if (!button || !block) return;

      try {
        await navigator.clipboard.writeText(getCopyText(block));
      } catch (err) {
        console.error('Failed to copy to clipboard', err);
        return;
      }

      button.dataset.copied = '';
      window.clearTimeout(resetTimers.get(button));
      resetTimers.set(
        button,
        window.setTimeout(() => {
          delete button.dataset.copied;
          resetTimers.delete(button);
        }, COPIED_RESET_MS),
      );
    };

    root.addEventListener('click', onClick);
    return () => {
      root.removeEventListener('click', onClick);
      for (const timer of resetTimers.values()) window.clearTimeout(timer);
    };
  }, [htmlContent]);

  return (
    <div
      ref={contentRef}
      className='content'
      // biome-ignore lint/security/noDangerouslySetInnerHtml: htmlContent is escaped/sanitized by the custom markdown parser
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
}
