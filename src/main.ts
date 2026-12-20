import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import configureApp from '../src/app/config/app.config';
import helmet from 'helmet';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  configureApp(app);

  if (process.env.NODE_ENV === 'production') {
    app.use(helmet());
    app.enableCors({
      origin: 'https://meuapp.com.br',
    });
  }

  await app.listen(process.env.APP_PORT ?? 3000);
}
bootstrap();
