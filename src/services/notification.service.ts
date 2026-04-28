import type { Response } from "express";
import { EntityManager, IsNull } from "typeorm";
import { AppDataSource } from "@/config/data-source";
import { Notification, NotificationKind } from "@/entities";
import { logger } from "@/utils/logger";

// Notification service. Persists rows for late-joiners, AND pushes live SSE
// events to any browser tab currently subscribed for that user. Pull (GET /)
// stays around for the initial page load + as a fallback if SSE drops.
class NotificationService {
  // userId → set of open SSE responses. A user with two tabs open has two.
  private subscribers = new Map<string, Set<Response>>();

  /** Server-side helper used inside transactions (assign / status change). */
  async push(
    tx: EntityManager,
    userId: string,
    kind: NotificationKind,
    title: string,
    body?: string,
    link?: string,
  ): Promise<Notification> {
    const repo = tx.getRepository(Notification);
    const saved = await repo.save(repo.create({ userId, kind, title, body, link }));
    // Fan-out happens on commit, but TypeORM's transaction wrapper resolves
    // after commit so calling here is safe enough for our scale.
    this.publish(userId, saved);
    return saved;
  }

  async listForUser(
    userId: string,
    opts: { limit?: number; kind?: NotificationKind; unreadOnly?: boolean } = {},
  ): Promise<{ items: Notification[]; unread: number }> {
    const repo = AppDataSource.getRepository(Notification);
    const qb = repo.createQueryBuilder("n").where("n.user_id = :userId", { userId });
    if (opts.kind) qb.andWhere("n.kind = :kind", { kind: opts.kind });
    if (opts.unreadOnly) qb.andWhere("n.read_at IS NULL");
    const items = await qb.orderBy("n.createdAt", "DESC").take(opts.limit ?? 20).getMany();

    // IsNull() — passing `undefined` to TypeORM's `where` makes it skip
    // the column entirely, which would count every notification.
    const unread = await repo.count({ where: { userId, readAt: IsNull() } });
    return { items, unread };
  }

  // Idempotent. Returns true if a row was actually flipped (so the
  // controller can return 404 when the id doesn't belong to this user).
  async markOneRead(userId: string, id: string): Promise<boolean> {
    const result = await AppDataSource.getRepository(Notification)
      .createQueryBuilder()
      .update()
      .set({ readAt: new Date() })
      .where("id = :id AND user_id = :userId AND read_at IS NULL", { id, userId })
      .execute();
    return (result.affected ?? 0) > 0;
  }

  async markAllRead(userId: string): Promise<void> {
    await AppDataSource.getRepository(Notification)
      .createQueryBuilder()
      .update()
      .set({ readAt: new Date() })
      .where("user_id = :userId AND read_at IS NULL", { userId })
      .execute();
  }

  // === SSE pub/sub ===
  // Register an open response stream for a user. Returns a teardown fn that
  // the caller hooks to req.on("close").
  subscribe(userId: string, res: Response): () => void {
    let set = this.subscribers.get(userId);
    if (!set) {
      set = new Set();
      this.subscribers.set(userId, set);
    }
    set.add(res);
    logger.debug({ userId, openTabs: set.size }, "sse subscriber added");

    return () => {
      const s = this.subscribers.get(userId);
      if (!s) return;
      s.delete(res);
      if (s.size === 0) this.subscribers.delete(userId);
      logger.debug({ userId, openTabs: s.size }, "sse subscriber removed");
    };
  }

  // Best-effort fan-out. A dead socket throws on write — we drop it silently
  // and the close handler will clean up.
  private publish(userId: string, item: Notification): void {
    const set = this.subscribers.get(userId);
    if (!set) return;
    const payload = `event: notification\ndata: ${JSON.stringify(item)}\n\n`;
    for (const res of set) {
      try {
        res.write(payload);
      } catch {
        // The teardown registered in subscribe() will reap it.
      }
    }
  }
}

export const notificationService = new NotificationService();
