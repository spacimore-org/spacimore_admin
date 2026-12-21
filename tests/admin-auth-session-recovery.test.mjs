import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const source = readFileSync(
  new URL("../src/lib/supabase/auth-session.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.ESNext,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const authSession = await import(
  `data:text/javascript;base64,${Buffer.from(compiled).toString("base64")}`
);

test("only known invalid Supabase sessions trigger recovery", () => {
  assert.equal(
    authSession.isRecoverableAuthSessionError({
      name: "AuthApiError",
      code: "bad_jwt",
    }),
    true,
  );
  assert.equal(
    authSession.isRecoverableAuthSessionError({
      name: "AuthApiError",
      code: "refresh_token_not_found",
    }),
    true,
  );
  assert.equal(
    authSession.isRecoverableAuthSessionError({
      name: "AuthApiError",
      code: "unexpected_failure",
    }),
    false,
  );
  assert.equal(
    authSession.isRecoverableAuthSessionError(new Error("network failure")),
    false,
  );
});

test("Supabase auth cookie matcher includes token chunks only", () => {
  assert.equal(authSession.isSupabaseAuthCookieName("sb-example-auth-token"), true);
  assert.equal(authSession.isSupabaseAuthCookieName("sb-example-auth-token.0"), true);
  assert.equal(
    authSession.isSupabaseAuthCookieName("sb-example-auth-token-code-verifier"),
    false,
  );
  assert.equal(authSession.isSupabaseAuthCookieName("unrelated"), false);
});
