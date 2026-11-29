import { useEffect } from 'react'
import { navigate } from '../hooks/usePath.js'
import { isDenied } from './ownNovel.js'

// 남의 작품(403)이나 없는 작품·회차(404)면 내 작품 목록으로 보내고 거기서 안내합니다.
// 저장하지 않은 원고가 있으면 이탈 확인을 거치므로 글이 말없이 사라지지 않습니다.
function DeniedRedirect({ error }) {
  const denied = isDenied(error)

  useEffect(() => {
    if (denied) navigate('/novels?denied=1', { replace: true })
  }, [denied])

  return null
}

export default DeniedRedirect
