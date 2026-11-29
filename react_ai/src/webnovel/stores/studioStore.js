import { createStore } from '../lib/createStore.js'
import { createId } from '../lib/format.js'

// 집필실: 사용자마다 따로 저장되는 폴더와 파일
// 폴더 주소: /studio/{folderId}, 파일 주소: /studio/{folderId}/{fileId}

export const DEFAULT_FOLDERS = [
  {
    id: 'brainstorm',
    name: '브레인스토밍',
    description: '떠오르는 아이디어, 키워드, 장르 조합을 자유롭게 적어두는 곳',
    template: '# 아이디어 메모\n\n- 한 줄 로그라인:\n- 장르 / 키워드:\n- 비슷한 인기작과 다른 점:\n- 떠오른 장면:\n',
  },
  {
    id: 'character',
    name: '캐릭터성',
    description: '주인공·상대역·조연의 결핍, 욕망, 각성 시점',
    template:
      '# 인물 카드\n\n- 이름 / 나이 / 직업:\n- 결핍과 욕망:\n- 각성(전환) 시점:\n- 성격 키워드 3개:\n- 말버릇·습관:\n- 다른 인물과의 관계:\n',
  },
  {
    id: 'episode',
    name: '에피소드',
    description: '3~5화 단위의 사건과 보상, 절단 포인트',
    template:
      '# 에피소드\n\n- 회차 범위: 화 ~ 화\n- 목표:\n- 방해 요소:\n- 사이다(보상) 장면:\n- 절단 포인트:\n- 다음 떡밥:\n',
  },
  {
    id: 'plot',
    name: '전체 플롯',
    description: '도입부터 완결까지 큰 흐름과 회차 배분',
    template:
      '# 전체 플롯\n\n## 1부 (1~30화)\n\n## 2부 (31~100화)\n\n## 3부 (101화~완결)\n\n## 결말\n',
  },
  {
    id: 'development',
    name: '전개방식',
    description: '시점, 회당 분량, 연재 주기, 템포 규칙',
    template:
      '# 전개 방식\n\n- 시점:\n- 회당 분량:\n- 연재 주기 / 비축분:\n- 절단 방식:\n- 고구마 구간 최대 길이:\n',
  },
  {
    id: 'manuscript',
    name: '원고',
    description: '실제 연재할 회차 원고',
    template: '',
  },
]

function seed() {
  const now = new Date().toISOString()
  return {
    folders: DEFAULT_FOLDERS.map(({ id, name, description }) => ({ id, name, description, createdAt: now })),
    files: DEFAULT_FOLDERS.filter((folder) => folder.template).map((folder) => ({
      id: createId('d'),
      folderId: folder.id,
      name: `${folder.name} 예시`,
      content: folder.template,
      createdAt: now,
      updatedAt: now,
    })),
  }
}

const stores = new Map()

// 로그인한 사용자 id마다 다른 localStorage 칸을 씁니다.
export function getStudioStore(userId) {
  if (!stores.has(userId)) stores.set(userId, createStore(`wn-studio:${userId}`, seed))
  return stores.get(userId)
}

export function templateFor(folderId) {
  return DEFAULT_FOLDERS.find((folder) => folder.id === folderId)?.template ?? ''
}

export function createStudioActions(store) {
  const touch = () => new Date().toISOString()

  return {
    addFolder(name) {
      const folder = { id: createId('f'), name: name.trim(), description: '내가 만든 폴더', createdAt: touch() }
      return store.set((data) => ({ ...data, folders: [...data.folders, folder] })) ? folder : null
    },
    renameFolder(id, name) {
      return store.set((data) => ({
        ...data,
        folders: data.folders.map((folder) => (folder.id === id ? { ...folder, name: name.trim() } : folder)),
      }))
    },
    removeFolder(id) {
      return store.set((data) => ({
        folders: data.folders.filter((folder) => folder.id !== id),
        files: data.files.filter((file) => file.folderId !== id),
      }))
    },
    addFile(folderId, name, content = templateFor(folderId)) {
      const now = touch()
      const file = { id: createId('d'), folderId, name: name.trim(), content, createdAt: now, updatedAt: now }
      return store.set((data) => ({ ...data, files: [...data.files, file] })) ? file : null
    },
    updateFile(id, changes) {
      return store.set((data) => ({
        ...data,
        files: data.files.map((file) => (file.id === id ? { ...file, ...changes, updatedAt: touch() } : file)),
      }))
    },
    removeFile(id) {
      return store.set((data) => ({ ...data, files: data.files.filter((file) => file.id !== id) }))
    },
  }
}
