import { Column, Entity, Index, OneToMany } from "typeorm";
import { BaseEntity } from "./base.entity";
import { StockMovement } from "./stock-movement.entity";

@Entity({ name: "parts" })
@Index(["sku"], { unique: true })
@Index(["name"])
export class Part extends BaseEntity {
  @Column({ length: 50, nullable: true })
  sku?: string;

  @Column({ length: 200 })
  name!: string;

  @Column({ length: 30, default: "cái" })
  unit!: string;

  @Column({ name: "stock_qty", type: "int", default: 0 })
  stockQty!: number;

  @Column({ name: "min_stock", type: "int", default: 0 })
  minStock!: number;

  @Column({ name: "unit_price", type: "decimal", precision: 12, scale: 2, default: 0 })
  unitPrice!: number;

  @Column({ name: "is_active", default: true })
  isActive!: boolean;

  @OneToMany(() => StockMovement, (m) => m.part)
  movements?: StockMovement[];
}
