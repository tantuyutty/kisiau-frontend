import {
  BookStack,
  Coin,
  CoinStack,
  Headphones,
  IcedCoffee,
  MapPin,
  MechanicalKeyboard,
  PaperPlane,
  Pastry,
  RamenBowl,
  SixStar,
  Trophy,
} from 'trazo-stickers/vue'

export const categoryStickers = [
  { label: '餐飲', sticker: RamenBowl },
  { label: '點心', sticker: Pastry },
  { label: '飲品', sticker: IcedCoffee },
  { label: '交通', sticker: MapPin },
  { label: '旅遊', sticker: PaperPlane },
  { label: '3C', sticker: MechanicalKeyboard },
  { label: '娛樂', sticker: Headphones },
  { label: '教育', sticker: BookStack },
  { label: '薪資', sticker: CoinStack },
  { label: '獎金', sticker: Trophy },
  { label: '投資', sticker: Coin },
  { label: '其他', sticker: SixStar },
]

export const categoryStickerByLabel = new Map(
  categoryStickers.map(({ label, sticker }) => [label, sticker]),
)
