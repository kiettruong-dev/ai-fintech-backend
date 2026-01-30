import { SendEmailCommand, SESv2Client } from '@aws-sdk/client-sesv2';
import { AwsCredentialIdentity } from '@aws-sdk/types';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';
import { readFileSync } from 'fs';
import * as path from 'path';
import { renderTemplate } from '@/utils/helpers';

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
      activation: readFileSync(
        path.join(process.cwd(), '.templates', 'activation-information.html'),
        'utf8',
      ),
      multipleActivation: readFileSync(
        path.join(
          process.cwd(),
          '.templates',
          'multiple-activation-information.html',
        ),
        'utf8',
      ),
      orderSuccess: readFileSync(
        path.join(process.cwd(), '.templates', 'order-successful.html'),
        'utf8',
      ),
    };
  }

  private async sendTemplateEmail(
    to: string[],
    subject: string,
    template: string,
    replacements: Record<string, string>,
    attachments?: {
      filename: string;
      content: Buffer;
      contentType: string;
      cid?: string;
    }[],
    cc?: string[],
  ) {
    try {
      const transporter = nodemailer.createTransport({
        streamTransport: true,
        newline: 'unix',
        buffer: true,
      });

      const mail = await transporter.sendMail({
        from: this.emailSender,
        to,
        cc,
        subject,
        html: renderTemplate(template, replacements),
        attachments: attachments?.map((a) => ({
          filename: a.filename,
          content: a.content,
          contentType: a.contentType,
          cid: a.cid,
          contentDisposition: a.cid ? 'inline' : 'attachment',
          encoding: 'base64',
        })),
      });
      const raw = Buffer.isBuffer(mail.message)
        ? mail.message
        : Buffer.from(mail.message as any);
      const command = new SendEmailCommand({
        FromEmailAddress: this.emailSender,
        Destination: {
          ToAddresses: to,
          CcAddresses: cc,
        },
        Content: {
          Raw: {
            Data: raw,
          },
        },
      });
      await this.sesClient.send(command);
      this.logger.debug(`Email sent to ${to.join(', ')} successfully`);
    } catch (error) {
      console.log('error: ', error);
      this.logger.error(`Failed to send email: ${to.join(', ')}`, error);
      throw error;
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

  async sendEmailActivation(
    to: string,
    content: { customerName: string; qrCodeUrl: string; simName: string },
    attachments?: {
      filename: string;
      content: Buffer;
      contentType: string;
      cid?: string;
    }[],
  ): Promise<void> {
    const template: string =
      attachments?.length > 1
        ? this.templates.multipleActivation
        : this.templates.activation;

    await this.sendTemplateEmail(
      [to],
      'Your eSIM Activation Information',
      template,
      content,
      attachments,
    );
  }

  async sendEmailOrderSuccess(
    to: string,
    content: {
      customerName: string;
      fullName: string;
      address: string;
      phoneNumber: string;
      deliveryDate: string;
      orderId: string;
    },
  ): Promise<void> {
    await this.sendTemplateEmail(
      [to],
      'Successful order payment',
      this.templates.orderSuccess,

      content,
    );
  }
}
