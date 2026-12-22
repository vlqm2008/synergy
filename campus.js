// Illustrative axonometric campus, in local grid coordinates.
function campus() {
  let svg = "",
    pt = (x, y, z) => [180 + 1.65 * (x - y), 119 + 0.72 * (x + y) - z];
  const face = (points, c) =>
    (svg += `<polygon points="${points.map((p) => pt(...p).join(",")).join(" ")}" fill="${c}"/>`);
  function box(x, y, z, w, d, h, a, b, c) {
    const X = x + w,
      Y = y + d,
      H = z + h;
    face(
      [
        [x, Y, z],
        [X, Y, z],
        [X, Y, H],
        [x, Y, H],
      ],
      a,
    );
    face(
      [
        [X, y, z],
        [X, Y, z],
        [X, Y, H],
        [X, y, H],
      ],
      b,
    );
    face(
      [
        [x, y, H],
        [X, y, H],
        [X, Y, H],
        [x, Y, H],
      ],
      c,
    );
  }
  function tree(x, y, h) {
    const [u, v] = pt(x, y, 1);
    svg += `<ellipse cx="${u + 5}" cy="${v}" rx="11" ry="4" fill="#c8e2da"/><path d="M${u} ${v}v-15" stroke="#58847c" stroke-width="2"/><ellipse cx="${u}" cy="${v - h / 2 - 5}" rx="8" ry="${h / 2}" fill="url(#tree)"/>`;
  }
  box(-56, -37, -3, 112, 77, 3, "#c6dedc", "#aecacb", "#e1efec");
  box(-50, -32, 0, 100, 65, 1, "#ccdedd", "#b4d4cd", "#f7faf9");
  tree(-48, 14, 29);
  tree(-48, 4, 21);
  function block(x, y, w, d, h) {
    box(x, y, 1, w, d, 5, "#94b2bc", "#628398", "#fff");
    for (let j = 0; j < h; j++) {
      let z = 6 + j * 15,
        lit = j === 3;
      box(x, y, z, w, d, 12, lit ? "#ffb34c" : "#719cae", "#476c83", "#fff");
      for (let k = 2; k < w; k += 5)
        box(x + k, y + d, z, 0.9, 0.6, 12, "#f2fafb", "#b4cbd6", "#fff");
      for (let k = 2; k < d; k += 5)
        box(x + w, y + k, z, 0.5, 1, 12, "#b5cddd", "#92b4c1", "#fff");
      box(x - 1, y - 1, z + 11, w + 2, d + 2, 4, "#edf6fa", "#bacfd9", "#fff");
    }
    box(x + 3, y + 3, 6 + 15 * h, w - 6, d - 6, 1, "white", "#fff", "#dce9ee");
    for (let k = 5; k < w - 12; k += 13)
      for (let l = 5; l < d - 8; l += 7)
        box(
          x + k,
          y + l,
          8 + 15 * h,
          11,
          6,
          1,
          "#839fae",
          "#9cb8c1",
          "#547e94",
        );
  }
  block(-42, -20, 60, 29, 5);
  block(20, -20, 23, 36, 3);
  box(-36, 10, 1, 28, 10, 1, "#bed3da", "#adbfcc", "#dce8eb");
  tree(-36, 28, 23);
  tree(-22, 30, 30);
  tree(4, 29, 21);
  tree(37, 24, 27);
  tree(47, 17, 21);
  return `<svg class="campus" aria-label="Illustrative campus building" viewBox="0 0 360 199"><defs><linearGradient id="tree"><stop stop-color="#8ed7ac"/><stop offset="1" stop-color="#289786"/></linearGradient></defs>${svg}</svg>`;
}
