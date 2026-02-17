import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import bcrypt from 'bcryptjs';
import Hashids from 'hashids';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Repository } from 'typeorm';
import { Logger } from 'winston';
import { Category } from '../products/categories/entities/category.entity';
import { Role } from '../rbac/roles/entities/role.entity';
import { User } from '../rbac/users/entities/user.entity';

@Injectable()
export class SeedersService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(Category)
    private readonly categoryRepository: Repository<Category>,
  ) {}

  async onModuleInit() {
    await this.seedRoles();
    await this.seedDeveloperUser();
    await this.seedCategories();
  }

  async seedRoles() {
    const defaultRoles = [
      { name: 'Owner', code: 'owner', self_register: true },
      { name: 'Developer', code: 'developer', self_register: true },
      { name: 'Admin', code: 'admin', self_register: false },
      { name: 'Customer', code: 'customer', self_register: true },
    ];

    for (const roleData of defaultRoles) {
      const existingRole = await this.roleRepository.findOneBy({
        code: roleData.code,
      });

      if (!existingRole) {
        const newRole = this.roleRepository.create(roleData);
        await this.roleRepository.save(newRole);
        console.log(`Role ${roleData.name} created successfully.`);
      }
    }
  }

  async seedDeveloperUser() {
    const developerEmail = 'travelindo@gmail.com';
    const developerRole = await this.roleRepository.findOneBy({
      code: 'developer',
    });

    if (!developerRole) {
      console.log('Role Developer not found, skipping developer user seed.');
      return;
    }

    const existingUser = await this.userRepository.findOneBy({
      email: developerEmail,
    });

    if (existingUser) {
      this.logger.error(`User Developer already exists.`);
      return;
    }
    const hashIds = new Hashids(process.env.ID_SECRET, 10);
    const hashPassword = await bcrypt.hash('Omah1suro!', 10);

    const newUser = this.userRepository.create({
      id: hashIds.encode(developerRole.id),
      name: 'Developer',
      email: developerEmail,
      password: hashPassword,
      role: {
        code: developerRole.code,
      },
      is_verified: true,
    });
    await this.userRepository.save(newUser);
  }

  async seedCategories() {
    const categories = [
      { name: 'Rings', code: 'rings' },
      { name: 'Bracelet', code: 'bracelet' },
      { name: 'Earring', code: 'earring' },
      { name: 'Brooch', code: 'brooch' },
      { name: 'Necklace', code: 'necklace' },
      { name: 'Set of Jewellery', code: 'set-of-jewellery' },
    ];

    for (const categoryData of categories) {
      const existingCategory = await this.categoryRepository.findOneBy({
        code: categoryData.code,
      });

      if (!existingCategory) {
        const newCategory = this.categoryRepository.create(categoryData);
        await this.categoryRepository.save(newCategory);
        this.logger.debug(
          `Category ${categoryData.name} created successfully.`,
        );
      }
      this.logger.error(`Category ${categoryData.name} already exists.`);
    }
  }
}
