import path from "node:path";

const unusedValue = "demo";

type UnusedType = {
  id: string;
};

function unusedHelper(input: string) {
  return input.trim();
}

export const lintFailDemo = true;
