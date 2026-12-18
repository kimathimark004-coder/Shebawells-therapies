import { Body, Controller, Headers, Ip, Post } from "@nestjs/common";
import { Equals, IsBoolean, IsEmail, IsOptional, IsString, MaxLength, MinLength } from "class-validator";
import { BookingsService } from "./bookings.service";

export class CreateBookingDto {
  @IsString() @MinLength(1) @MaxLength(100) serviceId!: string;
  @IsString() @MaxLength(40) startsAt!: string;
  @IsString() @MinLength(2) @MaxLength(100) clientName!: string;
  @IsEmail() @MaxLength(254) clientEmail!: string;
  @IsOptional() @IsString() @MaxLength(40) clientPhone?: string;
  @IsOptional() @IsString() @MaxLength(300) logisticalNote?: string;
  @IsBoolean() @Equals(true) privacyAccepted!: boolean;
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
    return this.bookings.request(body, ip, idempotencyKey);
  }
}
