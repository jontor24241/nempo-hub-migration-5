import { describe, expect, it } from "vitest";
import { servicesForDisplay } from "../../scripts/ggs-hair-studio/service-fallback";
import { servicesFromPricelists } from "../../scripts/ggs-hair-studio/pricelist-services";
import pria from "../../scripts/ggs-hair-studio/pricelist-pria.json";
import wanita from "../../scripts/ggs-hair-studio/pricelist-wanita.json";
import content from '@/data/ggs-hair-studio-content.json';

const bundled = servicesFromPricelists(pria, wanita);

describe("GGS service cards when the connection fails", () => {
  it("keeps both studios' featured services when data is unavailable", () => {
    const services = servicesForDisplay(undefined, bundled);
    expect(services.filter((s) => s.featured && s.audience === "pria")).toHaveLength(8);
    expect(services.filter((s) => s.featured && s.audience === "wanita")).toHaveLength(8);
    expect(services.find((s) => s.name === "Dewasa (only cut)")?.price).toBe(35000);
  });

  it("uses the admin's fetched services instead of replacing them", () => {
    const live = [{ name: "Potong baru", price: 45000 }];
    expect(servicesForDisplay(live, [{ name: "Bawaan", price: 35000 }])).toEqual(live);
  });

  it("respects an intentionally empty fetched list", () => {
    expect(servicesForDisplay([], bundled)).toEqual([]);
  });
  it('keeps the entire product catalog when data is unavailable, but respects a saved empty catalog', () => {
    expect(servicesForDisplay(undefined, content.products)).toEqual(content.products);
    expect(servicesForDisplay(undefined, content.products)).toHaveLength(8);
    expect(servicesForDisplay([], content.products)).toEqual([]);
  });
});