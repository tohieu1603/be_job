import {
  DeepPartial,
  EntityTarget,
  FindOptionsWhere,
  ObjectLiteral,
  Repository,
} from "typeorm";
import { AppDataSource } from "@/config/data-source";

// Thin base repo wrapping TypeORM's Repository with a couple of helpers
// (pagination, transactional access). Services depend on concrete subclasses
// so per-entity query details stay out of business logic.
export class BaseRepository<T extends ObjectLiteral> {
  protected readonly repo: Repository<T>;

  constructor(entity: EntityTarget<T>) {
    this.repo = AppDataSource.getRepository(entity);
  }

  get raw(): Repository<T> {
    return this.repo;
  }

  create(data: DeepPartial<T>): T {
    return this.repo.create(data);
  }

  async save(entity: T | DeepPartial<T>): Promise<T> {
    return this.repo.save(entity as DeepPartial<T>);
  }

  async findById(id: string, relations: string[] = []): Promise<T | null> {
    return this.repo.findOne({ where: { id } as unknown as FindOptionsWhere<T>, relations });
  }

  async existsById(id: string): Promise<boolean> {
    const count = await this.repo.count({ where: { id } as unknown as FindOptionsWhere<T> });
    return count > 0;
  }

  async deleteById(id: string): Promise<boolean> {
    const res = await this.repo.delete(id);
    return (res.affected ?? 0) > 0;
  }
}
