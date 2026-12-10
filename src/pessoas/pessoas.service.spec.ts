import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PessoasService } from './pessoas.service';
import { Pessoa } from './entities/pessoa.entity';
import { Repository } from 'typeorm';
import { HashingService } from 'src/auth/hashing/hashing.service';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreatePessoaDto } from './dto/create-pessoa.dto';
import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import * as path from 'path';
import * as fs from 'fs/promises';

jest.mock('fs/promises'); // Mocka o módulo fs

describe('PessoasService', () => {
  let pessoasService: PessoasService;
  let pessoaRepository: Repository<Pessoa>;
  let hashingService: HashingService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PessoasService,
        {
          provide: getRepositoryToken(Pessoa),
          useValue: {
            save: jest.fn(),
            create: jest.fn(),
            findOneBy: jest.fn(),
            find: jest.fn(),
            preload: jest.fn(),
          },
        },
        {
          provide: HashingService,
          useValue: {
            hash: jest.fn(),
          },
        },
      ],
    }).compile();

    pessoasService = module.get<PessoasService>(PessoasService);
    pessoaRepository = module.get<Repository<Pessoa>>(
      getRepositoryToken(Pessoa),
    );
    hashingService = module.get<HashingService>(HashingService);
  });

  //caso1
  it('pessoaService it should be defined', () => {
    expect(pessoasService).toBeDefined();
  });

  describe('create', () => {
    it('shoud create a new person', async () => {
      // CreatePessoaDto
      //arange
      const createPessoaDto: CreatePessoaDto = {
        email: 'luiz@gmail.com',
        name: 'luiz',
        password: '123456',
      };

      const passwordHash = 'HASHDESENHA';
      const novaPessoa = {
        id: 1,
        name: createPessoaDto.name,
        email: createPessoaDto.email,
        passwordHash,
      };

      // Como o valor retornado por hashingService.hash é necessário
      // vamos simular este valor.
      jest.spyOn(hashingService, 'hash').mockResolvedValue('HASHDESENHA');
      // Como a pessoa retornada por pessoaRepository.create é necessária em
      // Pessoa.repository.save Vamos simular esse valor.
      jest.spyOn(pessoaRepository, 'create').mockReturnValue(novaPessoa as any);

      //act -> ação
      const result = await pessoasService.create(createPessoaDto);

      //assert
      // O metodo hashingService.hash foi chamado com createPessoaDto.password
      expect(hashingService.hash).toHaveBeenCalledWith(
        createPessoaDto.password,
      );

      // O metodo pessoaRepository.create foi chamado com os dados da nova
      //pessoa com o hash de senha gerado por hashinhService.hash?
      expect(pessoaRepository.create).toHaveBeenCalledWith({
        name: createPessoaDto.name,
        passwordHash: 'HASHDESENHA',
        email: createPessoaDto.email,
      });

      // O metodo pessoaRepository.Save foi chamado com os dados da nova
      //pessoa criada por pessoaRepository.Create?
      expect(pessoaRepository.save).toHaveBeenCalledWith(novaPessoa);

      // O resultado do metodo pessoaService.create retornou a nova
      // pessoa criada?
      expect(result).toEqual(novaPessoa);

      it('deve lançar ConflictException quando e-mail ja existe', async () => {
        jest.spyOn(pessoaRepository, 'save').mockRejectedValue({
          code: '23505',
        });

        await expect(pessoasService.create({} as any)).rejects.toThrow(
          ConflictException,
        );
      });

      it('should have launch generic error when one error is launched', async () => {
        jest
          .spyOn(pessoaRepository, 'save')
          .mockRejectedValue(new Error('Erro genérico'));

        await expect(pessoasService.create({} as any)).rejects.toThrow(
          new Error('Erro genérico'),
        );
      });
    });
  });

  describe('findOne', () => {
    it('should return one person if person is founded', async () => {
      const pessoaId = 1;
      const pessoaEncontrada = {
        id: pessoaId,
        nome: 'Luiz',
        email: 'luiz@email.com',
        passwordHash: '123456',
      };

      jest
        .spyOn(pessoaRepository, 'findOneBy')
        .mockResolvedValue(pessoaEncontrada as any);

      const result = await pessoasService.findOne(pessoaId);

      expect(result).toEqual(pessoaEncontrada);
    });

    it('should launch one error if person not founded', async () => {
      await expect(pessoasService.findOne(1)).rejects.toThrow(
        new NotFoundException('Mensagem'),
      );
    });
  });

  describe('findAll', () => {
    it('should return all persons', async () => {
      const pessoasMock: Pessoa[] = [
        {
          id: 1,
          name: 'Luiz',
          email: 'luiz@email.com',
          passwordHash: '123456',
        } as Pessoa,
      ];
      jest.spyOn(pessoaRepository, 'find').mockResolvedValue(pessoasMock);
      const result = await pessoasService.findAll();
      expect(result).toEqual(pessoasMock);
      expect(pessoaRepository.find).toHaveBeenCalledWith({
        order: {
          id: 'desc',
        },
      });
    });
  });

  describe('update', () => {
    it('should update one person if user is authorized', async () => {
      //arrange
      const pessoaId = 1;
      const updatePessoaDto = {
        nome: 'Joana',
        password: '654321',
      };
      const tokenPayload = { sub: pessoaId } as any;
      const passwordHash = 'HASHDESENHA';
      const updatedPessoa = {
        id: pessoaId,
        nome: 'Joana',
        passwordHash,
      };

      jest.spyOn(hashingService, 'hash').mockResolvedValueOnce(passwordHash);
      jest
        .spyOn(pessoaRepository, 'preload')
        .mockResolvedValue(updatedPessoa as any);
      jest
        .spyOn(pessoaRepository, 'save')
        .mockResolvedValue(updatedPessoa as any);
      //act
      const result = await pessoasService.update(
        pessoaId,
        updatePessoaDto,
        tokenPayload,
      );

      //assert

      expect(result).toEqual(updatedPessoa);
      expect(hashingService.hash).toHaveBeenCalledWith(
        updatePessoaDto.password,
      );
      expect(pessoaRepository.preload).toHaveBeenCalledWith({
        id: pessoaId,
        name: updatePessoaDto.nome,
        passwordHash,
      });
      expect(pessoaRepository.save).toHaveBeenCalledWith(updatedPessoa);
    });

    it('should have launch ForbiddenException if user not authorized', async () => {
      // Arrange
      const pessoaId = 1; // Usuário certo (ID 1)
      const tokenPayload = { sub: 2 } as any; // Usuário diferente (ID 2)
      const updatePessoaDto = { name: 'Jane Doe' };
      const existingPessoa = { id: pessoaId, nome: 'John Doe' };

      // Simula que a pessoa existe
      jest
        .spyOn(pessoaRepository, 'preload')
        .mockResolvedValue(existingPessoa as any);

      // Act e Assert
      await expect(
        pessoasService.update(pessoaId, updatePessoaDto, tokenPayload),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should have launch NotFoundException if user not exist', async () => {
      // Arrange
      const pessoaId = 1;
      const tokenPayload = { sub: pessoaId } as any;
      const updatePessoaDto = { name: 'Jane Doe' };

      // Simula que preload retornou null
      jest.spyOn(pessoaRepository, 'preload').mockResolvedValue(undefined);

      // Act e Assert
      await expect(
        pessoasService.update(pessoaId, updatePessoaDto, tokenPayload),
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('remove', () => {
    it('deve remover uma pessoa se autorizado', async () => {
      // Arrange
      const pessoaId = 1; // Pessoa com ID 1
      const tokenPayload = { sub: pessoaId } as any; // Usuário com ID 1
      const existingPessoa = { id: pessoaId, name: 'John Doe' }; // Pessoa é o Usuário

      // findOne do service vai retornar a pessoa existente
      jest
        .spyOn(pessoasService, 'findOne')
        .mockResolvedValue(existingPessoa as any);
      // O método remove do repositório também vai retornar a pessoa existente
      jest
        .spyOn(pessoaRepository, 'remove')
        .mockResolvedValue(existingPessoa as any);

      // Act
      const result = await pessoasService.remove(pessoaId, tokenPayload);

      // Assert
      // Espero que findOne do pessoaService seja chamado com o ID da pessoa
      expect(pessoasService.findOne).toHaveBeenCalledWith(pessoaId);
      // Espero que o remove do repositório seja chamado com a pessoa existente
      expect(pessoaRepository.remove).toHaveBeenCalledWith(
        existingPessoa as any,
      );
      // Espero que a pessoa apagada seja retornada
      expect(result).toEqual(existingPessoa);
    });

    it('should have to launch ForbiddenException if not authorized', async () => {
      // Arrange
      const pessoaId = 1; // Pessoa com ID 1
      const tokenPayload = { sub: 2 } as any; // Usuário com ID 2
      const existingPessoa = { id: pessoaId, nome: 'John Doe' }; // Pessoa NÃO é o Usuário

      // Espero que o findOne seja chamado com pessoa existente
      jest
        .spyOn(pessoasService, 'findOne')
        .mockResolvedValue(existingPessoa as any);

      // Espero que o servico rejeite porque o usuário é diferente da pessoa
      await expect(
        pessoasService.remove(pessoaId, tokenPayload),
      ).rejects.toThrow(ForbiddenException);
    });

    it('should have to launch NotFoundException if person not founded', async () => {
      const pessoaId = 1;
      const tokenPayload = { sub: pessoaId } as any;

      // Só precisamos que o findOne lance uma exception e o remove também deve lançar
      jest
        .spyOn(pessoasService, 'findOne')
        .mockRejectedValue(new NotFoundException());

      await expect(
        pessoasService.remove(pessoaId, tokenPayload),
      ).rejects.toThrow(NotFoundException);
    });
  });

  //deve salvar a imagem corretamente e atualizar a pessoa
  it('should save the image correct and update person', async () => {
    // Arrange
    const mockFile = {
      originalname: 'test.png',
      size: 2000,
      buffer: Buffer.from('file content'),
    } as Express.Multer.File;

    const mockPessoa = {
      id: 1,
      name: 'Luiz',
      email: 'luiz@email.com',
    } as Pessoa;

    const tokenPayload = { sub: 1 } as any;

    jest.spyOn(pessoasService, 'findOne').mockResolvedValue(mockPessoa);
    jest.spyOn(pessoaRepository, 'save').mockResolvedValue({
      ...mockPessoa,
      picture: '1.png',
    });
    //deve lançar BadRequestException se o arquivo for muito pequeno
    it('Have should launch BadRequestException if file is too small', async () => {
      // Arrange
      const mockFile = {
        originalname: 'test.png',
        size: 500, // Menor que 1024 bytes
        buffer: Buffer.from('small content'),
      } as Express.Multer.File;

      const tokenPayload = { sub: 1 } as any;

      // Act & Assert
      await expect(
        pessoasService.uploadPicture(mockFile, tokenPayload),
      ).rejects.toThrow(BadRequestException);

      //deve lançar NotFoundException se a pessoa não for encontrada
      it('Have should launch NotFoundException if person not founded', async () => {
        // Arrange
        const mockFile = {
          originalname: 'test.png',
          size: 2000,
          buffer: Buffer.from('file content'),
        } as Express.Multer.File;

        const tokenPayload = { sub: 1 } as any;

        jest
          .spyOn(pessoasService, 'findOne')
          .mockRejectedValue(new NotFoundException());

        // Act & Assert
        await expect(
          pessoasService.uploadPicture(mockFile, tokenPayload),
        ).rejects.toThrow(NotFoundException);
      });
    });
  });
});
