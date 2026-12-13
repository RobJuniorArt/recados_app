import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import request from 'supertest';
import { App } from 'supertest/types';
import { afterEach, beforeEach, describe, it } from '@jest/globals';
import * as path from 'path';
import { AppController } from '../src/app/app.controller';
import { AppService } from '../src/app/app.service';
import appConfig from '../src/app/app.config';
import { AuthModule } from '../src/auth/auth.module';
import { GlobalConfigModule } from '../src/global-config/global-config.module';
import { PessoasModule } from '../src/pessoas/pessoas.module';
import { RecadosModule } from '../src/recados/recados.module';
import globalConfig from 'src/global-config/global.config';
import { ParseIntIdPipe } from 'src/common/pipes/parse-int-id.pipe';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forFeature(appConfig),
        ConfigModule.forFeature(globalConfig),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'postgres',
          database: 'testing', //atençao, n pode ser a mesma BD
          password: '123456',
          autoLoadEntities: true,
          synchronize: true,
          dropSchema: true,
        }),
        ServeStaticModule.forRoot({
          rootPath: path.resolve(process.cwd(), 'pictures'),
          serveRoot: '/pictures',
        }),
        RecadosModule,
        PessoasModule,
        GlobalConfigModule,
        AuthModule,
      ],
      controllers: [AppController],
      providers: [AppService],
    }).compile();

    app = module.createNestApplication();

    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true, //remove chaves que nao estao no DTO
        forbidNonWhitelisted: true, //levantar erro quando a chave nao existir
        transform: false, //tenta transformar os tipos de dados de param e dtos
      }),
      new ParseIntIdPipe(),
    );

    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('/home (GET)', () => {
    return request(app.getHttpServer())
      .get('/home')
      .expect(200)
      .expect('Hello World!');
  });
});
