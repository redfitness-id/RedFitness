import { useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import {
  Alert, Autocomplete, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle,
  Divider, IconButton, Stack, TextField, Tooltip,
} from '@mui/material';
import {
  Undo2, Redo2, Bold, Italic, List, ListOrdered, Quote, Link2, ImagePlus,
  Table2, Eraser, type LucideIcon,
} from 'lucide-react';
import { articles, articlePath } from 'src/content/articles/index.mjs';
import { isEditorialImage } from 'src/content/articles/editorial-draft.mjs';
import { editorialExtensions } from './editor-extensions.mjs';

const publicLinks = articles.map(article => ({
  label: article.title, href: `/articles/${article.articleId}`, path: articlePath(article),
}));

function safeLink(value: string) {
  if (/^\/(?!\/)[^\s\\]+$/.test(value)) return true;
  try { return ['https:', 'http:'].includes(new URL(value).protocol); }
  catch { return false; }
}

export default function RichEditor({ initialMarkdown, onChange }: { initialMarkdown: string; onChange: (value: string) => void }) {
  const [dialog, setDialog] = useState<'link' | 'image'>();
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [error, setError] = useState('');
  const editor = useEditor({
    extensions: editorialExtensions,
    content: initialMarkdown,
    contentType: 'markdown',
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { role: 'textbox', 'aria-label': 'Article body', 'aria-multiline': 'true' } },
    onUpdate: ({ editor: instance }) => onChange(instance.getMarkdown()),
  });

  if (!editor) return null;

  function open(kind: 'link' | 'image') {
    setUrl(kind === 'link' ? String(editor?.getAttributes('link').href ?? '') : '');
    setAlt('');
    setError('');
    setDialog(kind);
  }

  function apply() {
    if (!editor) return;
    const value = url.trim();
    if (dialog === 'image') {
      if (!isEditorialImage(value) || !alt.trim()) {
        setError('Enter a public HTTPS or repository image URL and descriptive alt text.');
        return;
      }
      editor.chain().focus().setImage({ src: value, alt: alt.trim() }).run();
    } else {
      if (!safeLink(value)) {
        setError('Enter a website URL or a site path.');
        return;
      }
      const target = publicLinks.find(item => item.path === value || `https://www.redfitness.co.id${item.path}` === value)?.href ?? value;
      const { empty, from } = editor.state.selection;
      if (empty && !editor.isActive('link')) {
        const label = publicLinks.find(item => item.href === target)?.label ?? target;
        editor.chain().focus().insertContent({ type: 'text', text: label, marks: [{ type: 'link', attrs: { href: target } }] })
          .setTextSelection(from + label.length).run();
      } else editor.chain().focus().extendMarkRange('link').setLink({ href: target }).run();
    }
    setDialog(undefined);
  }

  const button = (label: string, Icon: LucideIcon, action: () => void, active?: boolean, disabled = false) => (
    <Tooltip title={label} key={label}><span>
      <IconButton size="small" aria-label={label} aria-pressed={active} onClick={action} disabled={disabled}
        onMouseDown={event => event.preventDefault()} color={active ? 'primary' : 'default'}>
        <Icon size={17} />
      </IconButton>
    </span></Tooltip>
  );

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 1, minWidth: 0,
      '& .tiptap': { minHeight: 355, p: { xs: 2, md: 3 }, outline: 'none', overflowWrap: 'anywhere', overflowX: 'auto' },
      '& .tiptap:focus-visible': { outline: '1px solid', outlineColor: 'primary.main' },
      '& .tiptap p': { my: 1 }, '& .tiptap blockquote': { borderLeft: '3px solid #DF2026', ml: 0, pl: 2, color: 'text.secondary' },
      '& .tiptap a': { color: 'primary.main', textDecoration: 'underline' }, '& .tiptap img': { maxWidth: '100%', maxHeight: 360 },
      '& .tiptap table': { borderCollapse: 'collapse', minWidth: 280 },
      '& .tiptap td, & .tiptap th': { border: '1px solid', borderColor: 'divider', px: 1, minWidth: 70 },
      '& .tiptap .selectedCell': { bgcolor: 'action.selected' },
    }}>
      <Stack direction="row" useFlexGap flexWrap="wrap" gap={0.5} alignItems="center" sx={{ p: 1, bgcolor: 'action.hover' }} aria-label="Formatting tools">
        {button('Undo', Undo2, () => editor.chain().focus().undo().run(), undefined, !editor.can().undo())}
        {button('Redo', Redo2, () => editor.chain().focus().redo().run(), undefined, !editor.can().redo())}
        <Divider orientation="vertical" flexItem />
        <Button size="small" onMouseDown={event => event.preventDefault()} onClick={() => editor.chain().focus().setParagraph().run()} aria-pressed={editor.isActive('paragraph')}>P</Button>
        {[2, 3].map(level => <Button key={level} size="small" onMouseDown={event => event.preventDefault()}
          aria-pressed={editor.isActive('heading', { level })} onClick={() => editor.chain().focus().toggleHeading({ level: level as 2 | 3 }).run()}>H{level}</Button>)}
        {button('Bold', Bold, () => editor.chain().focus().toggleBold().run(), editor.isActive('bold'))}
        {button('Italic', Italic, () => editor.chain().focus().toggleItalic().run(), editor.isActive('italic'))}
        {button('Bullet list', List, () => editor.chain().focus().toggleBulletList().run(), editor.isActive('bulletList'))}
        {button('Numbered list', ListOrdered, () => editor.chain().focus().toggleOrderedList().run(), editor.isActive('orderedList'))}
        {button('Quote', Quote, () => editor.chain().focus().toggleBlockquote().run(), editor.isActive('blockquote'))}
        <Divider orientation="vertical" flexItem />
        {button('Insert or edit link', Link2, () => open('link'), editor.isActive('link'))}
        {button('Insert image', ImagePlus, () => open('image'))}
        {button('Insert table', Table2, () => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run(), undefined, editor.isActive('table'))}
        {button('Clear formatting', Eraser, () => editor.chain().focus().unsetAllMarks().clearNodes().run())}
        {editor.isActive('table') && <Stack direction="row" useFlexGap flexWrap="wrap">
          <Button size="small" onClick={() => editor.chain().focus().addRowAfter().run()}>Add row</Button>
          <Button size="small" onClick={() => editor.chain().focus().addColumnAfter().run()}>Add column</Button>
          <Button size="small" onClick={() => editor.chain().focus().deleteRow().run()}>Remove row</Button>
          <Button size="small" onClick={() => editor.chain().focus().deleteColumn().run()}>Remove column</Button>
          <Button size="small" onClick={() => editor.chain().focus().deleteTable().run()}>Remove table</Button>
        </Stack>}
      </Stack>
      <EditorContent editor={editor} />
      <Dialog open={Boolean(dialog)} onClose={() => setDialog(undefined)} fullWidth maxWidth="xs">
        <DialogTitle>{dialog === 'image' ? 'Insert article image' : 'Insert or edit link'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ pt: 1 }}>
            {error && <Alert severity="error">{error}</Alert>}
            {dialog === 'link' && <Autocomplete options={publicLinks} onChange={(_, item) => { if (item) setUrl(item.href); }}
              renderInput={params => <TextField {...params} label="Find published article" />} />}
            <TextField label={dialog === 'image' ? 'Image URL' : 'Link URL'} value={url} onChange={event => setUrl(event.target.value)} />
            {dialog === 'image' && <TextField label="Image alt text" value={alt} onChange={event => setAlt(event.target.value)} />}
          </Stack>
        </DialogContent>
        <DialogActions>
          {dialog === 'link' && editor.isActive('link') && <Button onClick={() => { editor.chain().focus().extendMarkRange('link').unsetLink().run(); setDialog(undefined); }}>Remove link</Button>}
          <Button onClick={() => setDialog(undefined)}>Cancel</Button><Button variant="contained" onClick={apply}>Apply</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
