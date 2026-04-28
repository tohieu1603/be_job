import { Part } from "@/entities";
import { BaseRepository } from "./base.repository";
import { PaginationParams } from "@/utils/http";

export class PartRepository extends BaseRepository<Part> {
  constructor() {
    super(Part);
  }

  async findPaginated(p: PaginationParams, lowStockOnly = false): Promise<[Part[], number]> {
    const qb = this.repo.createQueryBuilder("p").where("p.isActive = true");
    if (lowStockOnly) qb.andWhere("p.stockQty <= p.minStock");
    return qb.orderBy("p.name", "ASC").skip(p.skip).take(p.limit).getManyAndCount();
  }
}

export const partRepository = new PartRepository();
