import { Injectable } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";

@Injectable()
export class AuditService {
  constructor(private readonly prisma: PrismaService) {}

  write(actorId: string, action: string, targetType: string, targetId: string, metadata?: object) {
    return this.prisma.auditEvent.create({
      data: { actorId, action, targetType, targetId, ...(metadata ? { metadata } : {}) },
    });
  }
}
