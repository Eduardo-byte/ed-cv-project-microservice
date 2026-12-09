import { HttpStatus } from '@nestjs/common';
import { DownloadException } from 'src/exceptions/download/download.exception';
import { DownloadService } from './download.service';

describe('DownloadService', () => {
  it('streams the allowlisted cadence.apk file with Android APK MIME type and byte length', () => {
    const service = new DownloadService();
    const asset = service.getAllowedAsset('cadence.apk');

    try {
      expect(asset.filename).toBe('cadence.apk');
      expect(asset.contentType).toBe('application/vnd.android.package-archive');
      expect(asset.sizeBytes).toBeGreaterThan(0);
    } finally {
      asset.stream.destroy();
    }
  });

  it('rejects non-allowlisted or path-traversal keys with 404 DownloadException', () => {
    const service = new DownloadService();

    expect(() => service.getAllowedAsset('../.env')).toThrow(DownloadException);
    try {
      service.getAllowedAsset('../.env');
    } catch (err) {
      expect((err as DownloadException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });
});
