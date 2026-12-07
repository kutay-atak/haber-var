// Koddaki bütün çevrilebilir metinleri bulur (src/ altında). Hollandaca ve Fransızca tablolar
// (src/lib/messages) bu listeyle karşılaştırılır; bkz. i18n.test.mjs.
//
// Toplanan metinler:
//  • t("tr", "en"), say("tr", "en"), translator(x)("tr", "en"), documentT()("tr", "en"), tx(d)("tr", "en")
//    Şablon metinlerde ${…} yerleri {0}, {1}… olur.
//  • { tr: "…", en: "…" } nesneleri (ör. tepki adları)
//  • { name: "…", nameEn: "…" } gibi X / XEn çiftleri (şablon adları, varsayılan sloganlar)
//  • DB_MESSAGES_EN ve OPTION_NAMES_EN tablolarının değerleri, AUTH_MESSAGES içindeki [düzenli ifade, tr, en]
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ts = require("typescript");

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const T_NAMES = new Set(["t", "say"]);
const T_FACTORIES = new Set(["translator", "documentT", "tx"]);
const TABLES = new Set(["DB_MESSAGES_EN", "OPTION_NAMES_EN"]);

function sourceFiles(dir) {
  const out = [];
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) {
      // Çeviri tabloları ve soru havuzu kendi testleriyle denetlenir.
      if (full.endsWith(path.join("lib", "messages"))) continue;
      out.push(...sourceFiles(full));
    } else if (/\.(ts|tsx)$/.test(name) && !/question-bank-/.test(name)) {
      out.push(full);
    }
  }
  return out;
}

/** Metin ya da şablon metin → { text, placeholders }; değilse null. */
function stringOf(node) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) return { text: node.text, spans: [] };
  if (ts.isTemplateExpression(node)) {
    let text = node.head.text;
    node.templateSpans.forEach((span, i) => {
      text += `{${i}}` + span.literal.text;
    });
    return { text, spans: node.templateSpans.map((s) => s.expression) };
  }
  return null;
}

function isTranslatorCall(call) {
  const callee = call.expression;
  if (ts.isIdentifier(callee)) return T_NAMES.has(callee.text);
  return ts.isCallExpression(callee) && ts.isIdentifier(callee.expression) && T_FACTORIES.has(callee.expression.text);
}

function propText(obj, name) {
  for (const p of obj.properties) {
    if (ts.isPropertyAssignment(p) && (ts.isIdentifier(p.name) || ts.isStringLiteral(p.name)) && p.name.text === name) {
      const s = stringOf(p.initializer);
      if (s && !s.spans.length) return s.text;
    }
  }
  return null;
}

/**
 * keys: Map<İngilizce anahtar, { tr, where }>
 * problems: çevrilemeyecek biçimde yazılmış çağrılar (koşullu ifade ya da ${} içinde metin)
 */
export function extractKeys() {
  const keys = new Map();
  const problems = [];
  const add = (en, tr, where) => {
    if (!en.replace(/\{\d+\}/g, "").trim()) return; // sadece değişken: çevrilecek bir şey yok
    if (!keys.has(en)) keys.set(en, { tr, where });
  };

  for (const file of sourceFiles(path.join(ROOT, "src"))) {
    const rel = path.relative(ROOT, file);
    const text = fs.readFileSync(file, "utf8");
    const src = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true, file.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const at = (node) => `${rel}:${src.getLineAndCharacterOfPosition(node.getStart()).line + 1}`;

    const visit = (node) => {
      if (ts.isCallExpression(node) && node.arguments.length === 2 && isTranslatorCall(node)) {
        const [a, b] = node.arguments;
        const tr = stringOf(a);
        const en = stringOf(b);
        if (tr && en) {
          if (en.spans.some((e) => /["'`]/.test(e.getText()) || ts.isConditionalExpression(e))) {
            problems.push(`${at(node)}: İngilizce metnin içinde ${"${…}"} ile yazılmış kelime var; her biçim için ayrı t() kullan`);
          }
          add(en.text, tr.text, at(node));
        } else if (ts.isConditionalExpression(b) || ts.isConditionalExpression(a)) {
          problems.push(`${at(node)}: t() içinde koşul var; koşulu dışarı al: x ? t("…", "…") : t("…", "…")`);
        }
      }
      if (ts.isObjectLiteralExpression(node)) {
        const tr = propText(node, "tr");
        const en = propText(node, "en");
        // { tr, en, nl, fr } gibi dil tabloları (INTL_LOCALE) metin değil.
        const isLocaleTable = propText(node, "nl") !== null || propText(node, "fr") !== null;
        if (tr !== null && en !== null && !isLocaleTable) add(en, tr, at(node));
        for (const p of node.properties) {
          if (!ts.isPropertyAssignment(p) || !ts.isIdentifier(p.name) || !p.name.text.endsWith("En")) continue;
          const base = p.name.text.slice(0, -2);
          const enText = propText(node, p.name.text);
          const trText = propText(node, base);
          if (enText !== null && trText !== null) add(enText, trText, at(node));
        }
      }
      if (ts.isVariableDeclaration(node) && ts.isIdentifier(node.name) && node.initializer) {
        if (TABLES.has(node.name.text) && ts.isObjectLiteralExpression(node.initializer)) {
          for (const p of node.initializer.properties) {
            if (!ts.isPropertyAssignment(p)) continue;
            const value = stringOf(p.initializer);
            const keyText = ts.isIdentifier(p.name) || ts.isStringLiteral(p.name) ? p.name.text : "";
            if (value) add(value.text, keyText, at(p));
          }
        }
        if (node.name.text === "AUTH_MESSAGES" && ts.isArrayLiteralExpression(node.initializer)) {
          for (const el of node.initializer.elements) {
            if (!ts.isArrayLiteralExpression(el) || el.elements.length !== 3) continue;
            const tr = stringOf(el.elements[1]);
            const en = stringOf(el.elements[2]);
            if (tr && en) add(en.text, tr.text, at(el));
          }
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(src);
  }
  return { keys, problems };
}

// Doğrudan çalıştırılınca listeyi JSON olarak yazar (çeviri çalışması için).
if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  const { keys, problems } = extractKeys();
  const list = [...keys].map(([en, { tr, where }]) => ({ en, tr, where }));
  process.stdout.write(JSON.stringify({ count: list.length, problems, list }, null, 1));
}
