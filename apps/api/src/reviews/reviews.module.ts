import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { AdminReviewsController, ReviewsController } from "./reviews.controller";

@Module({
  imports: [AuthModule],
  controllers: [ReviewsController, AdminReviewsController],
})
export class ReviewsModule {}
