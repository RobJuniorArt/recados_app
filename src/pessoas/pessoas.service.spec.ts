import { beforeEach, describe, expect, it, test } from '@jest/globals';

describe('PessoasService', () => {
  beforeEach(async () => {
    console.log('é executado antes de cada test');
  });

  //caso1
  it('Should sum numero1 with numero2 and result is equal 3', () => {
    //configurar - arrange
    const numero1 = 1;
    const numero2 = 2;

    //fazer alguma coisa - act
    const result = numero1 + numero2;
    //conferir se erra açao foi a esperada - assert
    //
    expect(result).toBe(3);
  });
});
