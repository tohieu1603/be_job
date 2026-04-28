import { Customer } from "@/entities";
import { customerRepository, CustomerSearchParams } from "@/repositories/customer.repository";
import { deviceRepository } from "@/repositories/device.repository";
import { NotFoundError } from "@/utils/errors";

class CustomerService {
  list(p: CustomerSearchParams) {
    return customerRepository.findPaginated(p);
  }

  async detail(id: string): Promise<Customer> {
    const c = await customerRepository.findWithDevices(id);
    if (!c) throw new NotFoundError("Customer", id);
    return c;
  }

  async create(data: Partial<Customer>): Promise<Customer> {
    return customerRepository.save(customerRepository.create(data));
  }

  async update(id: string, data: Partial<Customer>): Promise<Customer> {
    const exists = await customerRepository.existsById(id);
    if (!exists) throw new NotFoundError("Customer", id);
    // Strip relations/id from payload to avoid TypeORM update issues.
    const { id: _id, devices: _d, jobs: _j, ...scalar } = data as Customer;
    void _id; void _d; void _j;
    await customerRepository.raw.update(id, scalar);
    return this.detail(id);
  }

  async remove(id: string): Promise<void> {
    const ok = await customerRepository.deleteById(id);
    if (!ok) throw new NotFoundError("Customer", id);
  }

  async addDevice(customerId: string, data: Partial<{ name: string; brand: string; room: string }>) {
    await this.detail(customerId);
    return deviceRepository.save(deviceRepository.create({ ...data, customerId }));
  }

  async listDevices(customerId: string) {
    await this.detail(customerId);
    return deviceRepository.findByCustomer(customerId);
  }

  async updateDevice(deviceId: string, data: Partial<{ name: string; brand: string; model: string; room: string; warrantyUntil: string }>) {
    const exists = await deviceRepository.existsById(deviceId);
    if (!exists) throw new NotFoundError("Device", deviceId);
    await deviceRepository.raw.update(deviceId, data);
    return deviceRepository.findById(deviceId);
  }

  async deleteDevice(deviceId: string): Promise<void> {
    const ok = await deviceRepository.deleteById(deviceId);
    if (!ok) throw new NotFoundError("Device", deviceId);
  }
}

export const customerService = new CustomerService();
