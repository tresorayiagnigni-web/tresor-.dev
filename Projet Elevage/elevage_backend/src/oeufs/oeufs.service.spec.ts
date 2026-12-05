import { Test, TestingModule } from '@nestjs/testing';
import { OeufsService } from './oeufs.service.js';

describe('OeufsService', () => {
  let service: OeufsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [OeufsService],
    }).compile();

    service = module.get<OeufsService>(OeufsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
