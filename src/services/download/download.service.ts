import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { DownloadException } from 'src/exceptions/download/download.exception';

export const DEFAULT_CADENCE_APK_URL =
  'https://github.com/Eduardo-byte/ed-cv-project-microservice/releases/latest/download/cadence.apk';

const ALLOWED_DOWNLOAD_KEYS = new Set(['cadence.apk']);

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

@Injectable()
export class DownloadService {
  private readonly cadenceDownloadUrl: string;

  constructor(private readonly configService: ConfigService) {
    const configuredUrl = this.configService.get<string>('CADENCE_APK_DOWNLOAD_URL')?.trim();
    this.cadenceDownloadUrl =
      configuredUrl && isSafeHttpUrl(configuredUrl) ? configuredUrl : DEFAULT_CADENCE_APK_URL;
  }

  getRedirectUrl(assetKey: string): string {
    if (!ALLOWED_DOWNLOAD_KEYS.has(assetKey)) {
      throw new DownloadException('Requested download is not available.', HttpStatus.NOT_FOUND);
    }

    return this.cadenceDownloadUrl;
  }
}
