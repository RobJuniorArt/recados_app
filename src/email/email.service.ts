import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';

@Injectable()
export class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    this.transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST, // servidor smtp
      port: parseInt(process.env.EMAIL_PORT ?? '587', 10),
      secure: false, // Use ssl ou tls (para ambientes de produção, certifique-se de usar "true" se o SMTP suportar ssl)
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
      },
    });
  }
}
