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
import { CreatePessoaDto } from 'src/pessoas/dto/create-pessoa.dto';

const login = async (
  app: INestApplication,
  email: string,
  password: string,
) => {
  const response = await request(app.getHttpServer())
    .post('/auth')
    .send({ email, password });

  return response.body.accessToken;
};

const createUserAndLogin = async (app: INestApplication) => {
  const nome = 'Any User';
  const email = 'anyuser@email.com';
  const password = '123456';

  await request(app.getHttpServer()).post('/pessoas').send({
    nome,
    email,
    password,
  });

  return login(app, email, password);
};

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;
  let authToken: string;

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
    authToken = await createUserAndLogin(app);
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
      const createPessoaDto: CreatePessoaDto = {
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

    it('should generate one error of email exist', async () => {
      const createPessoaDto: CreatePessoaDto = {
        email: 'luiz@email.com',
        name: 'Luiz',
        password: '123456',
      };
      await request(app.getHttpServer())
        .post('/pessoas')
        .send(createPessoaDto)
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/pessoas')
        .send(createPessoaDto)
        .expect(HttpStatus.CONFLICT);

      expect(response.body.message).toBe('E-mail já está cadastrado.'); //valores primitivos
    });

    it('deve gerar um erro de senha curta', async () => {
      const createPessoaDto: CreatePessoaDto = {
        email: 'luiz@email.com',
        name: 'Luiz',
        password: '123', // Este campo é inválido
      };

      const response = await request(app.getHttpServer())
        .post('/pessoas')
        .send(createPessoaDto)
        .expect(HttpStatus.BAD_REQUEST);

      expect(response.body.message).toEqual([
        //objetos e arrays
        'password must be longer than or equal to 5 characters',
      ]);
      expect(response.body.message).toContain(
        'password must be longer than or equal to 5 characters',
      );
    });
  });

  describe('/pessoas/:id (GET)', () => {
    it('should have to return error unauthorized when user not logged', async () => {
      const pessoaResponse = await request(app.getHttpServer())
        .post('/pessoas')
        .send({ email: 'luiz@email.com', name: 'Luiz', password: '123456' })
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/pessoas' + pessoaResponse.body.id)
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body).toEqual({
        message: 'não logado!',
        error: 'Unauthorized',
        statusCode: 401,
      });
    });

    it('should have to return person when user is logged', async () => {
      const createPessoaDto: CreatePessoaDto = {
        email: 'luiz@email.com',
        name: 'Luiz',
        password: '123456', // Este campo é inválido
      };

      const pessoaResponse = await request(app.getHttpServer())
        .post('/pessoas')
        .send({
          email: createPessoaDto.email,
          name: createPessoaDto.name,
          password: createPessoaDto.password,
        })
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .post('/pessoas' + pessoaResponse.body.id)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.UNAUTHORIZED);

      expect(response.body).toEqual({
        email: createPessoaDto.email,
        passwordHash: expect.any(String),
        name: createPessoaDto.name,
        active: true,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
        picture: '',
        id: expect.any(Number), //ID
      });
    });
  });

  describe('GET /pessoas', () => {
    it('deve retornar todas as pessoas', async () => {
      await request(app.getHttpServer())
        .post('/pessoas')
        .send({
          email: 'luiz@email.com',
          nome: 'Luiz',
          password: '123456',
        })
        .expect(HttpStatus.CREATED);

      const response = await request(app.getHttpServer())
        .get('/pessoas')
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            id: expect.any(Number),
            email: 'luiz@email.com',
            nome: 'Luiz',
          }),
        ]),
      );
    });
  });

  describe('GET /pessoas/:id', () => {
    it('deve retornar uma pessoa pelo ID', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/pessoas')
        .send({
          email: 'luiz@email.com',
          nome: 'Luiz',
          password: '123456',
        })
        .expect(HttpStatus.CREATED);

      const personId = createResponse.body.id;

      const response = await request(app.getHttpServer())
        .get(`/pessoas/${personId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body).toEqual(
        expect.objectContaining({
          id: personId,
          email: 'luiz@email.com',
          nome: 'Luiz',
        }),
      );
    });

    it('deve retornar erro para pessoa não encontrada', async () => {
      await request(app.getHttpServer())
        .get('/pessoas/9999') // ID fictício
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('PATCH /pessoas/:id', () => {
    it('deve atualizar uma pessoa', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/pessoas')
        .send({
          email: 'luiz@email.com',
          nome: 'Luiz',
          password: '123456',
        })
        .expect(HttpStatus.CREATED);

      const personId = createResponse.body.id;

      const authToken = await login(app, 'luiz@email.com', '123456');

      const updateResponse = await request(app.getHttpServer())
        .patch(`/pessoas/${personId}`)
        .send({
          nome: 'Luiz Atualizado',
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(updateResponse.body).toEqual(
        expect.objectContaining({
          id: personId,
          nome: 'Luiz Atualizado',
        }),
      );
    });

    it('deve retornar erro para pessoa não encontrada', async () => {
      await request(app.getHttpServer())
        .patch('/pessoas/9999') // ID fictício
        .send({
          nome: 'Nome Atualizado',
        })
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND);
    });
  });

  describe('DELETE /pessoas/:id', () => {
    it('deve remover uma pessoa', async () => {
      const createResponse = await request(app.getHttpServer())
        .post('/pessoas')
        .send({
          email: 'luiz@email.com',
          nome: 'Luiz',
          password: '123456',
        })
        .expect(HttpStatus.CREATED);

      const authToken = await login(app, 'luiz@email.com', '123456');

      const personId = createResponse.body.id;

      const response = await request(app.getHttpServer())
        .delete(`/pessoas/${personId}`)
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.OK);

      expect(response.body.email).toBe('luiz@email.com');
    });

    it('deve retornar erro para pessoa não encontrada', async () => {
      await request(app.getHttpServer())
        .delete('/pessoas/9999') // ID fictício
        .set('Authorization', `Bearer ${authToken}`)
        .expect(HttpStatus.NOT_FOUND); //aqui os ultimos codigos de teste do curso de nest
    });
  });
});
