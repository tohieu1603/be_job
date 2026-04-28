import { Column, Entity, Index, OneToMany } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Device } from "./device.entity";
import { Job } from "./job.entity";

export enum CustomerType {
  COMPANY = "company",
  INDIVIDUAL = "individual",
}

@Entity({ name: "customers" })
@Index(["phone"])
@Index(["name"])
export class Customer extends BaseEntity {
  @Column({ type: "varchar", length: 20, default: CustomerType.INDIVIDUAL })
  type!: CustomerType;

  @Column({ length: 200 })
  name!: string;

  @Column({ length: 20, nullable: true })
  phone?: string;

  @Column({ length: 200, nullable: true })
  email?: string;

  @Column({ length: 500 })
  address!: string;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  lat?: number;

  @Column({ type: "decimal", precision: 10, scale: 7, nullable: true })
  lng?: number;

  @Column({ name: "tax_code", length: 50, nullable: true })
  taxCode?: string;

  @Column({ type: "text", nullable: true })
  notes?: string;

  @Column({ name: "since_date", type: "date", nullable: true })
  sinceDate?: string;

  @OneToMany(() => Device, (d) => d.customer)
  devices?: Device[];

  @OneToMany(() => Job, (j) => j.customer)
  jobs?: Job[];
}
