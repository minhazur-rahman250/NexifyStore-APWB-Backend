import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser, Public, Roles } from '../auth/auth.guard.js';
import { UserEntity } from '../auth/user.entity.js';
import { PageDto } from '../common/page.dto.js';
import { ProductDto, ProductQueryDto, UpdateProductDto } from './product.dto.js';
import { ProductService } from './product.service.js';

@Controller('products')
export class ProductController {
  constructor(private readonly products: ProductService) {}

  @Public()
  @Get()
  findAll(@Query() query: ProductQueryDto) {
    return this.products.findAll(query);
  }

  @Roles('seller')
  @Get('mine')
  findMine(@CurrentUser() seller: UserEntity, @Query() query: PageDto) {
    return this.products.findMine(seller, query);
  }

  @Public()
  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.products.findOne(id);
  }

  @Roles('seller')
  @Post()
  create(@CurrentUser() seller: UserEntity, @Body() dto: ProductDto) {
    return this.products.create(seller, dto);
  }

  @Roles('seller')
  @Patch(':id')
  update(
    @CurrentUser() seller: UserEntity,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(seller, id, dto);
  }

  @Roles('seller')
  @HttpCode(204)
  @Delete(':id')
  remove(@CurrentUser() seller: UserEntity, @Param('id', ParseIntPipe) id: number) {
    return this.products.archive(seller, id);
  }
}
