import { GENRE_GUIDES } from '../data/genreGuides.js'

// 문구에 들어 있는 장르 이름·별칭(로판, 현판 등)을 찾아 장르 목록을 돌려줍니다.
// 띄어쓰기는 무시하고, 긴 키워드부터 찾아 '로맨스판타지'가 '판타지'로 또 잡히지 않게 합니다.
export function matchGenres(text) {
  const compact = text.replace(/\s/g, '')
  let rest = compact
  const keywords = GENRE_GUIDES.flatMap((genre) =>
    [genre.name, ...genre.aliases].map((word) => ({ word, genre })),
  ).sort((a, b) => b.word.length - a.word.length)

  const found = new Map()
  for (const { word, genre } of keywords) {
    if (!rest.includes(word)) continue
    if (!found.has(genre.id)) found.set(genre.id, { genre, index: compact.indexOf(word) })
    rest = rest.replaceAll(word, '|')
  }

  // 사용자가 입력한 순서대로 돌려줍니다.
  return [...found.values()].sort((a, b) => a.index - b.index).map((item) => item.genre)
}
