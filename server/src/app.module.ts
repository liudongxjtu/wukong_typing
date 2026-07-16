import { Module } from '@nestjs/common';
import { AppController } from '@/app.controller';
import { AppService } from '@/app.service';
import { RankingModule } from '@/ranking/ranking.module';
import { StorageModule } from '@/storage/storage.module';
import { AuthModule } from '@/auth/auth.module';

@Module({
  imports: [StorageModule, RankingModule, AuthModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
