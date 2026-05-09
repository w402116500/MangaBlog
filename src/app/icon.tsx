import { ImageResponse } from 'next/og'

// Route segment config
export const runtime = 'edge'

// Image metadata
export const size = {
  width: 32,
  height: 32,
}
export const contentType = 'image/png'

// Image generation
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          fontSize: 20,
          background: '#000',
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          borderRadius: '6px',
          fontWeight: 800,
          position: 'relative',
        }}
      >
        M
        {/* 模拟对话气泡的小尾巴 */}
        <div
          style={{
            position: 'absolute',
            bottom: -2,
            right: 4,
            width: 0,
            height: 0,
            borderLeft: '4px solid transparent',
            borderRight: '4px solid transparent',
            borderTop: '6px solid #000',
            transform: 'rotate(-30deg)'
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  )
}
