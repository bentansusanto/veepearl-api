import { Test, TestingModule } from '@nestjs/testing';
import { PemesansService } from './pemesans.service';

describe('PemesansService', () => {
  let service: PemesansService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [PemesansService],
    }).compile();

    service = module.get<PemesansService>(PemesansService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
