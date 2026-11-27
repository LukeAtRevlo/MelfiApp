import { isPostcode, joinAddress, splitAddress, tidyPostcode } from "@/lib/address";

describe("address", () => {
  it("tidies postcodes", () => {
    expect(tidyPostcode(" bn13xe ")).toBe("BN1 3XE");
    expect(tidyPostcode("sw1a 1aa")).toBe("SW1A 1AA");
    expect(tidyPostcode("BN1")).toBe("BN1");
    expect(isPostcode("bn1 3xe")).toBe(true);
    expect(isPostcode("BN1")).toBe(false);
  });

  it("joins the three fields into one line", () => {
    expect(joinAddress({ street: "4 Queen's Road", town: "Brighton", postcode: "bn13xe" })).toBe(
      "4 Queen's Road, Brighton BN1 3XE",
    );
    expect(joinAddress({ street: " 4 Queen's Road ", town: "", postcode: "" })).toBe("4 Queen's Road");
    expect(joinAddress({ street: "", town: "Brighton", postcode: "BN1 3XE" })).toBe("Brighton BN1 3XE");
  });

  it("splits a saved address back into the fields", () => {
    expect(splitAddress("4 Queen's Road, Brighton BN1 3XE")).toEqual({
      street: "4 Queen's Road",
      town: "Brighton",
      postcode: "BN1 3XE",
    });
    expect(splitAddress("Flat 1, 6 Queen's Road, Brighton, BN1 3XE")).toEqual({
      street: "Flat 1, 6 Queen's Road",
      town: "Brighton",
      postcode: "BN1 3XE",
    });
    expect(splitAddress("12 Church Road")).toEqual({ street: "12 Church Road", town: "", postcode: "" });
    expect(splitAddress(undefined)).toEqual({ street: "", town: "", postcode: "" });
  });

  it("gives back the same text when an older one-line address is split and joined again", () => {
    for (const saved of ["4 Queen's Road, Brighton BN1 3XE", "1 Harley Street, London", "12 Church Road"]) {
      expect(joinAddress(splitAddress(saved))).toBe(saved);
    }
  });
});
