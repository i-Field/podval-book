export type ContentBlock =
  | {
      type: 'paragraph';
      text: string;
      dropCap?: boolean;
      marginNoteId?: string;
    }
  | {
      type: 'dialogue';
      lines: string[];
    }
  | {
      type: 'sceneBreak';
    }
  | {
      type: 'pullQuote';
      text: string;
      attribution?: string;
    }
  | {
      type: 'document';
      kind: 'chat' | 'ledger' | 'memo' | 'leak';
      title: string;
      timestamp: string;
      lines: Array<{
        sender?: string;
        text: string;
        meta?: string;
      }>;
    };

export interface MarginNote {
  id: string;
  label: string;
  text: string;
}

export interface Chapter {
  id: string;
  numberLabel: string;
  title: string;
  subtitle: string;
  partId: string;
  readMinutes: number;
  dateStamp: string;
  marginNotes: MarginNote[];
  blocks: ContentBlock[];
}

export interface BookPart {
  id: string;
  roman: string;
  title: string;
  subtitle: string;
  plateImage: string;
  plateCaption: string;
}

export interface CharacterProfile {
  id: string;
  name: string;
  alias: string;
  role: string;
  summary: string;
  firstAppearance: string;
}

export interface LedgerEntry {
  id: string;
  date: string;
  recipient: string;
  amountBtc: string;
  purpose: string;
  status: string;
}

export interface CityNode {
  id: string;
  label: string;
  role: string;
  x: number;
  y: number;
  connections: string[];
}

export interface BookmarkItem {
  id: string;
  chapterId: string;
  chapterTitle: string;
  excerpt: string;
  createdAt: string;
}
