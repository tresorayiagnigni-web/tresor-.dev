import { Test, TestingModule } from '@nestjs/testing';
import { OeufsController } from './oeufs.controller.js';
import { OeufsService } from './oeufs.service.js';

describe('OeufsController', () => {
  let controller: OeufsController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [OeufsController],
      providers: [OeufsService],
    }).compile();

    controller = module.get<OeufsController>(OeufsController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });
});
