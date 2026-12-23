#!/usr/bin/env node
"use strict";

const fs = require("fs");
const path = require("path");
const katex = require(path.join(__dirname, "vendor", "katex.min.js"));

const input = fs.readFileSync(0, "utf8");
const items = JSON.parse(input);
const out = items.map(({ tex, display }) =>
  katex.renderToString(tex, {
    displayMode: Boolean(display),
    trust: (ctx) => ctx.command === "\\htmlClass" || ctx.command === "\\htmlStyle",
    strict: false,
    throwOnError: true,
    output: "htmlAndMathml",
  })
);
process.stdout.write(JSON.stringify(out));
