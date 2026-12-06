import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PessoasService } from './pessoas.service';
import { Pessoa } from './entities/pessoa.entity';
import { Repository } from 'typeorm';
import { HashingService } from 'src/auth/hashing/hashing.service';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreatePessoaDto } from './dto/create-pessoa.dto';
import { ConflictException, NotFoundException } from '@nestjs/common';

describe('PessoasService', () => {
  let pessoaService: PessoasService;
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

    pessoaService = module.get<PessoasService>(PessoasService);
    pessoaRepository = module.get<Repository<Pessoa>>(
      getRepositoryToken(Pessoa),
    );
    hashingService = module.get<HashingService>(HashingService);
  });

  //caso1
  it('pessoaService it should be defined', () => {
    expect(pessoaService).toBeDefined();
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
      const result = await pessoaService.create(createPessoaDto);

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

        await expect(pessoaService.create({} as any)).rejects.toThrow(
          ConflictException,
        );
      });

      it('deve lançar ConflictException quando e-mail ja existe', async () => {
        jest
          .spyOn(pessoaRepository, 'save')
          .mockRejectedValue(new Error('Erro genérico'));

        await expect(pessoaService.create({} as any)).rejects.toThrow(
          new Error('Erro genérico'),
        );
      });
    });
  });

  describe('findOne', () => {
    it('should return one person if person is find', async () => {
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

      const result = await pessoaService.findOne(pessoaId);

      expect(result).toEqual(pessoaEncontrada);
    });

    it('don`t should return one person', async () => {
      const pessoaId = 1;
      const pessoaEncontrada = {
        id: pessoaId,
        nome: 'Luiz',
        email: 'luiz@email.com',
        passwordHash: '123456',
      };

      await expect(pessoaService.findOne(pessoaId)).rejects.toThrow(
        new NotFoundException('Mensagem'),
      );
    });
  });
});
