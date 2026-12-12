import { PessoasController } from './pessoas.controller';
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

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

  beforeEach(() => {
    controller = new PessoasController(pessoasServiceMock as any);
  });

  it('create - deve usar o PessoaService com o argumento correto', async () => {
    const argument = { key: 'value' };
    const expected = { anyKey: 'anyValue' };

    jest
      .spyOn(pessoasServiceMock, 'create')
      .mockResolvedValue(expected as never);

    const result = await controller.create(argument as any);

    expect(pessoasServiceMock.create).toHaveBeenCalledWith(argument);
    expect(result).toEqual(expected);
  });

  it('findAll - deve usar o PessoaService', async () => {
    const expected = { anyKey: 'anyValue' };

    jest.spyOn(pessoasServiceMock, 'findAll').mockResolvedValue(expected);

    const result = await controller.findAll();

    expect(pessoasServiceMock.create).toHaveBeenCalled();
    expect(result).toEqual(expected);
  });
});
