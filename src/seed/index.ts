import "reflect-metadata";
import bcrypt from "bcryptjs";
import { AppDataSource, initDataSource } from "@/config/data-source";
import {
  Customer,
  CustomerType,
  Device,
  Invoice,
  InvoiceStatus,
  Job,
  JobEvent,
  JobFile,
  JobFileKind,
  JobPriority,
  JobStatus,
  JobType,
  Notification,
  NotificationKind,
  Part,
  StockMovement,
  StockMoveType,
  Technician,
  TechStatus,
  User,
  UserRole,
} from "@/entities";
import { logger } from "@/utils/logger";
import { env } from "@/config/env";

// Pseudo-random helpers — kept tiny so seed stays deterministic-ish.
const pick = <T>(xs: T[]): T => xs[Math.floor(Math.random() * xs.length)];
const rand = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

async function main(): Promise<void> {
  await initDataSource();

  await AppDataSource.transaction(async (tx) => {
    // Clear in dep order (children first). Fine for dev; don't run in prod.
    await tx.query(
      'TRUNCATE TABLE "notifications","job_events","job_files","stock_movements","invoices","jobs","devices","customers","technicians","parts","users" RESTART IDENTITY CASCADE',
    );

    const hash = await bcrypt.hash("Admin@123", env.BCRYPT_ROUNDS);

    // === Users ===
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

    // === Technicians ===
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
          status:
            i < 2
              ? TechStatus.AVAILABLE
              : i < 4
              ? TechStatus.ONSITE
              : i < 6
              ? TechStatus.TRAVELING
              : TechStatus.OFFLINE,
          lat: 21.028 + i * 0.01,
          lng: 105.804 + i * 0.01,
          locationUpdatedAt: new Date(),
        }),
      );
      techs.push(t);
    }

    // === Customers + Devices ===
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
    const deviceTemplates = [
      { name: "Daikin FTKA25", brand: "Daikin", model: "FTKA25", capacityBtu: 9000 },
      { name: "Panasonic CU-PU12", brand: "Panasonic", model: "CU-PU12", capacityBtu: 12000 },
      { name: "LG V13ENS", brand: "LG", model: "V13ENS", capacityBtu: 12000 },
      { name: "Samsung AR12", brand: "Samsung", model: "AR12", capacityBtu: 12000 },
      { name: "Mitsubishi MS-HL25", brand: "Mitsubishi", model: "MS-HL25", capacityBtu: 9000 },
      { name: "Casper EC-12TL22", brand: "Casper", model: "EC-12TL22", capacityBtu: 12000 },
    ];
    const rooms = ["Phòng khách", "Phòng họp", "Phòng làm việc", "Phòng ngủ", "Sảnh", "Showroom"];
    for (const c of customerSeed) {
      const saved = await custRepo.save(
        custRepo.create({
          ...c,
          phone: `0983${rand(100000, 999999)}`,
          lat: 21.03 + Math.random() * 0.02,
          lng: 105.8 + Math.random() * 0.02,
        }),
      );
      customers.push(saved);
      // Companies get 2-4 devices, individuals 1-2 — closer to reality so
      // the "Thiết bị quản lý" tab on the customer detail page isn't barren.
      const deviceCount = c.type === CustomerType.COMPANY ? rand(2, 4) : rand(1, 2);
      for (let d = 0; d < deviceCount; d++) {
        const tpl = deviceTemplates[(customers.length + d) % deviceTemplates.length];
        await deviceRepo.save(
          deviceRepo.create({
            customerId: saved.id,
            name: `Điều hòa ${tpl.name}`,
            brand: tpl.brand,
            model: tpl.model,
            room: rooms[d % rooms.length],
            capacityBtu: tpl.capacityBtu,
            warrantyUntil: `202${7 + (d % 2)}-12-31`,
            lastServiceAt: d === 0 ? undefined : new Date(Date.now() - rand(30, 365) * 86_400_000),
          }),
        );
      }
    }

    // === Parts ===
    const partRepo = tx.getRepository(Part);
    const partSeed = [
      { sku: "GAS-R32", name: "Gas R32 (kg)", unit: "kg", stockQty: 20, minStock: 5, unitPrice: 350000 },
      { sku: "PIPE-CU-6", name: "Ống đồng phi 6", unit: "m", stockQty: 150, minStock: 50, unitPrice: 60000 },
      { sku: "PIPE-CU-10", name: "Ống đồng phi 10", unit: "m", stockQty: 30, minStock: 40, unitPrice: 95000 },
      { sku: "BRK-WALL", name: "Giá đỡ treo tường", unit: "bộ", stockQty: 12, minStock: 10, unitPrice: 180000 },
      { sku: "DRAIN-16", name: "Ống xả nước 16mm", unit: "m", stockQty: 80, minStock: 30, unitPrice: 25000 },
      { sku: "BOARD-DK", name: "Board mạch Daikin FTKA", unit: "cái", stockQty: 4, minStock: 3, unitPrice: 2400000 },
      { sku: "FAN-MTR-OUT", name: "Mô-tơ quạt dàn nóng", unit: "cái", stockQty: 6, minStock: 5, unitPrice: 850000 },
      { sku: "REMOTE-UNI", name: "Remote điều khiển đa năng", unit: "cái", stockQty: 18, minStock: 8, unitPrice: 120000 },
    ];
    const parts: Part[] = [];
    for (const p of partSeed) parts.push(await partRepo.save(partRepo.create(p)));

    // === Jobs + Events ===
    // Spread across statuses, priorities, types AND time so dispatch board /
    // calendar / reports all have material to work with.
    const jobRepo = tx.getRepository(Job);
    const eventRepo = tx.getRepository(JobEvent);
    const fileRepo = tx.getRepository(JobFile);
    const moveRepo = tx.getRepository(StockMovement);
    const invoiceRepo = tx.getRepository(Invoice);
    const notifRepo = tx.getRepository(Notification);

    const titles: Record<JobType, string[]> = {
      [JobType.INSTALL]: ["Lắp đặt điều hòa mới", "Lắp đặt máy 2 phòng", "Lắp đặt âm trần", "Lắp đặt cassette"],
      [JobType.REPAIR]: ["Sửa chữa điều hòa không mát", "Sửa board điều khiển", "Sửa rò rỉ gas", "Khắc phục lỗi E5"],
      [JobType.MAINTENANCE]: ["Bảo dưỡng định kỳ", "Vệ sinh dàn nóng/lạnh", "Kiểm tra hiệu năng"],
      [JobType.UNINSTALL]: ["Tháo dỡ máy cũ", "Di dời vị trí lắp đặt"],
      [JobType.GAS_CHARGE]: ["Nạp gas R32", "Nạp gas R410A", "Hút chân không + nạp gas"],
    };
    const allTypes = Object.values(JobType);
    const statuses = [
      JobStatus.NEW,
      JobStatus.ASSIGNED,
      JobStatus.EN_ROUTE,
      JobStatus.ONSITE,
      JobStatus.IN_PROGRESS,
      JobStatus.PAUSED,
      JobStatus.COMPLETED,
      JobStatus.COMPLETED, // bias toward completed for revenue charts
      JobStatus.COMPLETED,
      JobStatus.CANCELLED,
    ];
    const priorities = [JobPriority.LOW, JobPriority.MEDIUM, JobPriority.MEDIUM, JobPriority.HIGH, JobPriority.URGENT];

    const jobs: Job[] = [];
    let code = 1000;
    // 30 jobs total — enough variety for charts/lists without bloating the
    // demo. Range: 14 days back → 7 days forward.
    for (let i = 0; i < 30; i++) {
      code++;
      const type = allTypes[i % allTypes.length];
      const status = statuses[i % statuses.length];
      const customer = customers[i % customers.length];
      // ~75% of jobs have a tech; the rest stay in /dispatch for the demo.
      const tech = status === JobStatus.NEW ? undefined : (i % 4 === 3 ? undefined : techs[i % techs.length]);
      const dayOffset = -14 + (i % 22); // -14..+7
      const hour = 7 + (i % 11); // 7..17
      const scheduledAt = new Date();
      scheduledAt.setDate(scheduledAt.getDate() + dayOffset);
      scheduledAt.setHours(hour, (i % 4) * 15, 0, 0);

      const isCompleted = status === JobStatus.COMPLETED;
      const startedAt = isCompleted || status === JobStatus.IN_PROGRESS || status === JobStatus.PAUSED
        ? new Date(scheduledAt.getTime() + rand(5, 30) * 60_000)
        : undefined;

      const job = await jobRepo.save(
        jobRepo.create({
          code: `CV-${code}`,
          title: pick(titles[type]),
          type,
          status: tech ? status : JobStatus.NEW,
          priority: priorities[i % priorities.length],
          customerId: customer.id,
          technicianId: tech?.id,
          scheduledAt,
          startedAt,
          completedAt: isCompleted ? new Date(scheduledAt.getTime() + rand(60, 240) * 60_000) : undefined,
          durationMin: isCompleted ? rand(45, 240) : undefined,
          amount: rand(3, 60) * 100_000,
          notes: i % 5 === 0 ? "Khách yêu cầu liên hệ trước khi đến." : undefined,
          cancellationReason: status === JobStatus.CANCELLED ? "Khách hủy lịch" : undefined,
        }),
      );
      jobs.push(job);

      // === Events timeline ===
      await eventRepo.save(
        eventRepo.create({ jobId: job.id, actorUserId: dispatcher.id, action: "created", detail: `Job ${job.code} created` }),
      );
      if (tech) {
        await eventRepo.save(
          eventRepo.create({
            jobId: job.id,
            actorUserId: dispatcher.id,
            action: "assigned",
            detail: `Assigned to ${tech.id}`,
            payload: { technicianId: tech.id },
          }),
        );
      }
      // Status-progress events for jobs that moved past assigned.
      if (
        [JobStatus.EN_ROUTE, JobStatus.ONSITE, JobStatus.IN_PROGRESS, JobStatus.PAUSED, JobStatus.COMPLETED].includes(status) &&
        tech
      ) {
        await eventRepo.save(
          eventRepo.create({
            jobId: job.id,
            actorUserId: tech.userId,
            action: "status_changed",
            detail: `assigned → ${status}`,
            payload: { from: JobStatus.ASSIGNED, to: status },
          }),
        );
      }
      // Random note on every 3rd job.
      if (i % 3 === 0 && tech) {
        await eventRepo.save(
          eventRepo.create({
            jobId: job.id,
            actorUserId: tech.userId,
            action: "note_added",
            detail: pick([
              "Khách hàng phản hồi tốt",
              "Thiếu vật tư, cần bổ sung gas R32",
              "Đã chụp ảnh trước/sau khi sửa",
              "Hẹn quay lại buổi chiều",
            ]),
          }),
        );
      }

      // === Job files (before/after photos) for completed jobs ===
      if (isCompleted) {
        await fileRepo.save([
          fileRepo.create({
            jobId: job.id,
            url: `https://picsum.photos/seed/${job.code}-before/640/480`,
            kind: JobFileKind.BEFORE,
            caption: "Trước khi thi công",
          }),
          fileRepo.create({
            jobId: job.id,
            url: `https://picsum.photos/seed/${job.code}-after/640/480`,
            kind: JobFileKind.AFTER,
            caption: "Sau khi hoàn thành",
          }),
        ]);
      }

      // === Stock movements — parts consumed on the job ===
      if (
        tech &&
        [JobStatus.IN_PROGRESS, JobStatus.PAUSED, JobStatus.COMPLETED].includes(status)
      ) {
        const usedParts = [parts[i % parts.length], parts[(i + 2) % parts.length]];
        for (const p of usedParts) {
          const qty = rand(1, 3);
          await moveRepo.save(
            moveRepo.create({
              partId: p.id,
              jobId: job.id,
              type: StockMoveType.OUT,
              qty: -qty,
              reason: `Sử dụng cho ${job.code}`,
            }),
          );
        }
      }

      // === Invoices for completed jobs ===
      if (isCompleted) {
        const isPaid = i % 3 !== 0;
        await invoiceRepo.save(
          invoiceRepo.create({
            code: `INV-${code}`,
            jobId: job.id,
            total: Number(job.amount ?? 0),
            tax: Math.round(Number(job.amount ?? 0) * 0.1),
            discount: 0,
            status: isPaid ? InvoiceStatus.PAID : InvoiceStatus.SENT,
            dueDate: new Date(Date.now() + 7 * 86_400_000).toISOString().slice(0, 10),
            paidAt: isPaid ? new Date() : undefined,
          }),
        );
      }

      // === Notifications for assignees on recent jobs ===
      // Only seed notifs for jobs in the last 5 days — keeps the bell from
      // exploding on first login.
      if (tech?.userId && dayOffset >= -5) {
        await notifRepo.save(
          notifRepo.create({
            userId: tech.userId,
            kind: NotificationKind.JOB_ASSIGNED,
            title: `Bạn được giao công việc ${job.code}`,
            body: job.title,
            link: `/jobs/${job.id}`,
            // 30% pre-marked as read so the unread badge has something
            // realistic instead of "all unread".
            readAt: i % 3 === 0 ? new Date() : undefined,
          }),
        );
      }
    }

    // === Standalone IN movements — initial stocking history ===
    for (const p of parts) {
      await moveRepo.save(
        moveRepo.create({
          partId: p.id,
          type: StockMoveType.IN,
          qty: p.stockQty,
          reason: "Nhập kho ban đầu",
        }),
      );
    }

    logger.info(
      {
        users: await userRepo.count(),
        customers: customers.length,
        devices: await deviceRepo.count(),
        technicians: techs.length,
        jobs: jobs.length,
        events: await eventRepo.count(),
        files: await fileRepo.count(),
        parts: parts.length,
        movements: await moveRepo.count(),
        invoices: await invoiceRepo.count(),
        notifications: await notifRepo.count(),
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
