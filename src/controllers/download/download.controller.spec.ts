import { HttpStatus } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DownloadService } from 'src/services/download/download.service';
import { DownloadController } from './download.controller';

describe('DownloadController', () => {
  let controller: DownloadController;
  const mockDownloadService = {
    getRedirectUrl: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DownloadController],
      providers: [{ provide: DownloadService, useValue: mockDownloadService }],
    }).compile();

    controller = module.get<DownloadController>(DownloadController);
  });

  it('redirects cadence.apk downloads to the configured GitHub Releases URL', () => {
    const releaseUrl =
      'https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk';
    mockDownloadService.getRedirectUrl.mockReturnValueOnce(releaseUrl);

    const result = controller.downloadCadenceApk();

    expect(mockDownloadService.getRedirectUrl).toHaveBeenCalledWith('cadence.apk');
    expect(result).toEqual({
      url: releaseUrl,
      statusCode: HttpStatus.FOUND,
    });
  });
});
