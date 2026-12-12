import { PessoasController } from './pessoas.controller';
import { describe, jest } from '@jest/globals';

describe('PessoasController', () => {
  let controller: PessoasController;
  const pessoasServiceMock = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    uploadPicture: jest.fn(),
  };

  
});
