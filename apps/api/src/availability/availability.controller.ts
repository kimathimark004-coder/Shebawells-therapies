import { BadRequestException, Controller, Get, Query, Req } from "@nestjs/common";
import { Request } from "express";
import { RateLimitService } from "../rate-limit/rate-limit.service";
import { AvailabilityService } from "./availability.service";

@Controller("availability")
export class AvailabilityController {
  constructor(private readonly availability: AvailabilityService, private readonly limits: RateLimitService) {}

  @Get()
  async slots(@Query("serviceId") serviceId: string, @Query("date") date: string, @Req() req: Request) {
    if (!serviceId) throw new BadRequestException("Choose a service to check availability.");
    await this.limits.check(`availability:${req.ip}`, 60, 60);
    return this.availability.forServiceDate(serviceId, date);
  }
}
