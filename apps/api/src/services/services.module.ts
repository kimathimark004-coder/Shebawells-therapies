import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { ServicesController, AdminServicesController } from "./services.controller";
import { PublicSettingsController } from "./public-settings.controller";

@Module({ imports: [AuthModule], controllers: [ServicesController, AdminServicesController, PublicSettingsController] })
export class ServicesModule {}
