import { Column, Entity, Index, JoinColumn, ManyToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Part } from "./part.entity";
import { Job } from "./job.entity";

export enum StockMoveType {
  IN = "in",
  OUT = "out",
  ADJUST = "adjust",
}

@Entity({ name: "stock_movements" })
@Index(["partId", "createdAt"])
export class StockMovement extends BaseEntity {
  @Column({ name: "part_id", type: "uuid" })
  partId!: string;

  @ManyToOne(() => Part, (p) => p.movements, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "part_id" })
  part!: Part;

  @Column({ name: "job_id", type: "uuid", nullable: true })
  jobId?: string;

  @ManyToOne(() => Job, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "job_id" })
  job?: Job;

  @Column({ type: "varchar", length: 10 })
  type!: StockMoveType;

  @Column({ type: "int" })
  qty!: number; // signed: positive for IN/ADJUST-up, negative for OUT/ADJUST-down

  @Column({ length: 200, nullable: true })
  reason?: string;
}
