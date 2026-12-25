import type { Content, Theme } from "./content";

export type Wedding = {
  id: number; slug: string; partner1: string; partner2: string; date: string | null; time: string | null;
  venue: string | null; city: string | null; map_url: string | null; budget_total: number;
  rsvp_deadline: string | null; theme: Partial<Theme>; content: Partial<Content>; published: boolean; password: string | null;
  photos_enabled: boolean; photos_auto: boolean;
};
export type GuestRow = {
  id: number; wedding_id: number; name: string; group_name: string | null; side: string | null; phone: string | null;
  plus_ones: number; family: boolean; rsvp: string; rsvp_count: number | null; rsvp_note: string | null;
  rsvp_locked: boolean; responded_at: string | null; source: string; token: string; table_id: number | null;
  opened_at: string | null; tg_chat_id: string | null; tg_username: string | null;
};
export type Item = { id: number; category: string; title: string; planned: number; actual: number; paid: boolean; note: string | null };
export type Task = { id: number; title: string; phase: string | null; due_date: string | null; priority: string; done: boolean };
export type SeatTable = { id: number; name: string; capacity: number; shape: string };
export type Photo = { id: number; file: string; mime: string; uploader: string | null; approved: boolean; created_at: string };

export const RSVP_LABEL: Record<string, string> = { yes: "მოდის", no: "ვერ მოდის", maybe: "ჯერ არ იცის", pending: "უპასუხო" };
