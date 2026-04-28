import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource, initDataSource } from "@/config/data-source";
import {
  Customer,
  CustomerType,
  Device,
  Job,
  JobEvent,
  JobPriority,
  JobStatus,
  JobType,
  Part,
  Technician,
  TechStatus,
  User,
  UserRole,
} from "@/entities";
import { logger } from "@/utils/logger";
import { env } from "@/config/env";

async function main(): Promise<void> {
  await initDataSource();

  await AppDataSource.transaction(async (tx) => {
    // Clear in dep order (children first). Fine for dev; don't run in prod.
    await tx.query('TRUNCATE TABLE "job_events","job_files","stock_movements","invoices","jobs","devices","customers","technicians","parts","users" RESTART IDENTITY CASCADE');

    const hash = await bcrypt.hash("Admin@123", env.BCRYPT_ROUNDS);

    // --- Users ---
    const userRepo = tx.getRepository(User);
    const admin = await userRepo.save(
      userRepo.create({ email: "admin@coolops.vn", name: "Quản trị", role: UserRole.ADMIN, passwordHash: hash }),
    );
    const dispatcher = await userRepo.save(
      userRepo.create({ email: "dispatcher@coolops.vn", name: "Lan Anh Nguyễn", role: UserRole.DISPATCHER, passwordHash: hash }),
    );
    const owner = await userRepo.save(
      userRepo.create({ email: "owner@coolops.vn", name: "Minh Hoàng", role: UserRole.OWNER, passwordHash: hash }),
    );
    const cskh = await userRepo.save(
      userRepo.create({ email: "cskh@coolops.vn", name: "Thu Hà CSKH", role: UserRole.CSKH, passwordHash: hash }),
    );

    // --- Technicians (8 real users w/ tech profile) ---
    const techRepo = tx.getRepository(Technician);
    const techNames = [
      "Nguyễn Văn Hùng", "Trần Minh Khoa", "Lê Quang Vinh", "Phạm Đức Anh",
      "Hoàng Thanh Tùng", "Vũ Hải Nam", "Đỗ Bảo Long", "Bùi Xuân Hòa",
    ];
    const techs: Technician[] = [];
    for (let i = 0; i < techNames.length; i++) {
      const u = await userRepo.save(
        userRepo.create({
          email: `tech${i + 1}@coolops.vn`,
          phone: `09${String(10000000 + i).padStart(8, "0")}`,
          name: techNames[i],
          role: UserRole.TECHNICIAN,
          passwordHash: hash,
        }),
      );
      const t = await techRepo.save(
        techRepo.create({
          userId: u.id,
          skill: i % 2 ? "Lắp đặt treo tường, sửa board" : "Bảo dưỡng, nạp gas, âm trần",
          rating: 4.5 + (i % 5) * 0.1,
          jobsMonth: 15 + i * 3,
          status: i < 2 ? TechStatus.AVAILABLE : i < 4 ? TechStatus.ONSITE : i < 6 ? TechStatus.TRAVELING : TechStatus.OFFLINE,
          lat: 21.028 + (i * 0.01),
          lng: 105.804 + (i * 0.01),
          locationUpdatedAt: new Date(),
        }),
      );
      techs.push(t);
    }

    // --- Customers + Devices ---
    const custRepo = tx.getRepository(Customer);
    const deviceRepo = tx.getRepository(Device);
    const customers: Customer[] = [];
    const customerSeed = [
      { type: CustomerType.COMPANY, name: "Công ty TNHH Ánh Dương", address: "12 Trần Phú, Ba Đình, Hà Nội" },
      { type: CustomerType.INDIVIDUAL, name: "Anh Nguyễn Văn An", address: "45 Nguyễn Trãi, Thanh Xuân, Hà Nội" },
      { type: CustomerType.COMPANY, name: "Khách sạn Bình Minh", address: "88 Lý Thường Kiệt, Hoàn Kiếm, Hà Nội" },
      { type: CustomerType.INDIVIDUAL, name: "Chị Trần Thị Mai", address: "21 Tô Hiệu, Cầu Giấy, Hà Nội" },
      { type: CustomerType.COMPANY, name: "Văn phòng FPT", address: "17 Duy Tân, Cầu Giấy, Hà Nội" },
      { type: CustomerType.INDIVIDUAL, name: "Anh Lê Hoàng", address: "60 Xuân Thủy, Cầu Giấy, Hà Nội" },
      { type: CustomerType.COMPANY, name: "Showroom Vincom", address: "191 Bà Triệu, Hai Bà Trưng, Hà Nội" },
      { type: CustomerType.INDIVIDUAL, name: "Chị Phạm Ngọc Hà", address: "102 Tây Sơn, Đống Đa, Hà Nội" },
    ];
    for (const c of customerSeed) {
      const saved = await custRepo.save(
        custRepo.create({ ...c, phone: `0983${Math.floor(100000 + Math.random() * 899999)}`, lat: 21.03 + Math.random() * 0.02, lng: 105.8 + Math.random() * 0.02 }),
      );
      customers.push(saved);
      await deviceRepo.save(
        deviceRepo.create({
          customerId: saved.id,
          name: "Điều hòa Daikin FTKA25VMVMV",
          brand: "Daikin",
          model: "FTKA25",
          room: "Phòng khách",
          capacityBtu: 9000,
          warrantyUntil: "2027-12-31",
        }),
      );
    }

    // --- Parts ---
    const partRepo = tx.getRepository(Part);
    const parts = [
      { sku: "GAS-R32", name: "Gas R32 (kg)", unit: "kg", stockQty: 20, minStock: 5, unitPrice: 350000 },
      { sku: "PIPE-CU-6", name: "Ống đồng phi 6", unit: "m", stockQty: 150, minStock: 50, unitPrice: 60000 },
      { sku: "PIPE-CU-10", name: "Ống đồng phi 10", unit: "m", stockQty: 30, minStock: 40, unitPrice: 95000 },
      { sku: "BRK-WALL", name: "Giá đỡ treo tường", unit: "bộ", stockQty: 12, minStock: 10, unitPrice: 180000 },
      { sku: "DRAIN-16", name: "Ống xả nước 16mm", unit: "m", stockQty: 80, minStock: 30, unitPrice: 25000 },
      { sku: "BOARD-DK", name: "Board mạch Daikin FTKA", unit: "cái", stockQty: 4, minStock: 3, unitPrice: 2400000 },
    ];
    for (const p of parts) await partRepo.save(partRepo.create(p));

    // --- Jobs + Events ---
    const jobRepo = tx.getRepository(Job);
    const eventRepo = tx.getRepository(JobEvent);
    const jobSeed = [
      { title: "Lắp đặt điều hòa mới", type: JobType.INSTALL, priority: JobPriority.HIGH, status: JobStatus.ASSIGNED, customerId: customers[0].id, technicianId: techs[0].id, amount: 2500000 },
      { title: "Sửa chữa điều hòa không mát", type: JobType.REPAIR, priority: JobPriority.URGENT, status: JobStatus.IN_PROGRESS, customerId: customers[1].id, technicianId: techs[1].id, amount: 850000 },
      { title: "Bảo dưỡng định kỳ", type: JobType.MAINTENANCE, priority: JobPriority.MEDIUM, status: JobStatus.EN_ROUTE, customerId: customers[2].id, technicianId: techs[2].id, amount: 400000 },
      { title: "Nạp gas R32", type: JobType.GAS_CHARGE, priority: JobPriority.MEDIUM, status: JobStatus.COMPLETED, customerId: customers[3].id, technicianId: techs[3].id, amount: 700000 },
      { title: "Lắp điều hòa 2 phòng", type: JobType.INSTALL, priority: JobPriority.HIGH, status: JobStatus.ONSITE, customerId: customers[4].id, technicianId: techs[4].id, amount: 5400000 },
      { title: "Vệ sinh dàn nóng/lạnh", type: JobType.MAINTENANCE, priority: JobPriority.LOW, status: JobStatus.NEW, customerId: customers[5].id, amount: 300000 },
      { title: "Sửa board điều khiển", type: JobType.REPAIR, priority: JobPriority.HIGH, status: JobStatus.ASSIGNED, customerId: customers[6].id, technicianId: techs[5].id, amount: 2800000 },
      { title: "Tháo dỡ máy cũ", type: JobType.UNINSTALL, priority: JobPriority.LOW, status: JobStatus.COMPLETED, customerId: customers[7].id, technicianId: techs[6].id, amount: 500000 },
    ];
    let code = 1000;
    for (const j of jobSeed) {
      code++;
      const now = new Date();
      const job = await jobRepo.save(
        jobRepo.create({
          code: `CV-${code}`,
          ...j,
          scheduledAt: new Date(now.getTime() - Math.random() * 3 * 86400000),
          completedAt: j.status === JobStatus.COMPLETED ? now : undefined,
          durationMin: j.status === JobStatus.COMPLETED ? 45 + Math.floor(Math.random() * 120) : undefined,
        }),
      );
      await eventRepo.save(eventRepo.create({ jobId: job.id, actorUserId: dispatcher.id, action: "created", detail: "Job created by dispatcher" }));
      if (j.technicianId) await eventRepo.save(eventRepo.create({ jobId: job.id, actorUserId: dispatcher.id, action: "assigned", detail: "Assigned to technician" }));
      if (j.status === JobStatus.COMPLETED) {
        // Events must reference users.id, not technicians.id — look up the
        // linked userId from the assigned tech if present.
        const techActorUserId = j.technicianId
          ? techs.find((t) => t.id === j.technicianId)?.userId
          : undefined;
        await eventRepo.save(
          eventRepo.create({ jobId: job.id, actorUserId: techActorUserId, action: "completed", detail: "Job completed on-site" }),
        );
      }
    }

    logger.info(
      {
        users: await userRepo.count(),
        customers: customers.length,
        technicians: techs.length,
        jobs: jobSeed.length,
        parts: parts.length,
      },
      "Seed completed",
    );
    void admin; void owner; void cskh;
  });

  await AppDataSource.destroy();
}

main().catch((err) => {
  logger.error({ err }, "Seed failed");
  process.exit(1);
});
