import assert from "node:assert/strict";
import test from "node:test";

import {
  maySettleInviteCallbackResolution
} from "../services/presentation/inviteCallbackResolution";

test("only the current unconsumed invite callback lookup may settle", () => {
  assert.equal(
    maySettleInviteCallbackResolution({
      requestGeneration: 4,
      currentGeneration: 4,
      callbackConsumed: false
    }),
    true
  );
  assert.equal(
    maySettleInviteCallbackResolution({
      requestGeneration: 3,
      currentGeneration: 4,
      callbackConsumed: false
    }),
    false,
    "generation invalidation must make an old lookup stale, including after unmount"
  );
  assert.equal(
    maySettleInviteCallbackResolution({
      requestGeneration: 4,
      currentGeneration: 4,
      callbackConsumed: true
    }),
    false,
    "a consumed live callback must retain resolution authority"
  );
});
