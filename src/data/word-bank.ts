/**
 * 悟空打字练习 - 内置分级词库
 * 共200个高频英语单词，分3个难度级别
 */

export interface WordLevel {
  level: number
  name: string
  description: string
  words: string[]
}

export const WORD_LEVELS: WordLevel[] = [
  {
    level: 1,
    name: '初级',
    description: '3-4个字母的简单词，适合零基础',
    words: [
      // 80个初级单词
      'cat', 'dog', 'sun', 'red', 'big', 'hot', 'cup', 'hat', 'run', 'fun',
      'box', 'pen', 'bed', 'sit', 'top', 'map', 'bus', 'egg', 'ice', 'net',
      'bag', 'leg', 'arm', 'eye', 'ear', 'fly', 'sky', 'day', 'old', 'new',
      'boy', 'girl', 'fish', 'bird', 'tree', 'book', 'hand', 'foot', 'head', 'nose',
      'milk', 'cake', 'rain', 'snow', 'star', 'moon', 'door', 'wall', 'blue', 'pink',
      'play', 'jump', 'sing', 'read', 'help', 'look', 'come', 'make', 'like', 'love',
      'food', 'home', 'name', 'time', 'year', 'ball', 'desk', 'lamp', 'road', 'shop',
      'baby', 'bear', 'duck', 'frog', 'goat', 'lion', 'panda', 'tiger', 'wolf', 'zebra',
    ],
  },
  {
    level: 2,
    name: '中级',
    description: '5-6个字母的常用词，适合有基础',
    words: [
      // 70个中级单词
      'apple', 'happy', 'water', 'green', 'house', 'music', 'story', 'dream',
      'light', 'world', 'earth', 'plant', 'river', 'ocean', 'beach', 'field',
      'color', 'smile', 'laugh', 'dance', 'sleep', 'clean', 'brave', 'smart',
      'fruit', 'bread', 'candy', 'juice', 'salad', 'cream', 'table', 'chair',
      'phone', 'clock', 'glass', 'plate', 'spoon', 'knife', 'towel', 'brush',
      'shirt', 'skirt', 'shoes', 'socks', 'pants', 'dress', 'glove', 'scarf',
      'spring', 'summer', 'autumn', 'winter', 'morning', 'evening', 'night', 'lunch',
      'dinner', 'breakfast', 'animal', 'flower', 'garden', 'forest', 'mountain', 'school',
      'family', 'friend', 'mother', 'father', 'sister', 'brother', 'teacher', 'student',
    ],
  },
  {
    level: 3,
    name: '高级',
    description: '7个字母以上的词，适合进阶挑战',
    words: [
      // 50个高级单词
      'beautiful', 'computer', 'remember', 'different', 'important', 'wonderful',
      'education', 'knowledge', 'language', 'practice', 'exercise', 'possible',
      'children', 'favorite', 'birthday', 'tomorrow', 'yesterday', 'afternoon',
      'elephant', 'dinosaur', 'butterfly', 'champion', 'adventure', 'discover',
      'treasure', 'mountain', 'sandwich', 'chocolate', 'vegetable', 'pineapple',
      'homework', 'notebook', 'pencil', 'eraser', 'calendar', 'umbrella',
      'keyboard', 'internet', 'software', 'program', 'network', 'database',
      'hospital', 'library', 'museum', 'stadium', 'restaurant', 'apartment',
      'universe', 'satellite',
    ],
  },
]

/** 获取所有单词 */
export function getAllWords(): string[] {
  return WORD_LEVELS.flatMap(level => level.words)
}

/** 根据级别获取单词 */
export function getWordsByLevel(level: number): string[] {
  return WORD_LEVELS.find(l => l.level === level)?.words || []
}

/** 随机获取指定数量的单词 */
export function getRandomWords(count: number, level?: number): string[] {
  const words = level ? getWordsByLevel(level) : getAllWords()
  const shuffled = [...words].sort(() => Math.random() - 0.5)
  return shuffled.slice(0, count)
}
