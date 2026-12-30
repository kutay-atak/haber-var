// Turning off one kind of email leaves the others alone.
import assert from "node:assert/strict";
import { test } from "node:test";
import { skipTurnedOff } from "@/lib/email/kinds";

test("kinds a person turned off count as already sent, for that person only", () => {
  const sent = new Set(["can:issue_open"]);
  skipTurnedOff(sent, [
    { id: "can", email_off: ["reminder"] },
    { id: "ece", email_off: [] },
    { id: "ali", email_off: null },
  ]);
  assert.deepEqual([...sent], ["can:issue_open", "can:reminder"]);
});
