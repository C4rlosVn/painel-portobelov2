// Lê o bloco "/*" do arquivo _headers, para os testes rodarem com as mesmas proteções do site no ar.
const { readFileSync } = require("node:fs");
const { join } = require("node:path");

const texto = readFileSync(join(__dirname, "..", "_headers"), "utf8").replace(/\r/g, "");
const bloco = texto.split(/^\/\*\n/m)[1].split(/\n\s*\n/)[0];
module.exports = Object.fromEntries(bloco.split("\n").filter((l) => l.trim()).map((l) => {
  const i = l.indexOf(":");
  return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
}));
