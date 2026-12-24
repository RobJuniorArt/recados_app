import { Injectable } from '@nestjs/common';
import * as nodemailer from 'nodemailer';
import { text } from 'stream/consumers';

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

  async sendEmail(to: string, subject: string, content: string) {
    const mailOptions = {
      from: `"No Reply" <${process.env.EMAIL_FROM}>`, //De quem esta enviando
      to, //Destinatario
      subject, //aSSUNTO
      text: content, //Conteudo do email
      //se precisar enviar html, pode adicionar a propriedade html
      //html: '<b>HTML content</b>'
    };
    await this.transporter.sendMail(mailOptions);
  }
}
