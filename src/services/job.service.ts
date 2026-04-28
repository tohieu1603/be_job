import type { EntityManager } from "typeorm";
import { AppDataSource } from "@/config/data-source";
import {
  Job,
  JobEvent,
  JobStatus,
  JobType,
  NotificationKind,
  Technician,
} from "@/entities";
import { jobRepository, JobSearchParams } from "@/repositories/job.repository";
import { customerRepository } from "@/repositories/customer.repository";
import { technicianRepository } from "@/repositories/technician.repository";
import { notificationService } from "./notification.service";
import { BadRequestError, NotFoundError } from "@/utils/errors";
import { logger } from "@/utils/logger";

// Allowed status transitions. Any PUT/PATCH that tries something not in
// this map is rejected with 400 — prevents callers from jumping states.
const TRANSITIONS: Record<JobStatus, JobStatus[]> = {
  [JobStatus.NEW]: [JobStatus.ASSIGNED, JobStatus.CANCELLED],
  [JobStatus.ASSIGNED]: [JobStatus.EN_ROUTE, JobStatus.NEW, JobStatus.CANCELLED],
  [JobStatus.EN_ROUTE]: [JobStatus.ONSITE, JobStatus.CANCELLED],
  [JobStatus.ONSITE]: [JobStatus.IN_PROGRESS, JobStatus.CANCELLED],
  [JobStatus.IN_PROGRESS]: [JobStatus.PAUSED, JobStatus.COMPLETED, JobStatus.CANCELLED],
  [JobStatus.PAUSED]: [JobStatus.IN_PROGRESS, JobStatus.CANCELLED],
  [JobStatus.COMPLETED]: [],
  [JobStatus.CANCELLED]: [],
};

class JobService {
  list(p: JobSearchParams) {
    return jobRepository.findPaginated(p);
  }

  async detail(id: string): Promise<Job> {
    const job = await jobRepository.findDetail(id);
    if (!job) throw new NotFoundError("Job", id);
    return job;
  }

  byDay(day: Date) {
    return jobRepository.findByDay(day);
  }

  async create(
    data: {
      title: string;
      type: JobType;
      customerId: string;
      deviceId?: string;
      technicianId?: string;
      scheduledAt?: Date;
      priority?: Job["priority"];
      amount?: number;
      notes?: string;
    },
    actorUserId?: string,
  ): Promise<Job> {
    // Validate FKs up front so the DB error doesn't leak as 500.
    const customer = await customerRepository.findById(data.customerId);
    if (!customer) throw new BadRequestError("Customer not found");
    if (data.technicianId) {
      const t = await technicianRepository.existsById(data.technicianId);
      if (!t) throw new BadRequestError("Technician not found");
    }

    return AppDataSource.transaction(async (tx) => {
      const repo = tx.getRepository(Job);
      const code = await jobRepository.nextCode();
      const job = await repo.save(
        repo.create({
          ...data,
          code,
          status: data.technicianId ? JobStatus.ASSIGNED : JobStatus.NEW,
        }),
      );

      await this.writeEvent(tx, job.id, actorUserId, "created", `Job ${code} created`);
      return job;
    });
  }

  // Status transition guard + timeline event in the same transaction so we
  // never get a stale status row with no event (or vice versa).
  async changeStatus(id: string, next: JobStatus, actorUserId?: string, reason?: string): Promise<Job> {
    return AppDataSource.transaction(async (tx) => {
      const repo = tx.getRepository(Job);
      // SELECT ... FOR UPDATE prevents concurrent transitions from racing.
      const current = await repo
        .createQueryBuilder("j")
        .setLock("pessimistic_write")
        .where("j.id = :id", { id })
        .getOne();
      if (!current) throw new NotFoundError("Job", id);

      const allowed = TRANSITIONS[current.status] ?? [];
      if (!allowed.includes(next)) {
        throw new BadRequestError(`Cannot transition ${current.status} → ${next}`);
      }

      // Use a plain object so TypeORM's QueryDeepPartial typing accepts it.
      const patch: Record<string, unknown> = { status: next };
      if (next === JobStatus.IN_PROGRESS && !current.startedAt) patch.startedAt = new Date();
      if (next === JobStatus.COMPLETED) {
        patch.completedAt = new Date();
        if (current.startedAt) {
          patch.durationMin = Math.max(
            1,
            Math.round((Date.now() - current.startedAt.getTime()) / 60_000),
          );
        }
      }
      if (next === JobStatus.CANCELLED && reason) patch.cancellationReason = reason;

      await repo.update(id, patch);
      await this.writeEvent(
        tx,
        id,
        actorUserId,
        "status_changed",
        `${current.status} → ${next}${reason ? ` (${reason})` : ""}`,
        { from: current.status, to: next, reason },
      );

      // Push a notification to the assigned technician on each transition.
      if (current.technicianId) {
        const tech = await tx
          .getRepository(Technician)
          .findOne({ where: { id: current.technicianId } });
        if (tech?.userId && tech.userId !== actorUserId) {
          await notificationService.push(
            tx,
            tech.userId,
            NotificationKind.JOB_STATUS_CHANGED,
            `Trạng thái công việc ${current.code}: ${next}`,
            current.title,
            `/jobs/${id}`,
          );
        }
      }

      logger.info({ jobId: id, from: current.status, to: next }, "job status changed");
      return (await repo.findOne({ where: { id } })) as Job;
    });
  }

