class TokenService {
  private readonly TOKEN_KEY = 'access_token';
  private readonly EXPIRES_AT_KEY = 'access_token_expires_at';

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  setToken(token: string, expiresInSeconds: number): void {
    localStorage.setItem(this.TOKEN_KEY, token);
    localStorage.setItem(this.EXPIRES_AT_KEY, String(Date.now() + expiresInSeconds * 1000));
  }

  // 0 for a token stored before expiry was tracked, so it gets refreshed right away
  getExpiresAt(): number {
    return Number(localStorage.getItem(this.EXPIRES_AT_KEY)) || 0;
  }

  removeToken(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.EXPIRES_AT_KEY);
  }

  hasToken(): boolean {
    return !!this.getToken();
  }
}

export const tokenService = new TokenService();
