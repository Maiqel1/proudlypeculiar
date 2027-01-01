// iOS Safari before 16.4 can't parse regex lookbehind, which kills the whole chunk.
const ORIGINAL = "const AFTER_DASH = /(?<=[^-]-)(?=[^-])/;";

const REPLACEMENT = `const AFTER_DASH = {
  [Symbol.split](s) {
    const parts = [];
    let from = 0;
    for (let i = 1; i < s.length - 1; i++) {
      if (s[i] === "-" && s[i - 1] !== "-" && s[i + 1] !== "-") {
        parts.push(s.slice(from, i + 1));
        from = i + 1;
      }
    }
    parts.push(s.slice(from));
    return parts;
  },
  test: (s) => /[^-]-[^-]/.test(s),
};`;

function transform(source) {
  const out = source.replace(ORIGINAL, REPLACEMENT);
  if (/\(\?<[=!]/.test(out)) throw new Error("@react-pdf/textkit has a regex lookbehind this loader doesn't know. Old iPhones can't parse it.");
  return out;
}

module.exports = function textkitNoLookbehind(source) {
  return transform(source);
};
module.exports.transform = transform;
module.exports.ORIGINAL = ORIGINAL;
