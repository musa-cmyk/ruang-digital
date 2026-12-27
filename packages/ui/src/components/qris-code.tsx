import qrcode from 'qrcode-generator';

/** The dark squares as one SVG path, one unit per square, with the four empty units around it that scanners need. */
export function qrPath(text: string): { size: number; path: string } {
  const code = qrcode(0, 'M');
  code.addData(text, 'Byte');
  code.make();
  const count = code.getModuleCount();
  let path = '';
  for (let row = 0; row < count; row++) for (let column = 0; column < count; column++) if (code.isDark(row, column)) path += `M${column + 4} ${row + 4}h1v1h-1z`;
  return { size: count + 8, path };
}

/** Always black on white, in both themes and on paper, because payment apps may not read anything else. */
export function QrisCode({ payload, label, className }: { payload: string; label: string; className?: string }) {
  const { size, path } = qrPath(payload);
  return <svg role="img" aria-label={label} viewBox={`0 0 ${size} ${size}`} shapeRendering="crispEdges" className={className} style={{ background: '#fff' }}><path d={path} fill="#000" /></svg>;
}
