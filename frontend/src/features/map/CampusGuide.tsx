import { useEffect, useRef, useState } from 'react'
import { KeepScale, TransformComponent, TransformWrapper } from 'react-zoom-pan-pinch'
import { TMI_CATEGORIES } from '../../data/mock'
import { assetUrl } from '../../lib/api'
import { buildings } from '../../lib/data'
import type { CampusMapProps } from './CampusMap'
import { CAMPUS_SIZE, campusPoint, fitCampus, onCampus, type Point } from './campusGeometry'

const imageUrl = assetUrl('/maps/campus-map.png')

/** 카카오 SDK를 사용할 수 없을 때 서버의 캠퍼스 안내도 위에 같은 경로를 표시한다. */
export default function CampusGuide({
  className, showBuildings, selectedId, onSelectBuilding, tmi, onSelectTmi, route, myLocation,
}: CampusMapProps) {
  const container = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 0, height: 0 })
  const [failed, setFailed] = useState(false)
  const selected = route?.lines.filter((item) => item.selected) ?? []
  const paths = selected.flatMap((item) => item.campusPaths ?? [])
  const points = paths.flat()
  const start = points[0]
  const end = points.at(-1)
  const markers = buildings.map((building) => ({ building, point: campusPoint(building) }))
    .filter(({ point }) => onCampus(point))
  const location = myLocation && campusPoint(myLocation)

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      setSize({ width, height })
    })
    if (container.current) observer.observe(container.current)
    return () => observer.disconnect()
  }, [])

  const focus = points.length ? points : markers.map(({ point }) => point)
  const view = fitCampus(focus, size.width, size.height)
  const anchor = ({ x, y }: Point) => ({
    left: x, top: y, transform: `scale(${1 / view.scale})`,
  })
  const endpoint = (point: Point, label: string, color: string) => (
    <KeepScale className="absolute" style={anchor(point)}>
      <span className="absolute -translate-x-1/2 -translate-y-full whitespace-nowrap rounded-full border-2 border-white px-2 py-0.5 text-[11px] font-bold text-white shadow-card"
        style={{ background: color }}>
        {label}
      </span>
    </KeepScale>
  )

  return (
    <div className={`overflow-hidden bg-[#e7eff1] ${className ?? ''}`}>
      <div className={`h-full ${showBuildings || tmi ? 'pt-14' : ''}`}>
        <div ref={container} className="relative h-full w-full overflow-hidden">
          {failed ? (
            <div role="status" className="flex h-full items-center justify-center gap-3 text-sm">
              안내도를 불러오지 못했습니다.
              <button className="font-bold text-primary" onClick={() => setFailed(false)}>다시 시도</button>
            </div>
          ) : size.width > 0 && size.height > 0 && (
            <TransformWrapper
              key={`${view.x}/${view.y}/${view.scale}`}
              initialScale={view.scale}
              initialPositionX={view.x}
              initialPositionY={view.y}
              minScale={view.minScale}
              maxScale={5}
              panning={{ excluded: ['button'] }}
              wheel={{ step: 0.1 }}
            >
              {({ zoomIn, zoomOut, resetTransform }) => (
                <>
                  <TransformComponent wrapperStyle={{ width: '100%', height: '100%' }} contentStyle={CAMPUS_SIZE}>
                    <img className="absolute inset-0 h-full w-full" src={imageUrl} alt="죽전캠퍼스 안내도"
                      draggable={false} onError={() => setFailed(true)} />
                    <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-label="실외 이동 경로">
                      {paths.map((path, index) => (
                        <polyline key={index} points={path.map(({ x, y }) => `${x},${y}`).join(' ')}
                          fill="none" stroke={selected[0]?.color} strokeWidth={5 / view.scale}
                          strokeLinecap="round" strokeLinejoin="round"
                          style={{ filter: 'drop-shadow(0 1px 1px white)' }} />
                      ))}
                    </svg>
                    {showBuildings && markers.map(({ building, point }) => (
                      <KeepScale key={building.id} className="absolute" style={anchor(point)}>
                        <button onClick={() => onSelectBuilding?.(building)} aria-pressed={selectedId === building.id}
                          className="absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap rounded-full border-2 border-white bg-primary px-2.5 py-1.5 text-xs font-bold text-white shadow-card aria-pressed:bg-ink">
                          {building.name}
                        </button>
                      </KeepScale>
                    ))}
                    {tmi?.map((item) => {
                      const point = campusPoint(item)
                      return onCampus(point) && (
                        <KeepScale key={item.id} className="absolute" style={anchor(point)}>
                          <button type="button" aria-label={item.name} onClick={() => onSelectTmi?.(item)}
                            className="absolute h-6 w-6 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white shadow-card"
                            style={{ background: TMI_CATEGORIES.find((c) => c.key === item.category)?.color }} />
                        </KeepScale>
                      )
                    })}
                    {location && onCampus(location) && (
                      <KeepScale className="absolute" style={anchor(location)}>
                        <span aria-label="내 위치" className="absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-blue-600 shadow-card" />
                      </KeepScale>
                    )}
                    {start && endpoint(start, '출발', '#2563eb')}
                    {end && endpoint(end, '도착', '#be3a60')}
                  </TransformComponent>
                  <div className="absolute bottom-3 left-3 flex items-center divide-x divide-line rounded-xl bg-white shadow-card">
                    <button className="h-9 px-3 text-xs font-bold" onClick={() => resetTransform()} aria-label="캠퍼스 안내도 원래 크기">캠퍼스 안내도</button>
                    <button className="h-9 w-9 text-lg" aria-label="축소" onClick={() => zoomOut()}>−</button>
                    <button className="h-9 w-9 text-lg" aria-label="확대" onClick={() => zoomIn()}>+</button>
                  </div>
                </>
              )}
            </TransformWrapper>
          )}
        </div>
      </div>
    </div>
  )
}
