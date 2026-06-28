export interface HistoryEntry {
  companyName: string;
  decision: string;
  date: string;
  agreementRate: string;
  reasoningQuality: number;
  groundedness: number;
}

const STORAGE_KEY = "research-agent-history";
const MAX_ENTRIES = 20;

export function getHistory(): HistoryEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export function addToHistory(entry: HistoryEntry): void {
  if (typeof window === "undefined") return;
  try {
    const history = getHistory().filter(
      (h) => h.companyName.toLowerCase() !== entry.companyName.toLowerCase()
    );
    history.unshift(entry);
    if (history.length > MAX_ENTRIES) history.length = MAX_ENTRIES;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  } catch {
    // Silently fail if localStorage is full or unavailable
  }
}

export function clearHistory(): void {
  if (typeof window === "undefined") return;
  try { localStorage.removeItem(STORAGE_KEY); } catch { /* noop */ }
}
