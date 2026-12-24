import { Module } from "@nestjs/common";
import { PrismaModule } from "./prisma/prisma.module";
import { AuthModule } from "./auth/auth.module";
import { BookingsModule } from "./bookings/bookings.module";
import { AvailabilityModule } from "./availability/availability.module";
import { ServicesModule } from "./services/services.module";
import { JournalModule } from "./journal/journal.module";
import { ContactModule } from "./contact/contact.module";
import { AdminModule } from "./admin/admin.module";
import { ReviewsModule } from "./reviews/reviews.module";
import { RateLimitService } from "./rate-limit/rate-limit.service";
import { AuditService } from "./audit/audit.service";
import { Global } from "@nestjs/common";
import { RetentionService } from "./retention/retention.service";
import { HealthController } from "./health.controller";

@Global()
@Module({ providers: [RateLimitService, AuditService, RetentionService], exports: [RateLimitService, AuditService] })
class CoreModule {}

@Module({
  imports: [PrismaModule, CoreModule, AuthModule, BookingsModule, AvailabilityModule, ServicesModule, JournalModule, ContactModule, AdminModule, ReviewsModule],
  controllers: [HealthController],
})
export class AppModule {}
