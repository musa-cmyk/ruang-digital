import { BRIEF_SERVICES, questionsFor } from '@ruang-digital/business';
import type { BriefRead, BriefStatus } from '@ruang-digital/types';

export { BRIEF_SERVICES, questionsFor };

export const BRIEF_STATUS: Record<BriefStatus, { label: string; tone: string }> = {
  NEW: { label: 'Baru', tone: 'border-info/40 bg-info/10 text-info' },
  DISCUSS: { label: 'Dibahas', tone: 'border-warning/40 bg-warning/10 text-warning' },
  READY: { label: 'Siap ditawarkan', tone: 'border-success/40 bg-success/10 text-success' },
  OFFERED: { label: 'Sudah ditawarkan', tone: 'border-border bg-muted text-muted-foreground' },
  DROPPED: { label: 'Tidak jadi', tone: 'border-border bg-muted text-muted-foreground' },
};

export const answered = (answers: Record<string, string>, key: string) => Boolean(answers[key]?.trim());
export const openQuestions = (service: string, answers: Record<string, string>) => questionsFor(service).filter((question) => question.ask && !answered(answers, question.key));
export const briefCode = (number: number) => `R-${number}`;

/** The WhatsApp message with only what is still unknown. */
export function clientMessage(name: string, service: string, answers: Record<string, string>): string {
  const questions = openQuestions(service, answers);
  return `Halo ${name}, terima kasih sudah menghubungi Ruang Digital. Supaya rancangannya pas, saya perlu tahu beberapa hal ini. Jawab yang sudah terbayang saja, sisanya bisa kita bahas:\n\n${questions.map((question, index) => `${index + 1}. ${question.ask}`).join('\n')}`;
}

const lines = (text: string) => text.split('\n').map((line) => line.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim()).filter(Boolean);

/** A first outline from what is known. Every gap is named, so nothing looks settled that is not. */
export function draftOutline(brief: Pick<BriefRead, 'title' | 'service' | 'answers'>): string {
  const { answers } = brief;
  const parts = [`${brief.title} (${BRIEF_SERVICES[brief.service] ?? brief.service})`];
  for (const question of questionsFor(brief.service)) {
    if (question.key === 'doubts' || !answered(answers, question.key)) continue;
    const rows = lines(answers[question.key]!);
    parts.push(`${question.part}\n${rows.length > 1 || ['must', 'later', 'pages'].includes(question.key) ? rows.map((row) => `- ${row}`).join('\n') : rows[0]}`);
  }
  parts.push('Tahap pengerjaan\n1. Sepakati garis besar dan contoh tampilan\n2. Kerjakan yang wajib dulu\n3. Klien mencoba, lalu revisi\n4. Tayang dan serah terima');
  const open = openQuestions(brief.service, answers).map((question) => `- ${question.label}`);
  const doubts = answered(answers, 'doubts') ? lines(answers.doubts!).map((row) => `- ${row}`) : [];
  if (open.length + doubts.length) parts.push(`Belum jelas\n${[...open, ...doubts].join('\n')}`);
  return parts.join('\n\n');
}

/** Phone numbers and e-mail addresses are not needed to design something. */
export const withoutContacts = (text: string) => text.replace(/[^\s@<>()]+@[^\s@<>()]+\.[a-z]{2,}/gi, '[email]').replace(/(?:\+?62|\b0)[\s.-]?8\d(?:[\s.-]?\d){6,11}/g, '[nomor]');

/** The text to give to Claude. */
export function claudeText(brief: Pick<BriefRead, 'number' | 'title' | 'service' | 'answers' | 'outline'>): string {
  const known = questionsFor(brief.service).filter((question) => answered(brief.answers, question.key)).map((question) => `${question.label}:\n${brief.answers[question.key]!.trim()}`);
  const open = openQuestions(brief.service, brief.answers).map((question) => `- ${question.label}`);
  return withoutContacts([
    `Bantu aku merancang ${briefCode(brief.number)}: ${brief.title} (${BRIEF_SERVICES[brief.service] ?? brief.service}) untuk klien Ruang Digital.`,
    brief.answers.story?.trim() && `Cerita klien, kata-katanya sendiri:\n"""\n${brief.answers.story.trim()}\n"""`,
    ...known,
    open.length > 0 && `Yang belum diketahui:\n${open.join('\n')}`,
    brief.outline?.trim() && `Garis besar sementara:\n${brief.outline.trim()}`,
    'Yang aku minta: rapikan garis besarnya dengan bahasa sederhana. Pisahkan yang wajib dan yang boleh menyusul, sebutkan layar atau halaman yang dibutuhkan, data yang disimpan, urutan pengerjaan, dan risikonya. Kalau ada yang belum jelas, tanyakan dulu kepadaku. Jangan langsung membuat aplikasinya sebelum aku setuju.',
  ].filter(Boolean).join('\n\n'));
}
