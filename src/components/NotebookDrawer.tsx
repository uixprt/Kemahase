import { useState, useEffect } from 'react';
import {
  ArrowUpLeft,
  Bookmark,
  Download,
  Moon,
  Plus,
  Sun,
  Trash2,
  X,
} from 'lucide-react';
import { BookmarkItem, StudyNote } from '../types';
import { CHAPTERS } from '../data/shiurContent';

interface NotebookDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  completedChapters: number[];
  bookmarks: BookmarkItem[];
  notes: StudyNote[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onRemoveBookmark: (id: string) => void;
  onSaveNote: (note: { id?: string; title: string; body: string; timeRef?: string }) => void;
  onDeleteNote: (id: string) => void;
  onJumpToTime: (time: string) => void;
  draftNote: { title: string; body: string; timeRef?: string } | null;
  onClearDraft: () => void;
}

export function NotebookDrawer({
  isOpen,
  onClose,
  completedChapters,
  bookmarks,
  notes,
  theme,
  onToggleTheme,
  onRemoveBookmark,
  onSaveNote,
  onDeleteNote,
  onJumpToTime,
  draftNote,
  onClearDraft,
}: NotebookDrawerProps) {
  const [activeTab, setActiveTab] = useState<'notes' | 'bookmarks'>('notes');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [timeRef, setTimeRef] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (draftNote) {
      setActiveTab('notes');
      setTitle(draftNote.title);
      setBody(draftNote.body);
      setTimeRef(draftNote.timeRef ?? '');
      setEditingId(null);
      onClearDraft();
    }
  }, [draftNote, onClearDraft]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() && !body.trim()) return;
    onSaveNote({
      id: editingId ?? undefined,
      title: title.trim() || 'הערת לימוד',
      body: body.trim(),
      timeRef: timeRef.trim() || undefined,
    });
    setTitle('');
    setBody('');
    setTimeRef('');
    setEditingId(null);
  };

  const handleEdit = (note: StudyNote) => {
    setActiveTab('notes');
    setEditingId(note.id);
    setTitle(note.title);
    setBody(note.body);
    setTimeRef(note.timeRef ?? '');
  };

  const handleExportMarkdown = () => {
    const lines: string[] = [
      '# מחברת לימוד — כמעשה ארץ מצרים (הגר"מ שפירא זצ"ל)',
      '',
      `התקדמות קריאה: ${completedChapters.length} מתוך ${CHAPTERS.length} פרקים`,
      '',
    ];

    if (bookmarks.length > 0) {
      lines.push('## סימניות שמורות', '');
      for (const bm of bookmarks) {
        lines.push(`- [${bm.time}] ״${bm.text}״`);
      }
      lines.push('');
    }

    if (notes.length > 0) {
      lines.push('## הערות אישיות', '');
      for (const note of notes) {
        const ref = note.timeRef ? ` (דקה ${note.timeRef})` : '';
        lines.push(`### ${note.title}${ref}`);
        lines.push(note.body, '');
      }
    }

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'shiur-notebook.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-start"
      role="dialog"
      aria-modal="true"
      aria-label="מחברת לימוד אישית"
    >
      {/* Scrim */}
      <button
        type="button"
        onClick={onClose}
        aria-label="סגור מחברת לימוד"
        className="fixed inset-0 bg-black/40 backdrop-blur-[1px]"
      />

      {/* Drawer panel (RTL: slides from the left edge) */}
      <aside className="relative z-10 mr-auto flex h-full w-full max-w-md flex-col border-r border-[#D9D2C4] bg-[#F8F6F1] shadow-2xl dark:border-[#2A2E37] dark:bg-[#111317]">
        <div className="flex items-center justify-between border-b border-[#D9D2C4] px-6 py-4 dark:border-[#2A2E37]">
          <div>
            <h2 className="font-editorial text-xl font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
              מחברת לימוד
            </h2>
            <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
              נשמר מקומית בדפדפן ·{' '}
              <span className="font-mono tabular-nums">
                {completedChapters.length}/{CHAPTERS.length}
              </span>{' '}
              פרקים נלמדו
            </p>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'עבור למצב כהה' : 'עבור למצב בהיר'}
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-[#57534E] hover:bg-[#E9E4D9] dark:text-[#A8A29E] dark:hover:bg-[#20242C]"
            >
              {theme === 'light' ? <Moon className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="סגור"
              className="inline-flex h-9 w-9 items-center justify-center rounded-sm text-[#57534E] hover:bg-[#E9E4D9] dark:text-[#A8A29E] dark:hover:bg-[#20242C]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#D9D2C4] px-6 dark:border-[#2A2E37]">
          <button
            type="button"
            onClick={() => setActiveTab('notes')}
            className={`border-b-2 px-1 py-3 ml-6 text-sm font-medium transition-colors ${
              activeTab === 'notes'
                ? 'border-[#1E3A8A] text-[#1E3A8A] dark:border-[#60A5FA] dark:text-[#93C5FD]'
                : 'border-transparent text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]'
            }`}
          >
            הערות אישיות ({notes.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('bookmarks')}
            className={`border-b-2 px-1 py-3 text-sm font-medium transition-colors ${
              activeTab === 'bookmarks'
                ? 'border-[#1E3A8A] text-[#1E3A8A] dark:border-[#60A5FA] dark:text-[#93C5FD]'
                : 'border-transparent text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]'
            }`}
          >
            סימניות ({bookmarks.length})
          </button>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {activeTab === 'notes' ? (
            <div className="space-y-6">
              <form onSubmit={handleSubmit} className="space-y-3 border-b border-[#D9D2C4] pb-6 dark:border-[#2A2E37]">
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="כותרת להערה..."
                  className="h-10 w-full rounded-sm border border-[#D9D2C4] bg-white px-3 text-sm text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                />
                <textarea
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="רשום כאן תובנה, קושיה או סיכום..."
                  rows={3}
                  className="w-full rounded-sm border border-[#D9D2C4] bg-white p-3 text-sm leading-relaxed text-[#1C1917] placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                />
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    value={timeRef}
                    onChange={(e) => setTimeRef(e.target.value)}
                    placeholder="דקה (אופציונלי, למשל 14:25)"
                    className="h-9 w-48 rounded-sm border border-[#D9D2C4] bg-white px-2.5 font-mono text-xs text-[#1C1917] placeholder:font-sans placeholder:text-[#78716C] focus:border-[#1E3A8A] focus:outline-none dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
                  />
                  <div className="flex items-center gap-2">
                    {editingId && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(null);
                          setTitle('');
                          setBody('');
                          setTimeRef('');
                        }}
                        className="px-2 py-1.5 text-xs text-[#57534E] hover:text-[#1C1917] dark:text-[#A8A29E]"
                      >
                        ביטול
                      </button>
                    )}
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-sm bg-[#1E3A8A] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#172554] dark:bg-[#2B4EA2]"
                    >
                      <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{editingId ? 'עדכן' : 'שמור הערה'}</span>
                    </button>
                  </div>
                </div>
              </form>

              {notes.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
                  עדיין לא נרשמו הערות. ניתן להוסיף הערה חדשה למעלה או מתוך כל פרק ושורה בתמליל.
                </p>
              ) : (
                <div className="divide-y divide-[#E9E4D9] dark:divide-[#20242C]">
                  {notes.map((note) => (
                    <div key={note.id} className="py-4 first:pt-0">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-editorial text-base font-semibold text-[#1C1917] dark:text-[#F4F0E8]">
                          {note.title}
                        </h3>
                        <button
                          type="button"
                          onClick={() => onDeleteNote(note.id)}
                          aria-label="מחק הערה"
                          className="p-1 text-[#78716C] hover:text-red-700 dark:hover:text-red-400"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      {note.body && (
                        <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-[#44403C] dark:text-[#CFCBC2]">
                          {note.body}
                        </p>
                      )}
                      <div className="mt-2.5 flex items-center gap-4 text-xs text-[#57534E] dark:text-[#A8A29E]">
                        {note.timeRef && (
                          <button
                            type="button"
                            onClick={() => {
                              onJumpToTime(note.timeRef!);
                              onClose();
                            }}
                            className="inline-flex items-center gap-1 font-mono tabular-nums text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
                          >
                            <span dir="ltr">{note.timeRef}</span>
                            <ArrowUpLeft className="h-3 w-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleEdit(note)}
                          className="hover:text-[#1C1917] hover:underline dark:hover:text-[#F4F0E8]"
                        >
                          עריכה
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : bookmarks.length === 0 ? (
            <div className="flex flex-col items-center py-12 text-center text-sm text-[#57534E] dark:text-[#A8A29E]">
              <Bookmark className="mb-3 h-6 w-6 opacity-40" aria-hidden="true" />
              <p>אין סימניות שמורות כרגע.</p>
              <p className="mt-1 text-xs">
                לחץ על סמל הסימניה ליד כל שורה בתמליל המלא כדי לשמור אותה כאן.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#E9E4D9] dark:divide-[#20242C]">
              {bookmarks.map((bm) => (
                <div key={bm.id} className="py-4 first:pt-0">
                  <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#A8A29E]">
                    <button
                      type="button"
                      onClick={() => {
                        onJumpToTime(bm.time);
                        onClose();
                      }}
                      className="inline-flex items-center gap-1 font-mono tabular-nums text-[#1E3A8A] hover:underline dark:text-[#93C5FD]"
                    >
                      <span dir="ltr">{bm.time}</span>
                      <ArrowUpLeft className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveBookmark(bm.id)}
                      aria-label="הסר סימניה"
                      className="p-1 text-[#78716C] hover:text-red-700 dark:hover:text-red-400"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <p className="font-editorial mt-2 text-base leading-relaxed text-[#1C1917] dark:text-[#F4F0E8]">
                    ״{bm.text}״
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer export action */}
        <div className="border-t border-[#D9D2C4] px-6 py-4 dark:border-[#2A2E37]">
          <button
            type="button"
            onClick={handleExportMarkdown}
            disabled={notes.length === 0 && bookmarks.length === 0}
            className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-sm border border-[#D9D2C4] bg-white px-4 text-xs font-medium text-[#1C1917] transition-colors hover:border-[#1E3A8A] hover:text-[#1E3A8A] disabled:opacity-40 dark:border-[#2A2E37] dark:bg-[#181C23] dark:text-[#F4F0E8]"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>ייצוא מחברת הלימוד (Markdown)</span>
          </button>
        </div>
      </aside>
    </div>
  );
}
