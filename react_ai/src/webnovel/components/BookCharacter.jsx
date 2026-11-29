import { useEffect, useState } from 'react'
import bookFirst from '../assets/book-1.png'
import bookSecond from '../assets/book-2.png'

const FRAME_MS = 200
const FRAMES = [bookFirst, bookSecond]

// isWaving이 true인 동안 두 이미지를 번갈아 보여주고, 멈추면 첫 번째 이미지로 돌아갑니다.
function BookCharacter({ isWaving }) {
  const [frame, setFrame] = useState(0)

  useEffect(() => {
    if (!isWaving) return
    const id = setInterval(() => setFrame((value) => 1 - value), FRAME_MS)
    return () => {
      clearInterval(id)
      setFrame(0)
    }
  }, [isWaving])

  return (
    <figure className="book">
      {/* 두 장을 미리 불러두어 바뀔 때 깜빡이지 않게 합니다. */}
      {FRAMES.map((src, index) => (
        <img
          key={src}
          src={src}
          alt={index === 0 ? '손을 흔드는 책 캐릭터' : ''}
          className={index === frame ? 'is-active' : ''}
        />
      ))}
    </figure>
  )
}

export default BookCharacter
