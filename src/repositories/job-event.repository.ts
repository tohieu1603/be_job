import { JobEvent } from "@/entities";
import { BaseRepository } from "./base.repository";

export class JobEventRepository extends BaseRepository<JobEvent> {
  constructor() {
    super(JobEvent);
  }

  async findByJob(jobId: string): Promise<JobEvent[]> {
    return this.repo
      .createQueryBuilder("e")
      .leftJoinAndSelect("e.actor", "actor")
      .where("e.jobId = :jobId", { jobId })
      .orderBy("e.createdAt", "ASC")
      .getMany();
  }
}

export const jobEventRepository = new JobEventRepository();
