const postcss = require("postcss");
const cascadeLayers = require("@csstools/postcss-cascade-layers");

const VIEWPORT = /(\d)[dsl]vh\b/g;

const viewportFallback = {
  postcssPlugin: "viewport-fallback",
  Declaration(decl) {
    if (!/\d[dsl]vh\b/.test(decl.value)) return;
    const prev = decl.prev();
    const fallback = decl.value.replace(VIEWPORT, "$1vh");
    if (prev && prev.type === "decl" && prev.prop === decl.prop && prev.value === fallback) return;
    decl.cloneBefore({ value: fallback });
  },
};

function transform(css, from) {
  return postcss([cascadeLayers(), viewportFallback]).process(css, { from, map: false }).then((r) => r.css);
}

module.exports = function oldSafariCss(source) {
  const done = this.async();
  transform(source, this.resourcePath).then((css) => done(null, css), done);
};
module.exports.transform = transform;
