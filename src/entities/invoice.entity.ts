import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Job } from "./job.entity";

export enum InvoiceStatus {
  DRAFT = "draft",
  SENT = "sent",
  PAID = "paid",
  OVERDUE = "overdue",
  CANCELLED = "cancelled",
}

@Entity({ name: "invoices" })
@Index(["code"], { unique: true })
@Index(["jobId"])
@Index(["status"])
export class Invoice extends BaseEntity {
  @Column({ length: 20 })
  code!: string;

  @Column({ name: "job_id", type: "uuid" })
  jobId!: string;

  @ManyToOne(() => Job, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "job_id" })
  job!: Job;

  @Column({ type: "decimal", precision: 12, scale: 2 })
  total!: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  tax!: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  discount!: number;

  @Column({ type: "varchar", length: 20, default: InvoiceStatus.DRAFT })
  status!: InvoiceStatus;

  @Column({ name: "due_date", type: "date", nullable: true })
  dueDate?: string;

  @Column({ name: "paid_at", type: "timestamptz", nullable: true })
  paidAt?: Date;
}
