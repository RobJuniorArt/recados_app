import { Test, TestingModule } from '@nestjs/testing';
import { HttpStatus, INestApplication } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ServeStaticModule } from '@nestjs/serve-static';
import request from 'supertest';
import { App } from 'supertest/types';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';
import * as path from 'path';
import { AppController } from '../src/app/app.controller';
import { AppService } from '../src/app/app.service';
import appConfig from '../src/app/app.config';
import { AuthModule } from '../src/auth/auth.module';
import { GlobalConfigModule } from '../src/global-config/global-config.module';
import { PessoasModule } from '../src/pessoas/pessoas.module';
import { RecadosModule } from '../src/recados/recados.module';
import globalConfig from 'src/global-config/global.config';
import configureApp from '../src/app/config/app.config';
import { create } from 'domain';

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
    configureApp(app);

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

  describe('/pessoas (POST)', () => {
    it('should create a person', async () => {
      //arrange
      const createPessoaDto = {
        email: 'luiz@email.com',
        password: '123456',
        name: 'luiz',
      };
      //act
      const response = await request(app.getHttpServer())
        .post('/pessoas')
        .send(createPessoaDto)
        .expect(HttpStatus.CREATED);

      expect(response.body).toEqual(
        expect.objectContaining({
          email: createPessoaDto.email,
          passwordHash: expect.any(String),
          name: createPessoaDto.name,
          active: true,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
          picture: '',
          id: expect.any(Number), //ID
        }),
      );
      //assert
    });
  });
});
