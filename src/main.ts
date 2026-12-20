import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { ValidationPipe } from '@nestjs/common';
import { ParseIntIdPipe } from './common/pipes/parse-int-id.pipe';
import configureApp from '../src/app/config/app.config';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  // helmet -> cabeçalhos de segurança no protocolo HTTP
  // cors -> permitir que outro dominio faça request na sua aplication

  await app.listen(process.env.APP_PORT ?? 3000);
}
bootstrap();
