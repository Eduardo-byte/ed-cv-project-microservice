import { createReadStream, statSync } from 'fs';
import type { ReadStream } from 'fs';
import { join } from 'path';
import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { DownloadException } from 'src/exceptions/download/download.exception';

export interface DownloadableAsset {
  stream: ReadStream;
  filename: string;
  contentType: string;
  sizeBytes: number;
}

interface AllowedDownloadConfig {
  filename: string;
  contentType: string;
}

const ALLOWED_DOWNLOADS: Record<string, AllowedDownloadConfig> = {
  'cadence.apk': {
    filename: 'cadence.apk',
    contentType: 'application/vnd.android.package-archive',
  },
};

@Injectable()
export class DownloadService {
  private readonly logger = new Logger(DownloadService.name);
  private readonly publicDirectory: string;

  constructor() {
    this.publicDirectory = join(process.cwd(), 'public');
  }

  getAllowedAsset(assetKey: string): DownloadableAsset {
    const config = ALLOWED_DOWNLOADS[assetKey];
    if (!config) {
      throw new DownloadException('Requested download is not available.', HttpStatus.NOT_FOUND);
    }

    const filePath = join(this.publicDirectory, config.filename);

    let fileStats;
    try {
      fileStats = statSync(filePath);
    } catch {
      this.logger.warn(`Downloadable asset missing on disk: ${config.filename}`);
      throw new DownloadException(
        'The app download is temporarily unavailable. Please try again later.',
        HttpStatus.NOT_FOUND,
      );
    }

    if (!fileStats.isFile()) {
      throw new DownloadException(
        'The app download is temporarily unavailable. Please try again later.',
        HttpStatus.NOT_FOUND,
      );
    }

    return {
      stream: createReadStream(filePath),
      filename: config.filename,
      contentType: config.contentType,
      sizeBytes: fileStats.size,
    };
  }
}
