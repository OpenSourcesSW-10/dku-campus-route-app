import { useEffect, useState } from 'react'

// 카카오맵 JS SDK를 동적 로드한다. (autoload=false 후 maps.load 콜백)
declare global {
  interface Window {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    kakao: any
  }
}

const KEY = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined

let loadPromise: Promise<void> | null = null

function loadSdk(): Promise<void> {
  if (loadPromise) return loadPromise
  loadPromise = new Promise<void>((resolve, reject) => {
    if (window.kakao?.maps?.Map) {
      resolve()
      return
    }
    if (!KEY) {
      reject(new Error('VITE_KAKAO_JS_KEY 가 설정되지 않았습니다.'))
      return
    }
    const script = document.createElement('script')
    script.src = `https://dapi.kakao.com/v2/maps/sdk.js?appkey=${KEY}&autoload=false&libraries=services`
    script.async = true
    const fail = () => {
      window.clearTimeout(timeout)
      reject(new Error('카카오맵 SDK 로드 실패'))
    }
    const timeout = window.setTimeout(fail, 8000)
    script.onload = () => {
      if (!window.kakao?.maps?.load) return fail()
      window.kakao.maps.load(() => {
        window.clearTimeout(timeout)
        if (window.kakao.maps.Map) resolve()
        else fail()
      })
    }
    script.onerror = fail
    document.head.appendChild(script)
  })
  return loadPromise
}

export function useKakao() {
  const [ready, setReady] = useState(!!window.kakao?.maps?.Map)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true
    loadSdk()
      .then(() => mounted && setReady(true))
      .catch((e) => mounted && setError(e.message))
    return () => {
      mounted = false
    }
  }, [])

  return { ready, error }
}

// 죽전캠퍼스 중심 좌표
export const CAMPUS_CENTER = { lat: 37.3216, lng: 127.1277 }
