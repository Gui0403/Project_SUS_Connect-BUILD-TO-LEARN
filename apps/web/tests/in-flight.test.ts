import { describe, expect, it } from "vitest";
import { InFlightCache } from "../lib/in-flight";

describe("InFlightCache", () => {
    it("executa a operação uma única vez para chamadas simultâneas com a mesma chave", async () => {
        const cache = new InFlightCache<number>(1000);
        let calls = 0;
        const slow = async () => {
            calls += 1;
            return 42;
        };
        const results = await Promise.all([cache.run("a", slow), cache.run("a", slow), cache.run("a", slow)]);
        expect(results).toEqual([42, 42, 42]);
        expect(calls).toBe(1);
    });

    it("quem chega DEPOIS de a operação terminar, mas dentro do ttl, recebe o mesmo resultado", async () => {
        // É o cenário do refresh token: a 2ª requisição chega com o cookie antigo logo após a 1ª concluir.
        let clock = 0;
        const cache = new InFlightCache<string>(5000, () => clock);
        let calls = 0;
        const factory = async () => {
            calls += 1;
            return "novos-tokens";
        };
        await cache.run("refresh-antigo", factory);
        clock = 2000;
        expect(await cache.run("refresh-antigo", factory)).toBe("novos-tokens");
        expect(calls).toBe(1);
    });

    it("depois do ttl, executa de novo", async () => {
        let clock = 0;
        const cache = new InFlightCache<number>(1000, () => clock);
        let calls = 0;
        const factory = async () => ++calls;
        await cache.run("a", factory);
        clock = 1001;
        expect(await cache.run("a", factory)).toBe(2);
    });

    it("chaves diferentes não se misturam", async () => {
        const cache = new InFlightCache<string>(1000);
        expect(await cache.run("a", async () => "A")).toBe("A");
        expect(await cache.run("b", async () => "B")).toBe("B");
    });
});