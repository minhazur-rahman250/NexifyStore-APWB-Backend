import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class PageDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10_000)
  page: number = 1;
}
export const PAGE_SIZE = 24;
export const paged = <T>(data: T[], count: number, page: number) => ({
  data,
  count,
  page,
  pages: Math.max(1, Math.ceil(count / PAGE_SIZE)),
});
