/**
 * Evita executar a mesma operação duas vezes ao mesmo tempo (e logo depois).
 *
 * Por que existe: o refresh token da API é de uso único, e reapresentar um token já usado derruba a sessão
 * inteira (detecção de roubo). Se duas requisições chegarem juntas com o mesmo cookie vencido, só UMA pode
 * renovar. A segunda recebe o mesmo resultado, mesmo que chegue depois de a primeira terminar (por isso o ttl).
 */

export class InFlightCache<T> {
    private entries = new Map<string, { promise: Promise<T>; expiresAt: number }>();
    private ttlMs: number;
    private now: () => number;

    constructor(ttlMs: number, now: () => number = () => Date.now()) {
        this.ttlMs = ttlMs;
        this.now = now;
    }

    run(key: string, factory: () => Promise<T>): Promise<T> {
        this.purge();
        const existing = this.entries.get(key);
        if (existing) return existing.promise;
        const promise = factory();
        this.entries.set(key, { promise, expiresAt: this.now() + this.ttlMs });
        return promise;
    }

    private purge(): void {
        const current = this.now();
        for (const [key, entry] of this.entries) {
            if (entry.expiresAt <= current) this.entries.delete(key);
        }
    }
}