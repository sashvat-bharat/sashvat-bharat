import hljs from 'highlight.js';
import katex from 'katex';

// ─────────────────────────────────────────────────────────────────────────────
// Sashvat Bharat - Custom Markdown Parser
// A fully type-safe, zero-dependency Markdown → HTML parser.
// ─────────────────────────────────────────────────────────────────────────────

// ═══════════════════════════════════════════════════════════════════════════════
// §1  TYPE DEFINITIONS - AST Node Types
// ═══════════════════════════════════════════════════════════════════════════════

/** All supported block-level node types */
export type BlockNodeType =
  | 'heading'
  | 'paragraph'
  | 'code_block'
  | 'blockquote'
  | 'horizontal_rule'
  | 'unordered_list'
  | 'ordered_list'
  | 'table'
  | 'definition_list'
  | 'footnote_definition'
  | 'html_block'
  | 'math_block'
  | 'video_block'
  | 'empty';

/** All supported inline node types */
export type InlineNodeType =
  | 'text'
  | 'bold'
  | 'italic'
  | 'bold_italic'
  | 'underline'
  | 'strikethrough'
  | 'highlight'
  | 'inline_code'
  | 'link'
  | 'image'
  | 'video'
  | 'line_break'
  | 'footnote_ref'
  | 'superscript'
  | 'subscript'
  | 'emoji'
  | 'inline_math'
  | 'html_inline';

// ── Inline nodes ─────────────────────────────────────────────────────────────

export interface TextNode {
  type: 'text';
  content: string;
}

export interface BoldNode {
  type: 'bold';
  children: InlineNode[];
}

export interface ItalicNode {
  type: 'italic';
  children: InlineNode[];
}

export interface BoldItalicNode {
  type: 'bold_italic';
  children: InlineNode[];
}

export interface UnderlineNode {
  type: 'underline';
  children: InlineNode[];
}

export interface StrikethroughNode {
  type: 'strikethrough';
  children: InlineNode[];
}

export interface HighlightNode {
  type: 'highlight';
  children: InlineNode[];
}

export interface InlineCodeNode {
  type: 'inline_code';
  content: string;
}

export interface LinkNode {
  type: 'link';
  href: string;
  title?: string;
  children: InlineNode[];
}

export interface ImageNode {
  type: 'image';
  src: string;
  alt: string;
  title?: string;
  width?: string;
}

export interface VideoSource {
  src: string;
  type?: string;
}

export interface VideoNode {
  type: 'video';
  src: string;
  sources?: VideoSource[];
  alt: string;
  title?: string;
  poster?: string;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  width?: string;
}

export interface LineBreakNode {
  type: 'line_break';
}

export interface FootnoteRefNode {
  type: 'footnote_ref';
  id: string;
}

export interface SuperscriptNode {
  type: 'superscript';
  children: InlineNode[];
}

export interface SubscriptNode {
  type: 'subscript';
  children: InlineNode[];
}

export interface EmojiNode {
  type: 'emoji';
  name: string;
  unicode: string;
}

export interface HtmlInlineNode {
  type: 'html_inline';
  content: string;
}

export type InlineNode =
  | TextNode
  | BoldNode
  | ItalicNode
  | BoldItalicNode
  | UnderlineNode
  | StrikethroughNode
  | HighlightNode
  | InlineCodeNode
  | LinkNode
  | ImageNode
  | VideoNode
  | LineBreakNode
  | FootnoteRefNode
  | SuperscriptNode
  | SubscriptNode
  | EmojiNode
  | InlineMathNode
  | HtmlInlineNode;

export interface InlineMathNode {
  type: 'inline_math';
  content: string;
}

// ── Block nodes ──────────────────────────────────────────────────────────────

export interface HeadingNode {
  type: 'heading';
  level: 1 | 2 | 3 | 4 | 5 | 6;
  children: InlineNode[];
  id: string; // auto-generated slug for anchor links
}

export interface ParagraphNode {
  type: 'paragraph';
  children: InlineNode[];
}

export interface CodeBlockNode {
  type: 'code_block';
  language: string;
  content: string;
  meta?: string; // optional metadata after language (e.g. filename)
}

export type CalloutType = 'note' | 'tip' | 'important' | 'warning' | 'caution';

export interface CalloutMeta {
  type: CalloutType;
  title: InlineNode[];
}

export interface BlockquoteNode {
  type: 'blockquote';
  callout?: CalloutMeta;
  children: BlockNode[]; // supports nesting
}

export interface HorizontalRuleNode {
  type: 'horizontal_rule';
}

export interface ListItemNode {
  children: InlineNode[];
  subList?: UnorderedListNode | OrderedListNode;
  checked?: boolean; // for task lists: true = checked, false = unchecked, undefined = not a task
}

export interface UnorderedListNode {
  type: 'unordered_list';
  items: ListItemNode[];
}

export type OrderedListStyle =
  | 'numeric'
  | 'alpha-lower'
  | 'alpha-upper'
  | 'roman-lower'
  | 'roman-upper';

export interface OrderedListNode {
  type: 'ordered_list';
  start: number;
  style: OrderedListStyle;
  items: ListItemNode[];
}

export interface TableAlignment {
  align: 'left' | 'center' | 'right' | 'none';
}

export interface TableNode {
  type: 'table';
  headers: InlineNode[][];
  alignments: TableAlignment[];
  rows: InlineNode[][][];
}

export interface DefinitionListNode {
  type: 'definition_list';
  items: Array<{
    term: InlineNode[];
    definitions: InlineNode[][];
  }>;
}

export interface FootnoteDefinitionNode {
  type: 'footnote_definition';
  id: string;
  children: BlockNode[];
}

export interface HtmlBlockNode {
  type: 'html_block';
  content: string;
}

export interface MathBlockNode {
  type: 'math_block';
  content: string;
}

export interface VideoBlockNode {
  type: 'video_block';
  video: VideoNode;
}

export interface EmptyNode {
  type: 'empty';
}

export type BlockNode =
  | HeadingNode
  | ParagraphNode
  | CodeBlockNode
  | BlockquoteNode
  | HorizontalRuleNode
  | UnorderedListNode
  | OrderedListNode
  | TableNode
  | DefinitionListNode
  | FootnoteDefinitionNode
  | HtmlBlockNode
  | MathBlockNode
  | VideoBlockNode
  | EmptyNode;

// ── Document root ────────────────────────────────────────────────────────────

export interface MarkdownDocument {
  children: BlockNode[];
  footnotes: Map<string, FootnoteDefinitionNode>;
}

// ── Parser options ───────────────────────────────────────────────────────────

export interface MarkdownParserOptions {
  /** Generate heading IDs for anchor links (default: true) */
  headingIds?: boolean;
  /** Enable GitHub-Flavored Markdown extensions: tables, task lists, strikethrough (default: true) */
  gfm?: boolean;
  /** Enable extended syntax: highlight, underline, superscript, subscript, footnotes (default: true) */
  extendedSyntax?: boolean;
  /** Sanitize raw HTML in output (default: false) */
  sanitizeHtml?: boolean;
  /** Custom CSS class prefix for generated elements */
  classPrefix?: string;
}

const DEFAULT_OPTIONS: Required<MarkdownParserOptions> = {
  headingIds: true,
  gfm: true,
  extendedSyntax: true,
  sanitizeHtml: false,
  classPrefix: 'md',
};

// ═══════════════════════════════════════════════════════════════════════════════
// §2  EMOJI MAP (common shortcodes)
// ═══════════════════════════════════════════════════════════════════════════════

const EMOJI_MAP: Record<string, string> = {
  smile: '😄',
  laughing: '😆',
  blush: '😊',
  heart_eyes: '😍',
  thinking: '🤔',
  thumbsup: '👍',
  thumbsdown: '👎',
  clap: '👏',
  fire: '🔥',
  rocket: '🚀',
  star: '⭐',
  check: '✅',
  x: '❌',
  warning: '⚠️',
  info: 'ℹ️',
  bulb: '💡',
  heart: '❤️',
  broken_heart: '💔',
  wave: '👋',
  pray: '🙏',
  eyes: '👀',
  tada: '🎉',
  sparkles: '✨',
  zap: '⚡',
  bug: '🐛',
  wrench: '🔧',
  lock: '🔒',
  key: '🔑',
  book: '📖',
  memo: '📝',
  link: '🔗',
  globe: '🌍',
  sun: '☀️',
  moon: '🌙',
  cloud: '☁️',
  umbrella: '☂️',
  coffee: '☕',
  beer: '🍺',
  pizza: '🍕',
  apple: '🍎',
  hundred: '💯',
  muscle: '💪',
  ok_hand: '👌',
  v: '✌️',
  point_up: '☝️',
  point_down: '👇',
  point_left: '👈',
  point_right: '👉',
};

// ═══════════════════════════════════════════════════════════════════════════════
// §3  UTILITY HELPERS
// ═══════════════════════════════════════════════════════════════════════════════

const VIDEO_MIME_MAP: Record<string, string> = {
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.ogg': 'video/ogg',
  '.ogv': 'video/ogg',
  '.mov': 'video/quicktime',
};

