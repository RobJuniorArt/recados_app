export class ResponseRecadoDto {
  id!: number;
  texto!: string;
  lido!: boolean;
  data!: Date;
  createdAt?: Date;
  updatedAt?: Date;

  de!: {
    id: number;
    name: string;
  };

  para!: {
    id: number;
    name: string;
  };
}
