import { HttpStatus } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DownloadException } from 'src/exceptions/download/download.exception';
import { DEFAULT_CADENCE_APK_URL, DownloadService } from './download.service';

describe('DownloadService', () => {
  const buildConfig = (values: Record<string, string | undefined>) =>
    ({
      get: jest.fn((key: string) => values[key]),
    }) as unknown as ConfigService;

  it('defaults to the permanent GitHub Releases URL for cadence.apk', () => {
    const service = new DownloadService(buildConfig({}));

    expect(service.getRedirectUrl('cadence.apk')).toBe(DEFAULT_CADENCE_APK_URL);
  });

  it('uses a validated CADENCE_APK_DOWNLOAD_URL override when provided', () => {
    const customUrl = 'https://github.com/Eduardo-byte/finance-app/releases/latest/download/cadence.apk';
    const service = new DownloadService(buildConfig({ CADENCE_APK_DOWNLOAD_URL: customUrl }));

    expect(service.getRedirectUrl('cadence.apk')).toBe(customUrl);
  });

  it('falls back to the default URL when CADENCE_APK_DOWNLOAD_URL uses an unsafe scheme', () => {
    const service = new DownloadService(
      buildConfig({ CADENCE_APK_DOWNLOAD_URL: 'javascript:alert(1)' }),
    );

    expect(service.getRedirectUrl('cadence.apk')).toBe(DEFAULT_CADENCE_APK_URL);
  });

  it('rejects non-allowlisted or path-traversal keys with 404 DownloadException', () => {
    const service = new DownloadService(buildConfig({}));

    expect(() => service.getRedirectUrl('../.env')).toThrow(DownloadException);
    try {
      service.getRedirectUrl('../.env');
    } catch (err) {
      expect((err as DownloadException).getStatus()).toBe(HttpStatus.NOT_FOUND);
    }
  });
});
