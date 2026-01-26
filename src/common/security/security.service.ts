import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';

@Injectable()
export class SecurityService {
  private readonly algorithm = 'aes-256-gcm';
  private readonly secretKey: string;
  private readonly iv: Uint8Array = Uint8Array.from(crypto.randomBytes(16));

  constructor(private configService: ConfigService) {
    this.secretKey = this.configService.get<string>(
      'SECRET_KEY_MASK_TOKEN',
      '',
    );
  }

  encryptToken(token: string): string {
    const cipher = crypto.createCipheriv(
      this.algorithm,
      this.secretKey,
      this.iv,
    );
    let encrypted = cipher.update(token, 'utf8', 'base64');
    encrypted += cipher.final('base64');
    const authTag = cipher.getAuthTag().toString('base64');
    return `${Buffer.from(this.iv).toString('base64')}.${authTag}.${encrypted}`;
  }

  decryptToken(encrypted: string): string {
    const [ivStr, authTagStr, data] = encrypted.split('.');
    const decipher = crypto.createDecipheriv(
      this.algorithm,
      this.secretKey,
      new Uint8Array(Buffer.from(ivStr, 'base64')),
    );
    decipher.setAuthTag(new Uint8Array(Buffer.from(authTagStr, 'base64')));
    let decrypted = decipher.update(data, 'base64', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}
