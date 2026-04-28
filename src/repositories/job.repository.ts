import { Brackets } from "typeorm";
import { Job, JobStatus } from "@/entities";
import { BaseRepository } from "./base.repository";
import { PaginationParams } from "@/utils/http";

export interface JobSearchParams extends PaginationParams {
  status?: JobStatus;
  technicianId?: string;
  customerId?: string;
  from?: Date;
  to?: Date;
  search?: string;
}

export class JobRepository extends BaseRepository<Job> {
  constructor() {
    super(Job);
  }

  // N+1-safe: everything the list view needs in one query.
  async findPaginated(p: JobSearchParams): Promise<[Job[], number]> {
    const qb = this.repo
      .createQueryBuilder("j")
      .leftJoinAndSelect("j.customer", "customer")
      .leftJoinAndSelect("j.device", "device")
      .leftJoinAndSelect("j.technician", "technician")
      .leftJoinAndSelect("technician.user", "techUser");

    if (p.status) qb.andWhere("j.status = :status", { status: p.status });
    if (p.technicianId) qb.andWhere("j.technicianId = :tid", { tid: p.technicianId });
    if (p.customerId) qb.andWhere("j.customerId = :cid", { cid: p.customerId });
    if (p.from) qb.andWhere("j.scheduledAt >= :from", { from: p.from });
    if (p.to) qb.andWhere("j.scheduledAt <= :to", { to: p.to });

    if (p.search) {
      qb.andWhere(
        new Brackets((b) =>
          b
            .where("j.code ILIKE :q", { q: `%${p.search}%` })
            .orWhere("j.title ILIKE :q", { q: `%${p.search}%` })
            .orWhere("customer.name ILIKE :q", { q: `%${p.search}%` }),
        ),
      );
    }

    return qb
      .orderBy("j.scheduledAt", "DESC", "NULLS LAST")
      .addOrderBy("j.createdAt", "DESC")
      .skip(p.skip)
      .take(p.limit)
      .getManyAndCount();
  }

  async findDetail(id: string): Promise<Job | null> {
    return this.repo
      .createQueryBuilder("j")
      .leftJoinAndSelect("j.customer", "customer")
      .leftJoinAndSelect("j.device", "device")
      .leftJoinAndSelect("j.technician", "technician")
      .leftJoinAndSelect("technician.user", "techUser")
      .leftJoinAndSelect("j.events", "events")
      .leftJoinAndSelect("events.actor", "actor")
      .leftJoinAndSelect("j.files", "files")
      .where("j.id = :id", { id })
      .orderBy("events.createdAt", "ASC")
      .getOne();
  }

  // For dispatch board — all jobs on a given day with their technician.
  async findByDay(day: Date): Promise<Job[]> {
    const start = new Date(day);
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return this.repo
      .createQueryBuilder("j")
      .leftJoinAndSelect("j.customer", "customer")
      .leftJoinAndSelect("j.technician", "technician")
      .leftJoinAndSelect("technician.user", "techUser")
      .where("j.scheduledAt >= :start AND j.scheduledAt < :end", { start, end })
      .orderBy("j.scheduledAt", "ASC")
      .getMany();
  }

  async nextCode(): Promise<string> {
    // "CV-####" sequence by count — good enough for demo; for prod use a DB
    // sequence to avoid race conditions under load.
    const count = await this.repo.count();
    return `CV-${String(1000 + count + 1).padStart(4, "0")}`;
  }

  // Dashboard: today's aggregates — one round trip.
  async todayStats(): Promise<{
    total: number;
    completed: number;
    inProgress: number;
    revenue: number;
  }> {
    const start = new Date();
    start.setHours(0, 0, 0, 0);
    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    const row = await this.repo
      .createQueryBuilder("j")
      .select("COUNT(*)", "total")
      .addSelect(
        `COUNT(*) FILTER (WHERE j.status = :completed)`,
        "completed",
      )
      .addSelect(
        `COUNT(*) FILTER (WHERE j.status IN (:...active))`,
        "inProgress",
      )
      .addSelect(
        `COALESCE(SUM(CASE WHEN j.status = :completed THEN j.amount ELSE 0 END), 0)`,
        "revenue",
      )
      .where("j.scheduledAt >= :start AND j.scheduledAt < :end", { start, end })
      .setParameters({
        completed: JobStatus.COMPLETED,
        active: [JobStatus.ASSIGNED, JobStatus.EN_ROUTE, JobStatus.ONSITE, JobStatus.IN_PROGRESS],
      })
      .getRawOne<{ total: string; completed: string; inProgress: string; revenue: string }>();

    return {
      total: Number(row?.total ?? 0),
      completed: Number(row?.completed ?? 0),
      inProgress: Number(row?.inProgress ?? 0),
      revenue: Number(row?.revenue ?? 0),
    };
  }
}

export const jobRepository = new JobRepository();
