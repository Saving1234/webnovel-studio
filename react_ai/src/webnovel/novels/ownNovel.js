import { ApiError } from '../../api/client.js'
import * as novelsApi from '../../api/novels.js'

export const isDenied = (error) => error?.status === 403 || error?.status === 404

// 집필 공간은 비공개입니다. 이제 서버가 토큰으로 소유자를 확인해 남의 작품은 403을 줍니다.
// 아래 비교는 혹시 모를 경우를 위한 이중 확인입니다.
export async function getMyNovel(novelId, userId) {
  const novel = await novelsApi.get(novelId)
  if (novel.userId !== userId) {
    throw new ApiError({ status: 403, code: 'FORBIDDEN', message: '접근할 수 없는 작품입니다.' })
  }
  return novel
}
