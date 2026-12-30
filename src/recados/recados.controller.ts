import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { RecadosService } from './recados.service';
import { CreateRecadoDto } from './dto/create-recado.dto';
import { UpdateRecadoDto } from './dto/update-recado.dto';
import { paginationDto } from 'src/common/dto/pagination.dto';
import { AuthTokenGuard } from 'src/auth/guards/auth-token.guard';
import { TokenPayloadParam } from 'src/auth/params/token-payload.param';
import { TokenPayloadDto } from 'src/auth/dto/token-payload.dto';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiQuery,
  ApiParam,
} from '@nestjs/swagger';
import { ResponseRecadoDto } from './dto/response-recado.dto';

@ApiTags('Recados')
@Controller('recados')
export class RecadosController {
  constructor(private readonly recadosService: RecadosService) {}

  //encontrar todos os recados
  @Get()
  @ApiOperation({ summary: 'Obter todos os recados com paginação' }) //descriçao do endpoint
  @ApiQuery({
    name: 'offset',
    required: false,
    example: 1,
    description: 'Itens a pular',
  }) //parametros da query
  @ApiQuery({
    name: 'limit',
    required: false,
    example: 10,
    description: 'Limite de itens por página',
  }) //parametros da query
  @ApiResponse({
    status: 200,
    description: 'Recados retornados com sucesso.',
    type: [ResponseRecadoDto],
  }) // Resposta bem sucedida
  async findAll(@Query() paginationDto: paginationDto) {
    const recados = await this.recadosService.findAll(paginationDto);
    return recados;
  }

  //encontrar um recado
  @Get(':id')
  @ApiOperation({ summary: 'Obter um recado específico pelo ID' }) // Descrição da operação
  @ApiParam({ name: 'id', description: 'ID do recado', example: 1 }) // Parâmetro da rota
  @ApiResponse({
    status: 200,
    description: 'Recado retornado com sucesso.',
    type: ResponseRecadoDto,
  }) // Resposta bem-sucedida
  @ApiResponse({ status: 404, description: 'Recado não encontrado.' }) // Resposta de erro
  findOne(@Param('id') id: string) {
    return this.recadosService.findOne(+id);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Post()
  @ApiOperation({ summary: 'Criar um novo recado' }) // Descrição do endpoint
  @ApiResponse({
    status: 201,
    description: 'Recado criado com sucesso.',
    type: ResponseRecadoDto,
  }) // Resposta de criação bem-sucedida
  @ApiResponse({
    status: 400,
    description: 'Dados inválidos.',
    type: BadRequestException,
  }) // Resposta de erro
  create(
    @Body() createRecadoDto: CreateRecadoDto,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.recadosService.create(createRecadoDto, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @Patch(':id')
  @ApiOperation({ summary: 'Atualizar um recado existente' }) // Descrição da operação
  @ApiParam({ name: 'id', description: 'ID do recado', example: 1 }) // Parâmetro da rota
  @ApiResponse({ status: 200, description: 'Recado atualizado com sucesso.' }) // Resposta de sucesso
  @ApiResponse({ status: 404, description: 'Recado não encontrado.' }) // Resposta de erro
  update(
    @Param('id') id: number,
    @Body() updateRecadoDto: UpdateRecadoDto,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.recadosService.update(id, updateRecadoDto, tokenPayload);
  }

  @UseGuards(AuthTokenGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Excluir um recado' }) // Descrição do endpoint
  @ApiParam({ name: 'id', description: 'ID do recado', example: 1 }) // Parâmetro da rota
  @ApiResponse({ status: 200, description: 'Recado excluído com sucesso.' }) // Resposta de sucesso
  @ApiResponse({ status: 404, description: 'Recado não encontrado.' }) // Resposta de erro
  remove(
    @Param('id') id: number,
    @TokenPayloadParam() tokenPayload: TokenPayloadDto,
  ) {
    return this.recadosService.remove(id, tokenPayload);
  }
}
