import { Brackets } from "typeorm";
import { Customer } from "@/entities";
import { BaseRepository } from "./base.repository";
import { PaginationParams } from "@/utils/http";

export interface CustomerSearchParams extends PaginationParams {
  search?: string;
  type?: string;
}

export class CustomerRepository extends BaseRepository<Customer> {
  constructor() {
    super(Customer);
  }

  async findPaginated(p: CustomerSearchParams): Promise<[Customer[], number]> {
    const qb = this.repo.createQueryBuilder("c");

    if (p.search) {
      // Params are bound → SQLi-safe even with ILIKE.
      qb.andWhere(
        new Brackets((b) =>
          b
            .where("c.name ILIKE :q", { q: `%${p.search}%` })
            .orWhere("c.phone ILIKE :q", { q: `%${p.search}%` })
            .orWhere("c.address ILIKE :q", { q: `%${p.search}%` }),
        ),
      );
    }
    if (p.type) qb.andWhere("c.type = :type", { type: p.type });

    return qb.orderBy("c.updatedAt", "DESC").skip(p.skip).take(p.limit).getManyAndCount();
  }

  async findWithDevices(id: string): Promise<Customer | null> {
    return this.repo
      .createQueryBuilder("c")
      .leftJoinAndSelect("c.devices", "devices")
      .where("c.id = :id", { id })
      .getOne();
  }
}

export const customerRepository = new CustomerRepository();
