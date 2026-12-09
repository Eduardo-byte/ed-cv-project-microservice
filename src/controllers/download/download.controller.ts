import { Controller, Get, Header, HttpStatus, Redirect } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Public } from 'src/auth/auth.public.decorator';
import { DownloadService } from 'src/services/download/download.service';

@Controller('downloads')
export class DownloadController {
  constructor(private readonly downloadService: DownloadService) {}

  @Public()
  @Get('cadence.apk')
  @Throttle({ default: { ttl: 60000, limit: 30 } })
  @Header('Cache-Control', 'no-cache')
  @Redirect()
  downloadCadenceApk(): { url: string; statusCode: number } {
    return {
      url: this.downloadService.getRedirectUrl('cadence.apk'),
      statusCode: HttpStatus.FOUND,
    };
  }
}
