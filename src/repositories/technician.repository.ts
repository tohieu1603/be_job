import { Technician } from "@/entities";
import { BaseRepository } from "./base.repository";
import { PaginationParams } from "@/utils/http";

export class TechnicianRepository extends BaseRepository<Technician> {
  constructor() {
    super(Technician);
  }

  // Single query w/ JOIN so the list endpoint stays N+1-free.
  async findPaginated(p: PaginationParams): Promise<[Technician[], number]> {
    return this.repo
      .createQueryBuilder("t")
      .leftJoinAndSelect("t.user", "user")
      .orderBy("t.updatedAt", "DESC")
      .skip(p.skip)
      .take(p.limit)
      .getManyAndCount();
  }

  async findWithUser(id: string): Promise<Technician | null> {
    return this.repo
      .createQueryBuilder("t")
      .leftJoinAndSelect("t.user", "user")
      .where("t.id = :id", { id })
      .getOne();
  }
}

export const technicianRepository = new TechnicianRepository();
