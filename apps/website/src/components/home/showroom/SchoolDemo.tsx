'use client';

import { useState } from 'react';
import { Character } from '@ruang-digital/ui/components/character';

const STATES = ['Hadir', 'Izin', 'Sakit', 'Alpa'];
const STUDENTS = [{ name: 'Aisyah', face: 'hijab' }, { name: 'Bagas', face: 'pria' }, { name: 'Citra', face: 'wanita' }, { name: 'Dimas', face: 'topi' }, { name: 'Emir', face: 'peci' }, { name: 'Fikri', face: 'kacamata' }];

export function SchoolDemo() {
  const [marks, setMarks] = useState([0, 0, 2, 0, 0, 1]);
  const count = STATES.map((_, value) => marks.filter((mark) => mark === value).length);
  const share = Math.round((count[0]! / STUDENTS.length) * 100);
  const names = (value: number) => STUDENTS.filter((_, index) => marks[index] === value).map((student) => student.name).join(', ');
  const missing = [1, 2, 3].filter((value) => count[value]).map((value) => `${STATES[value]}: ${names(value)}`);
  return (
    <div className="try-school">
      <div>
        <div className="try-class"><p><strong>Kelas Contoh</strong><span>Senin, jam pertama</span></p><button type="button" disabled={count[0] === STUDENTS.length} onClick={() => setMarks(STUDENTS.map(() => 0))}>Hadir semua</button></div>
        <ul>{STUDENTS.map((student, row) => (
          <li key={student.name}><Character id={student.face} className="try-face" /><strong>{student.name}</strong>
            <div role="group" aria-label={`Kehadiran ${student.name}`}>{STATES.map((state, value) => <button key={state} type="button" className={`is-${state.toLowerCase()}`} aria-pressed={marks[row] === value} onClick={() => setMarks(marks.map((mark, index) => (index === row ? value : mark)))}>{state}</button>)}</div></li>
        ))}</ul>
      </div>
      <div className="try-recap" aria-live="polite">
        <div className="try-ring"><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" pathLength="100" /><circle cx="60" cy="60" r="50" pathLength="100" style={{ strokeDasharray: `${share} 100`, opacity: share ? 1 : 0 }} /></svg><p><strong>{share}%</strong><span>hadir</span></p></div>
        <dl>{STATES.map((state, value) => <div key={state} className={`is-${state.toLowerCase()}`}><dt>{state}</dt><dd>{count[value]}</dd></div>)}</dl>
        <p className="try-note"><strong>Rekap siap dikirim</strong>{missing.length ? `Hadir ${count[0]} dari ${STUDENTS.length}. ${missing.join('. ')}.` : `Semua ${STUDENTS.length} siswa hadir.`}</p>
      </div>
    </div>
  );
}
