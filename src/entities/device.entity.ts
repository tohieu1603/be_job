import { Column, Entity, Index, JoinColumn, ManyToOne, OneToMany } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Customer } from "./customer.entity";
import { Job } from "./job.entity";

@Entity({ name: "devices" })
@Index(["customerId"])
export class Device extends BaseEntity {
  @Column({ name: "customer_id", type: "uuid" })
  customerId!: string;

  @ManyToOne(() => Customer, (c) => c.devices, { onDelete: "CASCADE" })
  @JoinColumn({ name: "customer_id" })
  customer!: Customer;

  @Column({ length: 200 })
  name!: string;

  @Column({ length: 100, nullable: true })
  brand?: string;

  @Column({ length: 100, nullable: true })
  model?: string;

  @Column({ length: 100, nullable: true })
  serial?: string;

  @Column({ length: 100, nullable: true })
  room?: string;

  @Column({ name: "capacity_btu", type: "int", nullable: true })
  capacityBtu?: number;

  @Column({ name: "install_date", type: "date", nullable: true })
  installDate?: string;

  @Column({ name: "warranty_until", type: "date", nullable: true })
  warrantyUntil?: string;

  @Column({ name: "last_service_at", type: "timestamptz", nullable: true })
  lastServiceAt?: Date;

  @OneToMany(() => Job, (j) => j.device)
  jobs?: Job[];
}
