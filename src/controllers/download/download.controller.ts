import { Controller, Get, Header, StreamableFile } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'src/auth/auth.public.decorator';
import { DownloadService } from 'src/services/download/download.service';

@Controller('downloads')
export class DownloadController {
  constructor(private readonly downloadService: DownloadService) {}

  @Public()
  @Get('cadence.apk')
  @Throttle({ default: { ttl: 60000, limit: 20 } })
  @Header('Cache-Control', 'public, max-age=3600')
  downloadCadenceApk(): StreamableFile {
    const asset = this.downloadService.getAllowedAsset('cadence.apk');

    return new StreamableFile(asset.stream, {
      type: asset.contentType,
      disposition: `attachment; filename="${asset.filename}"`,
      length: asset.sizeBytes,
    });
  }
}
