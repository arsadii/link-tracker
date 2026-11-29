import path from "node:path";

const unusedValue = "demo";

type UnusedType = {
  id: string;
};

function unusedHelper(input: string) {
  return input.trim();
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
const hiddenUnused = "should still be caught";

export const lintFailDemo = true;
