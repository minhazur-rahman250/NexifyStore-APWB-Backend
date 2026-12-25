import {
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { PartialType } from '@nestjs/mapped-types';
import { InjectRepository } from '@nestjs/typeorm';
import { IsOptional, IsString, Length, MaxLength } from 'class-validator';
import { Repository } from 'typeorm';
import { trim } from '../auth/auth.dto.js';
import { Public, Roles } from '../auth/auth.guard.js';
import { ProductEntity } from '../products/product.entity.js';
import { CategoryEntity } from './category.entity.js';

export class CategoryDto {
  @trim()
  @IsString()
  @Length(2, 60)
  name: string;

  @IsOptional()
  @trim()
  @IsString()
  @MaxLength(300)
  description?: string;
}
export class UpdateCategoryDto extends PartialType(CategoryDto) {}

const taken = (e: { code?: string }) => {
  if (e.code === '23505') throw new ConflictException('This category already exists');
  throw e;
};

@Controller('categories')
export class CategoryController {
  constructor(
    @InjectRepository(CategoryEntity) private readonly categories: Repository<CategoryEntity>,
    @InjectRepository(ProductEntity) private readonly products: Repository<ProductEntity>,
  ) {}

  @Public()
  @Get()
  findAll() {
    return this.categories.find({ order: { name: 'ASC' } });
  }

  @Roles('admin')
  @Post()
  create(@Body() dto: CategoryDto) {
    return this.categories.save(this.categories.create(dto)).catch(taken);
  }

  @Roles('admin')
  @Patch(':id')
  async update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCategoryDto) {
    const category = await this.categories.findOneBy({ id });
    if (!category) throw new NotFoundException('Category not found');
    return this.categories.save(Object.assign(category, dto)).catch(taken);
  }

  @Roles('admin')
  @HttpCode(204)
  @Delete(':id')
  async remove(@Param('id', ParseIntPipe) id: number) {
    if (await this.products.existsBy({ category: { id } }))
      throw new ConflictException('This category still has products');
    await this.categories.delete(id);
  }
}
