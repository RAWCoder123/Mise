export function maySettleInviteCallbackResolution(input: {
  requestGeneration: number;
  currentGeneration: number;
  callbackConsumed: boolean;
}): boolean {
  return (
    !input.callbackConsumed &&
    input.requestGeneration === input.currentGeneration
  );
}
