import { PrismaClient } from "@prisma/client";

// Giữ 1 instance duy nhất khi dev hot-reload, tránh mở thêm connection mỗi lần save file.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma = globalForPrisma.prisma ?? new PrismaClient();

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
