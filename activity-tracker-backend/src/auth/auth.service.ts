import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { LoginDto } from './dto/login.dto.js';

export interface AuthPayload {
  sub: string;
  iat: number;
  exp: number;
}

@Injectable()
export class AuthService {
  private readonly tokenTtlSeconds = 60 * 60 * 24;

  // shortcut: single env-configured user; upgrade to Prisma User table + bcrypt when multi-user accounts are needed.
  login(dto: LoginDto) {
    const expectedUsername = process.env.AUTH_USERNAME || 'dhiyaul';
    const expectedPassword = process.env.AUTH_PASSWORD || 'password123';

    const usernameMatch = this.safeEquals(dto.username.trim(), expectedUsername);
    const passwordMatch = this.safeEquals(dto.password, expectedPassword);

    if (!usernameMatch || !passwordMatch) {
      throw new UnauthorizedException('Username atau password salah.');
    }

    return {
      accessToken: this.signToken(expectedUsername),
      user: { username: expectedUsername },
    };
  }

  signToken(username: string): string {
    const now = Math.floor(Date.now() / 1000);
    const header = this.toBase64Url(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
    const payload = this.toBase64Url(
      JSON.stringify({
        sub: username,
        iat: now,
        exp: now + this.tokenTtlSeconds,
      } satisfies AuthPayload),
    );
    const signature = this.hmac(`${header}.${payload}`);
    return `${header}.${payload}.${signature}`;
  }

  verifyToken(token: string): AuthPayload {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Token tidak valid.');
    }

    const [header, payloadPart, signature] = parts;
    const expectedSig = this.hmac(`${header}.${payloadPart}`);
    if (!this.safeEquals(signature, expectedSig)) {
      throw new UnauthorizedException('Tanda tangan token tidak valid.');
    }

    let decoded: AuthPayload;
    try {
      decoded = JSON.parse(
        Buffer.from(payloadPart, 'base64url').toString('utf8'),
      ) as AuthPayload;
    } catch {
      throw new UnauthorizedException('Payload token rusak.');
    }

    const now = Math.floor(Date.now() / 1000);
    if (!decoded.sub || typeof decoded.exp !== 'number' || decoded.exp <= now) {
      throw new UnauthorizedException('Sesi login telah berakhir.');
    }

    return decoded;
  }

  private getSecret(): string {
    return process.env.JWT_SECRET || 'dev-fallback-secret';
  }

  private hmac(data: string): string {
    return createHmac('sha256', this.getSecret()).update(data).digest('base64url');
  }

  private toBase64Url(value: string): string {
    return Buffer.from(value, 'utf8').toString('base64url');
  }

  private safeEquals(a: string, b: string): boolean {
    const hashA = createHash('sha256').update(a).digest();
    const hashB = createHash('sha256').update(b).digest();
    return timingSafeEqual(hashA, hashB);
  }
}
