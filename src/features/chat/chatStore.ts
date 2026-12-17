import { create } from "zustand";
import type { Place } from "@/lib/geo/places";
import type { WeatherKind } from "@/lib/weather/kinds";
import type { AgreementLevel } from "@/lib/forecast/consensus";

export type NiviMood = "hello" | "sunny" | "rain" | "cold" | "thinking" | "confused" | "pointing" | "windy";

export interface ReplyCard {
  place: Place;
  date: string;
  dateLabel: string;
  kind: WeatherKind;
  tMax: number | null;
  tMin: number | null;
  agreement: { level: AgreementLevel; agreeing: number; total: number };
}

export interface ChatMessage {
  id: number;
  from: "user" | "nivi";
  text: string;
  mood?: NiviMood;
  card?: ReplyCard;
  pending?: boolean;
}

interface ChatState {
  open: boolean;
  messages: ChatMessage[];
  setOpen: (open: boolean) => void;
  push: (m: Omit<ChatMessage, "id">) => number;
  update: (id: number, patch: Partial<ChatMessage>) => void;
  reset: () => void;
}

let seq = 1;

export const useChat = create<ChatState>((set) => ({
  open: false,
  messages: [],
  setOpen: (open) => set({ open }),
  push: (m) => {
    const id = seq++;
    set((s) => ({ messages: [...s.messages, { ...m, id }] }));
    return id;
  },
  update: (id, patch) => set((s) => ({ messages: s.messages.map((m) => (m.id === id ? { ...m, ...patch } : m)) })),
  reset: () => set({ messages: [] }),
}));
