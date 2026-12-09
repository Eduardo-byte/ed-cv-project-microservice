import { Readable } from 'stream';
import { StreamableFile } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { DownloadService } from 'src/services/download/download.service';
import { DownloadController } from './download.controller';

describe('DownloadController', () => {
  let controller: DownloadController;
  const mockDownloadService = {
    getAllowedAsset: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      controllers: [DownloadController],
      providers: [{ provide: DownloadService, useValue: mockDownloadService }],
    }).compile();

    controller = module.get<DownloadController>(DownloadController);
  });

  it('returns a StreamableFile configured for Android APK attachment download', () => {
    const stream = Readable.from(['apk-bytes']);
    mockDownloadService.getAllowedAsset.mockReturnValueOnce({
      stream,
      filename: 'cadence.apk',
      contentType: 'application/vnd.android.package-archive',
      sizeBytes: 9,
    });

    const result = controller.downloadCadenceApk();

    expect(result).toBeInstanceOf(StreamableFile);
    expect(mockDownloadService.getAllowedAsset).toHaveBeenCalledWith('cadence.apk');
    expect(result.getHeaders()).toEqual({
      type: 'application/vnd.android.package-archive',
      disposition: 'attachment; filename="cadence.apk"',
      length: 9,
    });
    stream.destroy();
  });
});