/** Extract lowercase file extension ignoring query string and hash */
function getUrlExtension(url: string): string {
  const clean = url.split(/[?#]/)[0] ?? '';
  const lastDot = clean.lastIndexOf('.');
  if (lastDot === -1) return '';
  const lastSlash = clean.lastIndexOf('/');
  if (lastDot < lastSlash) return '';
  return clean.slice(lastDot).toLowerCase();
}

/** Determine whether a URL points to a supported HTML5 video asset */
function isVideoUrl(url: string): boolean {
  return getUrlExtension(url) in VIDEO_MIME_MAP;
}

/** Infer MIME type from a video URL extension when available */
function inferVideoMimeType(url: string): string | undefined {
  return VIDEO_MIME_MAP[getUrlExtension(url)];
}

/** Extract hostname from an external http(s) URL, or null for internal/local links */
function getExternalLinkHostname(href: string): string | null {
  if (!/^https?:\/\//i.test(href)) return null;
  try {
    const parsed = new URL(href);
    const host = parsed.hostname.toLowerCase();
    if (
      !host?.includes('.') ||
      host === 'localhost' ||
      host === '127.0.0.1' ||
      host === '0.0.0.0'
    ) {
      return null;
    }
    return host;
  } catch {
    return null;
  }
}

/** Block dangerous URI schemes while allowing local, relative, and standard web URLs */
function sanitizeMediaUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  let normalized = '';
  for (let idx = 0; idx < trimmed.length; idx++) {
    const code = trimmed.charCodeAt(idx);
    if (code > 32) {
      normalized += trimmed[idx];
    }
  }
  const lower = normalized.toLowerCase();
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('vbscript:') ||
    (lower.startsWith('data:') && !lower.startsWith('data:image/'))
  ) {
    return '';
  }
  return trimmed;
}

/** Normalize a CSS width value (allows numbers → px, %, rem, em, vw) and reject invalid values */
function normalizeMediaWidth(width?: string): string | undefined {
  if (!width) return undefined;
  const trimmed = width.trim();
  if (/^\d+(?:\.\d+)?$/.test(trimmed)) return `${trimmed}px`;
  if (/^\d+(?:\.\d+)?(?:px|%|rem|em|vw)$/.test(trimmed)) return trimmed;
  return undefined;
}

/** Parse HTML-style attributes (`key="val"`, `key='val'`, `key=val`, or boolean flags) */
function parseHtmlAttributes(attrText: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z_:][a-zA-Z0-9_.:-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of attrText.matchAll(attrRegex)) {
    const key = match[1].toLowerCase();
    const val = match[2] ?? match[3] ?? match[4] ?? 'true';
    attrs[key] = val;
  }
  return attrs;
}

/** Parse optional trailing `{poster="..." loop muted autoplay width="..."}` block */
function parseMediaAttributeBlock(
  input: string,
  start: number,
): { attrs: Record<string, string>; end: number } | null {
  if (input[start] !== '{') return null;
  const closeIdx = input.indexOf('}', start + 1);
  if (closeIdx === -1) return null;
  const inner = input.slice(start + 1, closeIdx).trim();
  if (!inner) return null;
  return {
    attrs: parseHtmlAttributes(inner),
    end: closeIdx + 1,
  };
}

/**
 * Parse `[text](url "title")` starting at `bracketStart` (pointing at `[`).
 * Supports nested brackets (e.g. `[![img](a.png)](b)`), balanced parentheses in URLs,
 * angle-bracketed URLs `<...>`, and single/double-quoted titles.
 */
function parseBalancedLinkOrMedia(
  input: string,
  bracketStart: number,
  allowNestedBrackets: boolean,
): { text: string; url: string; title?: string; end: number } | null {
  if (input[bracketStart] !== '[') return null;

  let pos = bracketStart + 1;
  let bracketDepth = 1;
  while (pos < input.length && bracketDepth > 0) {
    const ch = input[pos];
    if (ch === '\\' && pos + 1 < input.length) {
      pos += 2;
      continue;
    }
    if (ch === '[' && allowNestedBrackets) {
      bracketDepth++;
    } else if (ch === ']') {
      bracketDepth--;
      if (bracketDepth === 0) break;
    }
    pos++;
  }

  if (bracketDepth !== 0 || input[pos] !== ']') return null;
  const text = input.slice(bracketStart + 1, pos);

  if (input[pos + 1] !== '(') return null;
  let p = pos + 2;
  let parenDepth = 1;
  let inQuote: '"' | "'" | null = null;

  while (p < input.length && parenDepth > 0) {
    const ch = input[p];
    if (ch === '\\' && p + 1 < input.length) {
      p += 2;
      continue;
    }
    if (inQuote) {
      if (ch === inQuote) inQuote = null;
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '(') {
      parenDepth++;
    } else if (ch === ')') {
      parenDepth--;
      if (parenDepth === 0) break;
    }
    p++;
  }

  if (parenDepth !== 0 || input[p] !== ')') return null;
  const rawTarget = input.slice(pos + 2, p).trim();

  let url = '';
  let title: string | undefined;

  if (rawTarget.startsWith('<')) {
    const gtIdx = rawTarget.indexOf('>');
    if (gtIdx !== -1) {
      url = rawTarget.slice(1, gtIdx).trim();
      const rest = rawTarget.slice(gtIdx + 1).trim();
      const titleMatch = rest.match(/^(?:"([^"]*)"|'([^']*)')$/);
      if (titleMatch) {
        title = titleMatch[1] ?? titleMatch[2];
      }
    }
  } else {
    const parts = rawTarget.match(/^(\S+?)(?:\s+(?:"([^"]*)"|'([^']*)'))?$/);
    if (parts) {
      url = parts[1];
      title = parts[2] ?? parts[3];
    } else {
      url = rawTarget;
    }
  }

  return { text, url, title, end: p + 1 };
}

/** Parse a raw HTML `<video ...>...</video>` or `<video ... />` snippet into a VideoNode */
function parseVideoHtmlElement(html: string): VideoNode | null {
  const openMatch = html.match(/^<video\b([^>]*)>/i);
  if (!openMatch) return null;

  const attrs = parseHtmlAttributes(openMatch[1] ?? '');
  const sources: VideoSource[] = [];

  const innerStart = openMatch[0].length;
  const closeIdx = html.toLowerCase().lastIndexOf('</video>');
  const innerHtml = closeIdx > innerStart ? html.slice(innerStart, closeIdx) : '';

  for (const srcMatch of innerHtml.matchAll(/<source\b([^>]*)\/?>/gi)) {
    const sAttrs = parseHtmlAttributes(srcMatch[1] ?? '');
    const sUrl = sanitizeMediaUrl(sAttrs.src ?? '');
    if (sUrl) {
      sources.push({ src: sUrl, type: sAttrs.type || inferVideoMimeType(sUrl) });
    }
  }

  const primarySrc = sanitizeMediaUrl(attrs.src ?? '') || sources[0]?.src || '';
  if (!primarySrc && sources.length === 0) return null;

  if (primarySrc && !sources.some((s) => s.src === primarySrc)) {
    sources.unshift({ src: primarySrc, type: attrs.type || inferVideoMimeType(primarySrc) });
  }

  const poster = attrs.poster ? sanitizeMediaUrl(attrs.poster) : undefined;
  const title = attrs.title || undefined;
  const alt = attrs['aria-label'] || attrs.alt || title || 'Video player';

  return {
    type: 'video',
    src: primarySrc,
    sources,
    alt,
    title,
    poster: poster || undefined,
    autoplay: 'autoplay' in attrs && attrs.autoplay !== 'false',
    loop: 'loop' in attrs && attrs.loop !== 'false',
    muted: 'muted' in attrs && attrs.muted !== 'false',
    width: attrs.width || undefined,
  };
}

/** Escape HTML special characters */
function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Generate a URL-safe slug from heading text */
function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .trim();
}

/** Extract raw text from an array of inline nodes (for slugification, etc.) */
function extractText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case 'text':
          return node.content;
        case 'inline_code':
          return node.content;
        case 'bold':
        case 'italic':
        case 'bold_italic':
        case 'underline':
        case 'strikethrough':
        case 'highlight':
        case 'superscript':
        case 'subscript':
          return extractText(node.children);
        case 'link':
          return extractText(node.children);
        case 'image':
        case 'video':
          return node.alt;
        case 'emoji':
          return node.unicode;
        case 'footnote_ref':
          return '';
        case 'line_break':
          return '';
        case 'html_inline':
          return '';
        case 'inline_math':
          return node.content;
        default:
          return '';
      }
    })
    .join('');
}

/** Detect ordered-list style from the marker text */
function detectListStyle(marker: string): { style: OrderedListStyle; start: number } {
  const trimmed = marker.replace(/[.)]\s*$/, '').trim();

  // Numeric: 1, 2, 3...
  if (/^\d+$/.test(trimmed)) {
    return { style: 'numeric', start: parseInt(trimmed, 10) };
  }
  // Lowercase alpha: a, b, c...
  if (/^[a-z]$/.test(trimmed)) {
    return { style: 'alpha-lower', start: trimmed.charCodeAt(0) - 96 };
  }
  // Uppercase alpha: A, B, C...
  if (/^[A-Z]$/.test(trimmed)) {
    return { style: 'alpha-upper', start: trimmed.charCodeAt(0) - 64 };
  }
  // Lowercase roman: i, ii, iii, iv...
  if (/^[ivxlcdm]+$/.test(trimmed)) {
    return { style: 'roman-lower', start: romanToInt(trimmed) };
  }
  // Uppercase roman: I, II, III, IV...
  if (/^[IVXLCDM]+$/.test(trimmed)) {
    return { style: 'roman-upper', start: romanToInt(trimmed.toLowerCase()) };
  }

  return { style: 'numeric', start: 1 };
}

