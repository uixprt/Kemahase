export interface BookmarkItem {
  id: string;
  time: string;
  text: string;
  chapterId: number;
  createdAt: number;
}

export interface StudyNote {
  id: string;
  title: string;
  body: string;
  timeRef?: string;
  createdAt: number;
  updatedAt: number;
}

export interface StudyState {
  completedChapters: number[];
  bookmarks: BookmarkItem[];
  notes: StudyNote[];
  fontSize: 'sm' | 'base' | 'lg' | 'xl';
  theme: 'light' | 'dark';
}
