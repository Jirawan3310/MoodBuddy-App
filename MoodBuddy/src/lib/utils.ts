// src/lib/utils.ts

import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * ฟังก์ชันรวม className ที่ปลอดภัยและจัดการกับ tailwind class ซ้ำซ้อน
 * ใช้แทนการเขียน string class ตรง ๆ เพื่อให้โค้ดสะอาดและจัดการง่าย
 * 
 * @param inputs - รายการของ className ที่จะรวม
 * @returns className แบบ string ที่ merge แล้ว
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
