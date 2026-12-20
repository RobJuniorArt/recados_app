import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import configureApp from '../src/app/config/app.config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  // helmet -> cabeçalhos de segurança no protocolo HTTP
  // cors -> permitir que outro dominio faça request na sua aplication
  app.use(helmet);

  await app.listen(process.env.APP_PORT ?? 3000);
}
bootstrap();
