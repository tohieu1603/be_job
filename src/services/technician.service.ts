import bcrypt from "bcryptjs";
import { AppDataSource } from "@/config/data-source";
import { Technician, User, UserRole } from "@/entities";
import { technicianRepository } from "@/repositories/technician.repository";
import { userRepository } from "@/repositories/user.repository";
import { env } from "@/config/env";
import { ConflictError, NotFoundError } from "@/utils/errors";
import { PaginationParams } from "@/utils/http";

class TechnicianService {
  list(p: PaginationParams) {
    return technicianRepository.findPaginated(p);
  }

  async detail(id: string): Promise<Technician> {
    const t = await technicianRepository.findWithUser(id);
    if (!t) throw new NotFoundError("Technician", id);
    return t;
  }

  // Create in a transaction — user + technician must succeed together,
  // otherwise orphan rows pile up.
  async create(payload: {
    email: string;
    password: string;
    name: string;
    phone?: string;
    skill?: string;
  }): Promise<Technician> {
    return AppDataSource.transaction(async (tx) => {
      const userRepo = tx.getRepository(User);
      const existing = await userRepo.findOne({
        where: [{ email: payload.email.toLowerCase() }],
      });
      if (existing) throw new ConflictError("Email already in use");

      const user = await userRepo.save(
        userRepo.create({
          email: payload.email.toLowerCase(),
          phone: payload.phone,
          name: payload.name,
          role: UserRole.TECHNICIAN,
          passwordHash: await bcrypt.hash(payload.password, env.BCRYPT_ROUNDS),
        }),
      );

      const techRepo = tx.getRepository(Technician);
      const tech = await techRepo.save(techRepo.create({ userId: user.id, skill: payload.skill }));
      (tech as Technician).user = user;
      return tech;
    });
  }

  async updateLocation(id: string, lat: number, lng: number): Promise<void> {
    const exists = await technicianRepository.existsById(id);
    if (!exists) throw new NotFoundError("Technician", id);
    await technicianRepository.raw.update(id, {
      lat,
      lng,
      locationUpdatedAt: new Date(),
    });
  }

  async updateStatus(id: string, status: Technician["status"]): Promise<Technician> {
    const exists = await technicianRepository.existsById(id);
    if (!exists) throw new NotFoundError("Technician", id);
    await technicianRepository.raw.update(id, { status });
    return this.detail(id);
  }

  // General edit — patches both the technician row and the linked user
  // in one transaction so name/phone change atomically.
  async update(id: string, payload: { name?: string; phone?: string; skill?: string }): Promise<Technician> {
    const tech = await technicianRepository.findWithUser(id);
    if (!tech) throw new NotFoundError("Technician", id);

    return AppDataSource.transaction(async (tx) => {
      if (payload.skill !== undefined) {
        await tx.getRepository(Technician).update(id, { skill: payload.skill });
      }
      if (payload.name !== undefined || payload.phone !== undefined) {
        const userPatch: Record<string, unknown> = {};
        if (payload.name !== undefined) userPatch.name = payload.name;
        if (payload.phone !== undefined) userPatch.phone = payload.phone;
        if (Object.keys(userPatch).length) await tx.getRepository(User).update(tech.userId, userPatch);
      }
      return (await tx
        .getRepository(Technician)
        .createQueryBuilder("t")
        .leftJoinAndSelect("t.user", "user")
        .where("t.id = :id", { id })
        .getOne()) as Technician;
    });
  }

  // Soft delete: deactivate the user (technician row stays for FK history).
  async remove(id: string): Promise<void> {
    const tech = await technicianRepository.findWithUser(id);
    if (!tech) throw new NotFoundError("Technician", id);
    await AppDataSource.getRepository(User).update(tech.userId, { isActive: false });
  }

  // For dispatch board — all active techs with their user info.
  async listActive(): Promise<Technician[]> {
    return technicianRepository.raw
      .createQueryBuilder("t")
      .leftJoinAndSelect("t.user", "user")
      .where("user.isActive = true")
      .orderBy("user.name", "ASC")
      .getMany();
  }
}

export const technicianService = new TechnicianService();
// userRepo helper unused here but keep import for side-effect parity.
void userRepository;
