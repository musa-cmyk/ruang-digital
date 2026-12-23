/** "Ingat perangkat ini": decides whether the login survives closing the browser. It never changes what a login may access. */
export const REMEMBER_COOKIE = 'rd-remember';
const REMEMBER_SECONDS = 400 * 24 * 60 * 60;

export function isRemembered(flag: string | undefined): boolean {
  return flag !== '0';
}

/** Without a lifetime a cookie ends with the browser session. Deletions (maxAge 0) must keep theirs. */
export function authCookieOptions<T extends { maxAge?: number; expires?: Date | number | string }>(options: T, remembered: boolean): T {
  if (remembered || options.maxAge === 0) return options;
  const { maxAge: _maxAge, expires: _expires, ...rest } = options;
  return rest as T;
}

export function rememberCookie(remembered: boolean, secure: boolean): string {
  return `${REMEMBER_COOKIE}=${remembered ? '1' : '0'}; Path=/; SameSite=Lax${remembered ? `; Max-Age=${REMEMBER_SECONDS}` : ''}${secure ? '; Secure' : ''}`;
}