  async assign(id: string, technicianId: string, actorUserId?: string): Promise<Job> {
    return AppDataSource.transaction(async (tx) => {
      const job = await tx
        .getRepository(Job)
        .createQueryBuilder("j")
        .setLock("pessimistic_write")
        .where("j.id = :id", { id })
        .getOne();
      if (!job) throw new NotFoundError("Job", id);

      const tech = await tx.getRepository(Technician).findOne({
        where: { id: technicianId },
        relations: ["user"],
      });
      if (!tech) throw new BadRequestError("Technician not found");
      if ([JobStatus.COMPLETED, JobStatus.CANCELLED].includes(job.status)) {
        throw new BadRequestError("Cannot reassign a finished job");
      }

      const patch: Record<string, unknown> = { technicianId };
      if (job.status === JobStatus.NEW) patch.status = JobStatus.ASSIGNED;

      await tx.getRepository(Job).update(id, patch);
      await this.writeEvent(
        tx,
        id,
        actorUserId,
        "assigned",
        `Assigned to ${tech.user?.name ?? technicianId}`,
        { technicianId },
      );
      // Notify the assignee — same transaction so the row is visible the
      // moment they next poll /api/notifications.
      if (tech.userId) {
        await notificationService.push(
          tx,
          tech.userId,
          NotificationKind.JOB_ASSIGNED,
          `Bạn được giao công việc ${job.code}`,
          job.title,
          `/jobs/${id}`,
        );
      }
      return (await tx.getRepository(Job).findOne({ where: { id } })) as Job;
    });
  }

  async addNote(id: string, note: string, actorUserId?: string): Promise<JobEvent> {
    const job = await jobRepository.findById(id);
    if (!job) throw new NotFoundError("Job", id);
    return AppDataSource.transaction(async (tx) => {
      const ev = await this.writeEvent(tx, id, actorUserId, "note_added", note);
      // Ping the assignee whenever someone else drops a note on their job.
      if (job.technicianId) {
        const tech = await tx
          .getRepository(Technician)
          .findOne({ where: { id: job.technicianId } });
        if (tech?.userId && tech.userId !== actorUserId) {
          await notificationService.push(
            tx,
            tech.userId,
            NotificationKind.JOB_NOTE,
            `Ghi chú mới trên ${job.code}`,
            note.slice(0, 200),
            `/jobs/${id}`,
          );
        }
      }
      return ev;
    });
  }

  // General-purpose edit. Whitelisted fields only — no relation mutation.
  async updateJob(id: string, data: Record<string, unknown>, actorUserId?: string): Promise<Job> {
    const job = await jobRepository.findById(id);
    if (!job) throw new NotFoundError("Job", id);

    const allowed = ["title", "type", "priority", "scheduledAt", "amount", "notes"] as const;
    const patch: Record<string, unknown> = {};
    for (const k of allowed) {
      if (k in data) patch[k] = data[k];
    }

    if (Object.keys(patch).length === 0) return job;

    return AppDataSource.transaction(async (tx) => {
      await tx.getRepository(Job).update(id, patch);
      await this.writeEvent(tx, id, actorUserId, "edited", `Updated: ${Object.keys(patch).join(", ")}`);

      // If the schedule changed, notify the assignee — they need to know
      // the time on their calendar moved.
      if ("scheduledAt" in patch && job.technicianId) {
        const tech = await tx
          .getRepository(Technician)
          .findOne({ where: { id: job.technicianId } });
        if (tech?.userId && tech.userId !== actorUserId) {
          const newAt = patch.scheduledAt ? new Date(patch.scheduledAt as string) : null;
          await notificationService.push(
            tx,
            tech.userId,
            NotificationKind.JOB_STATUS_CHANGED,
            `Đổi giờ công việc ${job.code}`,
            newAt ? `Mới: ${newAt.toLocaleString("vi-VN")}` : "Đã cập nhật lịch",
            `/jobs/${id}`,
          );
        }
      }
      return (await tx.getRepository(Job).findOne({ where: { id } })) as Job;
    });
  }

  async remove(id: string): Promise<void> {
    const ok = await jobRepository.deleteById(id);
    if (!ok) throw new NotFoundError("Job", id);
  }

  todayStats() {
    return jobRepository.todayStats();
  }

  // Shared writer — EntityManager guarantees atomicity with the caller.
  private async writeEvent(
    tx: EntityManager,
    jobId: string,
    actorUserId: string | undefined,
    action: string,
    detail?: string,
    payload?: Record<string, unknown>,
  ): Promise<JobEvent> {
    const repo = tx.getRepository(JobEvent);
    return repo.save(repo.create({ jobId, actorUserId, action, detail, payload }));
  }
}

export const jobService = new JobService();
