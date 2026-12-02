import { IsArray, IsNumber, IsOptional, IsString, IsUUID, Min, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { CreateWorkOrderItemDto } from './create-work-order.dto.js';

/** Item na edição: com `id`, é um item que já estava na OS (mantém preço e custo congelados). */
export class UpdateWorkOrderItemDto extends CreateWorkOrderItemDto {
  @IsOptional()
  @IsUUID('all', { message: 'Item inválido.' })
  id?: string;
}

/** Edição de uma OS reaberta: a lista de itens enviada substitui a atual. */
export class UpdateWorkOrderDto {
  @IsOptional()
  @IsString()
  reportedIssue?: string;

  @IsOptional()
  @IsString()
  technicalNotes?: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UpdateWorkOrderItemDto)
  items: UpdateWorkOrderItemDto[];

  /** Desconto em reais, só sobre peças (não pode passar do total de peças: 422). */
  @IsOptional()
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Desconto inválido.' })
  @Min(0, { message: 'O desconto não pode ser negativo.' })
  discount?: number;
}
