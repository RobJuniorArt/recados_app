import { ApiHideProperty, PartialType } from '@nestjs/swagger';
import { CreateRecadoDto } from './create-recado.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateRecadoDto extends PartialType(CreateRecadoDto) {
  // @IsString()
  // @IsNotEmpty()
  // @MinLength(5)
  // @MaxLength(255)
  // readonly texto!: string;
  @IsBoolean()
  @IsOptional()
  readonly lido?: boolean;

  @ApiHideProperty()
  readonly testando?: string;
}
