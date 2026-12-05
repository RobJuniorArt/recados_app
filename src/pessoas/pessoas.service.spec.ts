import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { PessoasService } from './pessoas.service';
import { Pessoa } from './entities/pessoa.entity';
import { Repository } from 'typeorm';
import { HashingService } from 'src/auth/hashing/hashing.service';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { CreatePessoaDto } from './dto/create-pessoa.dto';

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
        passwordHash: 'HASHDESENHA',
        email: createPessoaDto.email,
        passwordHash,
      };

      // Que o hashing service tenha o merodo hash
      // Saber se o hashing service foi chamado com createPessoaDto.password
      // Saber se o pessoaRepository.create foi chamado com dados pessoa'
      // saber se pessoaRepository.save foi chamado com a pessoa criada.
      // o retorno final deve ser a nova pessoa criada - expect

      jest.spyOn(hashingService, 'hash').mockResolvedValue('HASHDESENHA');
      jest.spyOn(pessoaRepository, 'create').mockReturnValue(novaPessoa as any);

      //act
      await pessoaService.create(createPessoaDto);

      //assert
      expect(hashingService.hash).toHaveBeenCalledWith(
        createPessoaDto.password,
      );
      expect(pessoaRepository.create).toHaveBeenCalledWith({
        name: createPessoaDto.name,
        passwordHash: 'HASHDESENHA',
        email: createPessoaDto.email,
      });
    });
  });
});
