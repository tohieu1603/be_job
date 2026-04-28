import { AppDataSource } from "@/config/data-source";
import { Part, StockMoveType, StockMovement } from "@/entities";
import { partRepository } from "@/repositories/part.repository";
import { BadRequestError, NotFoundError } from "@/utils/errors";
import { PaginationParams } from "@/utils/http";

class InventoryService {
  list(p: PaginationParams, lowStockOnly = false) {
    return partRepository.findPaginated(p, lowStockOnly);
  }

  async detail(id: string): Promise<Part> {
    const p = await partRepository.findById(id);
    if (!p) throw new NotFoundError("Part", id);
    return p;
  }

  create(data: Partial<Part>): Promise<Part> {
    return partRepository.save(partRepository.create(data));
  }

  async update(id: string, data: Partial<Part>): Promise<Part> {
    await this.detail(id);
    const { id: _id, movements: _m, ...scalar } = data as Part;
    void _id; void _m;
    await partRepository.raw.update(id, scalar);
    return this.detail(id);
  }

  // Soft delete: flip isActive=false. Hard delete would orphan stock_movements
  // history, so we keep the row but exclude it from list queries.
  async remove(id: string): Promise<void> {
    await this.detail(id);
    await partRepository.raw.update(id, { isActive: false });
  }

  // Atomic stock change — row-locks the part, writes movement + updated
  // stock in the same transaction so concurrent decrements can't over-sell.
  async move(input: {
    partId: string;
    type: StockMoveType;
    qty: number;
    jobId?: string;
    reason?: string;
  }): Promise<Part> {
    if (input.qty <= 0) throw new BadRequestError("Qty must be positive");

    return AppDataSource.transaction(async (tx) => {
      const repo = tx.getRepository(Part);
      const part = await repo
        .createQueryBuilder("p")
        .setLock("pessimistic_write")
        .where("p.id = :id", { id: input.partId })
        .getOne();
      if (!part) throw new NotFoundError("Part", input.partId);

      const delta = input.type === StockMoveType.OUT ? -input.qty : input.qty;
      const newQty = part.stockQty + delta;
      if (newQty < 0) throw new BadRequestError("Insufficient stock");

      await repo.update(part.id, { stockQty: newQty });
      await tx.getRepository(StockMovement).save(
        tx.getRepository(StockMovement).create({
          partId: part.id,
          type: input.type,
          qty: delta,
          jobId: input.jobId,
          reason: input.reason,
        }),
      );
      return (await repo.findOne({ where: { id: part.id } })) as Part;
    });
  }
}

export const inventoryService = new InventoryService();
