import { Module } from '@nestjs/common';
import { DownloadController } from 'src/controllers/download/download.controller';
import { DownloadService } from 'src/services/download/download.service';

@Module({
  controllers: [DownloadController],
  providers: [DownloadService],
  exports: [DownloadService],
})
export class DownloadModule {}
