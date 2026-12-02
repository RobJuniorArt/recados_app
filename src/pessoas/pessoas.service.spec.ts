import { beforeEach, describe, expect, it, test } from '@jest/globals';
import { PessoasService } from './pessoas.service';
import { Pessoa } from './entities/pessoa.entity';
import { Repository } from 'typeorm';
import { HashingService } from 'src/auth/hashing/hashing.service';

describe('PessoasService', () => {
  let service: PessoasService;
  let pessoaRepository: Repository<Pessoa>;
  let hashingService: HashingService;
  beforeEach(async () => {});

  //caso1
  it('Should sum numero1 with numero2 and result is equal 3', () => {});
});
