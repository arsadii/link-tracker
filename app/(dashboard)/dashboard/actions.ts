"use server";

import {
  createLink as _createLink,
  updateLink as _updateLink,
  deleteLink as _deleteLink,
} from "@/lib/links";

export async function createLink(
  ...args: Parameters<typeof _createLink>
): Promise<Awaited<ReturnType<typeof _createLink>>> {
  return _createLink(...args);
}

export async function updateLink(
  ...args: Parameters<typeof _updateLink>
): Promise<Awaited<ReturnType<typeof _updateLink>>> {
  return _updateLink(...args);
}

export async function deleteLink(
  ...args: Parameters<typeof _deleteLink>
): Promise<Awaited<ReturnType<typeof _deleteLink>>> {
  return _deleteLink(...args);
}
