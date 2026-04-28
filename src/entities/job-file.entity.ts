import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Job } from "./job.entity";

export enum JobFileKind {
  BEFORE = "before",
  AFTER = "after",
  SIGNATURE = "signature",
  INVOICE = "invoice",
  OTHER = "other",
}

@Entity({ name: "job_files" })
@Index(["jobId"])
export class JobFile extends BaseEntity {
  @Column({ name: "job_id", type: "uuid" })
  jobId!: string;

  @ManyToOne(() => Job, (j) => j.files, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job!: Job;

  @Column({ length: 500 })
  url!: string;

  @Column({ type: "varchar", length: 20, default: JobFileKind.OTHER })
  kind!: JobFileKind;

  @Column({ length: 200, nullable: true })
  caption?: string;
}
