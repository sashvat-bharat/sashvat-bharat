'use client';

import { X } from 'lucide-react';
import { memo, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CustomVideoPlayer, {
  type CustomVideoPlayerProps,
  type VideoSource,
} from './CustomVideoPlayer';

interface ArticleContentProps {
  htmlContent: string;
}

interface VideoMount {
  id: string;
  container: HTMLElement;
  props: CustomVideoPlayerProps;
}

interface LightboxImage {
  src: string;
  alt: string;
  caption?: string;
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

function parseVideoMountProps(el: HTMLElement): CustomVideoPlayerProps {
  let sources: VideoSource[] = [];
  if (el.dataset.videoSources) {
    try {
      const parsed = JSON.parse(el.dataset.videoSources);
      if (Array.isArray(parsed)) {
        sources = parsed.filter(
          (item): item is VideoSource =>
            typeof item === 'object' && item !== null && typeof item.src === 'string',
        );
      }
    } catch {
      sources = [];
    }
  }

  return {
    src: el.dataset.videoSrc || undefined,
    sources,
    poster: el.dataset.videoPoster || undefined,
    alt: el.dataset.videoAlt || undefined,
    title: el.dataset.videoTitle || undefined,
    autoplay: el.dataset.videoAutoplay === 'true',
    loop: el.dataset.videoLoop === 'true',
    muted: el.dataset.videoMuted === 'true',
    width: el.dataset.videoWidth || undefined,
  };
}

/** Isolated inner HTML node so portal/lightbox re-renders never overwrite DOM enhancements. */
const MarkdownHtmlBody = memo(function MarkdownHtmlBody({
  htmlContent,
  contentRef,
}: {
  htmlContent: string;
  contentRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div
      ref={contentRef}
      className='content'
      // biome-ignore lint/security/noDangerouslySetInnerHtml: htmlContent is escaped/sanitized by the custom markdown parser
      dangerouslySetInnerHTML={{ __html: htmlContent }}
    />
  );
});

export default function ArticleContent({ htmlContent }: ArticleContentProps) {
  const contentRef = useRef<HTMLDivElement>(null);
  const [videoMounts, setVideoMounts] = useState<VideoMount[]>([]);
  const [lightboxImage, setLightboxImage] = useState<LightboxImage | null>(null);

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

    // Mark non-linked content images as zoomable for lightbox interaction
    for (const img of root.querySelectorAll<HTMLImageElement>('img')) {
      if (!img.closest('a') && !img.classList.contains('md-inline-img')) {
        img.dataset.zoomable = 'true';
      }
    }

    // Collect custom video player mount points
    const mounts: VideoMount[] = [];
    const videoNodes = root.querySelectorAll<HTMLElement>('.md-video-player');
    videoNodes.forEach((node, index) => {
      let host = node.querySelector<HTMLElement>(':scope > .md-video-mount');
      if (!host) {
        host = document.createElement('div');
        host.className = 'md-video-mount';
        node.replaceChildren(host);
      }
      mounts.push({
        id: `sb-video-${index}`,
        container: host,
        props: parseVideoMountProps(node),
      });
    });
    setVideoMounts(mounts);

    // One delegated listener serves copy buttons and image lightbox clicks.
    const resetTimers = new Map<HTMLElement, number>();

    const onClick = async (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;

      const button = event.target.closest<HTMLElement>('.copy_btn');
      if (button) {
        const block = button.parentElement;
        if (!block) return;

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
        return;
      }

      const img = event.target.closest<HTMLImageElement>('img[data-zoomable="true"]');
      if (img && root.contains(img) && img.currentSrc) {
        const figure = img.closest('figure');
        const figcaption = figure?.querySelector('figcaption')?.textContent?.trim();
        setLightboxImage({
          src: img.currentSrc || img.src,
          alt: img.alt || '',
          caption: figcaption || img.title || img.alt || undefined,
        });
      }
    };

    const onMediaError = (event: Event) => {
      if (
        event.target instanceof HTMLImageElement &&
        event.target.classList.contains('md-link-favicon')
      ) {
        event.target.remove();
      }
    };

    root.addEventListener('click', onClick);
    root.addEventListener('error', onMediaError, true);
    return () => {
      root.removeEventListener('click', onClick);
      root.removeEventListener('error', onMediaError, true);
      for (const timer of resetTimers.values()) window.clearTimeout(timer);
      setVideoMounts([]);
    };
  }, [htmlContent]);

  useEffect(() => {
    if (!lightboxImage) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxImage(null);
      }
    };
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [lightboxImage]);

  return (
    <>
      <MarkdownHtmlBody htmlContent={htmlContent} contentRef={contentRef} />

      {videoMounts.map((mount) =>
        createPortal(<CustomVideoPlayer {...mount.props} />, mount.container, mount.id),
      )}

      {lightboxImage && (
        <div
          className='sb-lightbox'
          role='dialog'
          aria-modal='true'
          aria-label={lightboxImage.caption || 'Expanded image view'}
        >
          <button
            type='button'
            className='sb-lightbox-backdrop'
            aria-label='Close expanded image'
            onClick={() => setLightboxImage(null)}
          />
          <button
            type='button'
            className='sb-lightbox-close'
            aria-label='Close image'
            onClick={() => setLightboxImage(null)}
          >
            <X size={18} />
          </button>
          <div className='sb-lightbox-content'>
            {/* biome-ignore lint/performance/noImgElement: lightbox displays dynamic arbitrary markdown image URLs */}
            <img src={lightboxImage.src} alt={lightboxImage.alt} className='sb-lightbox-img' />
            {lightboxImage.caption && (
              <p className='sb-lightbox-caption'>{lightboxImage.caption}</p>
            )}
          </div>
        </div>
      )}
    </>
  );
}
