import {
  ForbiddenException,
  Injectable,
  NotFoundException,
  Scope,
} from '@nestjs/common';
import { Recado } from './entities/recado.entity';
import { CreateRecadoDto } from './dto/create-recado.dto';
import { UpdateRecadoDto } from './dto/update-recado.dto';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PessoasService } from 'src/pessoas/pessoas.service';
import { paginationDto } from 'src/common/dto/pagination.dto';
import { ConfigService } from '@nestjs/config';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import { EmailService } from 'src/email/email.service';
import { ResponseRecadoDto } from './dto/response-recado.dto';

@Injectable({ scope: Scope.DEFAULT }) // O PROVIDER EM QUESTAO É UM SINGLETON
export class RecadosService {
  constructor(
    @InjectRepository(Recado)
    private readonly recadoRepository: Repository<Recado>,
    private readonly pessoaService: PessoasService,
    private readonly configService: ConfigService, //posso passar a tipagem aqui tbm, n faz nada real facilita o desenvolvimento
    private readonly emailService: EmailService,
  ) {
    const databaseUserName = this.configService.get<string>('DB_USERNAME'); //posso inferir o tipo aqui
  }

  throwNotFoundError(): never {
    throw new NotFoundException('Recado nao encontrado');
  }

  async findAll(paginationDto: paginationDto): Promise<ResponseRecadoDto[]> {
    const { limit = 10, offset = 0 } = paginationDto;
    const recados = await this.recadoRepository.find({
      take: limit,
      skip: offset,
      relations: {
        de: true,
        para: true,
      },
      order: {
        id: 'desc',
      },
      select: {
        de: {
          id: true,
          name: true,
        },
        para: {
          id: true,
          name: true,
        },
      },
    });
    return recados;
  }

  async findOne(id: number): Promise<ResponseRecadoDto> {
    const recado = await this.recadoRepository.findOne({
      where: {
        id,
      },
      relations: {
        de: true,
        para: true,
      },
      order: {
        id: 'desc',
      },
      select: {
        de: {
          id: true,
          name: true,
        },
        para: {
          id: true,
          name: true,
        },
      },
    });
    if (recado) return recado;
    this.throwNotFoundError();
  }

  async create(
    createRecadoDto: CreateRecadoDto,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseRecadoDto> {
    const { paraId } = createRecadoDto;

    //encontrar a pessoa para quem o recado esta sendo enviado
    const para = await this.pessoaService.findOne(paraId);

    //Encontrar a pessoa que esta criando o recado
    const de = await this.pessoaService.findOne(tokenPayload.sub);

    const novoRecado = {
      texto: createRecadoDto.texto,
      de,
      para,
      lido: false,
      data: new Date(),
    };

    const recado = await this.recadoRepository.create(novoRecado);
    await this.recadoRepository.save(novoRecado);

    await this.emailService.sendEmail(
      para.email,
      `Voce recebeu um recado de "${de.name}"`,
      createRecadoDto.texto,
    );

    return {
      ...recado,
      de: {
        id: recado.de.id,
        name: recado.de.name,
      },
      para: {
        id: recado.para.id,
        name: recado.para.name,
      },
    };
  }

  async update(
    id: number,
    updateRecadoDto: UpdateRecadoDto,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseRecadoDto> {
    const recado = await this.findOne(id);

    if (recado?.de.id !== tokenPayload.sub) {
      throw new ForbiddenException(
        'Você não pode alterar um recado que não é seu.',
      );
    }

    if (!recado) return this.throwNotFoundError();

    recado.texto = updateRecadoDto?.texto ?? recado.texto;
    recado.lido = updateRecadoDto?.lido ?? recado.lido;

    await this.recadoRepository.save(recado);

    return recado;
  }

  async remove(
    id: number,
    tokenPayload: TokenPayloadDto,
  ): Promise<ResponseRecadoDto> {
    const recado = await this.findOne(id);

    if (!recado) {
      throw new NotFoundException('Recado não encontrado.');
    }

    if (recado.de?.id !== tokenPayload.sub) {
      throw new ForbiddenException(
        'Você não pode deletar um recado que não é seu.',
      );
    }
    await this.recadoRepository.delete(recado.id);
    return recado;
  }
}
