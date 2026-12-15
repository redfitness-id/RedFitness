import StarterKit from '@tiptap/starter-kit';
import Image from '@tiptap/extension-image';
import { TableKit } from '@tiptap/extension-table';
import { Markdown } from '@tiptap/markdown';

export const editorialExtensions = [
  StarterKit.configure({
    heading: { levels: [2, 3] },
    link: { openOnClick: false, autolink: false, linkOnPaste: false },
  }),
  Image.configure({ inline: false, allowBase64: false }),
  TableKit,
  Markdown.configure({ markedOptions: { gfm: true } }),
];