/** Convert a roman numeral string to integer */
function romanToInt(s: string): number {
  const map: Record<string, number> = {
    i: 1,
    v: 5,
    x: 10,
    l: 50,
    c: 100,
    d: 500,
    m: 1000,
  };
  let result = 0;
  for (let i = 0; i < s.length; i++) {
    const current = map[s[i]] ?? 0;
    const next = map[s[i + 1]] ?? 0;
    if (current < next) {
      result -= current;
    } else {
      result += current;
    }
  }
  return result || 1;
}

// ═══════════════════════════════════════════════════════════════════════════════
// §4  INLINE PARSER
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Parses inline Markdown content into an array of InlineNodes.
 * Handles: bold, italic, bold+italic, underline (++text++), strikethrough (~~text~~),
 * highlight (==text==), inline code (`code`), links, images, footnote refs,
 * superscript (^text^), subscript (~text~), emojis (:name:), HTML inline tags,
 * line breaks (two trailing spaces or `\`), and escaped characters.
 */
class InlineParser {
  private options: Required<MarkdownParserOptions>;

  constructor(options: Required<MarkdownParserOptions>) {
    this.options = options;
  }

  parse(input: string): InlineNode[] {
    const nodes: InlineNode[] = [];
    let i = 0;
    let textBuffer = '';

    const flushText = () => {
      if (textBuffer.length > 0) {
        nodes.push({ type: 'text', content: textBuffer });
        textBuffer = '';
      }
    };

    while (i < input.length) {
      // ── Escape character ─────────────────────────────────────────────
      if (input[i] === '\\' && i + 1 < input.length) {
        const nextChar = input[i + 1];
        if ('\\`*_{}[]()#+-.!~=^|>'.includes(nextChar)) {
          textBuffer += nextChar;
          i += 2;
          continue;
        }
      }

      // ── Line break (trailing `\` before newline) ────────────────────
      if (input[i] === '\\' && i + 1 < input.length && input[i + 1] === '\n') {
        flushText();
        nodes.push({ type: 'line_break' });
        i += 2;
        continue;
      }

      // ── Line break (two or more trailing spaces before newline) ─────
      if (input[i] === ' ' && i + 1 < input.length) {
        let spaces = 0;
        let j = i;
        while (j < input.length && input[j] === ' ') {
          spaces++;
          j++;
        }
        if (spaces >= 2 && j < input.length && input[j] === '\n') {
          flushText();
          nodes.push({ type: 'line_break' });
          i = j + 1;
          continue;
        }
      }

      // ── Inline code (backticks) ────────────────────────────────────
      if (input[i] === '`') {
        // Count opening backticks
        let ticks = 0;
        let j = i;
        while (j < input.length && input[j] === '`') {
          ticks++;
          j++;
        }
        // Find matching closing backticks
        const closePattern = '`'.repeat(ticks);
        const closeIdx = input.indexOf(closePattern, j);
        if (closeIdx !== -1) {
          flushText();
          let code = input.slice(j, closeIdx);
          // Strip one leading and trailing space if both present (GFM behaviour)
          if (code.length >= 2 && code[0] === ' ' && code[code.length - 1] === ' ') {
            code = code.slice(1, -1);
          }
          nodes.push({ type: 'inline_code', content: code });
          i = closeIdx + ticks;
          continue;
        }
      }

      // ── Inline Math ($...$ or $$...$$) ────────────────────────────
      if (input[i] === '$') {
        let j = i;
        let markers = 0;
        while (j < input.length && input[j] === '$' && markers < 2) {
          markers++;
          j++;
        }

        const delim = '$'.repeat(markers);
        const closeIdx = input.indexOf(delim, j);
        if (closeIdx !== -1) {
          flushText();
          const content = input.slice(j, closeIdx).trim();
          nodes.push({ type: 'inline_math', content });
          i = closeIdx + markers;
          continue;
        }
      }

      // ── Video directive: !video[alt](src "title"){...} ──────────────
      if (input.slice(i, i + 7).toLowerCase() === '!video[') {
        const parsed = parseBalancedLinkOrMedia(input, i + 6, false);
        if (parsed) {
          flushText();
          const attrBlock = parseMediaAttributeBlock(input, parsed.end);
          const attrs = attrBlock?.attrs ?? {};
          const src = sanitizeMediaUrl(parsed.url);
          const mime = inferVideoMimeType(src);
          nodes.push({
            type: 'video',
            src,
            sources: src ? [{ src, type: mime }] : [],
            alt: parsed.text || parsed.title || 'Video player',
            title: parsed.title,
            poster: attrs.poster ? sanitizeMediaUrl(attrs.poster) : undefined,
            autoplay: 'autoplay' in attrs && attrs.autoplay !== 'false',
            loop: 'loop' in attrs && attrs.loop !== 'false',
            muted: 'muted' in attrs && attrs.muted !== 'false',
            width: attrs.width || undefined,
          });
          i = attrBlock ? attrBlock.end : parsed.end;
          continue;
        }
      }

      // ── Image or Video: ![alt](src "title"){...} ──────────────────
      if (input[i] === '!' && input[i + 1] === '[') {
        const parsed = parseBalancedLinkOrMedia(input, i + 1, false);
        if (parsed) {
          flushText();
          const attrBlock = parseMediaAttributeBlock(input, parsed.end);
          const attrs = attrBlock?.attrs ?? {};
          const src = sanitizeMediaUrl(parsed.url);
          if (isVideoUrl(src)) {
            const mime = inferVideoMimeType(src);
            nodes.push({
              type: 'video',
              src,
              sources: src ? [{ src, type: mime }] : [],
              alt: parsed.text || parsed.title || 'Video player',
              title: parsed.title,
              poster: attrs.poster ? sanitizeMediaUrl(attrs.poster) : undefined,
              autoplay: 'autoplay' in attrs && attrs.autoplay !== 'false',
              loop: 'loop' in attrs && attrs.loop !== 'false',
              muted: 'muted' in attrs && attrs.muted !== 'false',
              width: attrs.width || undefined,
            });
          } else {
            nodes.push({
              type: 'image',
              src,
              alt: parsed.text,
              title: parsed.title,
              width: attrs.width || undefined,
            });
          }
          i = attrBlock ? attrBlock.end : parsed.end;
          continue;
        }
      }

      // ── Link: [text](href "title") ────────────────────────────────
      if (input[i] === '[') {
        // Footnote ref: [^id]
        if (this.options.extendedSyntax && input[i + 1] === '^') {
          const fnMatch = input.slice(i).match(/^\[\^([^\]]+)\]/);
          if (fnMatch) {
            flushText();
            nodes.push({ type: 'footnote_ref', id: fnMatch[1] });
            i += fnMatch[0].length;
            continue;
          }
        }

        const parsed = parseBalancedLinkOrMedia(input, i, true);
        if (parsed) {
          flushText();
          const href = sanitizeMediaUrl(parsed.url) || '#';
          nodes.push({
            type: 'link',
            href,
            title: parsed.title,
            children: this.parse(parsed.text),
          });
          i = parsed.end;
          continue;
        }
      }

      // ── Bold+Italic: ***text*** or ___text___ ─────────────────────
      if (
        (input.slice(i, i + 3) === '***' || input.slice(i, i + 3) === '___') &&
        i + 3 < input.length
      ) {
        const delim = input.slice(i, i + 3);
        const closeIdx = input.indexOf(delim, i + 3);
        if (closeIdx !== -1) {
          flushText();
          const inner = input.slice(i + 3, closeIdx);
          nodes.push({ type: 'bold_italic', children: this.parse(inner) });
          i = closeIdx + 3;
          continue;
        }
      }

      // ── Bold: **text** or __text__ ────────────────────────────────
      if (
        (input.slice(i, i + 2) === '**' || input.slice(i, i + 2) === '__') &&
        i + 2 < input.length
      ) {
        const delim = input.slice(i, i + 2);
        const closeIdx = input.indexOf(delim, i + 2);
        if (closeIdx !== -1) {
          flushText();
          const inner = input.slice(i + 2, closeIdx);
          nodes.push({ type: 'bold', children: this.parse(inner) });
          i = closeIdx + 2;
          continue;
        }
      }

      // ── Italic: *text* or _text_ ──────────────────────────────────
      if ((input[i] === '*' || input[i] === '_') && i + 1 < input.length) {
        const delim = input[i];
        // Don't consume if it's a double-delimiter (handled above)
        if (input[i + 1] !== delim) {
          const closeIdx = input.indexOf(delim, i + 1);
          if (closeIdx !== -1 && closeIdx > i + 1) {
            flushText();
            const inner = input.slice(i + 1, closeIdx);
            nodes.push({ type: 'italic', children: this.parse(inner) });
            i = closeIdx + 1;
            continue;
          }
        }
      }

      // ── Highlight: ==text== ───────────────────────────────────────
      if (this.options.extendedSyntax && input.slice(i, i + 2) === '==') {
        const closeIdx = input.indexOf('==', i + 2);
        if (closeIdx !== -1) {
          flushText();
          const inner = input.slice(i + 2, closeIdx);
          nodes.push({ type: 'highlight', children: this.parse(inner) });
          i = closeIdx + 2;
          continue;
        }
      }

      // ── Strikethrough: ~~text~~ ───────────────────────────────────
      if (this.options.gfm && input.slice(i, i + 2) === '~~') {
        const closeIdx = input.indexOf('~~', i + 2);
        if (closeIdx !== -1) {
          flushText();
          const inner = input.slice(i + 2, closeIdx);
          nodes.push({ type: 'strikethrough', children: this.parse(inner) });
          i = closeIdx + 2;
          continue;
        }
      }

      // ── Underline: ++text++ ───────────────────────────────────────
      if (this.options.extendedSyntax && input.slice(i, i + 2) === '++') {
        const closeIdx = input.indexOf('++', i + 2);
        if (closeIdx !== -1) {
          flushText();
          const inner = input.slice(i + 2, closeIdx);
          nodes.push({ type: 'underline', children: this.parse(inner) });
          i = closeIdx + 2;
          continue;
        }
      }

      // ── Superscript: ^text^ ───────────────────────────────────────
      if (this.options.extendedSyntax && input[i] === '^') {
        const closeIdx = input.indexOf('^', i + 1);
        if (closeIdx !== -1 && closeIdx > i + 1 && !input.slice(i + 1, closeIdx).includes(' ')) {
          flushText();
          const inner = input.slice(i + 1, closeIdx);
          nodes.push({ type: 'superscript', children: this.parse(inner) });
          i = closeIdx + 1;
          continue;
        }
      }

      // ── Subscript: ~text~ (single tilde, no spaces) ───────────────
      if (this.options.extendedSyntax && input[i] === '~' && input[i + 1] !== '~') {
        const closeIdx = input.indexOf('~', i + 1);
        if (closeIdx !== -1 && closeIdx > i + 1 && !input.slice(i + 1, closeIdx).includes(' ')) {
          flushText();
          const inner = input.slice(i + 1, closeIdx);
          nodes.push({ type: 'subscript', children: this.parse(inner) });
          i = closeIdx + 1;
          continue;
        }
      }

      // ── Emoji shortcode: :name: ───────────────────────────────────
      if (input[i] === ':') {
        const emojiMatch = input.slice(i).match(/^:([a-z_]+):/);
        if (emojiMatch && EMOJI_MAP[emojiMatch[1]]) {
          flushText();
          nodes.push({
            type: 'emoji',
            name: emojiMatch[1],
            unicode: EMOJI_MAP[emojiMatch[1]],
          });
          i += emojiMatch[0].length;
          continue;
        }
      }

      // ── Inline HTML: <tag> ... </tag> or self-closing <br/> ───────
      if (input[i] === '<') {
        // Intercept inline <video ...>...</video> or <video ... /> so it renders via our custom player
        if (!this.options.sanitizeHtml) {
          const inlineVideoMatch =
            input.slice(i).match(/^<video\b[^>]*>[\s\S]*?<\/video>/i) ??
            input.slice(i).match(/^<video\b[^>]*\/\s*>/i);
          if (inlineVideoMatch) {
            const videoNode = parseVideoHtmlElement(inlineVideoMatch[0]);
            if (videoNode) {
              flushText();
              nodes.push(videoNode);
              i += inlineVideoMatch[0].length;
              continue;
            }
          }
        }
        // Self-closing tags
        const selfCloseMatch = input.slice(i).match(/^<([a-zA-Z][a-zA-Z0-9]*)(?:\s[^>]*)?\s*\/?>/);
        if (selfCloseMatch) {
          const tag = selfCloseMatch[1].toLowerCase();
          if (['br', 'hr', 'img', 'wbr'].includes(tag)) {
            flushText();
            if (tag === 'br') {
              nodes.push({ type: 'line_break' });
            } else {
              nodes.push({ type: 'html_inline', content: selfCloseMatch[0] });
            }
            i += selfCloseMatch[0].length;
            continue;
          }
        }
        // Paired inline HTML tags
        const htmlMatch = input.slice(i).match(/^<([a-zA-Z][a-zA-Z0-9]*)[^>]*>[\s\S]*?<\/\1>/);
        if (htmlMatch) {
          flushText();
          nodes.push({ type: 'html_inline', content: htmlMatch[0] });
          i += htmlMatch[0].length;
          continue;
        }
        // Allow standalone tags like <br> as-is
        const standaloneMatch = input.slice(i).match(/^<[a-zA-Z][a-zA-Z0-9]*[^>]*>/);
        if (standaloneMatch) {
          flushText();
          nodes.push({ type: 'html_inline', content: standaloneMatch[0] });
          i += standaloneMatch[0].length;
          continue;
        }
      }

      // ── Plain text character ──────────────────────────────────────
      textBuffer += input[i];
      i++;
    }

    flushText();
    return nodes;
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// §5  BLOCK PARSER
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Parses Markdown text into a MarkdownDocument AST.
 * Processes blocks top-to-bottom: fenced code blocks → HTML blocks →
 * headings → horizontal rules → blockquotes → lists → tables →
 * definition lists → footnotes → paragraphs.
 */
