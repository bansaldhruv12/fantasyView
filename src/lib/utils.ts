import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Serialize Mongoose lean objects to plain JSON (strips ObjectId, Date toJSON, etc.) */
export function serialize<T>(data: T): T {
  return JSON.parse(JSON.stringify(data));
}
