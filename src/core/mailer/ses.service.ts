import { renderTemplate } from '@/utils/helpers';
import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { AwsCredentialIdentity } from '@aws-sdk/types';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import * as path from 'path';

@Injectable()
export class SESService {
  private readonly logger = new Logger(SESService.name);
  private readonly sesClient: SESv2Client;
  private readonly templates: Record<string, string>;
  private readonly emailSender: string;
  private readonly credentials: AwsCredentialIdentity;
  constructor(private readonly configService: ConfigService) {
    this.credentials = {
      accessKeyId: configService.get<string>('AWS_ACCESS_KEY_ID', ''),
      secretAccessKey: configService.get<string>('AWS_SECRET_ACCESS_KEY', ''),
    };
    this.sesClient = new SESv2Client({
      region: configService.get<string>('AWS_REGION', ''),
      credentials: this.credentials,
    });
    this.emailSender = configService.get<string>('EMAIL_SENDER', '');
    this.templates = {
      loginConfirm: readFileSync(
        path.join(process.cwd(), '.templates', 'register-confirm.html'),
        'utf8',
      ),
      resetPassword: readFileSync(
        path.join(process.cwd(), '.templates', 'reset-password.html'),
        'utf8',
      ),
    };
  }

  private async sendTemplateEmail(
    to: string[],
    subject: string,
    template: string,
    replacements: Record<string, string>,
    cc?: string[],
  ) {
    try {
      const command = new SendEmailCommand({
        Destination: {
          ToAddresses: to,
          CcAddresses: cc,
        },
        Content: {
          Simple: {
            Subject: {
              Charset: 'UTF-8',
              Data: subject,
            },
            Body: {
              Html: {
                Charset: 'UTF-8',
                Data: renderTemplate(template, replacements),
              },
            },
          },
        },
        FromEmailAddress: this.emailSender,
      });
      await this.sesClient.send(command);
      this.logger.debug(`Email sent to ${to.join(', ')} successfully`);
    } catch (error) {
      this.logger.error(`Failed to send email: ${to.join(', ')}`, error);
    }
  }

  async sendLoginConfirmEmail(to: string, otp: string) {
    const replacements = {
      otp,
    };
    await this.sendTemplateEmail(
      [to],
      `AI FINTECH verification code: ${otp}`,
      this.templates.loginConfirm,
      replacements,
    );
  }
  async resetPassword(
    to: string,
    fullName: string,
    email: string,
    resetByRole: string,
    newPassword: string,
  ) {
    const replacements = {
      fullName,
      email,
      resetByRole,
      newPassword,
    };
    await this.sendTemplateEmail(
      [to],
      `AI FINTECH reset password`,
      this.templates.resetPassword,
      replacements,
    );
  }
}
