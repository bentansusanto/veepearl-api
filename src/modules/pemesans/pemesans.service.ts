import { HttpException, HttpStatus, Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { Repository } from 'typeorm';
import { Logger } from 'winston';
import { CreatePemesanDto } from './dto/create-pemesan.dto';
import { UpdatePemesanDto } from './dto/update-pemesan.dto';
import { Pemesan } from './entities/pemesan.entity';

@Injectable()
export class PemesansService {
  constructor(
    @Inject(WINSTON_MODULE_NEST_PROVIDER) private readonly logger: Logger,
    @InjectRepository(Pemesan)
    private readonly pemesanRepository: Repository<Pemesan>,
  ) {}
  // create a new pemesan
  async create(createPemesanDto: CreatePemesanDto): Promise<any> {
    try {
      const pemesan = this.pemesanRepository.create(createPemesanDto);
      return this.pemesanRepository.save(pemesan);
    } catch (error) {
      this.logger.error('Error creating pemesan', error);
      throw error;
    }
  }

  findAll() {
    return `This action returns all pemesans`;
  }

  findOne(id: number) {
    return `This action returns a #${id} pemesan`;
  }

  update(id: number, updatePemesanDto: UpdatePemesanDto) {
    return `This action updates a #${id} pemesan`;
  }

  remove(id: number) {
    return `This action removes a #${id} pemesan`;
  }
}
