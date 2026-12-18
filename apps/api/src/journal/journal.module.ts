import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminJournalController, JournalController } from "./journal.controller";

@Module({ imports: [AuthModule], controllers: [JournalController, AdminJournalController] })
export class JournalModule {}
