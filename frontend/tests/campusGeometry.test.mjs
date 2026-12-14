import assert from 'node:assert/strict'
import { test } from 'node:test'
import { CAMPUS_SIZE, campusPoint, fitCampus, onCampus, outdoorPaths } from '../src/features/map/campusGeometry.ts'

const outdoor = (...pathPoints) => ({ type: 'OUTDOOR', pathPoints })
const ict = { x: 337, y: 113 }
const ramp = { x: 354, y: 145 }
const east = { x: 278, y: 360 }
const west = { x: 316, y: 386 }

test('Render가 반환한 ICT관 출입구 위경도를 안내도 좌표로 복원한다', () => {
  const point = campusPoint({ lat: 37.32263924330524, lng: 127.12702636486176 })
  assert.ok(Math.abs(point.x - ict.x) < 0.001)
  assert.ok(Math.abs(point.y - ict.y) < 0.001)
  assert.equal(onCampus(campusPoint({ lat: 0, lng: 0 })), false)
})

test('원본 좌표에 우선순위를 주고 실내 구간 양쪽의 선을 분리한다', () => {
  const paths = outdoorPaths([
    outdoor({ ...ict, latitude: 0, longitude: 0 }, ramp),
    { type: 'INDOOR', pathPoints: [ramp, east] },
    { type: 'VERTICAL', pathPoints: [ramp, east] },
    outdoor(east, west),
  ])
  assert.deepEqual(paths, [[ict, ramp], [east, west]])
})

test('잘못된 좌표를 건너뛰어 경로를 연결하거나 한 점만 그리지 않는다', () => {
  assert.deepEqual(outdoorPaths([outdoor(ict, ramp, {}, east, west)]), [[ict, ramp], [east, west]])
  assert.deepEqual(outdoorPaths([outdoor(ict, { x: -1, y: 0 }, west), outdoor(ramp)]), [])
  assert.deepEqual(outdoorPaths([{ type: 'OUTDOOR' }]), [])
})

test('초기 지도 영역에 모든 경로점이 들어온다', () => {
  for (const [width, height] of [[430, 235], [360, 152], [430, 680]]) {
    const points = [ict, ramp, east, west]
    const view = fitCampus(points, width, height)
    for (const point of points) {
      const x = point.x * view.scale + view.x
      const y = point.y * view.scale + view.y
      assert.ok(x >= 0 && x <= width && y >= 0 && y <= height)
    }
    const empty = fitCampus([], width, height)
    assert.ok(Number.isFinite(empty.x) && Number.isFinite(empty.y))
    assert.equal(empty.scale, Math.min(width / CAMPUS_SIZE.width, height / CAMPUS_SIZE.height))
  }
})
