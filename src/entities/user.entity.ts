import { Column, Entity, Index, OneToOne } from "typeorm";
import { BaseEntity } from "./base.entity";
import { Technician } from "./technician.entity";

export enum UserRole {
  ADMIN = "admin",
  DISPATCHER = "dispatcher",
  OWNER = "owner",
  CSKH = "cskh",
  TECHNICIAN = "technician",
}

@Entity({ name: "users" })
@Index(["email"], { unique: true, where: "email IS NOT NULL" })
@Index(["phone"], { unique: true, where: "phone IS NOT NULL" })
export class User extends BaseEntity {
  @Column({ length: 150, nullable: true })
  email?: string;

  @Column({ length: 20, nullable: true })
  phone?: string;

  @Column({ name: "password_hash", length: 200, select: false })
  passwordHash!: string;

  @Column({ length: 120 })
  name!: string;

  @Column({ name: "avatar_url", length: 500, nullable: true })
  avatarUrl?: string;

  @Column({ type: "varchar", length: 30, default: UserRole.CSKH })
  role!: UserRole;

  @Column({ name: "is_active", default: true })
  isActive!: boolean;

  @Column({ name: "last_login_at", type: "timestamptz", nullable: true })
  lastLoginAt?: Date;

  @OneToOne(() => Technician, (t) => t.user)
  technician?: Technician;
}
