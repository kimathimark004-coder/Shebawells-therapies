import { BadRequestException, Body, Controller, Headers, Ip, Post } from "@nestjs/common";
import {
  Equals,
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from "class-validator";
import { BookingsService } from "./bookings.service";

export class CreateBookingDto {
  @IsString() @MinLength(1) @MaxLength(100) serviceId!: string;
  @IsString() @MaxLength(40) startsAt!: string;
  @IsString() @MinLength(2) @MaxLength(100) clientName!: string;
  @IsEmail() @MaxLength(254) clientEmail!: string;
  @IsOptional() @IsString() @MaxLength(40) clientPhone?: string;
  @IsOptional() @IsString() @MaxLength(300) logisticalNote?: string;
  @IsBoolean()
  @Equals(true, {
    message: "Please review and accept the privacy notice and terms of use before submitting.",
  })
  privacyAccepted!: boolean;
  // Honeypot field — must stay empty for real visitors.
  @IsOptional() @IsString() @MaxLength(200) website?: string;
}

@Controller("bookings")
export class BookingsController {
  constructor(private readonly bookings: BookingsService) {}

  @Post()
  request(
    @Body() body: CreateBookingDto,
    @Ip() ip: string,
    @Headers("idempotency-key") idempotencyKey?: string,
  ) {
    if (body.website && body.website.trim().length > 0) {
      throw new BadRequestException("Unable to submit this request.");
    }
    return this.bookings.request(body, ip, idempotencyKey);
  }
}
