/** What the visitor already chose or typed before the complete form opens. Kept in this tab only. */
const KEY = 'rd-mulai';
export interface Start { story?: string; model?: string }
export function keepStart(start: Start) { try { sessionStorage.setItem(KEY, JSON.stringify(start)); } catch { /* the form simply starts empty */ } }
export function takeStart(): Start { try { const start = JSON.parse(sessionStorage.getItem(KEY) ?? '{}') as Start; sessionStorage.removeItem(KEY); return start ?? {}; } catch { return {}; } }
