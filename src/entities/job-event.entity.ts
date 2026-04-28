import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Job } from "./job.entity";
import { User } from "./user.entity";

@Entity({ name: "job_events" })
@Index(["jobId", "createdAt"])
export class JobEvent extends BaseEntity {
  @Column({ name: "job_id", type: "uuid" })
  jobId!: string;

  @ManyToOne(() => Job, (j) => j.events, { onDelete: "CASCADE" })
  @JoinColumn({ name: "job_id" })
  job!: Job;

  @Column({ name: "actor_user_id", type: "uuid", nullable: true })
  actorUserId?: string;

  @ManyToOne(() => User, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "actor_user_id" })
  actor?: User;

  @Column({ length: 80 })
  action!: string; // e.g. "status_changed", "assigned", "note_added"

  @Column({ type: "text", nullable: true })
  detail?: string;

  @Column({ type: "jsonb", nullable: true })
  payload?: Record<string, unknown>;
}
