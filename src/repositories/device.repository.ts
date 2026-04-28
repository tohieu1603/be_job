import { Device } from "@/entities";
import { BaseRepository } from "./base.repository";

export class DeviceRepository extends BaseRepository<Device> {
  constructor() {
    super(Device);
  }

  async findByCustomer(customerId: string): Promise<Device[]> {
    return this.repo.find({ where: { customerId }, order: { createdAt: "DESC" } });
  }
}

export const deviceRepository = new DeviceRepository();
