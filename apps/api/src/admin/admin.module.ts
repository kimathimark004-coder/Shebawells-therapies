import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminBookingsController } from "./admin-bookings.controller";
import { AdminAvailabilityController } from "./admin-availability.controller";
import { AdminSettingsController } from "./admin-settings.controller";
import { ServicesModule } from "../services/services.module";
import { JournalModule } from "../journal/journal.module";

@Module({
  imports: [AuthModule, ServicesModule, JournalModule],
  controllers: [AdminBookingsController, AdminAvailabilityController, AdminSettingsController],
})
export class AdminModule {}
