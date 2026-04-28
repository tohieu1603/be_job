import { Column, Entity, Index, JoinColumn, OneToMany, OneToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { User } from "./user.entity";
import { Job } from "./job.entity";

export enum TechStatus {
  AVAILABLE = "available",
  TRAVELING = "traveling",
  ONSITE = "onsite",
  BREAK = "break",
  OFFLINE = "offline",
}

@Entity({ name: "technicians" })
export class Technician extends BaseEntity {
  @Column({ name: "user_id", type: "uuid", unique: true })
  @Index()
  userId!: string;

  @OneToOne(() => User, (u) => u.technician, { onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @Column({ length: 200, nullable: true })
  skill?: string;

  @Column({ type: "decimal", precision: 3, scale: 2, default: 5 })
  rating!: number;

  @Column({ name: "jobs_month", default: 0 })
  jobsMonth!: number;

  @Column({ type: "varchar", length: 20, default: TechStatus.OFFLINE })
  status!: TechStatus;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  lat?: number;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  lng?: number;

  @Column({ name: "location_updated_at", type: "timestamptz", nullable: true })
  locationUpdatedAt?: Date;

  @OneToMany(() => Job, (j) => j.technician)
  jobs?: Job[];
}
