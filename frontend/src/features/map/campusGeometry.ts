import type { LatLng } from '../../data/mock'
import type { RouteSegment } from '../../lib/api'

export const CAMPUS_SIZE = { width: 999, height: 660 }
export type Point = { x: number; y: number }

// backend/app/services/route_geometry.py의 지도 픽셀 → 위경도 변환을 역산한다.
// 건물, TMI처럼 원본 픽셀 좌표가 없는 항목에만 사용한다.
export function campusPoint({ lat, lng }: LatLng): Point {
  const yLat = lat - 37.323313416713
  const xLng = lng - 127.1235593594
  const a = 0.000000983444361
  const b = -0.00000889906334
  const c = 0.0000105130486
  const d = -0.00000067160988
  const det = a * d - b * c
  return { x: (d * yLat - b * xLng) / det, y: (a * xLng - c * yLat) / det }
}

export function onCampus({ x, y }: Point): boolean {
  return x >= 0 && x <= CAMPUS_SIZE.width && y >= 0 && y <= CAMPUS_SIZE.height
}

// 실내 구간이나 누락된 좌표를 가로질러 직선을 그리지 않는다.
export function outdoorPaths(segments: RouteSegment[]): Point[][] {
  const paths: Point[][] = []
  for (const segment of segments) {
    if (segment.type !== 'OUTDOOR') continue
    let path: Point[] = []
    for (const { x, y, latitude, longitude } of segment.pathPoints ?? []) {
      const point = x != null && y != null ? { x, y }
        : latitude != null && longitude != null ? campusPoint({ lat: latitude, lng: longitude })
        : null
      if (point && onCampus(point)) {
        path.push(point)
      } else {
        if (path.length > 1) paths.push(path)
        path = []
      }
    }
    if (path.length > 1) paths.push(path)
  }
  return paths
}

/** 안내도 전체를 드래그할 수 있도록 원본 비율은 고정하고 초기 시점만 조정한다. */
export function fitCampus(points: Point[], width: number, height: number) {
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const left = Math.min(...xs)
  const top = Math.min(...ys)
  const right = Math.max(...xs)
  const bottom = Math.max(...ys)
  const { width: w, height: h } = CAMPUS_SIZE
  const minScale = Math.min(width / w, height / h)
  const scale = points.length
    ? Math.max(minScale, Math.min(2.6, (width - 108) / Math.max(1, right - left),
        (height - 84) / Math.max(1, bottom - top)))
    : minScale
  const offset = (center: number, size: number, imageSize: number) => {
    const limit = size - imageSize * scale
    return limit >= 0 ? limit / 2 : Math.max(limit, Math.min(0, size / 2 - center * scale))
  }
  return {
    scale,
    minScale,
    x: offset((left + right) / 2, width, w),
    y: offset((top + bottom) / 2, height, h),
  }
}
