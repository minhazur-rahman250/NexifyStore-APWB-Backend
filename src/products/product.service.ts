import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserEntity } from '../auth/user.entity.js';
import { CategoryEntity } from '../category/category.entity.js';
import { PAGE_SIZE, paged, PageDto } from '../common/page.dto.js';
import { ReviewEntity } from '../review/review.entity.js';
import { ProductDto, ProductQueryDto, UpdateProductDto } from './product.dto.js';
import { ProductEntity } from './product.entity.js';

@Injectable()
export class ProductService {
  constructor(
    @InjectRepository(ProductEntity) private readonly products: Repository<ProductEntity>,
    @InjectRepository(CategoryEntity) private readonly categories: Repository<CategoryEntity>,
    @InjectRepository(ReviewEntity) private readonly reviews: Repository<ReviewEntity>,
  ) {}

  /** What a visitor may see: products on sale from active sellers, with the seller's name and nothing else. */
  private onSale() {
    return this.products
      .createQueryBuilder('p')
      .innerJoin('p.seller', 's', "s.status = 'active'")
      .addSelect(['s.id', 's.fullName'])
      .innerJoinAndSelect('p.category', 'c')
      .where('p.archived = false');
  }

  async findAll({ search, category, sort, page }: ProductQueryDto) {
    const query = this.onSale();
    if (search) {
      // % and _ are wildcards in SQL, so they are escaped to match as plain letters.
      const like = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      query.andWhere('(p.name ILIKE :like OR p.description ILIKE :like OR p.madeOf ILIKE :like)', { like });
    }
    if (category) query.andWhere('c.id = :category', { category });
    if (sort === 'price-low') query.orderBy('p.price', 'ASC');
    else if (sort === 'price-high') query.orderBy('p.price', 'DESC');
    else query.orderBy('p.createdAt', 'DESC');
    const [data, count] = await query
      .addOrderBy('p.id', 'DESC')
      .skip((page - 1) * PAGE_SIZE)
      .take(PAGE_SIZE)
      .getManyAndCount();
    return paged(data, count, page);
  }

  async findOne(id: number) {
    const product = await this.onSale().andWhere('p.id = :id', { id }).getOne();
    if (!product) throw new NotFoundException('This product is not in the shop');
    const reviews = await this.reviews.find({
      where: { product: { id } },
      relations: { buyer: true },
      select: { id: true, rating: true, comment: true, createdAt: true, buyer: { fullName: true } },
      order: { id: 'DESC' },
      take: 50,
    });
    return {
      ...product,
      // First name only: reviews are public.
      reviews: reviews.map(({ buyer, ...r }) => ({ ...r, by: buyer.fullName.split(' ')[0] })),
    };
  }

  async findMine(seller: UserEntity, { page }: PageDto) {
    const [data, count] = await this.products.findAndCount({
      where: { seller: { id: seller.id }, archived: false },
      relations: { category: true },
      order: { id: 'DESC' },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    });
    return paged(data, count, page);
  }

  private async category(id: number) {
    const category = await this.categories.findOneBy({ id });
    if (!category) throw new BadRequestException('Choose a category');
    return category;
  }

  async create(seller: UserEntity, { categoryId, ...dto }: ProductDto) {
    const { id } = await this.products.save({ ...dto, category: await this.category(categoryId), seller });
    return { id };
  }

  /** A product of another seller looks the same as one that does not exist. */
  private async own(seller: UserEntity, id: number) {
    const product = await this.products.findOneBy({ id, seller: { id: seller.id }, archived: false });
    if (!product) throw new NotFoundException('You have no such product');
    return product;
  }

  async update(seller: UserEntity, id: number, { categoryId, ...dto }: UpdateProductDto) {
    await this.own(seller, id);
    const changes = { ...dto, ...(categoryId ? { category: await this.category(categoryId) } : {}) };
    // Only the sent fields are written, so an edit cannot undo a sale made at the same moment.
    if (Object.keys(changes).length) await this.products.update(id, changes);
    return { id };
  }

  async archive(seller: UserEntity, id: number) {
    await this.own(seller, id);
    await this.products.update(id, { archived: true });
  }
}
