// Original schematic geometry derived from the linked university references.
export const modelProfiles = {
  vku: {
    name: "VKU Administrative Building",
    detail: "Three visible levels, blue and white frontage and a glazed entrance. Dimensions are approximate.",
    sources: [["VKU · captioned building photograph", "https://vku.udn.vn/ko/gioi-thieu-korea/"]],
    floors: 3, wall: 0xd1e4ed, trim: 0x2f628b, roof: 0x70899c,
    wings: [[0,0,7.35,3.55]], accent: "entry"
  },
  jnu: {
    name: "JNU Ara · Industry–University Cooperation Building (101)",
    detail: "Four above-ground levels and two glazed wings, based on JNU’s architectural rendering. The basement is omitted. As-built façade and dimensions are unverified.",
    sources: [
      ["JNU · rendering and floor count (pp. 64–65)", "https://jejunu.ac.kr/schoolinfo/help/sdg.htm?act=download&category=257&no=1&seq=220370#page=33"],
      ["JNU · Ara map and office directory", "https://ibsi.jejunu.ac.kr/files/ibsi/menu/202509/f9c09da65d381ec11f4023e926500197.pdf#page=130"]
    ],
    floors: 4, wall: 0x748c9b, trim: 0xc2d0d3, roof: 0x90a3a8,
    wings: [[-2.27,0,2.45,4.35],[2.18,-.62,2.16,3.16],[0,-1.47,2.4,1.46,2]], accent: "glass"
  },
  kmutnb: {
    name: "KMUTNB Bangkok · Office of the President (Building 22)",
    detail: "Multipurpose Building with white bands, dark glazing and a clock bay. Six layers reflect listed office floors. Exact dimensions are unverified.",
    sources: [
      ["KMUTNB · campus map photograph", "https://www.green.kmutnb.ac.th/kmutnb-map/site/view?id=48"],
      ["KMUTNB · Office of the President directory", "https://op.kmutnb.ac.th/contact.php"]
    ],
    floors: 6, wall: 0xb7c6c4, trim: 0xe3e4d9, roof: 0x858f87,
    wings: [[-.42,0,5.95,2.95],[2.95,.28,1.55,3.1]], accent: "clock"
  }
};
