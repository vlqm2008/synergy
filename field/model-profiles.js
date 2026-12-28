// Stage set-up for the three campus buildings drawn in campus-buildings.js.
// cuts: heights where the storeys separate. site/footprint: [x0, x1, z0, z1] of the base and of the building,
// which the camera keeps in frame up to the height `top`.
// home: compass side, in degrees clockwise from the main front, that the building shows first. The dial calls it 0°.
// plates: floor outlines [x0, x1, z0, z1] lit up between separated storeys. crates: [x, z] of the reuse piles.
export const modelProfiles = {
  vku: {
    name: "VKU Administrative Building",
    nameVi: "Tòa nhà hành chính VKU",
    nameKo: "VKU 대학본부 행정동",
    nameTh: "อาคารบริหารกลาง VKU",
    cuts: [2.4, 5.06],
    gap: 1.7,
    home: 334,
    site: [-16.3, 16.3, -12.3, 13.3],
    footprint: [-12.2, 12.2, -8.5, 1.6],
    top: 10.4,
    plates: [[-12, 12.17, -8.4, 0.6]],
    crates: [-1.5, 8.2]
  },
  jnu: {
    name: "JNU Main Administration Building (Bon-gwan)",
    nameVi: "Tòa nhà hành chính JNU (Bon-gwan)",
    nameKo: "제주대학교 대학본부 (본관)",
    nameTh: "อาคารบริหารหลัก JNU (Bon-gwan)",
    cuts: [2, 3.65],
    gap: 1.7,
    home: 334,
    site: [-24.8, 23.8, -11.3, 13.3],
    footprint: [-22, 21.7, -7.3, 1.3],
    top: 8.2,
    plates: [[-22, 10.5, -7, 0], [11.8, 21.6, -7, 0]],
    crates: [-1.4, 9.4]
  },
  kmutnb: {
    name: "KMUTNB Building, Rayong Campus",
    nameVi: "Tòa nhà KMUTNB, cơ sở Rayong",
    nameKo: "KMUTNB 라용 캠퍼스 건물",
    nameTh: "อาคารมหาวิทยาลัย KMUTNB วิทยาเขตระยอง",
    cuts: [3.85, 5.92, 7.54, 9.16, 10.78, 12.4, 14.02],
    gap: 0.75,
    home: 58,
    site: [-13.3, 16.3, -20.3, 11.3],
    footprint: [-7, 8, -17.4, 0.5],
    top: 18,
    plates: [[-6.6, 6.6, -11.6, 0]],
    crates: [4.2, 6.2]
  }
};
