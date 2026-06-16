export type Role = "superadmin" | "admin" | "editor" | "user";

export interface User {
  code: string;
  name: string;
  avatar: string;
  role: Role;
  devices: string[];
  devicesLimit: number;
  additionalDevicesApproved: number;
  pin: string;
  subscribedUntil: string | "infinite" | null;
  bookmarks: string[];
  notificationBell: string[];
  isBlocked: boolean;
  isRevokedDueToDevices?: boolean;
  reinstatedDevicesLimit?: number | null;
  deletedDevices?: string[];
  lastReadChapters?: Array<{
    mangaId: string;
    mangaTitle: string;
    chapterId: string;
    chapterTitle: string;
    readAt: string;
  }>;
}

export interface Chapter {
  id: string;
  title: string;
  uploadDate: string;
  pages: string[];
}

export interface Manga {
  id: string;
  title: string;
  author: string;
  description: string;
  coverUrl: string;
  genres?: string[];
  chaptersCount?: number;
  chapters?: Chapter[];
  freeChaptersLimit?: number;
}

export interface SecretVideo {
  id: string;
  title: string;
  duration: string;
  type: "short" | "long" | "series";
  videoUrl: string;
  description: string;
}

export interface Transaction {
  id: string;
  userCode: string;
  planId: string;
  amount: number;
  senderName: string;
  bankAccount: string;
  submittedAt: string;
  status: "pending" | "approved" | "declined";
}

export interface SiteConfig {
  name: string;
  description: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  accountNumber: string;
  accountName: string;
  requireSubscription?: boolean;
  logoUrl?: string;
  coverUrl?: string;
  prices: {
    [key: string]: number;
  };
  bankingApps: Array<{
    id: string;
    name: string;
    icon: string;
    link: string;
  }>;
}

export interface TrashManga {
  deletedAt: string;
  deletedBy: string;
  manga: Manga;
}

export interface TrashChapter {
  deletedAt: string;
  deletedBy: string;
  mangaId: string;
  mangaTitle: string;
  chapter: Chapter;
}

export interface TrashBin {
  mangas: TrashManga[];
  chapters: TrashChapter[];
}

