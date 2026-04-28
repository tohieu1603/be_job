import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Customer } from "./customer.entity";
import { Device } from "./device.entity";
import { Technician } from "./technician.entity";
import { JobEvent } from "./job-event.entity";
import { JobFile } from "./job-file.entity";

export enum JobType {
  INSTALL = "install",
  REPAIR = "repair",
  MAINTENANCE = "maintenance",
  UNINSTALL = "uninstall",
  GAS_CHARGE = "gas_charge",
}

export enum JobPriority {
  LOW = "low",
  MEDIUM = "medium",
  HIGH = "high",
  URGENT = "urgent",
}

// State machine: new → assigned → en_route → onsite → in_progress → completed
// Side branches: paused (from in_progress), cancelled (from any active state)
export enum JobStatus {
  NEW = "new",
  ASSIGNED = "assigned",
  EN_ROUTE = "en_route",
  ONSITE = "onsite",
  IN_PROGRESS = "in_progress",
  PAUSED = "paused",
  COMPLETED = "completed",
  CANCELLED = "cancelled",
}

@Entity({ name: "jobs" })
@Index(["code"], { unique: true })
@Index(["status"])
@Index(["technicianId"])
@Index(["customerId"])
@Index(["scheduledAt"])
export class Job extends BaseEntity {
  @Column({ length: 20 })
  code!: string; // human-readable e.g. CV-2857

  @Column({ length: 300 })
  title!: string;

  @Column({ type: "varchar", length: 30 })
  type!: JobType;

  @Column({ type: "varchar", length: 20, default: JobPriority.MEDIUM })
  priority!: JobPriority;

  @Column({ type: "varchar", length: 20, default: JobStatus.NEW })
  status!: JobStatus;

  @Column({ name: "customer_id", type: "uuid" })
  customerId!: string;

  @ManyToOne(() => Customer, (c) => c.jobs, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "customer_id" })
  customer!: Customer;

  @Column({ name: "device_id", type: "uuid", nullable: true })
  deviceId?: string;

  @ManyToOne(() => Device, (d) => d.jobs, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "device_id" })
  device?: Device;

  @Column({ name: "technician_id", type: "uuid", nullable: true })
  technicianId?: string;

  @ManyToOne(() => Technician, (t) => t.jobs, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "technician_id" })
  technician?: Technician;

  @Column({ name: "scheduled_at", type: "timestamptz", nullable: true })
  scheduledAt?: Date;

  @Column({ name: "started_at", type: "timestamptz", nullable: true })
  startedAt?: Date;

  @Column({ name: "completed_at", type: "timestamptz", nullable: true })
  completedAt?: Date;

  @Column({ name: "duration_min", type: "int", nullable: true })
  durationMin?: number;

  @Column({ type: "decimal", precision: 12, scale: 2, default: 0 })
  amount!: number;

  @Column({ type: "text", nullable: true })
  notes?: string;

  @Column({ name: "cancellation_reason", type: "text", nullable: true })
  cancellationReason?: string;

  @OneToMany(() => JobEvent, (e) => e.job, { cascade: false })
  events?: JobEvent[];

  @OneToMany(() => JobFile, (f) => f.job, { cascade: false })
  files?: JobFile[];
}
