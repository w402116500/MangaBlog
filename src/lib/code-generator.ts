import { customAlphabet } from 'nanoid'

// 使用大写字母和数字，排除易混淆字符 (O, 0, I, 1)
const alphabet = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const nanoid = customAlphabet(alphabet, 12)

export function generateRedemptionCode(): string {
  // 生成格式：XXXX-XXXX-XXXX
  const raw = nanoid()
  return `${raw.slice(0, 4)}-${raw.slice(4, 8)}-${raw.slice(8, 12)}`
}
