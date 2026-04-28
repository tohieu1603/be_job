import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { User } from "./user.entity";

export enum NotificationKind {
  JOB_ASSIGNED = "job_assigned",
  JOB_STATUS_CHANGED = "job_status_changed",
  JOB_NOTE = "job_note",
  SYSTEM = "system",
}

@Entity({ name: "notifications" })
@Index(["userId", "createdAt"])
@Index(["userId", "readAt"])
export class Notification extends BaseEntity {
  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ type: "varchar", length: 30, default: NotificationKind.SYSTEM })
  kind!: NotificationKind;

  @Column({ length: 200 })
  title!: string;

  @Column({ type: "text", nullable: true })
  body?: string;

  @Column({ length: 500, nullable: true })
  link?: string; // e.g. /jobs/:id

  @Column({ name: "read_at", type: "timestamptz", nullable: true })
  readAt?: Date;
}