class BlockParser {
  private options: Required<MarkdownParserOptions>;
  private inlineParser: InlineParser;
  private footnotes: Map<string, FootnoteDefinitionNode>;
  private headingCounter: Map<string, number>;

  constructor(options: Required<MarkdownParserOptions>) {
    this.options = options;
    this.inlineParser = new InlineParser(options);
    this.footnotes = new Map();
    this.headingCounter = new Map();
  }

  parse(input: string): MarkdownDocument {
    // Normalize line endings
    const normalized = input.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
    const lines = normalized.split('\n');
    const children = this.parseLines(lines);

    return { children, footnotes: this.footnotes };
  }

  private parseLines(lines: string[]): BlockNode[] {
    const nodes: BlockNode[] = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // ── Skip empty lines ─────────────────────────────────────────
      if (line.trim() === '') {
        i++;
        continue;
      }

      // ── Fenced code block (``` or ~~~) ───────────────────────────
      const fenceMatch = line.match(/^(\s{0,3})(```|~~~)(.*)$/);
      if (fenceMatch) {
        const indent = fenceMatch[1].length;
        const fence = fenceMatch[2];
        const infoString = fenceMatch[3].trim();
        const langMatch = infoString.match(/^(\S+)(?:\s+(.*))?$/);
        const language = langMatch?.[1] ?? '';
        const meta = langMatch?.[2];

        const codeLines: string[] = [];
        i++;
        let closed = false;
        while (i < lines.length) {
          const closeFenceMatch = lines[i].match(
            new RegExp(`^\\s{0,3}${fence.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}+\\s*$`),
          );
          if (closeFenceMatch) {
            closed = true;
            i++;
            break;
          }
          // Remove indent if present
          let codeLine = lines[i];
          if (indent > 0) {
            const leadingSpaces = codeLine.match(/^(\s*)/)?.[1]?.length ?? 0;
            codeLine = codeLine.slice(Math.min(indent, leadingSpaces));
          }
          codeLines.push(codeLine);
          i++;
        }
        // If unclosed, treat as a code block up to end of input
        if (!closed) {
          // All remaining lines are part of the code block
        }
        nodes.push({
          type: 'code_block',
          language,
          content: codeLines.join('\n'),
          meta,
        });
        continue;
      }

      // ── Display Math Block ($$ ... $$) ───────────────────────────
      const displayMathMatch = line.match(/^(\s{0,3})\$\$(.*)$/);
      if (displayMathMatch) {
        const _indent = displayMathMatch[1].length;
        let mathContent = displayMathMatch[2];
        i++;

        // If it ends on the same line
        if (mathContent.trim().endsWith('$$')) {
          mathContent = mathContent.trim().slice(0, -2);
          nodes.push({ type: 'math_block', content: mathContent });
        } else {
          // Multi-line math block
          const mathLines: string[] = [mathContent];
          let _closed = false;
          while (i < lines.length) {
            const closeMatch = lines[i].match(/^\s*(\$\$)\s*$/);
            if (closeMatch) {
              _closed = true;
              i++;
              break;
            }
            mathLines.push(lines[i]);
            i++;
          }
          nodes.push({
            type: 'math_block',
            content: mathLines.join('\n').trim(),
          });
        }
        continue;
      }

      // ── Indented code block (4+ spaces or 1 tab) ────────────────
      if (line.match(/^(?: {4}|\t)/)) {
        const codeLines: string[] = [];
        while (i < lines.length && (lines[i].match(/^(?: {4}|\t)/) || lines[i].trim() === '')) {
          if (lines[i].trim() === '') {
            codeLines.push('');
          } else {
            codeLines.push(lines[i].replace(/^(?: {4}|\t)/, ''));
          }
          i++;
        }
        // Trim trailing empty lines
        while (codeLines.length > 0 && codeLines[codeLines.length - 1] === '') {
          codeLines.pop();
        }
        nodes.push({
          type: 'code_block',
          language: '',
          content: codeLines.join('\n'),
        });
        continue;
      }

      // ── Video HTML block (<video ...>...</video> or <video ... />) ─
      if (line.match(/^\s{0,3}<video\b/i)) {
        const videoLines: string[] = [line];
        const selfClosing = /\/\s*>\s*$/.test(line);
        const closedSameLine = /<\/video>\s*$/i.test(line);
        i++;
        if (!selfClosing && !closedSameLine) {
          while (i < lines.length) {
            videoLines.push(lines[i]);
            if (lines[i].match(/<\/video>/i)) {
              i++;
              break;
            }
            i++;
          }
        }
        const rawVideoHtml = videoLines.join('\n');
        const videoNode = !this.options.sanitizeHtml ? parseVideoHtmlElement(rawVideoHtml) : null;
        if (videoNode) {
          nodes.push({ type: 'video_block', video: videoNode });
        } else {
          nodes.push({ type: 'html_block', content: rawVideoHtml });
        }
        continue;
      }

      // ── HTML block ───────────────────────────────────────────────
      const htmlBlockMatch = line.match(
        /^\s{0,3}<(div|pre|table|details|summary|p|ul|ol|dl|section|article|nav|header|footer|main|aside|figure|figcaption|fieldset|form|blockquote|h[1-6])(?:[>\s/]|$)/i,
      );
      if (htmlBlockMatch) {
        const rootTag = htmlBlockMatch[1].toLowerCase();
        const openRe = new RegExp(`<${rootTag}(?:[>\\s]|$)`, 'gi');
        const closeRe = new RegExp(`</${rootTag}\\s*>`, 'gi');
        const countDelta = (text: string) =>
          (text.match(openRe)?.length ?? 0) - (text.match(closeRe)?.length ?? 0);

        const htmlLines: string[] = [line];
        let depth = countDelta(line);
        i++;
        while (i < lines.length && depth > 0) {
          htmlLines.push(lines[i]);
          depth += countDelta(lines[i]);
          i++;
        }
        nodes.push({ type: 'html_block', content: htmlLines.join('\n') });
        continue;
      }

      // ── ATX Heading (# to ######) ───────────────────────────────
      const headingMatch = line.match(/^(#{1,6})\s+(.+?)(?:\s+#+)?\s*$/);
      if (headingMatch) {
        const level = headingMatch[1].length as 1 | 2 | 3 | 4 | 5 | 6;
        const content = headingMatch[2];
        const children = this.inlineParser.parse(content);
        const rawSlug = slugify(extractText(children));
        const id = this.uniqueHeadingId(rawSlug);
        nodes.push({ type: 'heading', level, children, id });
        i++;
        continue;
      }

      // ── Setext heading (underline with === or ---) ──────────────
      if (i + 1 < lines.length) {
        const nextLine = lines[i + 1];
        if (nextLine.match(/^\s{0,3}=+\s*$/)) {
          const children = this.inlineParser.parse(line.trim());
          const rawSlug = slugify(extractText(children));
          const id = this.uniqueHeadingId(rawSlug);
          nodes.push({ type: 'heading', level: 1, children, id });
          i += 2;
          continue;
        }
        if (nextLine.match(/^\s{0,3}-{2,}\s*$/) && !line.match(/^\s*$/)) {
          const children = this.inlineParser.parse(line.trim());
          const rawSlug = slugify(extractText(children));
          const id = this.uniqueHeadingId(rawSlug);
          nodes.push({ type: 'heading', level: 2, children, id });
          i += 2;
          continue;
        }
      }

      // ── Horizontal rule (---, ***, ___) ─────────────────────────
      if (line.match(/^\s{0,3}([-*_])\s*(\1\s*){2,}$/)) {
        nodes.push({ type: 'horizontal_rule' });
        i++;
        continue;
      }

      // ── Blockquote ──────────────────────────────────────────────
      if (line.match(/^\s{0,3}>/)) {
        const quoteLines: string[] = [];
        while (
          i < lines.length &&
          (lines[i].match(/^\s{0,3}>/) ||
            (lines[i].trim() !== '' && !lines[i].match(/^\s{0,3}(#{1,6}\s|```|~~~|[-*_]{3,}|\|)/)))
        ) {
          if (lines[i].match(/^\s{0,3}>/)) {
            // Remove the `> ` prefix (or just `>` without a space)
            quoteLines.push(lines[i].replace(/^\s{0,3}>\s?/, ''));
          } else {
            // Lazy continuation line
            quoteLines.push(lines[i]);
          }
          i++;
        }
        // Detect GFM / Obsidian callout syntax on the first line:
        // e.g. `> [!caution] Important` or `> [!NOTE]`
        let callout: CalloutMeta | undefined;
        let bodyLines = quoteLines;
        const firstQuoteLine = quoteLines[0] ?? '';
        const calloutMatch = firstQuoteLine.match(
          /^\s*\[!(note|info|tip|important|warning|caution|danger)\](?:[ \t]+(.+))?\s*$/i,
        );
        if (calloutMatch) {
          const rawKind = calloutMatch[1].toLowerCase();
          const typeMap: Record<string, CalloutType> = {
            note: 'note',
            info: 'note',
            tip: 'tip',
            important: 'important',
            warning: 'warning',
            caution: 'caution',
            danger: 'caution',
          };
          const defaultTitles: Record<CalloutType, string> = {
            note: 'Note',
            tip: 'Tip',
            important: 'Important',
            warning: 'Warning',
            caution: 'Caution',
          };
          const calloutType = typeMap[rawKind] ?? 'note';
          const customTitle = calloutMatch[2]?.trim();
          const titleText = customTitle || defaultTitles[calloutType];
          callout = {
            type: calloutType,
            title: this.inlineParser.parse(titleText),
          };
          bodyLines = quoteLines.slice(1);
        }

        // Recursively parse the content inside the blockquote
        const innerParser = new BlockParser(this.options);
        const innerDoc = innerParser.parse(bodyLines.join('\n'));
        // Merge footnotes from nested parse
        Array.from(innerDoc.footnotes.entries()).forEach(([k, v]) => {
          this.footnotes.set(k, v);
        });
        nodes.push({ type: 'blockquote', callout, children: innerDoc.children });
        continue;
      }

      // ── Table (GFM) ─────────────────────────────────────────────
      if (this.options.gfm && line.includes('|') && i + 1 < lines.length) {
        const separatorLine = lines[i + 1];
        if (separatorLine?.match(/^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/)) {
          const tableNode = this.parseTable(lines, i);
          if (tableNode) {
            nodes.push(tableNode.node);
            i = tableNode.endIndex;
            continue;
          }
        }
      }

      // ── Footnote definition [^id]: ... ──────────────────────────
      if (this.options.extendedSyntax) {
        const fnDefMatch = line.match(/^\[\^([^\]]+)\]:\s*(.*)$/);
        if (fnDefMatch) {
          const id = fnDefMatch[1];
          const firstLine = fnDefMatch[2];
          const fnLines: string[] = [firstLine];
          i++;
          // Continuation lines are indented
          while (i < lines.length && (lines[i].match(/^\s{2,}/) || lines[i].trim() === '')) {
            if (lines[i].trim() === '') {
              fnLines.push('');
            } else {
              fnLines.push(lines[i].replace(/^\s{2,}/, ''));
            }
            i++;
          }
          const innerParser = new BlockParser(this.options);
          const innerDoc = innerParser.parse(fnLines.join('\n'));
          const fnNode: FootnoteDefinitionNode = {
            type: 'footnote_definition',
            id,
            children: innerDoc.children,
          };
          this.footnotes.set(id, fnNode);
          nodes.push(fnNode);
          continue;
        }
      }

      // ── Definition list ─────────────────────────────────────────
      if (
        this.options.extendedSyntax &&
        i + 1 < lines.length &&
        lines[i + 1]?.match(/^\s{0,3}:\s+/)
      ) {
        const dlNode = this.parseDefinitionList(lines, i);
        if (dlNode) {
          nodes.push(dlNode.node);
          i = dlNode.endIndex;
          continue;
        }
      }

      // ── Unordered list (-, *, +) ────────────────────────────────
      if (line.match(/^\s{0,3}[-*+]\s+/)) {
        const listResult = this.parseUnorderedList(lines, i);
        nodes.push(listResult.node);
        i = listResult.endIndex;
        continue;
      }

      // ── Ordered list (1. / 1) / a. / a) / i. / I. / A.) ────────
      if (line.match(/^\s{0,3}(?:\d+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)]\s+/)) {
        const listResult = this.parseOrderedList(lines, i);
        nodes.push(listResult.node);
        i = listResult.endIndex;
        continue;
      }

      // ── Paragraph (default) ─────────────────────────────────────
      {
        const paraLines: string[] = [line];
        i++;
        while (i < lines.length) {
          const nextLine = lines[i];
          // Stop at: blank line, heading, fence, rule, blockquote, list, table separator, html block
          if (
            nextLine.trim() === '' ||
            nextLine.match(/^#{1,6}\s/) ||
            nextLine.match(/^(\s{0,3})(```|~~~)/) ||
            nextLine.match(/^\s{0,3}([-*_])\s*(\1\s*){2,}$/) ||
            nextLine.match(/^\s{0,3}>/) ||
            nextLine.match(/^\s{0,3}[-*+]\s+/) ||
            nextLine.match(/^\s{0,3}(?:\d+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)]\s+/) ||
            nextLine.match(/^\s{0,3}<(?:div|pre|table|details|figure|video)[>\s/]/i) ||
            (nextLine.match(/^\s{0,3}=+\s*$/) && paraLines.length === 1) ||
            (nextLine.match(/^\s{0,3}-{2,}\s*$/) && paraLines.length === 1)
          ) {
            break;
          }
          paraLines.push(nextLine);
          i++;
        }
        const content = paraLines.join('\n');
        const children = this.inlineParser.parse(content);
        nodes.push({ type: 'paragraph', children });
      }
    }

    return nodes;
  }

  /** Generate a unique heading ID (appends -1, -2 etc. for duplicates) */
  private uniqueHeadingId(rawSlug: string): string {
    if (!this.options.headingIds) return '';
    const slug = rawSlug || 'heading';
    const count = this.headingCounter.get(slug) ?? 0;
    this.headingCounter.set(slug, count + 1);
    return count === 0 ? slug : `${slug}-${count}`;
  }

  /** Parse a GFM table starting at line index `start` */
  private parseTable(lines: string[], start: number): { node: TableNode; endIndex: number } | null {
    const parseRow = (line: string): string[] => {
      let trimmed = line.trim();
      if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
      if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
      return trimmed.split('|').map((cell) => cell.trim());
    };

    // Header row
    const headerCells = parseRow(lines[start]);
    // Separator row
    const sepCells = parseRow(lines[start + 1]);

    if (headerCells.length === 0) return null;

    // Parse alignments
    const alignments: TableAlignment[] = sepCells.map((cell) => {
      const trimmed = cell.trim();
      const left = trimmed.startsWith(':');
      const right = trimmed.endsWith(':');
      if (left && right) return { align: 'center' };
      if (right) return { align: 'right' };
      if (left) return { align: 'left' };
      return { align: 'none' };
    });

    // Parse header inline content
    const headers = headerCells.map((cell) => this.inlineParser.parse(cell));

    // Parse body rows
    const rows: InlineNode[][][] = [];
    let i = start + 2;
    while (i < lines.length) {
      const line = lines[i];
      if (!line.includes('|') || line.trim() === '') break;
      const cells = parseRow(line);
      rows.push(cells.map((cell) => this.inlineParser.parse(cell)));
      i++;
    }

    return {
      node: { type: 'table', headers, alignments, rows },
      endIndex: i,
    };
  }

  /** Parse a definition list starting at line index `start` */
  private parseDefinitionList(
    lines: string[],
    start: number,
  ): { node: DefinitionListNode; endIndex: number } | null {
    const items: DefinitionListNode['items'] = [];
    let i = start;

    while (i < lines.length) {
      const termLine = lines[i];
      if (!termLine || termLine.trim() === '') {
        i++;
        continue;
      }

      // Check if next line is a definition
      if (i + 1 >= lines.length || !lines[i + 1]?.match(/^\s{0,3}:\s+/)) break;

      const term = this.inlineParser.parse(termLine.trim());
      const definitions: InlineNode[][] = [];
      i++;

      while (i < lines.length && lines[i]?.match(/^\s{0,3}:\s+/)) {
        const defContent = lines[i].replace(/^\s{0,3}:\s+/, '');
        definitions.push(this.inlineParser.parse(defContent));
        i++;
      }

      items.push({ term, definitions });
    }

    if (items.length === 0) return null;

    return {
      node: { type: 'definition_list', items },
      endIndex: i,
    };
  }

  /** Parse an unordered list starting at line index `start` */
  private parseUnorderedList(
    lines: string[],
    start: number,
  ): { node: UnorderedListNode; endIndex: number } {
    const items: ListItemNode[] = [];
    let i = start;

    while (i < lines.length) {
      const match = lines[i].match(/^(\s{0,3})([-*+])\s+(.*)/);
      if (!match) break;

      const itemIndent = match[1].length;
      let content = match[3];

      // Check for task list checkbox
      let checked: boolean | undefined;
      if (this.options.gfm) {
        const taskMatch = content.match(/^\[([ xX])\]\s+(.*)/);
        if (taskMatch) {
          checked = taskMatch[1].toLowerCase() === 'x';
          content = taskMatch[2];
        }
      }

      i++;

      // Collect continuation lines and detect sub-lists
      const subLines: string[] = [];
      while (i < lines.length) {
        const nextLine = lines[i];
        if (nextLine.trim() === '') {
          // Blank line might be a separator - peek ahead
          if (i + 1 < lines.length && lines[i + 1].match(/^\s{2,}/)) {
            subLines.push('');
            i++;
            continue;
          }
          break;
        }
        // If indented more than original list marker, it's a continuation or sub-list
        const nextIndent = nextLine.match(/^(\s*)/)?.[1]?.length ?? 0;
        if (nextIndent > itemIndent + 1) {
          subLines.push(nextLine);
          i++;
        } else if (nextLine.match(/^\s{0,3}[-*+]\s+/)) {
          // Same-level list item → stop
          break;
        } else {
          break;
        }
      }

      // If there are sub-lines, check if they form a sub-list
      let subList: UnorderedListNode | OrderedListNode | undefined;
      if (subLines.length > 0) {
        // De-indent sub-lines
        const minIndent = Math.min(
          ...subLines
            .filter((l) => l.trim() !== '')
            .map((l) => l.match(/^(\s*)/)?.[1]?.length ?? 0),
        );
        const dedented = subLines.map((l) => (l.trim() === '' ? '' : l.slice(minIndent)));

        // Check if sub-lines form a list
        const firstSub = dedented.find((l) => l.trim() !== '');
        if (firstSub?.match(/^\s{0,3}[-*+]\s+/)) {
          const subResult = this.parseUnorderedList(dedented, 0);
          subList = subResult.node;
        } else if (firstSub?.match(/^\s{0,3}(?:\d+|[a-zA-Z])[.)]\s+/)) {
          const subResult = this.parseOrderedList(dedented, 0);
          subList = subResult.node;
        } else {
          // Continuation text - append to content
          content += `\n${dedented.join('\n')}`;
        }
      }

      const children = this.inlineParser.parse(content);
      items.push({ children, subList, checked });
    }

    return { node: { type: 'unordered_list', items }, endIndex: i };
  }

  /** Parse an ordered list starting at line index `start` */
  private parseOrderedList(
    lines: string[],
    start: number,
  ): { node: OrderedListNode; endIndex: number } {
    const items: ListItemNode[] = [];
    let i = start;

    // Detect style from first marker
    const firstMatch = lines[start].match(/^\s{0,3}((?:\d+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)])\s+/);
    const { style, start: listStart } = firstMatch
      ? detectListStyle(firstMatch[1])
      : { style: 'numeric' as OrderedListStyle, start: 1 };

    const listPattern = /^(\s{0,3})(?:\d+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)]\s+(.*)/;

    while (i < lines.length) {
      const match = lines[i].match(listPattern);
      if (!match) break;

      const itemIndent = match[1].length;
      let content = match[2];

      // Check for task list checkbox
      let checked: boolean | undefined;
      if (this.options.gfm) {
        const taskMatch = content.match(/^\[([ xX])\]\s+(.*)/);
        if (taskMatch) {
          checked = taskMatch[1].toLowerCase() === 'x';
          content = taskMatch[2];
        }
      }

      i++;

      // Collect continuation / sub-list lines
      const subLines: string[] = [];
      while (i < lines.length) {
        const nextLine = lines[i];
        if (nextLine.trim() === '') {
          if (i + 1 < lines.length && lines[i + 1].match(/^\s{2,}/)) {
            subLines.push('');
            i++;
            continue;
          }
          break;
        }
        const nextIndent = nextLine.match(/^(\s*)/)?.[1]?.length ?? 0;
        if (nextIndent > itemIndent + 1) {
          subLines.push(nextLine);
          i++;
        } else if (nextLine.match(listPattern)) {
          break;
        } else {
          break;
        }
      }

      let subList: UnorderedListNode | OrderedListNode | undefined;
      if (subLines.length > 0) {
        const minIndent = Math.min(
          ...subLines
            .filter((l) => l.trim() !== '')
            .map((l) => l.match(/^(\s*)/)?.[1]?.length ?? 0),
        );
        const dedented = subLines.map((l) => (l.trim() === '' ? '' : l.slice(minIndent)));
        const firstSub = dedented.find((l) => l.trim() !== '');
        if (firstSub?.match(/^\s{0,3}[-*+]\s+/)) {
          const subResult = this.parseUnorderedList(dedented, 0);
          subList = subResult.node;
        } else if (firstSub?.match(/^\s{0,3}(?:\d+|[a-zA-Z]|[ivxlcdmIVXLCDM]+)[.)]\s+/)) {
          const subResult = this.parseOrderedList(dedented, 0);
          subList = subResult.node;
        } else {
          content += `\n${dedented.join('\n')}`;
        }
      }

      const children = this.inlineParser.parse(content);
      items.push({ children, subList, checked });
    }

    return {
      node: { type: 'ordered_list', start: listStart, style, items },
      endIndex: i,
    };
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// §6  HTML RENDERER
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * Renders a MarkdownDocument AST into an HTML string.
 */
class HtmlRenderer {
  private options: Required<MarkdownParserOptions>;
  private prefix: string;

  constructor(options: Required<MarkdownParserOptions>) {
    this.options = options;
    this.prefix = options.classPrefix;
  }

  render(doc: MarkdownDocument): string {
    return this.renderBlocks(doc.children) + this.renderFootnoteSection(doc.footnotes);
  }

  // ── Block rendering ──────────────────────────────────────────────────────

  private renderBlocks(nodes: BlockNode[]): string {
    return nodes.map((node) => this.renderBlock(node)).join('\n');
  }

  private renderBlock(node: BlockNode): string {
    switch (node.type) {
      case 'heading':
        return this.renderHeading(node);
      case 'paragraph':
        return this.renderParagraph(node);
      case 'code_block':
        return this.renderCodeBlock(node);
      case 'blockquote':
        return this.renderBlockquote(node);
      case 'horizontal_rule':
        return '<hr />';
      case 'unordered_list':
        return this.renderUnorderedList(node);
      case 'ordered_list':
        return this.renderOrderedList(node);
      case 'table':
        return this.renderTable(node);
      case 'definition_list':
        return this.renderDefinitionList(node);
      case 'footnote_definition':
        return ''; // Rendered separately in footnote section
      case 'html_block':
        if (this.options.sanitizeHtml) return escapeHtml(node.content);
        return this.transformHtmlVideos(node.content);
      case 'video_block':
        return this.renderVideoFigure(node.video);
      case 'math_block': {
        const latexAttr = escapeHtml(node.content);
        try {
          return `<div class="${this.prefix}-math-display" data-latex="${latexAttr}">${katex.renderToString(node.content, { displayMode: true, throwOnError: false })}</div>`;
        } catch (_e) {
          return `<div class="${this.prefix}-math-display" data-latex="${latexAttr}">${escapeHtml(node.content)}</div>`;
        }
      }
      case 'empty':
        return '';
    }
  }

  /** Replace raw HTML `<video>` tags inside html_block with our custom video player mount */
  private transformHtmlVideos(html: string): string {
    return html.replace(/<video\b[^>]*>[\s\S]*?<\/video>|<video\b[^>]*\/\s*>/gi, (match) => {
      const videoNode = parseVideoHtmlElement(match);
      return videoNode ? this.renderVideoMount(videoNode) : match;
    });
  }

  /**
   * Render a paragraph, promoting standalone media (images, linked images, and videos)
   * into semantic `<figure>` blocks and splitting around inline videos so HTML5 stays valid.
   */
  private renderParagraph(node: ParagraphNode): string {
    const meaningful = node.children.filter(
      (child) => !(child.type === 'text' && child.content.trim() === ''),
    );

    if (meaningful.length === 1) {
      const only = meaningful[0];
      if (only.type === 'image') {
        return this.renderImageFigure(only);
      }
      if (only.type === 'video') {
        return this.renderVideoFigure(only);
      }
      if (only.type === 'link' && only.children.length === 1 && only.children[0].type === 'image') {
        return this.renderImageFigure(only.children[0], only);
      }
    }

    // If a paragraph contains a video alongside text, split into valid <p> and <figure> blocks.
    if (node.children.some((child) => child.type === 'video')) {
      const blocks: string[] = [];
      let inlineBuffer: InlineNode[] = [];
      const flushBuffer = () => {
        const html = this.renderInlines(inlineBuffer).trim();
        if (html) blocks.push(`<p>${html}</p>`);
        inlineBuffer = [];
      };
      for (const child of node.children) {
        if (child.type === 'video') {
          flushBuffer();
          blocks.push(this.renderVideoFigure(child));
        } else {
          inlineBuffer.push(child);
        }
      }
      flushBuffer();
      return blocks.join('\n');
    }

    return `<p>${this.renderInlines(node.children)}</p>`;
  }

  private renderImageTag(node: ImageNode, isInline: boolean): string {
    const src = escapeHtml(node.src);
    const alt = escapeHtml(node.alt);
    const titleAttr = node.title && isInline ? ` title="${escapeHtml(node.title)}"` : '';
    const classAttr = isInline ? ` class="${this.prefix}-inline-img"` : '';
    const normalizedWidth = normalizeMediaWidth(node.width);
    const widthStyle = normalizedWidth ? ` style="width: ${escapeHtml(normalizedWidth)}"` : '';
    return `<img src="${src}" alt="${alt}"${titleAttr}${classAttr}${widthStyle} loading="lazy" decoding="async" />`;
  }

  private renderImageFigure(node: ImageNode, wrappingLink?: LinkNode): string {
    const imgHtml = this.renderImageTag(node, false);
    const mediaHtml = wrappingLink
      ? (() => {
          const title = wrappingLink.title ? ` title="${escapeHtml(wrappingLink.title)}"` : '';
          const isAnchor = wrappingLink.href.startsWith('#');
          const targetAttr = isAnchor ? '' : ' target="_blank" rel="noopener noreferrer"';
          return `<a href="${escapeHtml(wrappingLink.href)}"${title}${targetAttr}>${imgHtml}</a>`;
        })()
      : imgHtml;
    const caption = node.title
      ? `\n<figcaption class="${this.prefix}-figcaption">${escapeHtml(node.title)}</figcaption>`
      : '';
    return `<figure class="${this.prefix}-figure ${this.prefix}-image-figure">\n${mediaHtml}${caption}\n</figure>`;
  }

  private renderVideoMount(node: VideoNode): string {
    const sourcesJson = escapeHtml(JSON.stringify(node.sources ?? []));
    const attrs: string[] = [
      `class="${this.prefix}-video-player"`,
      `data-video-src="${escapeHtml(node.src)}"`,
      `data-video-sources="${sourcesJson}"`,
      `data-video-alt="${escapeHtml(node.alt)}"`,
    ];
    if (node.title) attrs.push(`data-video-title="${escapeHtml(node.title)}"`);
    if (node.poster) attrs.push(`data-video-poster="${escapeHtml(node.poster)}"`);
    if (node.autoplay) attrs.push('data-video-autoplay="true"');
    if (node.loop) attrs.push('data-video-loop="true"');
    if (node.muted) attrs.push('data-video-muted="true"');
    const normalizedWidth = normalizeMediaWidth(node.width);
    if (normalizedWidth) attrs.push(`data-video-width="${escapeHtml(normalizedWidth)}"`);

    const fallbackSrc = node.src ? ` src="${escapeHtml(node.src)}"` : '';
    const fallbackPoster = node.poster ? ` poster="${escapeHtml(node.poster)}"` : '';
    return `<div ${attrs.join(' ')}><noscript><video controls playsinline preload="metadata"${fallbackSrc}${fallbackPoster}></video></noscript></div>`;
  }

  private renderVideoFigure(node: VideoNode): string {
    const mount = this.renderVideoMount(node);
    const caption = node.title
      ? `\n<figcaption class="${this.prefix}-figcaption">${escapeHtml(node.title)}</figcaption>`
      : '';
    return `<figure class="${this.prefix}-figure ${this.prefix}-video-figure">\n${mount}${caption}\n</figure>`;
  }

  private renderBlockquote(node: BlockquoteNode): string {
    if (!node.callout) {
      return `<div class="${this.prefix}-blockquote">\n${this.renderBlocks(node.children)}\n</div>`;
    }

    const icons: Record<CalloutType, string> = {
      note: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"></circle><path d="M12 16v-4"></path><path d="M12 8h.01"></path></svg>',
      tip: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"></path><path d="M9 18h6"></path><path d="M10 22h4"></path></svg>',
      important:
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path><path d="M12 7v4"></path><path d="M12 15h.01"></path></svg>',
      warning:
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"></path><path d="M12 9v4"></path><path d="M12 17h.01"></path></svg>',
      caution:
        '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 16h.01"></path><path d="M12 8v4"></path><path d="M15.312 2a2 2 0 0 1 1.414.586l4.688 4.688A2 2 0 0 1 22 8.688v6.624a2 2 0 0 1-.586 1.414l-4.688 4.688a2 2 0 0 1-1.414.586H8.688a2 2 0 0 1-1.414-.586l-4.688-4.688A2 2 0 0 1 2 15.312V8.688a2 2 0 0 1 .586-1.414l4.688-4.688A2 2 0 0 1 8.688 2z"></path></svg>',
    };

    const { type, title } = node.callout;
    const titleHtml = this.renderInlines(title);
    const bodyHtml = this.renderBlocks(node.children).trim();
    const bodySection = bodyHtml
      ? `\n<div class="${this.prefix}-callout-body">\n${bodyHtml}\n</div>`
      : '';

    return `<div class="${this.prefix}-callout ${this.prefix}-callout-${type}" role="note">\n<div class="${this.prefix}-callout-title">\n<span class="${this.prefix}-callout-icon" aria-hidden="true">${icons[type]}</span>\n<span>${titleHtml}</span>\n</div>${bodySection}\n</div>`;
  }

  private renderHeading(node: HeadingNode): string {
    const tag = `h${node.level}`;
    const idAttr = node.id ? ` id="${escapeHtml(node.id)}"` : '';
    const content = this.renderInlines(node.children);
    return `<${tag}${idAttr}>${content}</${tag}>`;
  }

  private renderCodeBlock(node: CodeBlockNode): string {
    const rawLang = node.language ? node.language.trim() : '';
    const normalizedLang = rawLang.toLowerCase();

    let highlightedContent: string;
    if (normalizedLang && hljs.getLanguage(normalizedLang)) {
      try {
        highlightedContent = hljs.highlight(node.content, {
          language: normalizedLang,
          ignoreIllegals: true,
        }).value;
      } catch {
        highlightedContent = escapeHtml(node.content);
      }
    } else if (normalizedLang) {
      try {
        highlightedContent = hljs.highlightAuto(node.content).value;
      } catch {
        highlightedContent = escapeHtml(node.content);
      }
    } else {
      highlightedContent = escapeHtml(node.content);
    }

    const langClass = rawLang ? ` class="hljs language-${escapeHtml(rawLang)}"` : ' class="hljs"';
    const metaAttr = node.meta ? ` data-meta="${escapeHtml(node.meta)}"` : '';
    return `<pre><code${langClass}${metaAttr}>${highlightedContent}</code></pre>`;
  }

  private renderUnorderedList(node: UnorderedListNode): string {
    const items = node.items.map((item) => this.renderListItem(item)).join('\n');
    return `<ul>\n${items}\n</ul>`;
  }

  private renderOrderedList(node: OrderedListNode): string {
    const startAttr = node.start !== 1 ? ` start="${node.start}"` : '';
    const typeAttr = this.getOlType(node.style);
    const items = node.items.map((item) => this.renderListItem(item)).join('\n');
    return `<ol${typeAttr}${startAttr}>\n${items}\n</ol>`;
  }

  private getOlType(style: OrderedListStyle): string {
    switch (style) {
      case 'numeric':
        return '';
      case 'alpha-lower':
        return ' type="a"';
      case 'alpha-upper':
        return ' type="A"';
      case 'roman-lower':
        return ' type="i"';
      case 'roman-upper':
        return ' type="I"';
    }
  }

  private renderListItem(item: ListItemNode): string {
    let content = this.renderInlines(item.children);

    // Task list checkbox
    if (item.checked !== undefined) {
      const checkbox = item.checked
        ? `<input type="checkbox" checked disabled /> `
        : `<input type="checkbox" disabled /> `;
      content = checkbox + content;
    }

    const subListHtml = item.subList
      ? '\n' +
        (item.subList.type === 'unordered_list'
          ? this.renderUnorderedList(item.subList)
          : this.renderOrderedList(item.subList))
      : '';

    return `<li>${content}${subListHtml}</li>`;
  }

  private renderTable(node: TableNode): string {
    const headerCells = node.headers.map((cell, idx) => {
      const align = node.alignments[idx]?.align;
      const style = align && align !== 'none' ? ` style="text-align: ${align}"` : '';
      return `<th${style}>${this.renderInlines(cell)}</th>`;
    });
    const thead = `<thead>\n<tr>\n${headerCells.join('\n')}\n</tr>\n</thead>`;

    const bodyRows = node.rows.map((row) => {
      const cells = row.map((cell, idx) => {
        const align = node.alignments[idx]?.align;
        const style = align && align !== 'none' ? ` style="text-align: ${align}"` : '';
        return `<td${style}>${this.renderInlines(cell)}</td>`;
      });
      return `<tr>\n${cells.join('\n')}\n</tr>`;
    });
    const tbody = bodyRows.length > 0 ? `<tbody>\n${bodyRows.join('\n')}\n</tbody>` : '';

    // The wrapper is the horizontal scroll container, so wide tables never blow out the page.
    return `<div class="${this.prefix}-table-wrap"><table class="${this.prefix}-table">\n${thead}\n${tbody}\n</table></div>`;
  }

  private renderDefinitionList(node: DefinitionListNode): string {
    const items = node.items
      .map((item) => {
        const dt = `<dt>${this.renderInlines(item.term)}</dt>`;
        const dds = item.definitions.map((def) => `<dd>${this.renderInlines(def)}</dd>`).join('\n');
        return `${dt}\n${dds}`;
      })
      .join('\n');
    return `<dl>\n${items}\n</dl>`;
  }

  private renderFootnoteSection(footnotes: Map<string, FootnoteDefinitionNode>): string {
    if (footnotes.size === 0) return '';

    const items = Array.from(footnotes.entries())
      .map(([id, fn]) => {
        const content = this.renderBlocks(fn.children);
        return `<li id="fn-${escapeHtml(id)}">\n${content}\n<a href="#fnref-${escapeHtml(id)}" class="${this.prefix}-footnote-backref" aria-label="Back to content">↩</a>\n</li>`;
      })
      .join('\n');

    return `\n<section class="${this.prefix}-footnotes" role="doc-endnotes">\n<ol>\n${items}\n</ol>\n</section>`;
  }

  // ── Inline rendering ─────────────────────────────────────────────────────

  /** Render an array of inline nodes to HTML. Public for use by MarkdownParser.parseInline(). */
  renderInlineNodes(nodes: InlineNode[]): string {
    return this.renderInlines(nodes);
  }

  private renderInlines(nodes: InlineNode[]): string {
    return nodes.map((node) => this.renderInline(node)).join('');
  }

  private renderInline(node: InlineNode): string {
    switch (node.type) {
      case 'text':
        return escapeHtml(node.content);
      case 'bold':
        return `<strong>${this.renderInlines(node.children)}</strong>`;
      case 'italic':
        return `<em>${this.renderInlines(node.children)}</em>`;
      case 'bold_italic':
        return `<strong><em>${this.renderInlines(node.children)}</em></strong>`;
      case 'underline':
        return `<u>${this.renderInlines(node.children)}</u>`;
      case 'strikethrough':
        return `<del>${this.renderInlines(node.children)}</del>`;
      case 'highlight':
        return `<mark>${this.renderInlines(node.children)}</mark>`;
      case 'inline_code':
        return `<code>${escapeHtml(node.content)}</code>`;
      case 'link': {
        const title = node.title ? ` title="${escapeHtml(node.title)}"` : '';
        const isAnchor = node.href.startsWith('#');
        const targetAttr = isAnchor ? '' : ' target="_blank" rel="noopener noreferrer"';
        const hasMediaChild = node.children.some(
          (child) => child.type === 'image' || child.type === 'video',
        );
        const hostname = !hasMediaChild ? getExternalLinkHostname(node.href) : null;
        const classAttr = hostname ? ` class="${this.prefix}-ext-link"` : '';
        const faviconHtml = hostname
          ? `<img class="${this.prefix}-link-favicon" src="https://www.google.com/s2/favicons?domain=${escapeHtml(hostname)}&amp;sz=32" alt="" width="14" height="14" loading="lazy" decoding="async" aria-hidden="true" />`
          : '';
        return `<a href="${escapeHtml(node.href)}"${classAttr}${title}${targetAttr}>${faviconHtml}${this.renderInlines(node.children)}</a>`;
      }
      case 'image':
        return this.renderImageTag(node, true);
      case 'video':
        return this.renderVideoMount(node);
      case 'line_break':
        return '<br />';
      case 'footnote_ref':
        return `<sup class="${this.prefix}-footnote-ref"><a href="#fn-${escapeHtml(node.id)}" id="fnref-${escapeHtml(node.id)}">[${escapeHtml(node.id)}]</a></sup>`;
      case 'superscript':
        return `<sup>${this.renderInlines(node.children)}</sup>`;
      case 'subscript':
        return `<sub>${this.renderInlines(node.children)}</sub>`;
      case 'emoji':
        return `<span class="${this.prefix}-emoji" title=":${escapeHtml(node.name)}:" role="img" aria-label="${escapeHtml(node.name)}">${node.unicode}</span>`;
      case 'inline_math': {
        const latexAttr = escapeHtml(node.content);
        try {
          return `<span class="${this.prefix}-math-inline" data-latex="${latexAttr}">${katex.renderToString(node.content, { displayMode: false, throwOnError: false })}</span>`;
        } catch (_e) {
          return `<span class="${this.prefix}-math-inline" data-latex="${latexAttr}">${escapeHtml(node.content)}</span>`;
        }
      }
      case 'html_inline':
        return this.options.sanitizeHtml ? escapeHtml(node.content) : node.content;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════════════
// §7  PUBLIC API
// ═══════════════════════════════════════════════════════════════════════════════

/**
 * The main MarkdownParser class.
 *
 * @example
 * ```ts
 * import { MarkdownParser } from '@/lib/markdown-parser';
 *
 * const parser = new MarkdownParser();
 *
 * // Parse to AST
 * const ast = parser.parseToAst('# Hello **world**');
 *
 * // Parse directly to HTML
 * const html = parser.parse('# Hello **world**');
 * // → '<h1 id="hello-world">Hello <strong>world</strong></h1>'
 * ```
 */
export class MarkdownParser {
  private options: Required<MarkdownParserOptions>;

  constructor(options?: MarkdownParserOptions) {
    this.options = { ...DEFAULT_OPTIONS, ...options };
  }

  /**
   * Parse Markdown input into a structured AST (MarkdownDocument).
   * Useful when you need to inspect or transform the document tree
   * before rendering.
   */
  parseToAst(input: string): MarkdownDocument {
    const blockParser = new BlockParser(this.options);
    return blockParser.parse(input);
  }

  /**
   * Parse Markdown input and render it to an HTML string.
   * This is the main entry point for most use-cases.
   */
  parse(input: string): string {
    const doc = this.parseToAst(input);
    const renderer = new HtmlRenderer(this.options);
    return renderer.render(doc);
  }

  /**
   * Parse only inline Markdown content (no block-level structures).
   * Useful for rendering inline content like table cells or headings
   * from pre-split text.
   */
  parseInline(input: string): string {
    const inlineParser = new InlineParser(this.options);
    const nodes = inlineParser.parse(input);
    const renderer = new HtmlRenderer(this.options);
    return renderer.renderInlineNodes(nodes);
  }
}

/**
 * Convenience function: parse Markdown to HTML with default options.
 *
 * @example
 * ```ts
 * import { parseMarkdown } from '@/lib/markdown-parser';
 *
 * const html = parseMarkdown('Hello **world**');
 * // → '<p>Hello <strong>world</strong></p>'
 * ```
 */
export function parseMarkdown(input: string, options?: MarkdownParserOptions): string {
  const parser = new MarkdownParser(options);
  return parser.parse(input);
}

/**
 * Convenience function: parse Markdown to AST with default options.
 */
export function parseMarkdownToAst(
  input: string,
  options?: MarkdownParserOptions,
): MarkdownDocument {
  const parser = new MarkdownParser(options);
  return parser.parseToAst(input);
}
